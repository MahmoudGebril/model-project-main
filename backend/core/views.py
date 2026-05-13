import os
import json
import logging

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser

from .models import UploadedFile, Quiz, QuizAttempt
from .serializers import (
    UserSerializer,
    UploadedFileSerializer,
    QuizSerializer,
    QuizAttemptSerializer,
)
from services.text_extractor import validate_file, extract_text, chunk_text
from services.quiz_generator import QuizGenerator

logger = logging.getLogger(__name__)


# ─── Auth ──────────────────────────────────────────────────────────── #

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            login(request, user)
            token, _ = Token.objects.get_or_create(user=user)
            return Response(
                {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'token': token.key,
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')

        if not email or not password:
            return Response(
                {'error': 'Email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_obj = User.objects.get(email=email)
            user = authenticate(username=user_obj.username, password=password)
        except User.DoesNotExist:
            user = None

        if not user:
            return Response(
                {'error': 'Invalid credentials.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        login(request, user)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user_id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            request.user.auth_token.delete()
        except Exception:
            pass
        logout(request)
        return Response({'detail': 'Logged out successfully.'})


# ─── Files ─────────────────────────────────────────────────────────── #

class FileUploadView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request):
        files = UploadedFile.objects.filter(user=request.user)
        serializer = UploadedFileSerializer(files, many=True)
        return Response(serializer.data)

    def post(self, request):
        uploaded = request.FILES.get('file')
        if not uploaded:
            return Response({'error': 'No file provided.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate before saving
        try:
            validate_file(uploaded)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        name = uploaded.name.lower()
        ext = '.' + name.rsplit('.', 1)[-1] if '.' in name else ''

        instance = UploadedFile.objects.create(
            user=request.user,
            file=uploaded,
            original_filename=uploaded.name,
            file_type=ext.lstrip('.'),
        )

        # Extract text
        try:
            text = extract_text(instance.file.path, uploaded.name)
            chunks = chunk_text(text)
            instance.extracted_text = text
            instance.text_chunks = chunks
            instance.num_chunks = len(chunks)
            instance.save()
        except Exception as e:
            logger.warning('Text extraction failed for file %s: %s', instance.id, e)

        serializer = UploadedFileSerializer(instance)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class FileDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            file = UploadedFile.objects.get(pk=pk, user=request.user)
        except UploadedFile.DoesNotExist:
            return Response({'error': 'File not found.'}, status=status.HTTP_404_NOT_FOUND)

        file.file.delete(save=False)
        file.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── AI Generation ─────────────────────────────────────────────────── #

class GenerateContentView(APIView):
    """
    POST /api/generate/<file_id>/
    Body (JSON):
      question_count  int    default 10
      difficulty      str    Easy | Medium | Hard | Mixed
      question_types  str    MCQ Only | True/False | Short Answer | Mixed
      focus_topic     str    optional
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, file_id):
        try:
            uploaded_file = UploadedFile.objects.get(pk=file_id, user=request.user)
        except UploadedFile.DoesNotExist:
            return Response({'error': 'File not found.'}, status=status.HTTP_404_NOT_FOUND)

        question_count = max(1, min(50, int(request.data.get('question_count', 10))))
        difficulty = request.data.get('difficulty', 'Mixed')
        question_types = request.data.get('question_types', 'Mixed')
        focus_topic = request.data.get('focus_topic', '').strip()

        # Ensure text & chunks are populated
        if not uploaded_file.extracted_text:
            try:
                text = extract_text(uploaded_file.file.path, uploaded_file.original_filename)
                chunks = chunk_text(text)
                uploaded_file.extracted_text = text
                uploaded_file.text_chunks = chunks
                uploaded_file.num_chunks = len(chunks)
                uploaded_file.save()
            except Exception as e:
                return Response(
                    {'error': f'Failed to extract text from file: {e}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        if not uploaded_file.extracted_text.strip():
            return Response(
                {'error': 'No readable text found in the file.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        chunks = uploaded_file.text_chunks or chunk_text(uploaded_file.extracted_text)

        api_key = os.environ.get('GEMINI_API_KEY', '')
        if not api_key:
            return Response(
                {'error': 'Gemini API key not configured. Please set GEMINI_API_KEY in .env'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        try:
            generator = QuizGenerator()
            result = generator.generate_quiz(
                text_chunks=chunks,
                num_questions=question_count,
                difficulty=difficulty,
                question_types=question_types,
                focus_topic=focus_topic,
            )
        except ValueError as e:
            return Response(
                {'error': f'AI parsing error: {e}'},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception as e:
            logger.exception('Gemini generation failed')
            return Response(
                {'error': f'AI generation failed: {e}'},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        questions = result.get('questions', [])
        title = result.get('quiz_title') or f'{uploaded_file.original_filename} — {difficulty} Quiz'

        # Convert questions to legacy format for quiz.js compatibility
        legacy_questions = _to_legacy_format(questions)

        quiz = Quiz.objects.create(
            user=request.user,
            uploaded_file=uploaded_file,
            title=title,
            questions=legacy_questions,
            difficulty=difficulty,
            question_types=question_types,
            focus_topic=focus_topic,
            num_questions=len(legacy_questions),
            flashcards=result.get('flashcards', []),
            summary=result.get('summary', ''),
        )

        return Response(
            {
                'quiz': QuizSerializer(quiz).data,
                'flashcards': quiz.flashcards,
                'summary': quiz.summary,
            },
            status=status.HTTP_201_CREATED,
        )


# ─── Quizzes ───────────────────────────────────────────────────────── #

class QuizListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        quizzes = Quiz.objects.filter(user=request.user)
        serializer = QuizSerializer(quizzes, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = QuizSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class QuizDetailView(APIView):
    """GET /api/quizzes/<pk>/ — fetch a single quiz with all questions."""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            quiz = Quiz.objects.get(pk=pk, user=request.user)
        except Quiz.DoesNotExist:
            return Response({'error': 'Quiz not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(QuizSerializer(quiz).data)


class QuizAttemptView(APIView):
    """POST /api/quizzes/<pk>/attempt/ — submit answers and save attempt."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            quiz = Quiz.objects.get(pk=pk, user=request.user)
        except Quiz.DoesNotExist:
            return Response({'error': 'Quiz not found.'}, status=status.HTTP_404_NOT_FOUND)

        data = request.data.copy()
        data['quiz'] = quiz.pk

        serializer = QuizAttemptSerializer(data=data)
        if serializer.is_valid():
            serializer.save(user=request.user, quiz=quiz)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─── Attempts / History ────────────────────────────────────────────── #

class AttemptListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        attempts = QuizAttempt.objects.filter(user=request.user)
        serializer = QuizAttemptSerializer(attempts, many=True)
        return Response(serializer.data)


# ─── Helpers ───────────────────────────────────────────────────────── #

def _to_legacy_format(questions: list[dict]) -> list[dict]:
    """
    Convert the Claude JSON format into the legacy format expected by quiz.js:
    { id, text, options, correct (0-based int), explanation }
    Short-answer questions are converted to MCQ-style if possible.
    """
    legacy = []
    for i, q in enumerate(questions):
        qtype = q.get('type', 'mcq')
        options = q.get('options', [])
        correct_answer = q.get('correct_answer', '')

        if qtype == 'short_answer' or not options:
            # Wrap into a simple MCQ with the correct answer as option A
            options = [correct_answer, 'None of the above', 'Cannot be determined', 'Other']
            correct_index = 0
        else:
            # Find correct_answer index (case-insensitive)
            lower_options = [o.lower().strip() for o in options]
            lower_answer = correct_answer.lower().strip()
            try:
                correct_index = lower_options.index(lower_answer)
            except ValueError:
                correct_index = 0

        legacy.append({
            'id': i + 1,
            'text': q.get('question', ''),
            'type': qtype,
            'options': options,
            'correct': correct_index,
            'correct_answer': correct_answer,
            'explanation': q.get('explanation', ''),
            'difficulty': q.get('difficulty', 'medium'),
        })

    return legacy
