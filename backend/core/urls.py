from django.urls import path
from . import views

urlpatterns = [
    # Auth
    path('auth/register/', views.RegisterView.as_view(), name='register'),
    path('auth/login/', views.LoginView.as_view(), name='login'),
    path('auth/logout/', views.LogoutView.as_view(), name='logout'),

    # Files
    path('files/', views.FileUploadView.as_view(), name='files'),
    path('files/<int:pk>/', views.FileDeleteView.as_view(), name='file-delete'),

    # Generation (POST /api/generate/<file_id>/)
    path('generate/<int:file_id>/', views.GenerateContentView.as_view(), name='generate'),

    # Quizzes
    path('quizzes/', views.QuizListView.as_view(), name='quizzes'),
    path('quizzes/<int:pk>/', views.QuizDetailView.as_view(), name='quiz-detail'),
    path('quizzes/<int:pk>/attempt/', views.QuizAttemptView.as_view(), name='quiz-attempt'),

    # Attempts / History
    path('attempts/', views.AttemptListView.as_view(), name='attempts'),
]
