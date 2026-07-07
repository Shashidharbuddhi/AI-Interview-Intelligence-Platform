from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import health, stream, roadmap, interview, resume, coach, agents

app = FastAPI(
    title="AI Interview Intelligence - NLP Engine",
    description="Resume analysis, skill extraction, and answer evaluation microservice",
    version="2.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router)
app.include_router(stream.router)
app.include_router(roadmap.router)
app.include_router(interview.router)
app.include_router(resume.router)
app.include_router(coach.router)
app.include_router(agents.router)

@app.get("/")
async def root():
    return {
        "service": "AI Interview Intelligence - NLP Engine",
        "status": "running",
        "docs": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=settings.AI_SERVICE_PORT)
