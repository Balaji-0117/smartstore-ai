import asyncio
from typing import List
from fastapi import APIRouter, HTTPException, Query

from api.schemas.common import (
    InventoryOverviewResponse,
    LowStockProductItem,
    ProductInventoryRecord,
    ReplenishmentResponse,
)
from api.services.store_service import (
    DomainValidationError,
    ProductNotFoundError,
    get_inventory_item,
    get_inventory_overview,
    get_low_stock_report,
    get_replenishment_for_product,
)

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=InventoryOverviewResponse)
async def inventory_overview():
    return await asyncio.to_thread(get_inventory_overview)


@router.get("/low-stock", response_model=List[LowStockProductItem])
async def low_stock_products():
    return await asyncio.to_thread(get_low_stock_report)


@router.get("/{product_id}", response_model=ProductInventoryRecord)
async def inventory_by_product(product_id: str):
    try:
        return await asyncio.to_thread(get_inventory_item, product_id)
    except ProductNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except DomainValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/{product_id}/replenishment", response_model=ReplenishmentResponse)
async def product_replenishment(
    product_id: str,
    lead_time_days: int = Query(default=2, ge=1, le=30),
    safety_stock_days: int = Query(default=1, ge=0, le=30),
    coverage_days: int = Query(default=7, ge=1, le=60),
    forecast_window: int = Query(default=7, ge=1, le=30),
    method: str = Query(default="wma"),
):
    try:
        return await asyncio.to_thread(
            get_replenishment_for_product,
            product_id,
            lead_time_days,
            safety_stock_days,
            coverage_days,
            forecast_window,
            method,
        )
    except ProductNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except DomainValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
