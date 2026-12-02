from typing import Any, List, Literal, Optional
from pydantic import BaseModel, Field


class AgentChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


class ToolExecutionRecord(BaseModel):
    tool_name: str
    data: Any


class AgentChatResponse(BaseModel):
    agent_id: str
    agent_name: str
    question: str
    answer: str
    tool_calls: List[ToolExecutionRecord] = Field(default_factory=list)
    referenced_product_ids: List[str] = Field(default_factory=list)


class AgentDefinitionStatus(BaseModel):
    id: str
    name: str
    status: Literal["available", "coming_soon"]
    description: str
    responsibilities: List[str]
    endpoint: Optional[str] = None
    route: Optional[str] = None
