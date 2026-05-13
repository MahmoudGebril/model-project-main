# StudyMind — AI Quiz Generator

Upload a study document and StudyMind generates a quiz from it using Google Gemini. Supports PDF, DOCX, PPTX, and TXT files up to 20 MB.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Django 5 + Django REST Framework |
| AI | Google Gemini 2.0 Flash (`google-genai`) |
| Frontend | Vanilla HTML / CSS / JavaScript |
| Database | SQLite (local dev) |
| Auth | Token-based (DRF `authtoken`) |

---

## Prerequisites

- Python 3.11+
- A Google Gemini API key — get one free at [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
- A browser (no Node.js needed for the frontend)

---

## Setup — Backend

### 1. Clone the repo

```bash
git clone https://github.com/MahmoudGebril/model-project-main.git
cd model-project-main
```

### 2. Create and activate a virtual environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python -m venv venv
source venv/bin/activate
```

### 3. Install dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 4. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Open `backend/.env` and set:

```env
DEBUG=True
SECRET_KEY=replace-this-with-a-long-random-string
GEMINI_API_KEY=your-gemini-api-key-here
GROQ_API_KEY=your-groq-api-key-here   # optional, not currently used
```

> **Never commit `.env` to git.** It is listed in `.gitignore`.

### 5. Run database migrations

```bash
# from the backend/ directory
python manage.py migrate
```

### 6. Create a superuser (optional — for Django admin)

```bash
python manage.py createsuperuser
```

Or run the helper script to create a test account (`test@gmail.com` / `test123`):

```bash
python create_user.py
```

### 7. Start the development server

```bash
python manage.py runserver
```

The API will be available at `http://127.0.0.1:8000/api/`.

---

## Setup — Frontend

The frontend is plain HTML/JS — no build step required.

Open `frontend/index.html` in a browser using **Live Server** (VS Code extension) or any static file server on port **5500** or **5501**. Those ports are pre-configured in Django's CORS settings.

```bash
# Example using Python's built-in server from the frontend/ directory
cd frontend
python -m http.server 5500
# then open http://localhost:5500
```

> The frontend talks to `http://127.0.0.1:8000/api` — make sure Django is running first.

---

## Project Structure

```
model-project-main/
├── backend/
│   ├── backend/           # Django project config (settings, urls, wsgi)
│   ├── core/              # Main app: models, views, serializers, urls, admin
│   │   └── migrations/    # Database migrations
│   ├── services/
│   │   ├── quiz_generator.py   # Gemini API integration
│   │   └── text_extractor.py   # PDF / DOCX / PPTX / TXT parsing
│   ├── media/             # Uploaded files (git-ignored)
│   ├── .env               # Your local secrets (git-ignored)
│   ├── .env.example       # Template — safe to commit
│   ├── requirements.txt
│   └── manage.py
└── frontend/
    ├── index.html         # Landing / login redirect
    ├── pages/             # upload, quiz, results, dashboard, profile, etc.
    ├── js/                # api.js + per-page scripts
    └── css/               # Stylesheets
```

---

## API Reference

All endpoints are prefixed with `/api/`.  
Authentication uses token headers: `Authorization: Token <token>`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register/` | No | Create account |
| POST | `/auth/login/` | No | Get auth token |
| POST | `/auth/logout/` | Yes | Invalidate token |
| GET/POST | `/files/` | Yes | List or upload a file |
| DELETE | `/files/<id>/` | Yes | Delete a file |
| POST | `/generate/<file_id>/` | Yes | Generate a quiz from a file |
| GET/POST | `/quizzes/` | Yes | List quizzes or create one manually |
| GET | `/quizzes/<id>/` | Yes | Fetch a single quiz |
| POST | `/quizzes/<id>/attempt/` | Yes | Submit a quiz attempt |
| GET | `/attempts/` | Yes | List all past attempts |

### Generate endpoint — request body

```json
{
  "question_count": 10,
  "difficulty": "Mixed",
  "question_types": "Mixed",
  "focus_topic": ""
}
```

- `difficulty`: `"Easy"` | `"Medium"` | `"Hard"` | `"Mixed"`
- `question_types`: `"MCQ Only"` | `"True/False"` | `"Short Answer"` | `"Mixed"`
- `focus_topic`: optional free-text subtopic to narrow the questions

---

## Supported File Types

| Extension | Parser |
|---|---|
| `.pdf` | pdfplumber (fallback: PyMuPDF) |
| `.docx` / `.doc` | python-docx |
| `.pptx` | python-pptx |
| `.txt` | built-in |

Maximum file size: **20 MB**

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | Yes | Django secret key — use a long random string in production |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `DEBUG` | No | `True` for dev, `False` for production (default: `True`) |
| `GROQ_API_KEY` | No | Reserved for future use |

---

## Common Issues

**`GEMINI_API_KEY not configured` error**  
Make sure `backend/.env` exists and contains `GEMINI_API_KEY=...`. The server must be restarted after editing `.env`.

**`429 RESOURCE_EXHAUSTED` from Gemini**  
The free tier has per-minute and per-day limits. Wait a minute and retry, or add billing to your Google Cloud project.

**CORS errors in the browser**  
The Django server must be running on `http://127.0.0.1:8000` and your frontend must be served on port `5500` or `5501`. Add other origins to `CORS_ALLOWED_ORIGINS` in `backend/backend/settings.py` if needed.

**`ModuleNotFoundError`**  
Make sure the virtual environment is activated and `pip install -r requirements.txt` has been run.

---

## Django Admin

Available at `http://127.0.0.1:8000/admin/` after creating a superuser. You can browse uploaded files, quizzes, and attempts from there.
