# AI Resume Analyzer

A web app that analyzes your PDF resume compared to a job description.

**Features:**
- Scores your resume match
- Lists missing skills
- Suggests improvements

**Tech:** FastAPI (Python), React (Vite), OpenAI or OpenRouter API

**No data stored.** Your uploads are processed and deleted right away.

## Quick Start

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```
- Set your API key: in `backend/.env`, add either `LLM_API_KEY` (for OpenAI or OpenRouter) or `HF_TOKEN` (for Hugging Face).
- To use OpenRouter, use your OpenRouter API key for `LLM_API_KEY`, and set `LLM_BASE_URL` to `https://openrouter.ai/api/v1`.

```bash
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Backend runs at http://localhost:8000  
Frontend runs at http://localhost:5173
