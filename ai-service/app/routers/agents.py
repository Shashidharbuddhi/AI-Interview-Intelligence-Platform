from typing import List
from fastapi import APIRouter
from pydantic import BaseModel, Field
from app.services.autonomous_orchestrator import autonomous_orchestrator
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter(prefix="/ai/agents", tags=["agents"])


class AutonomousCycleRequest(BaseModel):
    resume_text: str = Field(min_length=20)
    target_role: str = Field(min_length=2)
    question: str = Field(min_length=5)
    answer: str = Field(min_length=5)
    expected_topics: List[str] = Field(default_factory=list)
    historical_scores: List[int] = Field(default_factory=list)


@router.post("/run-autonomous-cycle")
async def run_autonomous_cycle(request: AutonomousCycleRequest):
    logger.info(f"Running autonomous agent cycle for role: {request.target_role}")
    result = autonomous_orchestrator.run_cycle(
        resume_text=request.resume_text,
        target_role=request.target_role,
        question=request.question,
        answer=request.answer,
        expected_topics=request.expected_topics,
        historical_scores=request.historical_scores,
    )
    return result
