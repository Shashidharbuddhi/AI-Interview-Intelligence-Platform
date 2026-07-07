from typing import Dict, Any, List
from app.services.agent_resume import ResumeAgent
from app.services.agent_evaluator import LLMEvaluator
from app.services.agent_roadmap import RoadmapAgent
from app.services.agent_coach import CareerCoachAgent


class AutonomousInterviewOrchestrator:
    def __init__(self):
        self.resume_agent = ResumeAgent()
        self.evaluator = LLMEvaluator()
        self.roadmap_agent = RoadmapAgent()
        self.coach_agent = CareerCoachAgent()

    def run_cycle(
        self,
        resume_text: str,
        target_role: str,
        question: str,
        answer: str,
        expected_topics: List[str],
        historical_scores: List[int],
    ) -> Dict[str, Any]:
        resume_result = self.resume_agent.analyze(resume_text=resume_text, target_role=target_role)

        evaluation_result = self.evaluator.evaluate(
            question=question,
            answer=answer,
            target_role=target_role,
            expected_topics=expected_topics,
            category="technical",
            difficulty="medium",
        )

        missing_skills = resume_result.get("skill_gap", {}).get("missing_skills", [])
        roadmap_result = self.roadmap_agent.generate(target_role=target_role, missing_skills=missing_skills)

        coach_result = self.coach_agent.advise(
            target_role=target_role,
            score_trend=historical_scores,
            strong_skills=resume_result.get("skill_gap", {}).get("matched_skills", []),
            weak_skills=missing_skills,
            roadmap_focus=[module.get("focusArea", "") for module in roadmap_result.get("weeklyModules", [])],
        )

        return {
            "resume_intelligence": resume_result,
            "interview_evaluation": evaluation_result,
            "learning_roadmap": roadmap_result,
            "career_coach": coach_result,
        }


autonomous_orchestrator = AutonomousInterviewOrchestrator()
