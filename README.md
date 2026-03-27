# AI Resume Analyzer

A web app that analyzes a PDF resume against a job description and returns a match score, missing skills, and targeted improvements.

## GitHub Topics

`resume-analyzer` `nlp` `fastapi` `openai` `python`

## Features

- Resume/JD matching score (`0-100`)
- Missing skills extraction
- Actionable improvement suggestions
- Extracted resume sections (skills, education, experience)
- Health check endpoint (`GET /health`)

## Architecture Diagram

```mermaid
flowchart LR
    A[React Frontend\nVite] -->|multipart/form-data| B[FastAPI Backend]
    B --> C[PDF Extractor\npdfplumber]
    B --> D[LLM Service\nOpenAI/OpenRouter/HF]
    C --> E[Resume Text]
    E --> B
    D --> B
    B -->|JSON response| A
```

## Scoring Algorithm (How `matching_score` is computed)

The backend prompts the LLM to evaluate resume-job fit using:

1. **Skill overlap** (resume skills vs. JD requirements)
2. **Requirement coverage** (tools, domain, responsibilities)
3. **Seniority alignment** (experience level fit)

The model returns `matching_score`, `missing_skills`, and `suggested_improvements` as JSON. The backend then normalizes score values with a hard clamp:

- Any non-numeric/invalid score -> `0`
- Any score `< 0` -> `0`
- Any score `> 100` -> `100`
- Float-like values are rounded to nearest integer

This behavior is implemented in `backend/app/services/analyze.py` (`_coerce_int_0_100`).

## Sample Input / Output Screenshots

### Sample Input

![Sample input](docs/assets/sample-input.png)

### Sample Output

![Sample output](docs/assets/sample-output.png)

## DEMO

Start backend (`http://localhost:8000`) and run:

```bash
curl -X POST "http://localhost:8000/api/analyze" \
  -F "resume_pdf=@/absolute/path/to/sample_resume.pdf;type=application/pdf" \
  -F "job_description=Backend Engineer role requiring Python, FastAPI, Docker, CI/CD, SQL, and AWS experience."
```

Example response:

```json
{
  "matching_score": 78,
  "missing_skills": [
    "Docker",
    "GitHub Actions",
    "Kubernetes"
  ],
  "suggested_improvements": [
    "Add measurable outcomes for backend projects (latency, throughput, cost).",
    "Highlight CI/CD ownership and deployment automation examples.",
    "Include Docker-based local/dev environment details in project experience."
  ],
  "extracted": {
    "skills": ["Python", "FastAPI", "AWS", "PostgreSQL"],
    "education": ["B.Tech in Computer Science"],
    "experience": ["Built REST APIs for fintech workloads"]
  }
}
```

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

- Set your API key in `backend/.env`:
  - `LLM_API_KEY` (OpenAI/OpenRouter), or
  - `HF_TOKEN` (Hugging Face Router)
- To use OpenRouter set `LLM_BASE_URL=https://openrouter.ai/api/v1`

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Backend: `http://localhost:8000`  
Frontend: `http://localhost:5173`

## Docker

Run the full stack with Docker Compose:

```bash
docker compose up --build
```

- Backend: `http://localhost:8000`
- Frontend: `http://localhost:5173`

## API

- `GET /health` -> `{ "ok": true }`
- `POST /api/analyze` (multipart form):
  - `resume_pdf`: PDF file
  - `job_description`: text
