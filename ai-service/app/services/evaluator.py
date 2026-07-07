from typing import Dict, List
from .similarity import SimilarityEngine
from .rag_service import RAGService
from app.utils.logger import get_logger

logger = get_logger(__name__)

similarity_engine = SimilarityEngine()
rag_service = RAGService()


class AnswerEvaluator:
    """Evaluate interview answers with multi-dimensional scoring."""

    DIFFICULTY_MULTIPLIERS = {
        "easy": 1.1,
        "medium": 1.0,
        "hard": 0.9
    }

    def evaluate(
        self,
        question: str,
        answer: str,
        target_role: str,
        expected_topics: List[str],
        category: str = "technical",
        difficulty: str = "medium"
    ) -> Dict:
        """Evaluate an answer across multiple dimensions."""
        # 1. Relevance (how well does the answer address the question)
        relevance_data = similarity_engine.compute_answer_relevance(
            question, answer, expected_topics
        )

        # 2. Completeness (depth and breadth)
        completeness = self._assess_completeness(answer, expected_topics)

        # 3. Technical accuracy (keyword density + topic coverage)
        technical_accuracy = self._assess_technical_accuracy(
            answer, expected_topics, category
        )

        # Apply difficulty multiplier
        multiplier = self.DIFFICULTY_MULTIPLIERS.get(difficulty, 1.0)

        # Weighted final score
        relevance_score = min(100, relevance_data["relevance_score"] * multiplier)
        completeness_score = min(100, completeness * multiplier)
        accuracy_score = min(100, technical_accuracy * multiplier)

        final_score = round(
            relevance_score * 0.35 +
            completeness_score * 0.30 +
            accuracy_score * 0.35
        )

        # Generate strengths and improvements
        strengths, improvements = self._generate_feedback_points(
            relevance_data, completeness, technical_accuracy, answer, expected_topics
        )

        # Build feedback text
        feedback = self._build_feedback(
            final_score, relevance_data, category, difficulty
        )

        result = {
            "score": final_score,
            "relevance": round(relevance_score),
            "completeness": round(completeness_score),
            "technical_accuracy": round(accuracy_score),
            "clarity_of_explanation": round(completeness_score),
            "structured_thinking": round(relevance_score),
            "depth_of_knowledge": round(accuracy_score),
            "communication_quality": round((relevance_score + completeness_score) / 2),
            "confidence": min(100, round((len(answer.split()) * 1.1) + 20)),
            "feedback": feedback,
            "strengths": strengths,
            "improvements": improvements,
            "missing_concepts": relevance_data.get("topics_missing", [])[:4],
            "model_answer": self._build_model_answer(question, expected_topics, category),
            "recommended_resources": self._recommended_resources(question, expected_topics)
        }

        logger.info(f"Answer evaluated: score={final_score}, category={category}")
        return result

    def _assess_completeness(self, answer: str, expected_topics: List[str]) -> float:
        """Assess answer completeness based on length, structure, and topics."""
        words = answer.split()
        word_count = len(words)

        # Length score (sweet spot: 100-300 words)
        if word_count < 30:
            length_score = 20
        elif word_count < 50:
            length_score = 40
        elif word_count < 100:
            length_score = 60
        elif word_count < 200:
            length_score = 80
        elif word_count < 400:
            length_score = 95
        else:
            length_score = 90  # Slightly penalize very long answers

        # Structure score (sentences, paragraphs)
        sentences = answer.count('.') + answer.count('!') + answer.count('?')
        structure_score = min(100, sentences * 15)

        # Topic coverage score
        answer_lower = answer.lower()
        topics_covered = sum(1 for t in expected_topics if t.lower() in answer_lower)
        topic_score = (topics_covered / len(expected_topics) * 100) if expected_topics else 50

        return (length_score * 0.3 + structure_score * 0.2 + topic_score * 0.5)

    def _assess_technical_accuracy(
        self, answer: str, expected_topics: List[str], category: str
    ) -> float:
        """Assess technical accuracy based on keyword usage and context."""
        answer_lower = answer.lower()

        # Technical keyword density
        technical_words = [
            'algorithm', 'data structure', 'complexity', 'optimize', 'architecture',
            'scalable', 'performance', 'cache', 'index', 'query', 'design pattern',
            'api', 'database', 'server', 'client', 'deploy', 'test', 'debug',
            'security', 'authentication', 'authorization', 'encryption',
            'framework', 'library', 'module', 'component', 'service', 'layer',
            'middleware', 'routing', 'state management', 'rendering',
            'asynchronous', 'concurrent', 'parallel', 'thread', 'process'
        ]

        tech_count = sum(1 for word in technical_words if word in answer_lower)
        tech_density = min(100, tech_count * 8)

        # Expected topic coverage
        topics_found = sum(1 for t in expected_topics if t.lower() in answer_lower)
        topic_accuracy = (topics_found / len(expected_topics) * 100) if expected_topics else 50

        # Category-specific boost
        category_boost = 0
        if category == 'behavioral':
            behavioral_words = ['team', 'communicate', 'challenge', 'learn', 'feedback', 'collaborate', 'lead', 'mentor']
            category_boost = sum(3 for w in behavioral_words if w in answer_lower)
        elif category == 'system_design':
            design_words = ['scalab', 'availab', 'partition', 'consistency', 'load balanc', 'caching', 'microservice']
            category_boost = sum(5 for w in design_words if w in answer_lower)

        return min(100, tech_density * 0.4 + topic_accuracy * 0.4 + category_boost * 0.2 + 10)

    def _generate_feedback_points(
        self, relevance_data: Dict, completeness: float,
        technical_accuracy: float, answer: str, expected_topics: List[str]
    ) -> tuple:
        """Generate specific strengths and improvement suggestions."""
        strengths = []
        improvements = []

        # Relevance feedback
        if relevance_data["relevance_score"] > 60:
            strengths.append("Good understanding of the question context")
        if relevance_data["topics_found"]:
            strengths.append(f"Covered key topics: {', '.join(relevance_data['topics_found'][:3])}")

        # Completeness feedback
        word_count = len(answer.split())
        if word_count > 80:
            strengths.append("Provided a detailed and thorough response")
        elif word_count < 40:
            improvements.append("Expand your answer with more detail and examples")

        # Technical accuracy
        if technical_accuracy > 60:
            strengths.append("Demonstrated solid technical knowledge")
        else:
            improvements.append("Include more specific technical terminology and concepts")

        # Missing topics
        if relevance_data.get("topics_missing"):
            missing = relevance_data["topics_missing"][:3]
            improvements.append(f"Consider discussing: {', '.join(missing)}")

        # Structure
        if answer.count('.') < 3:
            improvements.append("Structure your answer with clear, complete sentences")

        # Examples
        if 'example' not in answer.lower() and 'for instance' not in answer.lower():
            improvements.append("Include concrete examples to strengthen your response")

        # Ensure we have at least one of each
        if not strengths:
            strengths.append("Provided a response addressing the question")
        if not improvements:
            improvements.append("Keep practicing to further refine your responses")

        return strengths[:4], improvements[:4]

    def _build_feedback(
        self, score: int, relevance_data: Dict, category: str, difficulty: str
    ) -> str:
        """Build a natural language feedback string."""
        if score >= 80:
            opening = "Excellent response!"
        elif score >= 60:
            opening = "Good response with room for improvement."
        elif score >= 40:
            opening = "Decent attempt, but needs more depth."
        else:
            opening = "This response needs significant improvement."

        topic_note = ""
        if relevance_data.get("topics_missing"):
            missing = relevance_data["topics_missing"][:2]
            topic_note = f" Consider covering {', '.join(missing)} for a more complete answer."

        difficulty_note = ""
        if difficulty == "hard":
            difficulty_note = " This was a challenging question, so don't be discouraged."

        return f"{opening}{topic_note}{difficulty_note}"

    def _build_model_answer(self, question: str, expected_topics: List[str], category: str) -> str:
        fragments = [f"Start by directly answering: {question}"]
        if expected_topics:
            fragments.append(f"Cover these concepts: {', '.join(expected_topics[:4])}.")
        if category in {"system_design", "coding", "technical"}:
            fragments.append("Discuss trade-offs, complexity, scale, and a concrete implementation example.")
        else:
            fragments.append("Use a structured example with clear actions and outcomes.")
        return " ".join(fragments)

    def _recommended_resources(self, question: str, expected_topics: List[str]) -> List[Dict]:
        query = " ".join([question] + expected_topics[:4])
        documents = rag_service.retrieve(query, top_k=3)
        return [
            {
                "title": item["title"],
                "type": item["category"],
                "url": "https://roadmap.sh/"
            }
            for item in documents
        ]
