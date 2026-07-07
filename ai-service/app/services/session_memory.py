from typing import Dict, List, Any


class SessionMemoryStore:
    def __init__(self):
        self._memory: Dict[str, Dict[str, Any]] = {}

    def initialize(self, session_id: str, target_role: str, interviewer_mode: str, difficulty: str):
        self._memory[session_id] = {
            "target_role": target_role,
            "interviewer_mode": interviewer_mode,
            "difficulty": difficulty,
            "topics_covered": [],
            "strong_signals": [],
            "weak_signals": [],
            "last_user_answer": "",
            "turn_count": 0,
        }

    def add_turn(self, session_id: str, user_text: str, ai_text: str):
        data = self._memory.get(session_id)
        if not data:
            return
        data["turn_count"] += 1
        data["last_user_answer"] = user_text
        if len(user_text.split()) > 35:
            data["strong_signals"].append("Detailed response")
        else:
            data["weak_signals"].append("Shallow response depth")

        inferred_topic = self._infer_topic(user_text)
        if inferred_topic and inferred_topic not in data["topics_covered"]:
            data["topics_covered"].append(inferred_topic)

    def get(self, session_id: str) -> Dict[str, Any]:
        return self._memory.get(session_id, {})

    def remove(self, session_id: str):
        if session_id in self._memory:
            del self._memory[session_id]

    def _infer_topic(self, text: str) -> str:
        lowered = text.lower()
        topic_map = {
            "system design": ["scal", "cache", "load balancer", "db", "replication"],
            "algorithms": ["complexity", "big-o", "array", "graph", "dfs", "bfs"],
            "backend": ["api", "microservice", "queue", "redis", "kafka"],
            "frontend": ["react", "state", "render", "component", "vite"],
            "behavioral": ["team", "conflict", "leadership", "deadline", "stakeholder"],
        }

        for topic, signals in topic_map.items():
            if any(signal in lowered for signal in signals):
                return topic
        return "general"


session_memory_store = SessionMemoryStore()
