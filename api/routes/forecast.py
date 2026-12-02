import asyncio
from fastapi import APIRouter, HTTPException, Query

from api.schemas.forecast import (
    ForecastEvaluateRequest,
    ForecastEvaluateResponse,
    ForecastRequest,
    ForecastResponse,
)
from api.services.store_service import (
    DomainValidationError,
    ProductNotFoundError,
    evaluate_forecast_series,
    get_forecast_for_product,
)

router = APIRouter(prefix="/forecast", tags=["Demand Forecasting"])


@router.post("/evaluate", response_model=ForecastEvaluateResponse)
async def evaluate_forecast_endpoint(payload: ForecastEvaluateRequest):
    try:
        return await asyncio.to_thread(
            evaluate_forecast_series, payload.actual, payload.predicted
        )
    except DomainValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/{product_id}", response_model=ForecastResponse)
async def get_product_forecast(
    product_id: str,
    method: str = Query(default="wma"),
    window: int = Query(default=7, ge=1, le=60),
    forecast_days: int = Query(default=7, ge=1, le=30),
    history_days: int = Query(default=30, ge=7, le=90),
):
    try:
        return await asyncio.to_thread(
            get_forecast_for_product,
            product_id,
            method,
            window,
            forecast_days,
            history_days,
        )
    except ProductNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except DomainValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/{product_id}", response_model=ForecastResponse)
async def generate_product_forecast(product_id: str, payload: ForecastRequest):
    try:
        return await asyncio.to_thread(
            get_forecast_for_product,
            product_id,
            payload.method,
            payload.window,
            payload.forecast_days,
            payload.history_days,
        )
    except ProductNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except DomainValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
