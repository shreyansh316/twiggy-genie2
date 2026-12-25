import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from agent import converse
from auth import current_user
from db import SessionLocal
from models import User, Conversation

router = APIRouter(prefix="/api")


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = None


@router.post("/chat")
async def chat(body: ChatIn, user: User = Depends(current_user)):
    uid = user.id
    if not body.message.strip():
        raise HTTPException(422, "Type a message first.")

    async def stream():
        async for ev in converse(uid, body.conversation_id, body.message.strip()):
            yield f"event: {ev['type']}\ndata: {json.dumps(ev, ensure_ascii=False)}\n\n"
        yield "event: done\ndata: {}\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/chat/{conversation_id}")
def history(conversation_id: str, user: User = Depends(current_user)):
    with SessionLocal() as db:
        conv = db.get(Conversation, conversation_id)
        if not conv or conv.user_id != user.id:
            raise HTTPException(404, "Conversation not found")
        shown = [{"role": m["role"], "content": m.get("content")} for m in conv.messages
                 if m["role"] in ("user", "assistant") and m.get("content")]
        return {"id": conv.id, "messages": shown}
