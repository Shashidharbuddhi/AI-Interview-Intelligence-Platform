import json
import os
from typing import List, Dict

from .similarity import SimilarityEngine


class RAGService:
    def __init__(self):
        self.similarity = SimilarityEngine()
        data_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "knowledge_base.json")
        with open(data_path, "r", encoding="utf-8") as file:
            self.documents = json.load(file)

    def retrieve(self, query: str, top_k: int = 3) -> List[Dict]:
        scored = []
        for document in self.documents:
            score = self.similarity.compute_text_similarity(query, document["content"])
            scored.append({**document, "score": round(score, 4)})
        scored.sort(key=lambda item: item["score"], reverse=True)
        return scored[:top_k]

