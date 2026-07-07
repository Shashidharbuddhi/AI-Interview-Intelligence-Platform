import json
import re
from typing import Any, Type

import httpx
from pydantic import BaseModel

from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)


class OllamaClient:
    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.model = settings.OLLAMA_MODEL
        self.timeout = settings.OLLAMA_TIMEOUT_SECONDS

    def enabled(self) -> bool:
        return settings.AI_PROVIDER == "local"

    def generate_json(self, system_prompt: str, user_prompt: str, schema: Type[BaseModel]) -> BaseModel:
        response = httpx.post(
            f"{self.base_url}/api/chat",
            json={
                "model": self.model,
                "stream": False,
                "format": "json",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            },
            timeout=self.timeout,
        )
        response.raise_for_status()
        payload = response.json()
        content = payload.get("message", {}).get("content", "")
        parsed = self._extract_json(content)
        return schema.model_validate(parsed)

    def _extract_json(self, content: str) -> Any:
        if isinstance(content, dict):
            return content

        try:
            return json.loads(content)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", content, re.DOTALL)
            if match:
                return json.loads(match.group(0))
            logger.error("Ollama returned non-JSON content")
            raise


ollama_client = OllamaClient()
