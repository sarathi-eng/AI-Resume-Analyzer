import asyncio

from app.services import analyze


def test_coerce_int_0_100_bounds_and_rounding():
    assert analyze._coerce_int_0_100(42) == 42
    assert analyze._coerce_int_0_100("89.7") == 90
    assert analyze._coerce_int_0_100(-5) == 0
    assert analyze._coerce_int_0_100(150) == 100
    assert analyze._coerce_int_0_100("not-a-number") == 0


def test_analyze_resume_maps_response_types(monkeypatch):
    async def fake_chat_json(*, system: str, user: str):
        assert "expert career coach and recruiter" in system
        assert "RESUME_TEXT:" in user
        assert "JOB_DESCRIPTION:" in user
        return {
            "matching_score": "74.6",
            "missing_skills": ["Docker", 123],
            "suggested_improvements": ["Add metrics"],
            "extracted": {
                "skills": ["Python", "FastAPI"],
                "education": ["BSc"],
                "experience": ["3 years backend"],
            },
        }

    monkeypatch.setattr(analyze, "chat_json", fake_chat_json)

    result = asyncio.run(
        analyze.analyze_resume(
            resume_text="Python FastAPI engineer",
            job_description="Need Python, FastAPI, Docker",
        )
    )

    assert result.matching_score == 75
    assert result.missing_skills == ["Docker", "123"]
    assert result.suggested_improvements == ["Add metrics"]
    assert result.extracted.skills == ["Python", "FastAPI"]
