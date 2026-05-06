import logging
from contextlib import asynccontextmanager
from typing import List

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from chatbot.chain_builder import build_chatbot_chain
from config import NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD
from llm_client import make_llm

logger = logging.getLogger(__name__)

_app_state: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Khoi tao GPT LLM va chatbot chain...")
    llm = make_llm()
    neo4j_config = {"uri": NEO4J_URI, "user": NEO4J_USER, "password": NEO4J_PASSWORD}
    _app_state["chain"] = build_chatbot_chain(llm, neo4j_config)
    logger.info("API san sang.")
    yield
    logger.info("API dung lai.")


app = FastAPI(title="Graph RAG - Vietnamese Legal QA", lifespan=lifespan)


class Message(BaseModel):
    role: str    # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[Message] = []


class ChatResponse(BaseModel):
    answer: str


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=422, detail="Message khong duoc de trong.")

    try:
        result = _app_state["chain"].invoke({
            "question": req.message,
            "history": [{"role": m.role, "content": m.content} for m in req.history],
        })
    except Exception as exc:
        logger.error("Chain loi: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Loi xu ly noi bo.")

    return ChatResponse(answer=result["result"])
