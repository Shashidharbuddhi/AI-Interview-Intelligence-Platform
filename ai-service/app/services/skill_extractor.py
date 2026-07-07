import json
import os
import re
from typing import List, Dict
from app.utils.text_processing import tokenize, extract_ngrams
from app.utils.logger import get_logger

logger = get_logger(__name__)

# Load skill taxonomy
TAXONOMY_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "skill_taxonomy.json")
with open(TAXONOMY_PATH, "r") as f:
    SKILL_TAXONOMY = json.load(f)


class SkillExtractor:
    """Extract skills using taxonomy lookup plus semantic relationships."""

    def __init__(self):
        self.all_skills = self._build_skill_index()
        self.related_skills = {
            "tensorflow": ["deep learning", "machine learning"],
            "pytorch": ["deep learning", "machine learning"],
            "cnn": ["computer vision", "deep learning"],
            "opencv": ["computer vision"],
            "express": ["backend development", "rest api"],
            "fastapi": ["backend development", "rest api"],
            "django": ["backend development"],
            "react": ["frontend development", "javascript"],
            "redis": ["caching", "performance"],
        }

    def _build_skill_index(self) -> Dict[str, str]:
        """Build a flat index of skill -> category."""
        index = {}
        category_map = {
            "languages": "language",
            "frameworks": "framework",
            "tools": "tool",
            "databases": "database",
            "cloud": "cloud",
            "concepts": "methodology",
            "soft_skills": "soft_skill"
        }
        for key, category in category_map.items():
            if key in SKILL_TAXONOMY:
                for skill in SKILL_TAXONOMY[key]:
                    index[skill.lower()] = category
        return index

    def extract(self, text: str) -> List[Dict]:
        """Extract skills from text using multi-strategy matching."""
        text_lower = text.lower()
        tokens = tokenize(text_lower)
        bigrams = extract_ngrams(tokens, 2)
        trigrams = extract_ngrams(tokens, 3)

        found_skills = []
        seen = set()

        # Match against taxonomy
        all_candidates = set(tokens) | set(bigrams) | set(trigrams)

        for skill, category in self.all_skills.items():
            if skill in seen:
                continue

            # Direct match in text
            if skill in text_lower:
                confidence = self._calculate_confidence(skill, text_lower)
                found_skills.append({
                    "name": self._format_skill_name(skill),
                    "confidence": round(confidence, 2),
                    "category": category
                })
                seen.add(skill)
                continue

            # Token match (for single-word skills)
            if skill in all_candidates and skill not in seen:
                confidence = self._calculate_confidence(skill, text_lower) * 0.8
                found_skills.append({
                    "name": self._format_skill_name(skill),
                    "confidence": round(confidence, 2),
                    "category": category
                })
                seen.add(skill)

        # Sort by confidence
        found_skills.sort(key=lambda x: x["confidence"], reverse=True)
        inferred = self._infer_related_skills(found_skills, text_lower)
        found_skills.extend(inferred)
        deduped = {}
        for skill in found_skills:
            key = skill["name"].lower()
            if key not in deduped or deduped[key]["confidence"] < skill["confidence"]:
                deduped[key] = skill
        logger.info(f"Extracted {len(found_skills)} skills from resume")
        return sorted(deduped.values(), key=lambda x: x["confidence"], reverse=True)

    def _infer_related_skills(self, found_skills: List[Dict], text_lower: str) -> List[Dict]:
        inferred = []
        existing = {skill["name"].lower() for skill in found_skills}
        for skill in found_skills:
            for related in self.related_skills.get(skill["name"].lower(), []):
                if related not in existing:
                    inferred.append({
                        "name": self._format_skill_name(related),
                        "confidence": 0.58 if related in text_lower else 0.42,
                        "category": "other"
                    })
        return inferred

    def _calculate_confidence(self, skill: str, text: str) -> float:
        """Calculate confidence based on frequency and context."""
        count = text.count(skill)
        # More mentions = higher confidence, with diminishing returns
        freq_score = min(1.0, 0.5 + (count * 0.15))

        # Boost if in skills section
        skills_section = re.search(r'skills.*?(?:experience|education|projects|$)', text, re.DOTALL)
        if skills_section and skill in skills_section.group():
            freq_score = min(1.0, freq_score + 0.15)

        return freq_score

    def _format_skill_name(self, skill: str) -> str:
        """Format skill name for display."""
        special_cases = {
            "javascript": "JavaScript",
            "typescript": "TypeScript",
            "node.js": "Node.js",
            "next.js": "Next.js",
            "react native": "React Native",
            "mongodb": "MongoDB",
            "postgresql": "PostgreSQL",
            "mysql": "MySQL",
            "graphql": "GraphQL",
            "html": "HTML",
            "css": "CSS",
            "sql": "SQL",
            "aws": "AWS",
            "gcp": "GCP",
            "ci/cd": "CI/CD",
            "rest api": "REST API",
            "grpc": "gRPC",
            "nosql": "NoSQL",
            "c++": "C++",
            "c#": "C#",
            "asp.net": "ASP.NET",
            "tdd": "TDD",
            "bdd": "BDD",
            "solid": "SOLID",
            "cqrs": "CQRS",
            "nlp": "NLP",
            "etl": "ETL",
            "a/b testing": "A/B Testing",
        }
        return special_cases.get(skill, skill.title())

    def get_role_requirements(self, target_role: str) -> Dict:
        """Get skill requirements for a specific role."""
        role_reqs = SKILL_TAXONOMY.get("role_requirements", {})
        normalized = target_role.lower()

        # Direct match
        if normalized in role_reqs:
            return role_reqs[normalized]

        # Partial match
        for role_key, reqs in role_reqs.items():
            if normalized in role_key or role_key in normalized:
                return reqs

        # Default to full stack
        return role_reqs.get("full stack developer", {
            "must_have": [],
            "nice_to_have": [],
            "concepts": []
        })
