from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import List
from app.services.agent_roadmap import RoadmapAgent
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter(prefix="/ai/roadmap", tags=["roadmap"])

roadmap_agent = RoadmapAgent()

class RoadmapRequest(BaseModel):
    target_role: str = Field(min_length=2)
    missing_skills: List[str]

@router.post("/generate")
async def generate_roadmap(request: RoadmapRequest):
    """Generate a structured personalized learning roadmap based on skill gaps."""
    logger.info(f"Generating personalized roadmap for role: {request.target_role}")

    # The LangChain RoadmapAgent handles generation 
    result_dict = roadmap_agent.generate(
        target_role=request.target_role,
        missing_skills=request.missing_skills
    )

    return result_dict
