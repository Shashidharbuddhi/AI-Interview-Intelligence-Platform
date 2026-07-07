import json
import os
import random
from typing import List, Dict, Any
from .skill_extractor import SkillExtractor
from .rag_service import RAGService
from app.utils.logger import get_logger

logger = get_logger(__name__)

class QuestionGenerator:
    """Generates tailored interview questions based on resume analysis and role requirements."""

    def __init__(self):
        self.skill_extractor = SkillExtractor()
        self.rag_service = RAGService()
        # Load question bank (in a real app, this might be from a DB or LLM)
        self.question_pool = self._load_question_pool()

    def _load_question_pool(self) -> Dict[str, Dict[str, List[Dict]]]:
        """
        Loads a comprehensive pool of questions.
        For this implementation, we use a structured pool similar to the server's question bank.
        """
        # This pool is expanded to cover all categories in the taxonomy
        return {
            "frontend developer": {
                "technical": [
                    {"text": "Explain the Virtual DOM in React and how it improves performance.", "skills": ["react", "javascript"], "difficulty": "medium"},
                    {"text": "What are React hooks? Explain useState and useEffect.", "skills": ["react"], "difficulty": "easy"},
                    {"text": "How do you optimize a React app with thousands of items?", "skills": ["react", "performance"], "difficulty": "hard"},
                    {"text": "Explain CSS specificity and the cascade.", "skills": ["css", "html"], "difficulty": "medium"},
                    {"text": "Difference between SSR and CSR in frameworks like Next.js.", "skills": ["next.js", "react", "ssr"], "difficulty": "hard"},
                    {"text": "How does TypeScript differ from JavaScript in a large codebase?", "skills": ["typescript", "javascript"], "difficulty": "medium"},
                    {"text": "Explain the concept of 'closures' in JavaScript.", "skills": ["javascript"], "difficulty": "medium"}
                ],
                "behavioral": [
                    {"text": "Tell me about a time you had to refactor a large codebase.", "skills": ["refactoring", "leadership"], "difficulty": "medium"},
                    {"text": "Describe a situation where you disagreed with a design decision.", "skills": ["communication", "teamwork"], "difficulty": "medium"},
                    {"text": "How do you stay updated with the frontend ecosystem?", "skills": ["learning"], "difficulty": "easy"}
                ],
                "system_design": [
                    {"text": "Design a real-time collaborative text editor.", "skills": ["websockets", "system design"], "difficulty": "hard"},
                    {"text": "How would you architect a shared component library?", "skills": ["design system", "architecture"], "difficulty": "hard"}
                ]
            },
            "backend developer": {
                "technical": [
                    {"text": "Explain the event loop in Node.js.", "skills": ["node.js", "javascript"], "difficulty": "medium"},
                    {"text": "Differences between SQL and NoSQL databases.", "skills": ["sql", "nosql", "mongodb", "postgresql"], "difficulty": "medium"},
                    {"text": "How would you implement rate limiting in a REST API?", "skills": ["rest api", "security", "redis"], "difficulty": "hard"},
                    {"text": "Explain RESTful API design principles.", "skills": ["rest api"], "difficulty": "easy"},
                    {"text": "How do you handle zero-downtime database migrations?", "skills": ["databases", "devops"], "difficulty": "hard"},
                    {"text": "What are the advantages of using gRPC over REST?", "skills": ["grpc", "rest api", "microservices"], "difficulty": "hard"},
                    {"text": "How does indexing work in a relational database?", "skills": ["sql", "databases"], "difficulty": "medium"}
                ],
                "behavioral": [
                    {"text": "Describe a critical production incident you helped resolve.", "skills": ["incident response", "problem solving"], "difficulty": "medium"},
                    {"text": "How do you approach code reviews?", "skills": ["teamwork", "communication"], "difficulty": "easy"}
                ],
                "system_design": [
                    {"text": "Design a URL shortening service like bit.ly.", "skills": ["system design", "scaling"], "difficulty": "hard"},
                    {"text": "Design an auth system for microservices.", "skills": ["microservices", "security", "jwt"], "difficulty": "hard"}
                ]
            },
            "full stack developer": {
                 "technical": [
                    {"text": "Explain Express.js middleware chain.", "skills": ["express", "node.js"], "difficulty": "medium"},
                    {"text": "Monorepo vs Polyrepo: Benefits and drawbacks.", "skills": ["architecture", "git"], "difficulty": "medium"},
                    {"text": "Detailed flow of JWT authentication.", "skills": ["jwt", "security", "auth"], "difficulty": "medium"},
                    {"text": "Explain the MERN stack architecture.", "skills": ["mongodb", "express", "react", "node.js"], "difficulty": "easy"},
                    {"text": "Implementing real-time notifications in MERN.", "skills": ["websockets", "socket.io", "mern"], "difficulty": "hard"}
                ],
                "behavioral": [
                    {"text": "Context switching between frontend and backend: How do you manage?", "skills": ["productivity", "organization"], "difficulty": "medium"},
                    {"text": "Tradeoff between code quality and deadlines.", "skills": ["pragmatism", "management"], "difficulty": "medium"}
                ],
                "system_design": [
                    {"text": "Design a social media feed like Twitter.", "skills": ["system design", "scaling", "real-time"], "difficulty": "hard"},
                    {"text": "Architect a multi-tenant SaaS application.", "skills": ["saas", "multi-tenancy", "architecture"], "difficulty": "hard"}
                ]
            }
        }

    def generate(self, resume_analysis: Dict, target_role: str, difficulty: str = "medium", count: int = 5, performance_context: Dict | None = None, target_company: str = "") -> List[Dict]:
        """
        Generates questions tailored to the resume analysis.
        Prioritizes:
        1. Missing skills for the role.
        2. Depth check on matched skills.
        3. General role requirements.
        """
        role_key = self._find_best_role_match(target_role)
        pool = self.question_pool.get(role_key, self.question_pool["full stack developer"])
        
        # Identify missing and matched skills from analysis
        missing_skills = [s.lower() for s in resume_analysis.get("skill_gap", {}).get("missing_skills", [])]
        matched_skills = [s.lower() for s in resume_analysis.get("skill_gap", {}).get("matched_skills", [])]
        weak_areas = [s.lower() for s in (performance_context or {}).get("weak_areas", [])]
        retrieved = self.rag_service.retrieve(f"{target_role} {' '.join(missing_skills[:3])} {target_company}", top_k=2)
        
        generated_questions = []
        
        # 1. Select questions targeting missing skills (to probe for learning ability or foundational knowledge)
        for cat in ["technical", "system_design"]:
            for q in pool.get(cat, []):
                if any(skill in missing_skills + weak_areas for skill in q.get("skills", [])):
                    if q not in generated_questions and len(generated_questions) < count // 2:
                        generated_questions.append({**q, "category": cat, "reason": "Focus on missing skills"})

        # 2. Select questions targeting matched skills (to verify depth)
        for cat in ["technical", "system_design"]:
            for q in pool.get(cat, []):
                if any(skill in matched_skills for skill in q.get("skills", [])):
                    if q not in generated_questions and len(generated_questions) < count - 1:
                        generated_questions.append({**q, "category": cat, "reason": "Verifying depth in matched skills"})

        # 3. Fill the rest with behavioral or general questions
        all_q = []
        for cat, qs in pool.items():
            for q in qs:
                if q not in generated_questions:
                    all_q.append({**q, "category": cat, "reason": "General role requirement"})
        
        random.shuffle(all_q)
        while len(generated_questions) < count and all_q:
            generated_questions.append(all_q.pop())

        for item in retrieved:
            if len(generated_questions) >= count:
                break
            generated_questions.append({
                "text": f"Grounded prep: {item['title']}. Explain how you would apply this in a {target_role} interview.",
                "skills": missing_skills[:2] or matched_skills[:2],
                "difficulty": difficulty,
                "category": "follow_up",
                "reason": f"RAG grounded from {item['category']}"
            })

        # Final shuffle
        random.shuffle(generated_questions)
        
        # Add metadata
        for i, q in enumerate(generated_questions):
            q["questionId"] = f"dyn_{i}_{target_role.replace(' ', '_')}_{difficulty}"
            
        logger.info(f"Generated {len(generated_questions)} tailored questions for role: {target_role}")
        return generated_questions[:count]

    def _find_best_role_match(self, target_role: str) -> str:
        normalized = target_role.lower()
        if "front" in normalized: return "frontend developer"
        if "back" in normalized: return "backend developer"
        if "full" in normalized: return "full stack developer"
        if "data" in normalized: return "data scientist"
        if "devops" in normalized: return "devops engineer"
        return "full stack developer"
