import json
import logging
from typing import Dict, List
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.database import SessionLocal
from app.schemas.schemas import ChatMessageInput
from app.services.conversation_manager import conversation_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ws", tags=["Real-Time WebSockets"])

class ConnectionManager:
    def __init__(self):
        # case_id -> list of active websockets
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, case_id: int, websocket: WebSocket):
        await websocket.accept()
        if case_id not in self.active_connections:
            self.active_connections[case_id] = []
        self.active_connections[case_id].append(websocket)
        logger.info(f"WebSocket client connected for case_id={case_id}")

    def disconnect(self, case_id: int, websocket: WebSocket):
        if case_id in self.active_connections:
            if websocket in self.active_connections[case_id]:
                self.active_connections[case_id].remove(websocket)
            if not self.active_connections[case_id]:
                del self.active_connections[case_id]
        logger.info(f"WebSocket client disconnected for case_id={case_id}")

    async def broadcast_to_case(self, case_id: int, message: dict):
        if case_id in self.active_connections:
            for connection in self.active_connections[case_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.warning(f"Error sending websocket message: {e}")

ws_manager = ConnectionManager()

@router.websocket("/cases/{case_id}")
async def case_websocket_endpoint(websocket: WebSocket, case_id: int):
    """
    Real-time bidirectional WebSocket channel for Case live updates:
    - Real-time chat messaging
    - Voice transcription & feature extraction status updates
    - Immediate safety alerts and human handoff notifications
    """
    await ws_manager.connect(case_id, websocket)
    try:
        # Send initial connected greeting
        await websocket.send_json({
            "type": "CONNECTION_ESTABLISHED",
            "case_id": case_id,
            "status": "CONNECTED",
            "message": "Real-time communication channel active."
        })

        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                msg_type = payload.get("type", "MESSAGE")

                if msg_type == "PING":
                    await websocket.send_json({"type": "PONG", "case_id": case_id})
                elif msg_type == "CHAT_MESSAGE":
                    text = payload.get("message", "")
                    language = payload.get("language", "hi")

                    # Stream status
                    await websocket.send_json({
                        "type": "STATUS_UPDATE",
                        "stage": "THINKING",
                        "message": "AI assistant is generating response..."
                    })

                    db = SessionLocal()
                    try:
                        chat_in = ChatMessageInput(
                            case_id=case_id,
                            message=text,
                            language=language,
                            channel="WEBSOCKET"
                        )
                        output = conversation_manager.process_turn(db, chat_in, source_modality="WEBSOCKET")
                        await websocket.send_json({
                            "type": "AI_RESPONSE",
                            "payload": output.model_dump(mode="json")
                        })
                    finally:
                        db.close()
                else:
                    await websocket.send_json({
                        "type": "ACK",
                        "received_type": msg_type
                    })
            except json.JSONDecodeError:
                await websocket.send_json({"type": "ERROR", "message": "Invalid JSON format."})

    except WebSocketDisconnect:
        ws_manager.disconnect(case_id, websocket)
    except Exception as e:
        logger.error(f"WebSocket exception: {e}")
        ws_manager.disconnect(case_id, websocket)
