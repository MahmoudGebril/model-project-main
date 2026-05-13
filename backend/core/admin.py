from django.contrib import admin
from .models import UploadedFile, Quiz, QuizAttempt


@admin.register(UploadedFile)
class UploadedFileAdmin(admin.ModelAdmin):
    list_display = ('original_filename', 'file_type', 'user', 'num_chunks', 'uploaded_at')
    list_filter = ('file_type', 'uploaded_at')
    search_fields = ('original_filename', 'user__username')
    readonly_fields = ('uploaded_at', 'file_type', 'num_chunks')


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'difficulty', 'question_types', 'num_questions', 'created_at')
    list_filter = ('difficulty', 'question_types', 'created_at')
    search_fields = ('title', 'user__username', 'focus_topic')
    readonly_fields = ('created_at', 'num_questions')


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ('user', 'quiz', 'score', 'total', 'time_taken', 'taken_at')
    list_filter = ('taken_at',)
    search_fields = ('user__username', 'quiz__title')
    readonly_fields = ('taken_at',)
