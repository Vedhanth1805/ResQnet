"""
WebSocket Router — Real-time broadcast hub for SOS events, rescue updates, and volunteer tracking.
All connected volunteer dashboards receive live updates.
Supports victim-specific channels for tracking their assigned volunteer.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import json
import asyncio

router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self.victim_subscriptions: dict[int, list[WebSocket]] = {}  # sos_id -> list of websockets

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        
        # Remove from victim subscriptions
        for sos_id, connections in list(self.victim_subscriptions.items()):
            if websocket in connections:
                connections.remove(websocket)
                if not connections:
                    del self.victim_subscriptions[sos_id]

    async def broadcast(self, message: dict):
        """Send message to all connected clients."""
        dead = []
        for ws in self.active_connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)

    async def send_personal(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_json(message)
        except Exception:
            self.disconnect(websocket)

    async def subscribe_to_sos(self, websocket: WebSocket, sos_id: int):
        """Subscribe a websocket to updates for a specific SOS (for victim tracking)."""
        if sos_id not in self.victim_subscriptions:
            self.victim_subscriptions[sos_id] = []
        if websocket not in self.victim_subscriptions[sos_id]:
            self.victim_subscriptions[sos_id].append(websocket)

    async def unsubscribe_from_sos(self, websocket: WebSocket, sos_id: int):
        """Unsubscribe a websocket from updates for a specific SOS."""
        if sos_id in self.victim_subscriptions:
            if websocket in self.victim_subscriptions[sos_id]:
                self.victim_subscriptions[sos_id].remove(websocket)
                if not self.victim_subscriptions[sos_id]:
                    del self.victim_subscriptions[sos_id]

    async def broadcast_to_sos_subscribers(self, sos_id: int, message: dict):
        """Send message only to subscribers of a specific SOS."""
        if sos_id not in self.victim_subscriptions:
            return
        
        dead = []
        for ws in self.victim_subscriptions[sos_id]:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        
        for ws in dead:
            self.disconnect(ws)

    @property
    def connection_count(self) -> int:
        return len(self.active_connections)


# Singleton manager — shared with routers via dependency injection
manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    # Send welcome event with current connection count
    await manager.send_personal(websocket, {
        "type": "connected",
        "data": {
            "message": "ResQNet real-time feed connected",
            "active_dashboards": manager.connection_count,
        }
    })
    # Broadcast updated count
    await manager.broadcast({
        "type": "dashboard_count",
        "data": {"count": manager.connection_count}
    })
    try:
        while True:
            # Keep alive — listen for client pings and subscriptions
            data = await websocket.receive_text()
            payload = json.loads(data) if data else {}
            
            if payload.get("type") == "ping":
                await manager.send_personal(websocket, {"type": "pong"})
            
            elif payload.get("type") == "subscribe_sos":
                # Victim subscribes to updates for their SOS
                sos_id = payload.get("sos_id")
                if sos_id:
                    await manager.subscribe_to_sos(websocket, sos_id)
                    await manager.send_personal(websocket, {
                        "type": "subscribed",
                        "sos_id": sos_id,
                        "message": f"Subscribed to updates for SOS #{sos_id}"
                    })
            
            elif payload.get("type") == "unsubscribe_sos":
                sos_id = payload.get("sos_id")
                if sos_id:
                    await manager.unsubscribe_from_sos(websocket, sos_id)
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        await manager.broadcast({
            "type": "dashboard_count",
            "data": {"count": manager.connection_count}
        })


@router.websocket("/ws/victim/{sos_id}")
async def victim_websocket_endpoint(websocket: WebSocket, sos_id: int):
    """
    Dedicated WebSocket endpoint for victims to track their rescue.
    Provides real-time updates on volunteer location and ETA.
    """
    await manager.connect(websocket)
    await manager.subscribe_to_sos(websocket, sos_id)
    
    await manager.send_personal(websocket, {
        "type": "connected",
        "data": {
            "message": f"Connected to SOS #{sos_id} tracking",
            "sos_id": sos_id,
        }
    })
    
    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data) if data else {}
            
            if payload.get("type") == "ping":
                await manager.send_personal(websocket, {"type": "pong"})
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        await manager.unsubscribe_from_sos(websocket, sos_id)
