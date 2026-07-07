from pydantic import BaseModel, Field
from typing import List, Optional

class SkillItem(BaseModel):
    name: str
    confidence: float = Field(ge=0, le=1)
    category: str

class SkillGap(BaseModel):
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    extra_skills: List[str] = Field(default_factory=list)
    overall_match: float = Field(ge=0, le=100)

class ResumeAnalysisRequest(BaseModel):
    resume_text: str = Field(min_length=20)
    target_role: str = Field(min_length=2)

class ResumeAnalysisResponse(BaseModel):
    extracted_skills: List[SkillItem]
    skill_gap: SkillGap
    summary: Optional[str] = None
    semantic_clusters: List[dict] = Field(default_factory=list)
    resume_score: float = Field(default=0, ge=0, le=100)
    strong_skills: List[str] = Field(default_factory=list)
    suggested_resume_improvements: List[str] = Field(default_factory=list)


class ResumeJobMatchRequest(BaseModel):
    resume_text: str = Field(min_length=20)
    job_description_text: str = Field(min_length=20)
    target_role: str = Field(min_length=2)
    target_company: str = ""


class ResumeJobMatchResponse(BaseModel):
    resume_skills: List[SkillItem] = Field(default_factory=list)
    job_description_skills: List[SkillItem] = Field(default_factory=list)
    semantic_similarity: float = Field(ge=0, le=1)
    ats_match_score: float = Field(ge=0, le=100)
    skill_match_percentage: float = Field(ge=0, le=100)
    missing_skills: List[str] = Field(default_factory=list)
    strong_skills: List[str] = Field(default_factory=list)
    suggested_resume_improvements: List[str] = Field(default_factory=list)
    chart_data: dict = Field(default_factory=dict)


class ParsedResumeDocument(BaseModel):
    file_name: str
    page_count: int = 0
    text_length: int = 0
    extracted_text_preview: str = ""


class ResumeUploadAnalysisResponse(ResumeAnalysisResponse):
    parsed_document: ParsedResumeDocument
    normalized_text: str = ""
