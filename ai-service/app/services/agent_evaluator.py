import os
import json
from typing import Dict, List
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field
from app.config import settings
from app.services.ollama_client import ollama_client
from app.utils.logger import get_logger

logger = get_logger(__name__)

class EvaluationResult(BaseModel):
    score: int = Field(description="Final overall evaluation score from 0 to 100")
    relevance: int = Field(description="Score for how well the answer addresses the question (0-100)")
    completeness: int = Field(description="Score for answer depth and breadth (0-100)")
    technical_accuracy: int = Field(description="Score for technical correctness (0-100)")
    clarity_of_explanation: int = Field(description="Score for clarity of explanation (0-100)")
    structured_thinking: int = Field(description="Score for structured thinking and logical flow (0-100)")
    depth_of_knowledge: int = Field(description="Score for conceptual and practical depth (0-100)")
    communication_quality: int = Field(description="Score for communication quality (0-100)")
    feedback: str = Field(description="Natural language feedback to the candidate")
    strengths: List[str] = Field(description="List of 2-4 strengths in the answer")
    improvements: List[str] = Field(description="List of 2-4 areas for improvement")
    better_answer_example: str = Field(description="A concise improved sample answer")
    improvement_recommendations: List[str] = Field(description="Actionable recommendations for improvement")

class LLMEvaluator:
    """Evaluate interview answers using an LLM (GPT-4o/Claude)."""

    def __init__(self):
        # Initialize Groq Chat model as the judge
        # Defaults to llama3-8b-8192. Requires GROQ_API_KEY environment variable.
        self.llm = ChatGroq(
            model=settings.GROQ_MODEL, 
            temperature=0.2, # Low temp for consistent grading
            max_retries=3
        )
        
        # We use strict structured output to ensure we get exactly the JSON we need
        self.structured_llm = self.llm.with_structured_output(EvaluationResult)

        self.system_prompt = """You are an elite, senior FAANG engineering interviewer. 
Your task is to strictly evaluate a candidate's answer to an interview question.
You evaluate on core vectors:
1. Technical Accuracy (0-100)
2. Clarity of Explanation (0-100)
3. Structured Thinking (0-100)
4. Depth of Knowledge (0-100)
5. Communication Quality (0-100)
6. Relevance (0-100)
7. Completeness (0-100)

Weighting for final score:
- Technical Accuracy: 35%
- Clarity of Explanation: 20%
- Structured Thinking: 15%
- Depth of Knowledge: 20%
- Communication Quality: 10%

Target Role: {target_role}
Question Category: {category}
Difficulty: {difficulty}
Expected Topics: {expected_topics}

Provide a fair, rigorous evaluation. If the candidate gives a generic or heavily flawed answer, score them low. If they provide a nuanced, deep technical response, score them high. Provide 2-4 specific strengths and 2-4 specific areas for improvement. Always return the result in the expected JSON schema."""
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", self.system_prompt),
            ("human", "Question: {question}\n\nCandidate's Answer: {answer}")
        ])

    def evaluate(
        self,
        question: str,
        answer: str,
        target_role: str,
        expected_topics: List[str],
        category: str = "technical",
        difficulty: str = "medium"
    ) -> Dict:
        """Evaluate an answer across multiple dimensions using LangChain and OpenAI."""
        logger.info(f"Evaluating answer for role: {target_role}, category: {category}")
        
        try:
            # Format topics as a single string for the prompt
            topics_str = ", ".join(expected_topics) if expected_topics else "None specifically"

            if ollama_client.enabled():
                result = ollama_client.generate_json(
                    self.system_prompt.format(
                        target_role=target_role,
                        category=category,
                        difficulty=difficulty,
                        expected_topics=topics_str
                    ),
                    f"Question: {question}\n\nCandidate's Answer: {answer}",
                    EvaluationResult
                )
                return result.model_dump()
            
            # Execute the prompt against the structured LLM
            chain = self.prompt | self.structured_llm
            result: EvaluationResult = chain.invoke({
                "target_role": target_role,
                "category": category,
                "difficulty": difficulty,
                "expected_topics": topics_str,
                "question": question,
                "answer": answer
            })
            
            # Convert the Pydantic model to a dictionary to match the legacy router signature
            output_dict = result.model_dump()
            logger.info(f"LLM Answer evaluated: score={output_dict['score']}, category={category}")
            return output_dict
            
        except Exception as e:
            logger.error(f"Error during LLM evaluation: {str(e)}")
            return {
                "score": 50,
                "relevance": 50,
                "completeness": 50,
                "technical_accuracy": 50,
                "clarity_of_explanation": 50,
                "structured_thinking": 50,
                "depth_of_knowledge": 50,
                "communication_quality": 50,
                "feedback": "Evaluation service encountered an error. Please review manually.",
                "strengths": ["Attempted the question"],
                "improvements": ["Could not parse response due to service error"],
                "better_answer_example": "Start with a clear approach, explain trade-offs, and provide a concrete implementation path.",
                "improvement_recommendations": [
                    "Answer with a structured framework",
                    "Add concrete technical details and trade-offs",
                    "Use examples from real projects"
                ]
            }
