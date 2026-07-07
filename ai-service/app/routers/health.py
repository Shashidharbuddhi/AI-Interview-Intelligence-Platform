from fastapi import APIRouter

router = APIRouter(prefix="/ai", tags=["health"])


@router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "AI Interview Intelligence - NLP Engine",
        "version": "1.0.0"
    }
