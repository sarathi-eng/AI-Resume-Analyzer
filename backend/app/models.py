from typing import List, Optional

from pydantic import BaseModel, Field


class ExtractedResume(BaseModel):
    skills: List[str] = Field(default_factory=list)
    education: List[str] = Field(default_factory=list)
    experience: List[str] = Field(default_factory=list)


class AnalysisResult(BaseModel):
    matching_score: int = Field(ge=0, le=100)
    missing_skills: List[str] = Field(default_factory=list)
    suggested_improvements: List[str] = Field(default_factory=list)
    extracted: Optional[ExtractedResume] = None


class ErrorResponse(BaseModel):
    detail: str
