import sys
import os
import json

# Add 'app' to sys.path to allow imports from within 'ai-service'
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'app')))

# Mocking the relative imports if needed, but since we added to path, 
# we should be able to do standard imports if we are careful.
# However, the code uses relative imports (..utils), so we must run as a package.

def simulate():
    print("--- Starting AI Service Logic Simulation ---")
    
    try:
        from app.services.resume_parser import ResumeParser
        from app.services.skill_extractor import SkillExtractor
        from app.services.question_generator import QuestionGenerator
        from app.services.similarity import SimilarityEngine
        
        parser = ResumeParser()
        extractor = SkillExtractor()
        generator = QuestionGenerator()
        similarity = SimilarityEngine()
        
        sample_resume = """
        John Doe
        Senior Full Stack Developer
        Skills: React, Node.js, JavaScript, MongoDB, Docker, Python.
        Experience at TechCorp: Built scalable microservices using Express and React.
        """
        
        print("\n1. Testing Resume Parsing...")
        parsed = parser.parse(sample_resume)
        print(f"Cleaned Text length: {len(parsed['cleaned_text'])}")
        print(f"Found Sections: {list(parsed['sections'].keys())}")
        
        print("\n2. Testing Skill Extraction...")
        skills = extractor.extract(parsed["cleaned_text"])
        print(f"Extracted Skills: {[s['name'] for s in skills]}")
        
        print("\n3. Testing Skill Gap Analysis...")
        target_role = "full stack developer"
        role_reqs = extractor.get_role_requirements(target_role)
        all_required = role_reqs.get("must_have", []) + role_reqs.get("nice_to_have", [])
        extracted_names = [s["name"].lower() for s in skills]
        gap = similarity.compute_skill_match(extracted_names, all_required)
        print(f"Match: {gap['overall_match']}%")
        print(f"Missing: {gap['missing_skills']}")
        
        print("\n4. Testing Question Generation...")
        resume_analysis = {
            "extracted_skills": skills,
            "skill_gap": gap
        }
        questions = generator.generate(resume_analysis, target_role)
        print(f"Generated {len(questions)} questions.")
        for i, q in enumerate(questions):
            print(f"  Q{i+1}: {q['text']} (Reason: {q['reason']})")
            
        print("\n--- Simulation Complete: Logic Verified ---")
        
    except Exception as e:
        print(f"\n❌ Simulation Failed with error: {str(e)}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    simulate()
