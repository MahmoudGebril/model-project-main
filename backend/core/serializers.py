from django.contrib.auth.models import User
from rest_framework import serializers
from .models import UploadedFile, Quiz, QuizAttempt


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'password')

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class UploadedFileSerializer(serializers.ModelSerializer):
    char_count = serializers.SerializerMethodField()

    class Meta:
        model = UploadedFile
        fields = (
            'id', 'original_filename', 'file_type', 'uploaded_at',
            'extracted_text', 'num_chunks', 'char_count',
        )
        read_only_fields = (
            'id', 'uploaded_at', 'extracted_text', 'file_type', 'num_chunks',
        )

    def get_char_count(self, obj):
        return len(obj.extracted_text)


class QuizSerializer(serializers.ModelSerializer):
    uploaded_file_name = serializers.CharField(
        source='uploaded_file.original_filename', read_only=True
    )
    question_count = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        fields = (
            'id', 'title', 'questions', 'difficulty', 'question_types',
            'focus_topic', 'num_questions', 'flashcards', 'summary',
            'created_at', 'uploaded_file', 'uploaded_file_name', 'question_count',
        )
        read_only_fields = ('id', 'created_at', 'question_count')

    def get_question_count(self, obj):
        return len(obj.questions) if obj.questions else 0


class QuizAttemptSerializer(serializers.ModelSerializer):
    quiz_title = serializers.CharField(source='quiz.title', read_only=True)
    percentage = serializers.SerializerMethodField()

    class Meta:
        model = QuizAttempt
        fields = (
            'id', 'quiz', 'quiz_title', 'score', 'total',
            'time_taken', 'answers', 'taken_at', 'percentage',
        )
        read_only_fields = ('id', 'taken_at')

    def get_percentage(self, obj):
        if obj.total == 0:
            return 0
        return round((obj.score / obj.total) * 100)
