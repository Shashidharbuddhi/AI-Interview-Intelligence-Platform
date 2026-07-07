import json
import time
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict
from app.utils.logger import get_logger
from app.services.agent_interviewer import InterviewerAgent
from app.services.session_memory import session_memory_store

logger = get_logger(__name__)
router = APIRouter(prefix="/ai/ws", tags=["streaming"])

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.agents: Dict[str, InterviewerAgent] = {}

    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.active_connections[session_id] = websocket
        logger.info(f"WebSocket connected: {session_id}")

    def disconnect(self, session_id: str):
        if session_id in self.active_connections:
            del self.active_connections[session_id]
        if session_id in self.agents:
            del self.agents[session_id]
        logger.info(f"WebSocket disconnected: {session_id}")

    async def send_json(self, message: dict, session_id: str):
        if session_id in self.active_connections:
            await self.active_connections[session_id].send_json(message)

manager = ConnectionManager()


def _now_ms() -> int:
    return int(time.time() * 1000)

@router.websocket("/interview/{session_id}")
async def interview_stream(websocket: WebSocket, session_id: str):
    await manager.connect(websocket, session_id)
    try:
        manager.agents[session_id] = InterviewerAgent(session_id=session_id)
        session_memory_store.initialize(
            session_id=session_id,
            target_role="Software Engineer",
            interviewer_mode="faang",
            difficulty="medium",
        )

        greeting = manager.agents[session_id].get_response("Begin the interview with a professional greeting and first question.")
        
        await manager.send_json({
            "type": "transcript",
            "timestamp_ms": _now_ms(),
            "speaker": "ai",
            "text": greeting["text"]
        }, session_id)

        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                event_type = payload.get("type")
                
                if event_type == "ping":
                    await manager.send_json({"type": "pong", "timestamp_ms": _now_ms()}, session_id)

                elif event_type == "session_init":
                    target_role = payload.get("targetRole", "Software Engineer")
                    interviewer_mode = payload.get("interviewerMode", "faang")
                    difficulty = payload.get("difficulty", "medium")

                    manager.agents[session_id] = InterviewerAgent(
                        session_id=session_id,
                        target_role=target_role,
                        interviewer_mode=interviewer_mode,
                        difficulty=difficulty,
                    )
                    session_memory_store.initialize(session_id, target_role, interviewer_mode, difficulty)

                    seeded = manager.agents[session_id].get_response(
                        f"Start a {difficulty} interview for {target_role}. Ask the first high-impact question."
                    )
                    await manager.send_json({
                        "type": "transcript",
                        "timestamp_ms": _now_ms(),
                        "speaker": "ai",
                        "text": seeded["text"],
                    }, session_id)

                    await manager.send_json({
                        "type": "metrics",
                        "timestamp_ms": _now_ms(),
                        "llm_latency_ms": seeded["llm_latency_ms"],
                        "total_turn_latency_ms": seeded["llm_latency_ms"],
                    }, session_id)

                elif event_type == "voice_activity":
                    state = payload.get("state", "user_start")
                    await manager.send_json({
                        "type": "voice",
                        "timestamp_ms": _now_ms(),
                        "action": state,
                    }, session_id)

                elif event_type == "audio_chunk":
                    transcript_text = payload.get("transcript") or ""
                    if transcript_text:
                        await manager.send_json({
                            "type": "transcript",
                            "timestamp_ms": _now_ms(),
                            "speaker": "user",
                            "text": transcript_text,
                        }, session_id)

                        ai_result = manager.agents[session_id].get_response(transcript_text)
                        session_memory_store.add_turn(session_id, transcript_text, ai_result["text"])

                        await manager.send_json({
                            "type": "transcript",
                            "timestamp_ms": _now_ms(),
                            "speaker": "ai",
                            "text": ai_result["text"],
                        }, session_id)
                        await manager.send_json({
                            "type": "metrics",
                            "timestamp_ms": _now_ms(),
                            "llm_latency_ms": ai_result["llm_latency_ms"],
                            "total_turn_latency_ms": ai_result["llm_latency_ms"],
                        }, session_id)
                    
                elif event_type == "text_input":
                    user_text = payload.get("text", "")
                    
                    await manager.send_json({
                        "type": "transcript",
                        "timestamp_ms": _now_ms(),
                        "speaker": "user",
                        "text": user_text
                    }, session_id)
                    
                    ai_result = manager.agents[session_id].get_response(user_text)
                    session_memory_store.add_turn(session_id, user_text, ai_result["text"])
                    
                    await manager.send_json({
                        "type": "transcript",
                        "timestamp_ms": _now_ms(),
                        "speaker": "ai",
                        "text": ai_result["text"]
                    }, session_id)

                    await manager.send_json({
                        "type": "metrics",
                        "timestamp_ms": _now_ms(),
                        "llm_latency_ms": ai_result["llm_latency_ms"],
                        "total_turn_latency_ms": ai_result["llm_latency_ms"],
                    }, session_id)
            except json.JSONDecodeError:
                pass

    except WebSocketDisconnect:
        manager.disconnect(session_id)
    except Exception as e:
        logger.error(f"WebSocket Error for {session_id}: {str(e)}")
        manager.disconnect(session_id)
