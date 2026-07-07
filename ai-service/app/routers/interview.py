from fastapi import APIRouter
from app.services.agent_evaluator import LLMEvaluator
from app.services.feedback import FeedbackGenerator
from app.models.interview import (
    AnswerEvaluationRequest, AnswerEvaluationResponse,
    FeedbackRequest, FeedbackResponse,
    QuestionGenerationRequest, QuestionGenerationResponse
)
from app.services.question_generator import QuestionGenerator
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter(prefix="/ai", tags=["interview"])

evaluator = LLMEvaluator()
feedback_generator = FeedbackGenerator()
question_generator = QuestionGenerator()


@router.post("/evaluate-answer", response_model=AnswerEvaluationResponse)
async def evaluate_answer(request: AnswerEvaluationRequest):
    """Evaluate an interview answer with multi-dimensional scoring."""
    logger.info(f"Evaluating answer for: {request.category} ({request.difficulty})")

    result = evaluator.evaluate(
        question=request.question,
        answer=request.answer,
        target_role=request.target_role,
        expected_topics=request.expected_topics,
        category=request.category,
        difficulty=request.difficulty
    )

    return AnswerEvaluationResponse(**result)


@router.post("/generate-feedback", response_model=FeedbackResponse)
async def generate_feedback(request: FeedbackRequest):
    """Generate comprehensive session feedback."""
    logger.info(f"Generating feedback for session: {request.session_id}")

    result = feedback_generator.generate({
        "session_id": request.session_id,
        "target_role": request.target_role,
        "questions": request.questions,
        "overall_score": request.overall_score
    })

    return FeedbackResponse(**result)

@router.post("/generate-questions", response_model=QuestionGenerationResponse)
async def generate_questions(request: QuestionGenerationRequest):
    """Generate tailored interview questions."""
    logger.info(f"Generating tailored questions for role: {request.target_role}")

    questions = question_generator.generate(
        resume_analysis=request.resume_analysis,
        target_role=request.target_role,
        difficulty=request.difficulty,
        count=request.count,
        performance_context=request.performance_context,
        target_company=request.target_company
    )

    return QuestionGenerationResponse(questions=questions)
