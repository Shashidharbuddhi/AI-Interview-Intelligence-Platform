from typing import Literal, Optional, List
from pydantic import BaseModel, Field


class InterviewSessionConfig(BaseModel):
    session_id: str
    target_role: str = "Software Engineer"
    interviewer_mode: Literal["faang", "startup", "behavioral", "system_design"] = "faang"
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    max_questions: int = Field(default=6, ge=1, le=20)
    candidate_name: Optional[str] = None


class RealtimeEvent(BaseModel):
    type: str
    timestamp_ms: int


class TranscriptEvent(RealtimeEvent):
    type: Literal["transcript"] = "transcript"
    speaker: Literal["ai", "user", "system"]
    text: str


class VoiceEvent(RealtimeEvent):
    type: Literal["voice"] = "voice"
    action: Literal["ai_start", "ai_stop", "user_start", "user_stop"]


class MetricsEvent(RealtimeEvent):
    type: Literal["metrics"] = "metrics"
    llm_latency_ms: int = 0
    total_turn_latency_ms: int = 0


class QuestionPlan(BaseModel):
    topic: str
    objective: str
    follow_up_intent: str


class SessionMemorySnapshot(BaseModel):
    topics_covered: List[str] = Field(default_factory=list)
    strongest_signals: List[str] = Field(default_factory=list)
    weak_signals: List[str] = Field(default_factory=list)
    turn_count: int = 0
