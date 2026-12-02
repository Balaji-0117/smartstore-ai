import asyncio
from fastapi import APIRouter

from api.schemas.common import (
    DashboardSummaryResponse,
    HealthResponse,
    ReportsOverviewResponse,
)
from api.services.agent_service import get_llm_status
from api.services.store_service import (
    check_database_health,
    get_dashboard_summary,
    get_reports_overview,
)

router = APIRouter(tags=["Dashboard & Reports"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    db_ok = await asyncio.to_thread(check_database_health)
    llm_ok, llm_model = await asyncio.to_thread(get_llm_status)
    return {
        "status": "ok" if db_ok else "degraded",
        "database_connected": db_ok,
        "llm_configured": llm_ok,
        "llm_model": llm_model,
    }


@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
async def dashboard_summary():
    return await asyncio.to_thread(get_dashboard_summary)


@router.get("/reports/overview", response_model=ReportsOverviewResponse)
async def reports_overview():
    return await asyncio.to_thread(get_reports_overview)
