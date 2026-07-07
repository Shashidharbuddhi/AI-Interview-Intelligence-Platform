from typing import List, Dict
from app.utils.logger import get_logger
import math
import re

logger = get_logger(__name__)


class SimilarityEngine:
    """Compute semantic similarity using TF-IDF + cosine similarity.
    
    Architecture note: This uses TF-IDF as a lightweight baseline.
    Can be upgraded to sentence-transformers (all-MiniLM-L6-v2) by:
    1. pip install sentence-transformers
    2. Replace TF-IDF vectors with model.encode() embeddings
    3. Keep the same cosine_similarity computation
    """

    def __init__(self):
        self.relationships = {
            "tensorflow": ["deep learning", "machine learning", "neural networks"],
            "cnn": ["computer vision", "deep learning"],
            "express": ["backend development", "rest api", "node.js"],
            "fastapi": ["backend development", "rest api", "python"],
            "mongodb": ["nosql", "database design"],
            "redis": ["caching", "performance", "backend development"]
        }

    def _embed_text(self, text: str) -> Dict[str, float]:
        tokens = re.findall(r"[a-z0-9.+#]+", text.lower())
        vector = {}
        for token in tokens:
            vector[token] = vector.get(token, 0) + 1
        total = sum(vector.values()) or 1
        return {token: count / total for token, count in vector.items()}

    def _cosine(self, left: Dict[str, float], right: Dict[str, float]) -> float:
        keys = set(left) | set(right)
        numerator = sum(left.get(key, 0) * right.get(key, 0) for key in keys)
        left_norm = math.sqrt(sum(value * value for value in left.values()))
        right_norm = math.sqrt(sum(value * value for value in right.values()))
        if not left_norm or not right_norm:
            return 0.0
        return numerator / (left_norm * right_norm)

    def compute_skill_match(
        self, extracted_skills: List[str], required_skills: List[str]
    ) -> Dict:
        """Compute skill gap analysis between extracted and required skills."""
        extracted_lower = set(s.lower() for s in extracted_skills)
        required_lower = set(s.lower() for s in required_skills)

        matched = extracted_lower & required_lower
        missing = required_lower - extracted_lower
        extra = extracted_lower - required_lower

        match_percentage = (
            len(matched) / len(required_lower) * 100
            if required_lower else 0
        )

        return {
            "matched_skills": sorted(list(matched)),
            "missing_skills": sorted(list(missing)),
            "extra_skills": sorted(list(extra)),
            "overall_match": round(match_percentage, 1)
        }

    def compute_text_similarity(self, text1: str, text2: str) -> float:
        """Compute cosine similarity between two text documents."""
        try:
            return self._cosine(self._embed_text(text1), self._embed_text(text2))
        except Exception as e:
            logger.error(f"Similarity computation error: {e}")
            return 0.0

    def compute_semantic_skill_match(self, extracted_skills: List[str], required_skills: List[str]) -> Dict:
        extracted_lower = {s.lower() for s in extracted_skills}
        required_lower = {s.lower() for s in required_skills}
        matched = []
        missing = []
        related_matches = []

        for skill in required_lower:
            if skill in extracted_lower:
                matched.append(skill)
                continue

            related = self.relationships.get(skill, [])
            reverse_related = [key for key, values in self.relationships.items() if skill in values]
            linked_terms = set(related + reverse_related)
            if linked_terms & extracted_lower:
                related_matches.append(skill)
            else:
                best_similarity = max((self.compute_text_similarity(skill, candidate) for candidate in extracted_lower), default=0)
                if best_similarity >= 0.45:
                    related_matches.append(skill)
                else:
                    missing.append(skill)

        overall_match = round(((len(matched) + 0.6 * len(related_matches)) / max(1, len(required_lower))) * 100, 1)
        return {
            "matched_skills": sorted(matched),
            "missing_skills": sorted(missing),
            "related_matches": sorted(related_matches),
            "overall_match": overall_match
        }

    def compute_answer_relevance(
        self, question: str, answer: str, expected_topics: List[str]
    ) -> Dict:
        """Evaluate answer relevance using TF-IDF similarity."""
        # Question-answer similarity
        qa_similarity = self.compute_text_similarity(question, answer)

        # Topic coverage
        answer_lower = answer.lower()
        topics_found = [t for t in expected_topics if t.lower() in answer_lower]
        topic_coverage = (
            len(topics_found) / len(expected_topics)
            if expected_topics else 0.5
        )

        # Combined relevance score
        relevance = (qa_similarity * 0.4 + topic_coverage * 0.6) * 100

        return {
            "qa_similarity": round(qa_similarity, 3),
            "topic_coverage": round(topic_coverage, 3),
            "topics_found": topics_found,
            "topics_missing": [t for t in expected_topics if t.lower() not in answer_lower],
            "relevance_score": round(min(100, relevance), 1)
        }
