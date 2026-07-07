from typing import Dict
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from app.models.resume import ResumeAnalysisResponse
from app.config import settings
from app.services.ollama_client import ollama_client
from app.services.skill_extractor import SkillExtractor
from app.services.similarity import SimilarityEngine
from app.utils.logger import get_logger

logger = get_logger(__name__)

class ResumeAgent:
    """Uses LLM to deeply analyze a resume against a target role, extracting skills and skill gaps."""

    def __init__(self):
        self.skill_extractor = SkillExtractor()
        self.similarity_engine = SimilarityEngine()
        # We use a slightly higher temperature here to allow the model to catch implied skills
        self.llm = ChatGroq(
            model=settings.GROQ_MODEL,
            temperature=0.3, 
            max_retries=3
        )
        self.structured_llm = self.llm.with_structured_output(ResumeAnalysisResponse)
        self.system_prompt = """You are an elite AI technical recruiter and ATS (Applicant Tracking System) parser.
Your task is to comprehensively analyze the provided resume text against the target job role.

You must extract the skills the candidate possesses, categorize them (e.g., 'Frontend', 'Backend', 'DevOps', 'Soft Skills'), and assign a confidence score (0.0 to 1.0) based on how much experience they seem to have with that skill.
Then, you must compute the 'skill gap' by identifying:
- matched_skills: Skills they have that are relevant to the target role.
- missing_skills: Core skills typically required for this role that are missing from their resume.
- extra_skills: Skills they have that aren't strictly necessary for the role but are good to have.
- overall_match: A percentage score (0-100) indicating how well their resume fits the role.

Finally, provide a 1-2 sentence executive summary of their fit.
Return the output EXACTLY matching the requested JSON schema."""
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", self.system_prompt),
            ("human", "Target Role: {target_role}\n\nResume Text:\n\n{resume_text}")
        ])

    def analyze(self, resume_text: str, target_role: str) -> dict:
        """Analyze the resume text and return structured JSON matching ResumeAnalysisResponse."""
        logger.info(f"LLM Resume Analysis initiated for role: {target_role}")
        
        try:
            if ollama_client.enabled():
                result = ollama_client.generate_json(
                    self.system_prompt,
                    f"Target Role: {target_role}\n\nResume Text:\n\n{resume_text[:10000]}",
                    ResumeAnalysisResponse
                )
                return result.model_dump()

            chain = self.prompt | self.structured_llm
            result: ResumeAnalysisResponse = chain.invoke({
                "target_role": target_role,
                "resume_text": resume_text[:10000] # Cap text length to avoid token limits on huge docs
            })
            
            output_dict = result.model_dump()
            logger.info(f"Resume analyzed successfully. Match score: {output_dict['skill_gap']['overall_match']}")
            return output_dict
            
        except Exception as e:
            logger.error(f"Error during LLM resume analysis: {str(e)}")
            extracted_skills = self.skill_extractor.extract(resume_text)
            requirements = self.skill_extractor.get_role_requirements(target_role)
            found_names = {skill["name"].lower() for skill in extracted_skills}
            must_have = requirements.get("must_have", [])
            nice_to_have = requirements.get("nice_to_have", [])
            matched = [skill for skill in must_have if skill.lower() in found_names]
            missing = [skill for skill in must_have if skill.lower() not in found_names]
            extra = [
                skill["name"] for skill in extracted_skills
                if skill["name"].lower() not in {item.lower() for item in must_have + nice_to_have}
            ][:8]
            total_core = max(1, len(must_have))
            overall_match = round((len(matched) / total_core) * 100, 2)
            semantic_clusters = []
            for skill in extracted_skills[:8]:
                related = self.skill_extractor.related_skills.get(skill["name"].lower(), [])
                if related:
                    semantic_clusters.append({
                        "anchor": skill["name"],
                        "relatedSkills": related[:3],
                        "score": round(skill["confidence"], 2)
                    })
            return {
                "extracted_skills": extracted_skills,
                "skill_gap": {
                    "matched_skills": matched,
                    "missing_skills": missing,
                    "extra_skills": extra,
                    "overall_match": overall_match
                },
                "summary": f"Fallback analysis found {len(extracted_skills)} skills for the {target_role} path.",
                "semantic_clusters": semantic_clusters,
                "resume_score": overall_match,
                "strong_skills": matched[:8],
                "suggested_resume_improvements": [f"Show stronger evidence for {item}" for item in missing[:3]]
            }
