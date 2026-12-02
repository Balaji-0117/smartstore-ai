import json
import os
from typing import Any, List, Tuple

from dotenv import load_dotenv


class AgentUnavailableError(RuntimeError):
    pass


class AgentExecutionError(RuntimeError):
    pass


AGENT_REGISTRY = [
    {
        "id": "inventory",
        "name": "Inventory Management",
        "status": "available",
        "description": (
            "Monitors stock levels, highlights low-stock items, inspects incoming "
            "deliveries, and computes forecast-backed replenishment recommendations."
        ),
        "responsibilities": [
            "Check inventory",
            "Identify low stock",
            "Check incoming stock",
            "Recommend replenishment",
        ],
        "endpoint": "/api/agents/inventory/chat",
        "route": "/inventory",
    },
    {
        "id": "forecasting",
        "name": "Demand Forecasting",
        "status": "available",
        "description": (
            "Analyzes historical daily sales from SQLite and generates SMA or WMA "
            "demand projections across custom horizons."
        ),
        "responsibilities": [
            "Analyze historical sales",
            "Predict future demand",
            "Compare forecasting methods",
            "Generate demand reports",
        ],
        "endpoint": "/api/agents/forecasting/chat",
        "route": "/forecasting",
    },
    {
        "id": "procurement",
        "name": "Procurement & Supplier",
        "status": "coming_soon",
        "description": (
            "Evaluates supplier reliability, drafts purchase order recommendations, "
            "and tracks inbound delivery performance."
        ),
        "responsibilities": [
            "Analyze suppliers",
            "Recommend suppliers",
            "Generate purchase recommendations",
            "Track purchase orders",
        ],
        "endpoint": None,
        "route": None,
    },
    {
        "id": "analytics",
        "name": "Business Analytics",
        "status": "coming_soon",
        "description": (
            "Produces store revenue summaries, top-selling product rankings, "
            "slow-mover alerts, and executive KPI digests."
        ),
        "responsibilities": [
            "Revenue analysis",
            "Product performance",
            "Sales trends",
            "Business reports",
        ],
        "endpoint": None,
        "route": None,
    },
    {
        "id": "customer_insights",
        "name": "Customer Insights",
        "status": "coming_soon",
        "description": (
            "Uncovers basket affinities, repeat purchasing behavior, and category "
            "trends across customer transactions."
        ),
        "responsibilities": [
            "Understand buying patterns",
            "Analyze customer preferences",
            "Identify frequently purchased products",
            "Generate customer insights",
        ],
        "endpoint": None,
        "route": None,
    },
]


def get_llm_status() -> Tuple[bool, str | None]:
    load_dotenv()
    has_key = bool(os.getenv("GROQ_API_KEY"))
    model_name = "openai/gpt-oss-20b"
    if has_key:
        try:
            from config.llm_config import llm

            model_name = getattr(llm, "model_name", None) or getattr(llm, "model", model_name)
        except Exception:
            has_key = False
    return has_key, model_name if has_key else None


def get_agents_catalog() -> List[dict]:
    return AGENT_REGISTRY


def _extract_text_content(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: List[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and "text" in block:
                parts.append(str(block["text"]))
        return "\n".join(parts).strip()
    return str(content)


def _extract_product_ids(payload: Any, tool_name: str) -> List[str]:
    if tool_name in {"list_products", "list_products_for_forecasting"}:
        return []
    found: List[str] = []

    def walk(node: Any) -> None:
        if isinstance(node, dict):
            pid = node.get("product_id")
            if isinstance(pid, str) and pid not in found:
                # Only include products requiring attention for broad summary tools
                if tool_name in {"recommend_all_replenishments", "predict_all_product_demand"}:
                    if node.get("status") == "REORDER REQUIRED":
                        found.append(pid)
                else:
                    found.append(pid)
            for value in node.values():
                if isinstance(value, (dict, list)):
                    walk(value)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(payload)
    return found


def _parse_agent_response(raw_response: dict) -> Tuple[str, List[dict], List[str]]:
    messages = raw_response.get("messages", [])
    answer = _extract_text_content(messages[-1].content) if messages else ""
    tool_calls: List[dict] = []
    referenced_ids: List[str] = []

    for msg in messages:
        if getattr(msg, "type", None) == "tool":
            tool_name = getattr(msg, "name", "unknown_tool") or "unknown_tool"
            raw_content = _extract_text_content(getattr(msg, "content", ""))
            parsed: Any = raw_content
            try:
                parsed = json.loads(raw_content)
            except Exception:
                pass
            tool_calls.append({"tool_name": tool_name, "data": parsed})
            for pid in _extract_product_ids(parsed, tool_name):
                if pid not in referenced_ids:
                    referenced_ids.append(pid)

    return answer, tool_calls, referenced_ids


def _run_agent_sync(
    agent_id: str,
    agent_name: str,
    module_path: str,
    attr_name: str,
    question: str,
) -> dict:
    try:
        module = __import__(module_path, fromlist=[attr_name])
        agent = getattr(module, attr_name)
    except ValueError as exc:
        raise AgentUnavailableError(str(exc)) from exc
    except Exception as exc:
        raise AgentUnavailableError(f"{agent_name} failed to load: {exc}") from exc

    try:
        response = agent.invoke({"messages": [{"role": "user", "content": question}]})
    except Exception as exc:
        raise AgentExecutionError(f"{agent_name} execution failed: {exc}") from exc

    answer, tool_calls, referenced_ids = _parse_agent_response(response)
    return {
        "agent_id": agent_id,
        "agent_name": agent_name,
        "question": question,
        "answer": answer,
        "tool_calls": tool_calls,
        "referenced_product_ids": referenced_ids,
    }


def invoke_inventory_agent_sync(question: str) -> dict:
    return _run_agent_sync(
        agent_id="inventory",
        agent_name="Inventory Management Agent",
        module_path="agents.inventory_agent",
        attr_name="inventory_agent",
        question=question,
    )


def invoke_forecasting_agent_sync(question: str) -> dict:
    return _run_agent_sync(
        agent_id="forecasting",
        agent_name="Demand Forecasting Agent",
        module_path="agents.forecasting_agent",
        attr_name="forecasting_agent",
        question=question,
    )
