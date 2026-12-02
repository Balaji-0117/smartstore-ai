import asyncio
from typing import List
from fastapi import APIRouter, HTTPException

from api.schemas.agents import (
    AgentChatRequest,
    AgentChatResponse,
    AgentDefinitionStatus,
)
from api.services.agent_service import (
    AgentExecutionError,
    AgentUnavailableError,
    get_agents_catalog,
    invoke_forecasting_agent_sync,
    invoke_inventory_agent_sync,
)

router = APIRouter(prefix="/agents", tags=["AI Agents"])


@router.get("/status", response_model=List[AgentDefinitionStatus])
async def agents_status():
    return get_agents_catalog()


async def _handle_agent_chat(handler, question: str) -> dict:
    cleaned = question.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    try:
        return await asyncio.to_thread(handler, cleaned)
    except AgentUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except AgentExecutionError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/inventory/chat", response_model=AgentChatResponse)
async def inventory_agent_chat(payload: AgentChatRequest):
    return await _handle_agent_chat(invoke_inventory_agent_sync, payload.question)


@router.post("/forecasting/chat", response_model=AgentChatResponse)
async def forecasting_agent_chat(payload: AgentChatRequest):
    return await _handle_agent_chat(invoke_forecasting_agent_sync, payload.question)
