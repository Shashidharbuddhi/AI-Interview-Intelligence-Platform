from typing import Dict, List
from app.utils.logger import get_logger

logger = get_logger(__name__)


class FeedbackGenerator:
    """Generate structured feedback for completed interview sessions."""

    def generate(self, session_data: Dict) -> Dict:
        """Generate comprehensive session feedback."""
        questions = session_data.get("questions", [])
        overall_score = session_data.get("overall_score", 0)
        target_role = session_data.get("target_role", "")

        # Aggregate strengths and improvements
        all_strengths = []
        all_improvements = []
        category_scores = {"technical": [], "behavioral": [], "system_design": []}

        for q in questions:
            eval_data = q.get("evaluation", {})
            if eval_data:
                if eval_data.get("strengths"):
                    all_strengths.extend(eval_data["strengths"])
                if eval_data.get("improvements"):
                    all_improvements.extend(eval_data["improvements"])
                cat = q.get("category", "technical")
                if cat in category_scores:
                    category_scores[cat].append(eval_data.get("score", 0))

        # Deduplicate
        unique_strengths = list(dict.fromkeys(all_strengths))[:5]
        unique_improvements = list(dict.fromkeys(all_improvements))[:5]

        # Generate summary
        summary = self._build_summary(overall_score, target_role, category_scores)

        # Generate recommendations
        recommendations = self._build_recommendations(
            overall_score, category_scores, target_role
        )

        result = {
            "summary": summary,
            "recommendations": recommendations,
            "strengths": unique_strengths,
            "areas_for_improvement": unique_improvements
        }

        logger.info(f"Generated feedback for session: score={overall_score}")
        return result

    def _build_summary(
        self, overall_score: float, target_role: str, category_scores: Dict
    ) -> str:
        """Build a summary paragraph."""
        if overall_score >= 80:
            performance = "outstanding"
            outlook = "You're well-prepared for interviews"
        elif overall_score >= 60:
            performance = "solid"
            outlook = "With some targeted practice, you'll be interview-ready"
        elif overall_score >= 40:
            performance = "developing"
            outlook = "Focus on the recommended areas to improve"
        else:
            performance = "emerging"
            outlook = "Consistent practice will help you improve significantly"

        # Find weakest category
        avg_scores = {}
        for cat, scores in category_scores.items():
            if scores:
                avg_scores[cat] = sum(scores) / len(scores)

        weakest = min(avg_scores, key=avg_scores.get) if avg_scores else None
        weakness_note = ""
        if weakest and avg_scores[weakest] < 60:
            cat_name = weakest.replace("_", " ").title()
            weakness_note = f" Your {cat_name} answers could use the most improvement."

        return (
            f"Your performance for the {target_role} interview was {performance} "
            f"with an overall score of {overall_score}%. {outlook}.{weakness_note}"
        )

    def _build_recommendations(
        self, overall_score: float, category_scores: Dict, target_role: str
    ) -> List[str]:
        """Generate personalized recommendations."""
        recommendations = []

        # Score-based recommendations
        if overall_score < 60:
            recommendations.append(
                "Practice answering questions out loud to improve fluency and confidence"
            )
            recommendations.append(
                "Study common interview patterns for your target role"
            )

        # Category-specific
        for cat, scores in category_scores.items():
            if scores and (sum(scores) / len(scores)) < 50:
                if cat == "technical":
                    recommendations.append(
                        "Review core technical concepts and practice coding problems"
                    )
                elif cat == "behavioral":
                    recommendations.append(
                        "Prepare STAR method stories for common behavioral questions"
                    )
                elif cat == "system_design":
                    recommendations.append(
                        "Study system design fundamentals: scalability, databases, caching"
                    )

        # General recommendations
        recommendations.append("Time yourself when answering to build conciseness")
        recommendations.append("Research the company and role to tailor your responses")

        return recommendations[:6]
