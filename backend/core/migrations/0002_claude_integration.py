from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0001_initial'),
    ]

    operations = [
        # UploadedFile — new fields
        migrations.AddField(
            model_name='uploadedfile',
            name='file_type',
            field=models.CharField(blank=True, default='', max_length=16),
        ),
        migrations.AddField(
            model_name='uploadedfile',
            name='text_chunks',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='uploadedfile',
            name='num_chunks',
            field=models.IntegerField(default=0),
        ),

        # Quiz — new fields
        migrations.AddField(
            model_name='quiz',
            name='difficulty',
            field=models.CharField(
                choices=[('Easy', 'Easy'), ('Medium', 'Medium'), ('Hard', 'Hard'), ('Mixed', 'Mixed')],
                default='Mixed',
                max_length=16,
            ),
        ),
        migrations.AddField(
            model_name='quiz',
            name='question_types',
            field=models.CharField(
                choices=[
                    ('MCQ Only', 'MCQ Only'),
                    ('True/False', 'True/False'),
                    ('Short Answer', 'Short Answer'),
                    ('Mixed', 'Mixed'),
                ],
                default='Mixed',
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name='quiz',
            name='focus_topic',
            field=models.CharField(blank=True, default='', max_length=255),
        ),
        migrations.AddField(
            model_name='quiz',
            name='num_questions',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='quiz',
            name='flashcards',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='quiz',
            name='summary',
            field=models.TextField(blank=True, default=''),
        ),
    ]
