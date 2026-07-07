import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    AI_SERVICE_PORT: int = int(os.getenv("AI_SERVICE_PORT", "8000"))
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "info")
    CORS_ORIGINS: list = ["http://localhost:5000", "http://localhost:5173"]
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    VECTOR_DB_URL: str = os.getenv("VECTOR_DB_URL", "http://localhost:6333")
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "local").lower()
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "llama3.2:3b")
    OLLAMA_TIMEOUT_SECONDS: int = int(os.getenv("OLLAMA_TIMEOUT_SECONDS", "120"))
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama3-8b-8192")

settings = Settings()
