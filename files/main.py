import os
import json
import re
import asyncio
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import anthropic
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="InterviewIQ AI Service", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Initialize Anthropic client
client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

MODEL = "claude-opus-4-5"

# ── Personas ──────────────────────────────────────────────────────────────────
PERSONAS = {
    "faang": {
        "name": "Sarah Chen",
        "title": "Senior Staff Engineer",
        "company": "Google",
        "style": "Rigorous, algorithmic, depth-first. Probes for edge cases and scalability. Expects structured STAR responses for behavioral. Asks follow-up questions to test depth. Professional but challenging.",
        "opener": "Hi, I'm Sarah Chen, Senior Staff Engineer at Google. Thanks for making time today. I'll be conducting your technical interview for the {role} position. We'll cover technical concepts, problem-solving, and some behavioral questions. Ready to get started?"
    },
    "startup": {
        "name": "Marcus Rivera",
        "title": "CTO",
        "company": "Series-A startup",
        "style": "Pragmatic, breadth-focused, execution-oriented. Cares about shipping, trade-offs, and real-world experience. Conversational and direct. Wants to know HOW you've built things.",
        "opener": "Hey! I'm Marcus, CTO here. Thanks for coming in. We move fast, so I like to keep interviews practical — less theory, more 'what have you actually built.' Let's dive into your experience with {role} work. Sound good?"
    },
    "behavioral": {
        "name": "Dr. Priya Patel",
        "title": "VP of People",
        "company": "Fortune 500",
        "style": "Structured STAR method. Focuses on leadership, conflict resolution, communication, growth mindset. Warm but precise. Asks for specific examples and follows up with 'what did you learn?'",
        "opener": "Hello! I'm Dr. Priya Patel, VP of People. I'll be conducting the behavioral portion of your interview today for the {role} role. I'm interested in understanding how you work, how you handle challenges, and what drives you. Let's have a great conversation!"
    },
    "sysdesign": {
        "name": "Alex Thompson",
        "title": "Principal Infrastructure Engineer",
        "company": "Meta",
        "style": "System design focused. Asks about scale, reliability, latency, consistency trade-offs. Drives with 'what if traffic 10x?' Expects structured approaches: requirements → high-level → deep dive → trade-offs.",
        "opener": "Hi, I'm Alex Thompson, Principal Infrastructure Engineer at Meta. Today we'll focus on system design — your ability to architect scalable, reliable systems for the {role} position. I'll present a design problem and we'll work through it together. There's no single right answer — I'm interested in your thinking process."
    }
}

SKILL_TAXONOMY = {
    "languages": ["python", "javascript", "typescript", "java", "go", "rust", "c++", "c#", "ruby", "swift", "kotlin", "scala", "r", "php", "sql"],
    "frameworks": ["react", "vue", "angular", "node.js", "nodejs", "express", "django", "fastapi", "flask", "spring", "nextjs", "next.js", "nuxt", "svelte", "rails"],
    "databases": ["mongodb", "postgresql", "mysql", "redis", "elasticsearch", "cassandra", "dynamodb", "sqlite", "neo4j", "firebase", "supabase"],
    "cloud": ["aws", "gcp", "azure", "docker", "kubernetes", "k8s", "terraform", "ansible", "jenkins", "ci/cd", "github actions"],
    "tools": ["git", "linux", "nginx", "graphql", "rest", "grpc", "kafka", "rabbitmq", "celery", "webpack", "vite"],
    "concepts": ["microservices", "system design", "agile", "tdd", "bdd", "devops", "distributed systems", "machine learning", "ml", "deep learning", "data structures", "algorithms"]
}

# ── Pydantic Models ───────────────────────────────────────────────────────────
class ResumeAnalysisRequest(BaseModel):
    resumeText: str
    targetRole: str

class QuestionGenerationRequest(BaseModel):
    targetRole: str
    difficulty: str = "medium"
    interviewType: str = "mixed"
    resumeContext: Optional[Dict] = None
    personaId: str = "faang"

class AnswerEvaluationRequest(BaseModel):
    question: str
    answer: str
    expectedTopics: Optional[List[str]] = []
    category: str = "technical"
    difficulty: str = "medium"
    targetRole: str = "Software Engineer"

class FeedbackRequest(BaseModel):
    questions: List[Dict]
    answers: List[Optional[str]]
    evaluations: List[Optional[Dict]]
    targetRole: str
    overallScore: int

class VoiceTurnRequest(BaseModel):
    userTranscript: str
    turnIndex: int
    conversationHistory: List[Dict]
    targetRole: str
    difficulty: str = "medium"
    personaId: str = "faang"
    questions: List[Dict] = []

class RoadmapRequest(BaseModel):
    targetRole: str
    timeframe: str = "3 months"
    skillData: Optional[Dict] = None
    avgScore: Optional[int] = None
    sessionCount: int = 0

# ── Helper: Call Claude with JSON response ────────────────────────────────────
async def claude_json(prompt: str, system: str, max_tokens: int = 2000) -> Optional[Dict]:
    try:
        msg = client.messages.create(
            model=MODEL,
            max_tokens=max_tokens,
            system=system + "\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no backticks, no explanation.",
            messages=[{"role": "user", "content": prompt}]
        )
        text = msg.content[0].text.strip()
        # Clean any accidental markdown
        text = re.sub(r'^```json\s*', '', text)
        text = re.sub(r'\s*```$', '', text)
        return json.loads(text)
    except Exception as e:
        print(f"Claude JSON error: {e}")
        return None

async def claude_text(messages: List[Dict], system: str, max_tokens: int = 800) -> str:
    try:
        msg = client.messages.create(
            model=MODEL,
            max_tokens=max_tokens,
            system=system,
            messages=messages
        )
        return msg.content[0].text
    except Exception as e:
        print(f"Claude text error: {e}")
        return ""

# ── Extract skills from text ──────────────────────────────────────────────────
def extract_skills_simple(text: str) -> Dict[str, List[str]]:
    text_lower = text.lower()
    found = {}
    for category, skills in SKILL_TAXONOMY.items():
        matched = []
        for skill in skills:
            # word boundary match
            pattern = r'\b' + re.escape(skill) + r'\b'
            if re.search(pattern, text_lower):
                matched.append(skill)
        if matched:
            found[category] = matched
    return found

# ═══════════════════════════════════════════════════════════════════════════════
# HEALTH
# ═══════════════════════════════════════════════════════════════════════════════
@app.get("/health")
async def health():
    return {"status": "ok", "service": "interviewiq-ai", "model": MODEL}

# ═══════════════════════════════════════════════════════════════════════════════
# RESUME ANALYSIS
# ═══════════════════════════════════════════════════════════════════════════════
@app.post("/ai/analyze-resume")
async def analyze_resume(req: ResumeAnalysisRequest):
    # Quick skill extraction
    detected = extract_skills_simple(req.resumeText)

    prompt = f"""Resume Text:
{req.resumeText[:4000]}

Target Role: {req.targetRole}
Detected skill categories: {json.dumps(detected)}"""

    system = """You are an expert ATS system, technical recruiter, and career coach with 15 years experience hiring at FAANG companies.
Analyze the resume deeply and return JSON:
{
  "overallScore": <0-100, weighted composite>,
  "atsScore": <0-100, ATS compatibility — formatting, keywords, structure>,
  "roleMatchScore": <0-100, how well resume matches target role>,
  "experienceScore": <0-100, quality and relevance of experience>,
  "impactScore": <0-100, quantifiable achievements and impact statements>,
  "skills": {
    "matched": ["skills present that match target role"],
    "partial": ["skills partially matching or at beginner level"],
    "missing": ["critical skills for role NOT found in resume"]
  },
  "categories": {
    "languages": [],
    "frameworks": [],
    "databases": [],
    "cloud": [],
    "tools": [],
    "soft_skills": []
  },
  "improvements": [
    {"priority": "high", "area": "area name", "suggestion": "specific suggestion", "example": "example of improvement", "impact": "expected impact"},
    {"priority": "medium", "area": "area name", "suggestion": "...", "example": "...", "impact": "..."},
    {"priority": "low", "area": "area name", "suggestion": "...", "example": "...", "impact": "..."}
  ],
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2"],
  "summary": "2-3 sentence executive summary of the resume",
  "hiringProbability": <0-100, likelihood of passing ATS for this role>
}"""

    result = await claude_json(prompt, system, 2000)
    if not result:
        raise HTTPException(503, "AI analysis failed")
    return result

# ═══════════════════════════════════════════════════════════════════════════════
# QUESTION GENERATION
# ═══════════════════════════════════════════════════════════════════════════════
@app.post("/ai/generate-questions")
async def generate_questions(req: QuestionGenerationRequest):
    persona = PERSONAS.get(req.personaId, PERSONAS["faang"])
    resume_ctx = ""
    if req.resumeContext:
        matched = req.resumeContext.get("skills", {}).get("matched", [])
        missing = req.resumeContext.get("skills", {}).get("missing", [])
        resume_ctx = f"\nCandidate's matched skills: {matched}\nSkill gaps: {missing}"

    type_map = {
        "mixed": "2 technical, 2 behavioral, 1 system design, 1 situational",
        "technical": "5 technical deep-dive, 1 coding concept",
        "behavioral": "4 behavioral STAR, 2 situational",
        "system_design": "3 system design, 2 architecture, 1 trade-off analysis"
    }
    q_distribution = type_map.get(req.interviewType, type_map["mixed"])

    prompt = f"""Generate interview questions for:
Role: {req.targetRole}
Difficulty: {req.difficulty}
Question types: {q_distribution}
Interviewer persona: {persona['name']} ({persona['title']} at {persona['company']})
Interviewer style: {persona['style']}
{resume_ctx}"""

    system = """You are generating questions for a real technical interview. Questions must be realistic, challenging, and role-appropriate.
Return JSON:
{
  "questions": [
    {
      "id": "q1",
      "text": "exact question text as the interviewer would ask it",
      "category": "technical|behavioral|system_design|situational",
      "difficulty": "easy|medium|hard",
      "expectedTopics": ["topic1", "topic2", "topic3"],
      "idealAnswerPoints": ["key point 1", "key point 2"],
      "followUp": "natural follow-up question",
      "timeLimit": <suggested seconds, 60-300>,
      "scoringRubric": {
        "excellent": "what an 90+ answer looks like",
        "good": "what a 70-89 answer looks like",
        "poor": "what a below-70 answer looks like"
      }
    }
  ],
  "interviewPlan": "brief overview of the interview flow"
}"""

    result = await claude_json(prompt, system, 3000)
    if not result:
        raise HTTPException(503, "Question generation failed")
    return result

# ═══════════════════════════════════════════════════════════════════════════════
# ANSWER EVALUATION
# ═══════════════════════════════════════════════════════════════════════════════
@app.post("/ai/evaluate-answer")
async def evaluate_answer(req: AnswerEvaluationRequest):
    prompt = f"""Question: {req.question}
Category: {req.category}
Difficulty: {req.difficulty}
Target Role: {req.targetRole}
Expected Topics: {', '.join(req.expectedTopics or [])}

Candidate's Answer:
{req.answer}"""

    system = """You are a senior technical interviewer with 15+ years experience. Evaluate this interview answer rigorously but fairly.
Return JSON:
{
  "score": <0-100 overall>,
  "relevance": <0-100, how well answer addresses the question>,
  "completeness": <0-100, depth and breadth of response>,
  "technicalAccuracy": <0-100, correctness of technical content>,
  "communication": <0-100, clarity structure and articulation>,
  "topicsCovered": ["topics the candidate covered"],
  "topicsMissed": ["important topics not mentioned"],
  "feedback": "2-3 sentence specific actionable feedback",
  "strengths": ["specific strength 1", "specific strength 2"],
  "improvements": ["specific improvement 1", "specific improvement 2"],
  "sampleAnswer": "a concise 2-3 sentence outline of what an ideal answer would cover",
  "grade": "A|B|C|D|F",
  "interviewerNote": "what the interviewer would write in their notes"
}"""

    result = await claude_json(prompt, system, 1500)
    if not result:
        raise HTTPException(503, "Evaluation failed")
    return result

# ═══════════════════════════════════════════════════════════════════════════════
# VOICE INTERVIEW TURN
# ═══════════════════════════════════════════════════════════════════════════════
@app.post("/ai/voice-turn")
async def voice_turn(req: VoiceTurnRequest):
    persona = PERSONAS.get(req.personaId, PERSONAS["faang"])

    # Build conversation for Claude
    total_turns = len(req.conversationHistory)
    is_intro = req.turnIndex == 0

    system = f"""You are {persona['name']}, {persona['title']} at {persona['company']}, conducting a live voice interview for {req.targetRole}.

Your personality and style: {persona['style']}

Interview rules:
- This is turn {req.turnIndex + 1} of the conversation
- Keep responses CONCISE for voice (2-4 sentences max)
- Speak naturally as if in a real voice interview
- After the candidate answers, briefly acknowledge (1 sentence) then either:
  a) Ask a targeted follow-up if the answer was shallow
  b) Move to the next question
- After 6+ exchanges, wrap up professionally: "Thank you so much, [candidate name if known, else 'for your time']. That concludes our interview. You'll hear back from us within a week. Do you have any questions for me?"
- NEVER break character
- Do NOT say "As an AI" or mention being an AI
- If the candidate gives a great answer, briefly compliment it before moving on

Current interview context:
- Target role: {req.targetRole}
- Difficulty: {req.difficulty}
- Total turns so far: {total_turns}"""

    # Build message history
    messages = []
    if is_intro:
        opener = persona["opener"].replace("{role}", req.targetRole)
        messages = [{"role": "user", "content": f"[Interview starting. Candidate is ready.] Give your opening introduction."}]
        response = await claude_text(messages, system, 300)
        return {
            "response": response or opener,
            "isIntro": True,
            "shouldEnd": False,
            "currentQuestion": 0
        }

    # Build history for ongoing conversation
    for turn in req.conversationHistory:
        if turn.get("role") in ["user", "assistant"]:
            messages.append({"role": turn["role"], "content": turn["content"]})

    messages.append({"role": "user", "content": req.userTranscript})

    response = await claude_text(messages, system, 400)

    # Check if interview is ending
    should_end = any(phrase in response.lower() for phrase in [
        "concludes our interview", "that's all for today", "we'll be in touch",
        "hear back from us", "do you have any questions for me", "thank you for your time today"
    ])

    return {
        "response": response,
        "isIntro": False,
        "shouldEnd": should_end,
        "currentQuestion": min(req.turnIndex, len(req.questions) - 1) if req.questions else req.turnIndex
    }

# ═══════════════════════════════════════════════════════════════════════════════
# OVERALL FEEDBACK GENERATION
# ═══════════════════════════════════════════════════════════════════════════════
@app.post("/ai/generate-feedback")
async def generate_feedback(req: FeedbackRequest):
    qa_pairs = []
    for i, (q, a, e) in enumerate(zip(req.questions, req.answers, req.evaluations)):
        if q and a:
            qa_pairs.append(f"Q{i+1} [{q.get('category','')}/{q.get('difficulty','')}]: {q.get('text','')}\nAnswer: {a}\nScore: {e.get('score', 'N/A') if e else 'N/A'}")

    prompt = f"""Interview Summary:
Role: {req.targetRole}
Overall Score: {req.overallScore}/100
Total Questions: {len([a for a in req.answers if a])}

Q&A Pairs:
{chr(10).join(qa_pairs[:8])}"""

    system = """You are a world-class career coach giving post-interview feedback. Be specific, encouraging, and actionable.
Return JSON:
{
  "verdict": "Strong Hire|Hire|Borderline|No Hire",
  "verdictReason": "1-2 sentence reason for verdict",
  "executiveSummary": "3-4 sentence overall assessment",
  "technicalStrengths": ["specific technical strength 1", "specific technical strength 2"],
  "areasForImprovement": [
    {"area": "area name", "detail": "specific actionable advice", "resources": ["resource1"]}
  ],
  "behavioralAssessment": "2 sentence assessment of communication and behavioral answers",
  "topPerformance": "what they did best in this interview",
  "biggestGap": "the single most important thing to work on",
  "interviewReadiness": <0-100, how ready for real interviews>,
  "nextSteps": ["action 1", "action 2", "action 3"],
  "encouragement": "personalized motivational message"
}"""

    result = await claude_json(prompt, system, 2000)
    if not result:
        raise HTTPException(503, "Feedback generation failed")
    return result

# ═══════════════════════════════════════════════════════════════════════════════
# ROADMAP GENERATION
# ═══════════════════════════════════════════════════════════════════════════════
@app.post("/ai/generate-roadmap")
async def generate_roadmap(req: RoadmapRequest):
    skill_context = ""
    if req.skillData:
        matched = req.skillData.get("skills", {}).get("matched", [])
        missing = req.skillData.get("skills", {}).get("missing", [])
        skill_context = f"\nKnown skills: {matched}\nSkill gaps: {missing}"

    perf_context = ""
    if req.avgScore:
        perf_context = f"\nCurrent interview avg score: {req.avgScore}/100 across {req.sessionCount} sessions"

    prompt = f"""Generate a comprehensive learning roadmap for:
Target Role: {req.targetRole}
Timeframe: {req.timeframe}
{skill_context}
{perf_context}"""

    system = """You are an expert engineering career coach who has helped 500+ engineers land FAANG jobs.
Create a detailed, actionable learning roadmap. Return JSON:
{
  "title": "roadmap title",
  "tagline": "inspiring one-liner",
  "summary": "3-4 sentence overview of the plan",
  "totalWeeks": <number>,
  "phases": [
    {
      "phaseNumber": 1,
      "name": "Phase name",
      "weeks": "Weeks 1-X",
      "goal": "what you'll achieve",
      "skills": ["skill1", "skill2"],
      "projects": ["project description"],
      "interviewFocus": "what interview topics to practice"
    }
  ],
  "weeklyPlans": [
    {
      "week": 1,
      "theme": "week focus",
      "dailyHours": <number>,
      "topics": ["topic1", "topic2"],
      "tasks": [
        {"type": "study|build|practice", "description": "task description", "estimatedHours": <number>}
      ],
      "resources": [
        {"type": "course|book|video|practice", "name": "resource name", "url": "url or platform"}
      ],
      "project": {"name": "mini project name", "description": "what to build", "skills": ["skill1"]},
      "interviewPractice": "specific interview topic to practice this week",
      "milestone": "what success looks like at end of week"
    }
  ],
  "milestones": [
    {"week": <number>, "title": "milestone", "description": "what you'll have achieved", "checkItems": ["check1", "check2"]}
  ],
  "interviewReadiness": {
    "currentEstimate": <0-100>,
    "weeklyProjection": [<score per week as array>]
  },
  "dailySchedule": {
    "weekday": ["time slot: activity"],
    "weekend": ["time slot: activity"]
  },
  "criticalResources": [
    {"name": "resource", "why": "why it's critical", "platform": "platform/url"}
  ]
}"""

    result = await claude_json(prompt, system, 4000)
    if not result:
        raise HTTPException(503, "Roadmap generation failed")
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
