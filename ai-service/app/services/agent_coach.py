from typing import List, Dict, Any
from pydantic import BaseModel, Field
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from app.config import settings
from app.services.ollama_client import ollama_client
from app.utils.logger import get_logger

logger = get_logger(__name__)


class CoachPlan(BaseModel):
    progress_summary: str
    top_priorities: List[str]
    weekly_plan: List[str]
    next_interview_focus: List[str]
    motivation_note: str


class CareerCoachAgent:
    def __init__(self):
        self.llm = ChatGroq(
            model=settings.GROQ_MODEL,
            temperature=0.25,
            max_retries=3,
        )
        self.structured_llm = self.llm.with_structured_output(CoachPlan)
        self.system_prompt = """You are an elite AI Career Coach and interview mentor.
Given candidate context, produce a concise, actionable, high-accountability improvement plan.
Focus on measurable next steps for the upcoming week and next interview session.
Output strictly in the JSON schema."""
        self.prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                self.system_prompt,
            ),
            (
                "human",
                "Target Role: {target_role}\nRecent Score Trend: {score_trend}\nStrong Skills: {strong_skills}\nWeak Skills: {weak_skills}\nCurrent Roadmap Focus: {roadmap_focus}",
            ),
        ])

    def advise(
        self,
        target_role: str,
        score_trend: List[int],
        strong_skills: List[str],
        weak_skills: List[str],
        roadmap_focus: List[str],
    ) -> Dict[str, Any]:
        try:
            if ollama_client.enabled():
                result = ollama_client.generate_json(
                    self.system_prompt,
                    f"Target Role: {target_role}\nRecent Score Trend: {score_trend}\nStrong Skills: {strong_skills}\nWeak Skills: {weak_skills}\nCurrent Roadmap Focus: {roadmap_focus}",
                    CoachPlan
                )
                return result.model_dump()

            chain = self.prompt | self.structured_llm
            result: CoachPlan = chain.invoke(
                {
                    "target_role": target_role,
                    "score_trend": score_trend,
                    "strong_skills": strong_skills,
                    "weak_skills": weak_skills,
                    "roadmap_focus": roadmap_focus,
                }
            )
            return result.model_dump()
        except Exception as exc:
            logger.error(f"Career coach generation error: {str(exc)}")
            return {
                "progress_summary": "Your progress is steady with clear potential to improve quickly.",
                "top_priorities": ["Improve answer structure", "Increase technical depth"],
                "weekly_plan": [
                    "Practice 4 targeted mock questions",
                    "Complete 1 role-specific project milestone",
                    "Review weak topics with spaced repetition",
                ],
                "next_interview_focus": ["Clarity", "Depth", "Trade-off reasoning"],
                "motivation_note": "Consistency over perfection. Keep shipping deliberate practice.",
            }
