"""WebSocket route for real-time updates."""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.ws_manager import ws_manager

router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Accept a WebSocket connection and keep it alive for broadcasts."""
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep connection alive — we only use server→client broadcasts
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
