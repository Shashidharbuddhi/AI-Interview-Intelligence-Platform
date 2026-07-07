from typing import List
from fastapi import APIRouter
from pydantic import BaseModel, Field
from app.services.agent_coach import CareerCoachAgent
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter(prefix="/ai/coach", tags=["coach"])

coach_agent = CareerCoachAgent()


class CoachRequest(BaseModel):
    target_role: str = Field(min_length=2)
    score_trend: List[int] = Field(default_factory=list)
    strong_skills: List[str] = Field(default_factory=list)
    weak_skills: List[str] = Field(default_factory=list)
    roadmap_focus: List[str] = Field(default_factory=list)


@router.post("/advise")
async def advise(request: CoachRequest):
    logger.info(f"Generating career coaching guidance for role: {request.target_role}")
    result = coach_agent.advise(
        target_role=request.target_role,
        score_trend=request.score_trend,
        strong_skills=request.strong_skills,
        weak_skills=request.weak_skills,
        roadmap_focus=request.roadmap_focus,
    )
    return result
