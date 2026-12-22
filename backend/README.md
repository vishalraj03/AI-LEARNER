# Voxora AI — FastAPI Speech Analysis Backend

Python FastAPI backend powering:
- **Whisper** (`openai-whisper`) for speech-to-text transcription and segment timestamps
- **Librosa** for exact audio duration and silent pause detection
- **NLTK** for tokenization, WPM calculation, filler-word detection, and inline transcript highlighting
- **LanguageTool** (`language-tool-python`) for grammar & style checking
- **Supabase** (optional, via `SUPABASE_SERVICE_ROLE_KEY` strictly on the server) for persisting `speech_sessions`, `performance_records`, and private `speech-recordings` audio files

## Prerequisites

- **Python 3.10+**
- **FFmpeg** installed and on `PATH` (required by Whisper & Librosa for `.webm`, `.mp3`, `.m4a`)
- **Java 17+** (optional, required by `language-tool-python` for local grammar checking; if unavailable, the API honestly marks `grammar_status: "unavailable"`)

## Setup & Run Locally

```powershell
cd "c:\Users\hp\Desktop\ai learner\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

API documentation will be available at `http://localhost:8000/docs`.
