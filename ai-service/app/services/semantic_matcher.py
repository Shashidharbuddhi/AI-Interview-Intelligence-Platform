from typing import Dict, List

from .similarity import SimilarityEngine
from .skill_extractor import SkillExtractor


class SemanticMatcher:
    def __init__(self):
        self.extractor = SkillExtractor()
        self.similarity = SimilarityEngine()

    def match_resume_to_job(self, resume_text: str, job_description_text: str, target_role: str) -> Dict:
        resume_skills = self.extractor.extract(resume_text)
        jd_skills = self.extractor.extract(job_description_text)

        resume_names = [skill["name"] for skill in resume_skills]
        jd_names = [skill["name"] for skill in jd_skills]

        skill_gap = self.similarity.compute_semantic_skill_match(resume_names, jd_names)
        semantic_similarity = self.similarity.compute_text_similarity(resume_text, job_description_text)
        ats_match_score = round((skill_gap["overall_match"] * 0.7) + (semantic_similarity * 100 * 0.3), 1)

        suggested = []
        if skill_gap["missing_skills"]:
            suggested.append(f"Add evidence for {', '.join(skill_gap['missing_skills'][:3])}.")
        if semantic_similarity < 0.45:
            suggested.append("Align your project bullets more closely with the job's responsibilities and business outcomes.")
        if not suggested:
            suggested.append("Highlight impact, ownership, and role-specific depth more explicitly.")

        return {
            "resume_skills": resume_skills,
            "job_description_skills": jd_skills,
            "semantic_similarity": round(semantic_similarity, 3),
            "ats_match_score": max(0, min(100, ats_match_score)),
            "skill_match_percentage": skill_gap["overall_match"],
            "missing_skills": skill_gap["missing_skills"],
            "strong_skills": skill_gap["matched_skills"][:8],
            "suggested_resume_improvements": suggested,
            "chart_data": {
                "matched": len(skill_gap["matched_skills"]),
                "missing": len(skill_gap["missing_skills"]),
                "related": len(skill_gap["related_matches"])
            }
        }
