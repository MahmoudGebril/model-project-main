import os
import json
import re
import logging

from google import genai

logger = logging.getLogger(__name__)


class QuizGenerator:
    def __init__(self):
        api_key = os.environ.get('GEMINI_API_KEY')
        if not api_key:
            raise ValueError("Gemini API key not configured. Please set GEMINI_API_KEY in .env")
        self.client = genai.Client(api_key=api_key)
        self.model = 'gemini-2.0-flash'

    def generate_quiz(
        self,
        text_chunks: list,
        num_questions: int = 10,
        difficulty: str = 'Mixed',
        question_types: str = 'Mixed',
        focus_topic: str = '',
    ) -> dict:
        combined = self._select_chunks(text_chunks, max_tokens=6000)
        prompt = self._build_prompt(combined, num_questions, difficulty, question_types, focus_topic)

        for attempt in range(3):
            try:
                response = self.client.models.generate_content(
                    model=self.model,
                    contents=prompt,
                )
                raw = response.text.strip()
                # Strip markdown code fences if present
                if raw.startswith('```'):
                    raw = raw.split('```')[1]
                    if raw.startswith('json'):
                        raw = raw[4:]
                return self._parse_response(raw.strip(), num_questions)
            except Exception as e:
                if attempt == 2:
                    raise RuntimeError(f"Gemini generation failed after 3 attempts: {str(e)}")
                continue

    def _select_chunks(self, chunks: list, max_tokens: int = 6000) -> str:
        budget = max_tokens * 4
        parts = []
        total = 0
        for chunk in chunks:
            if total + len(chunk) > budget:
                break
            parts.append(chunk)
            total += len(chunk)
        return '\n\n'.join(parts) if parts else '\n\n'.join(chunks[:3])

    def _build_prompt(self, text, num_questions, difficulty, question_types, focus_topic):
        type_instruction = {
            'MCQ Only': 'Generate ONLY multiple choice questions with exactly 4 options each.',
            'True/False': 'Generate ONLY true/false questions. options must be ["True", "False"]. correct_answer must be "True" or "False".',
            'Short Answer': 'Generate ONLY short answer questions. Set options to []. correct_answer is a brief phrase.',
            'Mixed': 'Mix question types: include MCQ (4 options), true/false, and short answer questions.',
        }.get(question_types, 'Generate multiple-choice questions with 4 options each.')

        difficulty_instruction = {
            'Easy': 'All questions should be straightforward, testing basic recall and comprehension.',
            'Medium': 'Questions should require understanding and application of concepts.',
            'Hard': 'Questions should require deep analysis, synthesis, and critical thinking.',
            'Mixed': 'Include a mix of easy, medium, and hard questions — roughly equal distribution.',
        }.get(difficulty, 'Use a mix of difficulty levels.')

        focus_line = f'\nFocus specifically on the subtopic: {focus_topic}\n' if focus_topic and focus_topic.strip() else ''

        return f"""You are an expert educator creating an exam from study material.

Study Material:
{text}
{focus_line}
Generate exactly {num_questions} quiz questions from this material.

DIFFICULTY: {difficulty_instruction}
QUESTION TYPES: {type_instruction}

CRITICAL: Respond with ONLY a valid JSON object. No markdown, no backticks, no explanation.

Required JSON format:
{{
  "quiz_title": "A concise, descriptive title for this quiz based on the content",
  "questions": [
    {{
      "question": "The question text ending with a question mark",
      "type": "mcq",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_answer": "Option A",
      "explanation": "Brief explanation of why this answer is correct.",
      "difficulty": "easy"
    }}
  ]
}}

Rules:
- "type" must be one of: "mcq", "true_false", "short_answer"
- For MCQ: options array has exactly 4 items; correct_answer matches one option exactly
- For True/False: options is ["True", "False"]; correct_answer is "True" or "False"
- For Short Answer: options is []; correct_answer is a brief phrase
- "difficulty" per question must be one of: "easy", "medium", "hard"
- Every question must have an explanation
- Generate exactly {num_questions} questions — no more, no less
- Base questions ONLY on the provided study material"""

    def _parse_response(self, raw: str, expected_count: int) -> dict:
        cleaned = re.sub(r'^```(?:json)?\s*', '', raw, flags=re.MULTILINE)
        cleaned = re.sub(r'\s*```\s*$', '', cleaned, flags=re.MULTILINE).strip()

        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r'\{.*\}', cleaned, re.DOTALL)
            if match:
                data = json.loads(match.group())
            else:
                raise ValueError(f"Could not parse JSON from Gemini response: {raw[:300]}")

        questions = data.get('questions', [])
        if not questions:
            raise ValueError("Gemini returned 0 questions.")

        normalised = []
        for q in questions:
            qtype = str(q.get('type', 'mcq')).lower().replace('-', '_').replace(' ', '_')
            if qtype not in ('mcq', 'true_false', 'short_answer'):
                qtype = 'mcq'

            options = q.get('options', [])
            if qtype == 'true_false' and not options:
                options = ['True', 'False']

            normalised.append({
                'question': q.get('question', '').strip(),
                'type': qtype,
                'options': options,
                'correct_answer': str(q.get('correct_answer', '')).strip(),
                'explanation': q.get('explanation', '').strip(),
                'difficulty': str(q.get('difficulty', 'medium')).lower(),
            })

        data['questions'] = normalised
        data.setdefault('quiz_title', 'Generated Quiz')
        return data
