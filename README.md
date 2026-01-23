# AI Resume Mentor

Web app that analyzes a PDF resume against a job description and returns:

- Matching score (0–100)
- Missing skills
- Suggested resume improvements

No user data is stored permanently: the backend processes the uploaded PDF in a temporary file and deletes it immediately after extraction.

## Tech

- Backend: FastAPI (Python)
- Frontend: React (Vite)
- LLM: OpenAI-compatible Chat Completions API (bring your own key)

---

## 1) Backend setup (FastAPI)

From the repo root:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env`:

- Set one of: `LLM_API_KEY` (OpenAI/OpenAI-compatible) OR `HF_TOKEN` (Hugging Face)
- `LLM_MODEL` (optional)
- `LLM_BASE_URL` (optional; defaults to OpenAI)
- `HF_BASE_URL` (optional; defaults to Hugging Face Router)
- `FRONTEND_ORIGIN` (optional; defaults to `http://localhost:5173`)

Run:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check:

- http://localhost:8000/health

---

## 2) Frontend setup (React)

In a new terminal from the repo root:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open:

- http://localhost:5173

---

## Notes

- The backend does not create a database and does not keep uploads.
- For best results, use a strong model and include detailed job requirements.

