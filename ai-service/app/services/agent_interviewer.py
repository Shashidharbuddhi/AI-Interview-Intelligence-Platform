import time
from typing import List, Dict, Any
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from app.utils.logger import get_logger

logger = get_logger(__name__)

class InterviewerAgent:
    """Manages a real-time multi-turn interview with adaptive follow-ups."""

    def __init__(self, session_id: str, target_role: str = "Software Engineer", interviewer_mode: str = "faang", difficulty: str = "medium"):
        self.session_id = session_id
        self.target_role = target_role
        self.interviewer_mode = interviewer_mode
        self.difficulty = difficulty
        
        # We use a standard LLM, no strict structured output needed for conversation
        self.llm = ChatGroq(
            model="llama3-8b-8192",
            temperature=0.55,
            max_retries=3
        )

        self.messages: List[Dict[str, Any]] = []

        persona_map = {
            "faang": "Act like a FAANG Staff Engineer interviewer: rigorous, precise, bar-raising.",
            "startup": "Act like an early-stage startup engineering lead: practical, speed-focused, ownership-oriented.",
            "behavioral": "Act like a behavioral interviewer: leadership, conflict resolution, impact, communication.",
            "system_design": "Act like a system design panel interviewer: scale, trade-offs, reliability, architecture.",
        }
        persona = persona_map.get(interviewer_mode, persona_map["faang"])

        self.system_prompt = SystemMessage(content=f"""You are an elite AI interviewer.
{persona}
Target role: {target_role}
Interview difficulty: {difficulty}

Rules:
1. Ask one question at a time.
2. Keep each response short and voice-friendly (1-3 sentences).
3. Use contextual follow-up probes if answers are vague.
4. If answer is strong, briefly acknowledge and raise difficulty slightly.
5. Stay in character and professional.
""")

    def get_response(self, user_text: str) -> Dict[str, Any]:
        """Processes user input and returns AI response and latency telemetry."""
        start = time.perf_counter()
        try:
            self.messages.append(HumanMessage(content=user_text))

            messages_to_send = [self.system_prompt] + self.messages

            response = self.llm.invoke(messages_to_send)
            ai_text = response.content

            self.messages.append(AIMessage(content=ai_text))

            latency_ms = int((time.perf_counter() - start) * 1000)
            return {
                "text": ai_text,
                "llm_latency_ms": latency_ms,
            }

        except Exception as e:
            logger.error(f"Error generating interviewer response for {self.session_id}: {str(e)}")
            latency_ms = int((time.perf_counter() - start) * 1000)
            return {
                "text": "I’m having a brief technical issue. Please repeat your answer and continue.",
                "llm_latency_ms": latency_ms,
            }
