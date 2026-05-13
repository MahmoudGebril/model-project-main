from django.db import models
from django.contrib.auth.models import User


class UploadedFile(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='uploaded_files')
    file = models.FileField(upload_to='uploads/')
    original_filename = models.CharField(max_length=255)
    file_type = models.CharField(max_length=16, blank=True, default='')
    extracted_text = models.TextField(blank=True)
    text_chunks = models.JSONField(default=list, blank=True)
    num_chunks = models.IntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return f'{self.original_filename} ({self.user.username})'


class Quiz(models.Model):
    DIFFICULTY_CHOICES = [
        ('Easy', 'Easy'),
        ('Medium', 'Medium'),
        ('Hard', 'Hard'),
        ('Mixed', 'Mixed'),
    ]
    QUESTION_TYPE_CHOICES = [
        ('MCQ Only', 'MCQ Only'),
        ('True/False', 'True/False'),
        ('Short Answer', 'Short Answer'),
        ('Mixed', 'Mixed'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='quizzes')
    uploaded_file = models.ForeignKey(
        UploadedFile, on_delete=models.SET_NULL, null=True, blank=True, related_name='quizzes'
    )
    title = models.CharField(max_length=255)
    questions = models.JSONField(default=list)
    difficulty = models.CharField(max_length=16, choices=DIFFICULTY_CHOICES, default='Mixed')
    question_types = models.CharField(max_length=32, choices=QUESTION_TYPE_CHOICES, default='Mixed')
    focus_topic = models.CharField(max_length=255, blank=True, default='')
    num_questions = models.IntegerField(default=0)
    flashcards = models.JSONField(default=list, blank=True)
    summary = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.title} ({self.user.username})'


class QuizAttempt(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='attempts')
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name='attempts')
    score = models.IntegerField()
    total = models.IntegerField()
    time_taken = models.IntegerField(help_text='Time in seconds')
    answers = models.JSONField(default=list)
    taken_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-taken_at']

    def __str__(self):
        return f'{self.user.username} — {self.quiz.title} — {self.score}/{self.total}'
