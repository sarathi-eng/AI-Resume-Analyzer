# AI Resume Analyzer

A web app that analyzes your PDF resume compared to a job description.

**Features:**
- Scores your resume match
- Lists missing skills
- Suggests improvements

**Tech:** Node.js (Express), React (Vite), Puter.js AI API

**No data stored.** Your uploads are processed and deleted right away.

## Quick Start

### Backend (Node.js)
```bash
cd backend_node
npm install
cp .env.example .env
```
- Obtain your Puter auth token and add it to `backend_node/.env` as `PUTER_AUTH_TOKEN`.
- (Optional) Set `API_AUTH_TOKEN` in `backend_node/.env` to secure the endpoint.

```bash
npm run dev
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
```
- If you secured your backend with `API_AUTH_TOKEN`, set `VITE_API_AUTH_TOKEN` in `frontend/.env`.

```bash
npm run dev
```

Backend runs at http://localhost:8000  
Frontend runs at http://localhost:5173
