import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from django.contrib.auth.models import User

email = 'test@gmail.com'
username = 'test@gmail.com' # Or maybe the user model is customized to use email? Let's check settings
password = 'test123'

if not User.objects.filter(username=username).exists():
    user = User.objects.create_user(username=username, email=email, password=password)
    print(f"User {email} created.")
else:
    user = User.objects.get(username=username)
    user.set_password(password)
    user.save()
    print(f"User {email} password updated.")
