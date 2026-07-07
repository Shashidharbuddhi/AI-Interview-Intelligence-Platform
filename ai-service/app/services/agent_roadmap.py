from pydantic import BaseModel, Field
from typing import List, Optional
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from app.config import settings
from app.services.ollama_client import ollama_client
from app.utils.logger import get_logger

logger = get_logger(__name__)

class Resource(BaseModel):
    title: str
    url: str
    type: str = Field(description="One of: 'video', 'article', 'course', 'project'")

class WeeklyModule(BaseModel):
    weekNum: int
    focusArea: str
    description: str
    weeklyStudyPlan: List[str] = Field(default_factory=list)
    recommendedProjects: List[str] = Field(default_factory=list)
    interviewPrepRoadmap: List[str] = Field(default_factory=list)
    resources: List[Resource]

class RoadmapPlan(BaseModel):
    overallGoal: str
    skillGaps: List[str] = Field(default_factory=list)
    weeklyModules: List[WeeklyModule]

class RoadmapAgent:
    """Generates a personalized, multi-week learning roadmap based on skill gaps."""

    def __init__(self):
        self.llm = ChatGroq(
            model=settings.GROQ_MODEL,
            temperature=0.2, 
            max_retries=3
        )
        self.structured_llm = self.llm.with_structured_output(RoadmapPlan)
        self.system_prompt = """You are an elite AI Career Coach and Engineering Mentor.
Given a user's target role and their identified skill gaps (missing skills), generate a structured, progressive weekly learning roadmap.
The training should span exactly 4 weeks.
Each week should focus on a specific area, progressing from basics to advanced.
Include highly relevant, realistic mock URLs or general platform searches for resources (e.g., freeCodeCamp, MIT OpenCourseWare, official docs).
Each week must include:
- weeklyStudyPlan (3-5 concrete tasks)
- recommendedProjects (1-2 projects)
- interviewPrepRoadmap (2-4 interview-specific prep tasks)
Always output strictly conforming to the requested JSON schema."""
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", self.system_prompt),
            ("human", "Target Role: {target_role}\nSkill Gaps: {missing_skills}")
        ])

    def generate(self, target_role: str, missing_skills: List[str]) -> dict:
        """Generates a structured roadmap plan."""
        logger.info(f"Generating roadmap for role: {target_role}")
        
        try:
            skill_gap_text = ", ".join(missing_skills) if missing_skills else "General advanced preparation"
            if ollama_client.enabled():
                result = ollama_client.generate_json(
                    self.system_prompt,
                    f"Target Role: {target_role}\nSkill Gaps: {skill_gap_text}",
                    RoadmapPlan
                )
                return result.model_dump()

            chain = self.prompt | self.structured_llm
            result: RoadmapPlan = chain.invoke({
                "target_role": target_role,
                "missing_skills": skill_gap_text
            })
            
            output_dict = result.model_dump()
            logger.info(f"Roadmap generated successfully with {len(output_dict['weeklyModules'])} weeks")
            return output_dict
            
        except Exception as e:
            logger.error(f"Error during LLM roadmap generation: {str(e)}")
            return {
                "overallGoal": "Fallback Plan: Review basics",
                "skillGaps": missing_skills,
                "weeklyModules": []
            }
