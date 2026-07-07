import base64

from fastapi import APIRouter
from app.services.agent_resume import ResumeAgent
from app.models.resume import ResumeAnalysisRequest, ResumeAnalysisResponse, ResumeUploadAnalysisResponse, ResumeJobMatchRequest, ResumeJobMatchResponse
from app.services.resume_parser import ResumeParser
from app.services.semantic_matcher import SemanticMatcher
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter(prefix="/ai", tags=["resume"])

resume_agent = ResumeAgent()
resume_parser = ResumeParser()
semantic_matcher = SemanticMatcher()

@router.post("/analyze-resume", response_model=ResumeAnalysisResponse)
async def analyze_resume(request: ResumeAnalysisRequest):
    """Analyze resume text comprehensively using LLM."""
    logger.info(f"Analyzing resume for role: {request.target_role}")

    # The LangChain ResumeAgent handles extracting skills, computing gaps, and scoring
    result_dict = resume_agent.analyze(
        resume_text=request.resume_text,
        target_role=request.target_role
    )

    return ResumeAnalysisResponse(**result_dict)


@router.post("/analyze-resume-binary", response_model=ResumeUploadAnalysisResponse)
async def analyze_resume_binary(request: dict):
    """Analyze a PDF or binary resume passed as base64."""
    target_role = request.get("target_role", "")
    file_name = request.get("file_name", "resume.pdf")
    file_bytes_b64 = request.get("file_bytes_b64", "")

    logger.info(f"Analyzing uploaded resume file for role: {target_role}")

    file_bytes = base64.b64decode(file_bytes_b64)
    parsed = resume_parser.parse_pdf_bytes(file_bytes, file_name=file_name)
    result_dict = resume_agent.analyze(
        resume_text=parsed["cleaned_text"],
        target_role=target_role
    )

    return ResumeUploadAnalysisResponse(
        **result_dict,
        parsed_document={
            "file_name": file_name,
            "page_count": parsed["page_count"],
            "text_length": parsed["char_count"],
            "extracted_text_preview": parsed["extracted_text_preview"],
        }
        ,
        normalized_text=parsed["cleaned_text"]
    )


@router.post("/match-resume-job", response_model=ResumeJobMatchResponse)
async def match_resume_job(request: ResumeJobMatchRequest):
    logger.info(f"Matching resume to job for role: {request.target_role}")
    result = semantic_matcher.match_resume_to_job(
        resume_text=request.resume_text,
        job_description_text=request.job_description_text,
        target_role=request.target_role
    )
    return ResumeJobMatchResponse(**result)
