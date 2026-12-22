# Voxora AI — Intelligent Speech Coach

An AI-powered speech coaching platform built with **React + Tailwind CSS**, **FastAPI**, **Whisper**, **Librosa**, **NLTK**, **LanguageTool**, and **Supabase**.

## Project Architecture

- `frontend/` — React.js + Vite + Tailwind CSS + Framer Motion + Lucide React + Recharts + `@supabase/supabase-js`
- `backend/` — Python FastAPI + Whisper + Librosa + NLTK + LanguageTool + Supabase admin client
- `supabase/` — PostgreSQL schema (`profiles`, `speech_sessions`, `performance_records`, `personalized_feedback`), triggers, Row Level Security (RLS) policies, and private `speech-recordings` Storage bucket policies

---

## Prerequisites

- **Node.js 18+** and **npm**
- **Python 3.10+**
- **FFmpeg** installed and available on `PATH` (required by Whisper & Librosa)
- **Java 17+** (optional, required for local LanguageTool grammar checking; if unavailable, the API honestly marks grammar checking as `unavailable`)
- A **Supabase** project

---

## 1. Supabase Setup

1. Open your Supabase project → **SQL Editor**.
2. Paste and execute [supabase/schema.sql](supabase/schema.sql).
3. Go to **Authentication → URL Configuration** and add `http://localhost:5173` to **Site URL** and **Redirect URLs**.
4. Go to **Project Settings → API** and note:
   - **Project URL** (`https://<project-id>.supabase.co`)
   - **anon public key** (for `frontend/.env`)
   - **service_role secret key** (for `backend/.env` ONLY — **never** expose in `frontend/`)

---

## 2. Backend Setup & Execution

```powershell
cd "c:\Users\hp\Desktop\ai learner\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env`:
```env
WHISPER_MODEL_SIZE=base
ALLOWED_ORIGINS=http://localhost:5173
MAX_AUDIO_SIZE_MB=50
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

Start the FastAPI server:
```powershell
uvicorn app.main:app --reload --port 8000
```

Verify health endpoint at `http://localhost:8000/api/v1/health` and Swagger docs at `http://localhost:8000/docs`.

---

## 3. Frontend Setup & Execution

```powershell
cd "c:\Users\hp\Desktop\ai learner\frontend"
copy .env.example .env
```

Edit `frontend/.env`:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_API_BASE_URL=http://localhost:8000
```

Install dependencies and start Vite:
```powershell
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
