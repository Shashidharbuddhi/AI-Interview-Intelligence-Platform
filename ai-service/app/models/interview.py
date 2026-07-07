from pydantic import BaseModel, Field
from typing import List, Optional

class AnswerEvaluationRequest(BaseModel):
    question: str
    answer: str = Field(min_length=5)
    target_role: str
    expected_topics: List[str] = []
    category: str = "technical"
    difficulty: str = "medium"

class AnswerEvaluationResponse(BaseModel):
    score: int = Field(ge=0, le=100)
    technical_accuracy: int = Field(ge=0, le=100)
    clarity_of_explanation: int = Field(ge=0, le=100)
    structured_thinking: int = Field(ge=0, le=100)
    depth_of_knowledge: int = Field(ge=0, le=100)
    communication_quality: int = Field(ge=0, le=100)
    relevance: int = Field(ge=0, le=100)
    completeness: int = Field(ge=0, le=100)
    feedback: str
    strengths: List[str]
    improvements: List[str]
    better_answer_example: Optional[str] = None
    improvement_recommendations: List[str] = Field(default_factory=list)

class FeedbackRequest(BaseModel):
    session_id: str
    target_role: str
    questions: List[dict]
    overall_score: float

class FeedbackResponse(BaseModel):
    summary: str
    recommendations: List[str]
    strengths: List[str] = []
    areas_for_improvement: List[str] = []

class QuestionGenerationRequest(BaseModel):
    resume_analysis: dict
    target_role: str
    difficulty: str = "medium"
    count: int = 5
    performance_context: dict = {}
    target_company: str = ""

class QuestionItem(BaseModel):
    text: str
    skills: List[str]
    difficulty: str
    category: str
    reason: str
    questionId: str

class QuestionGenerationResponse(BaseModel):
    questions: List[QuestionItem]
