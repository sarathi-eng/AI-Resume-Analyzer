from __future__ import annotations

import os
import tempfile

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.models import AnalysisResult
from app.services.analyze import analyze_resume
from app.services.llm import LLMError
from app.services.pdf_extract import extract_text_from_pdf


app = FastAPI(title="AI Resume Mentor", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"] ,
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"ok": True}


@app.post("/api/analyze", response_model=AnalysisResult)
async def analyze(
    resume_pdf: UploadFile = File(...),
    job_description: str = Form(...),
):
    if resume_pdf.content_type not in {"application/pdf", "application/x-pdf"}:
        return JSONResponse(status_code=400, content={"detail": "Please upload a PDF resume."})

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp_path = tmp.name
            content = await resume_pdf.read()
            tmp.write(content)

        resume_text = extract_text_from_pdf(tmp_path)
        if not resume_text.strip():
            return JSONResponse(
                status_code=400,
                content={"detail": "Could not extract text from the PDF. Try a text-based PDF."},
            )

        return await analyze_resume(resume_text=resume_text, job_description=job_description)
    except LLMError as exc:
        return JSONResponse(status_code=502, content={"detail": str(exc)})
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
