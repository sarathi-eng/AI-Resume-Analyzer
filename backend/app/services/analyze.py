from __future__ import annotations

from typing import Any, Dict

from app.models import AnalysisResult, ExtractedResume
from app.services.llm import chat_json


SYSTEM_PROMPT = """You are AI Resume Mentor, an expert career coach and recruiter.

You will receive:
1) resume_text: extracted plain text from a resume
2) job_description: plain text job post

Return ONLY valid JSON with this schema:
{
  "matching_score": integer 0..100,
  "missing_skills": [string],
  "suggested_improvements": [string],
  "extracted": {
    "skills": [string],
    "education": [string],
    "experience": [string]
  }
}

Rules:
- matching_score should reflect overlap of skills/requirements and seniority fit.
- missing_skills should be concrete skill keywords.
- suggested_improvements should be specific bullet-like actions.
- If resume text is low quality, still respond with best-effort JSON.
"""


def _coerce_int_0_100(value: Any) -> int:
    try:
        score = int(round(float(value)))
    except Exception:
        score = 0
    return max(0, min(100, score))


async def analyze_resume(*, resume_text: str, job_description: str) -> AnalysisResult:
    user_prompt = (
        "Analyze this resume against the job description.\n\n"
        "RESUME_TEXT:\n"
        f"{resume_text[:20000]}\n\n"
        "JOB_DESCRIPTION:\n"
        f"{job_description[:20000]}\n"
    )

    raw: Dict[str, Any] = await chat_json(system=SYSTEM_PROMPT, user=user_prompt)

    extracted = raw.get("extracted") or {}
    extracted_model = ExtractedResume(
        skills=list(map(str, extracted.get("skills") or [])),
        education=list(map(str, extracted.get("education") or [])),
        experience=list(map(str, extracted.get("experience") or [])),
    )

    result = AnalysisResult(
        matching_score=_coerce_int_0_100(raw.get("matching_score")),
        missing_skills=list(map(str, raw.get("missing_skills") or [])),
        suggested_improvements=list(map(str, raw.get("suggested_improvements") or [])),
        extracted=extracted_model,
    )
    return result
