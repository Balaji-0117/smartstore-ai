import asyncio
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query

from api.schemas.common import ProductDetailResponse, ProductInventoryRecord
from api.services.store_service import (
    DomainValidationError,
    ProductNotFoundError,
    get_all_products_with_stock,
    get_product_detail,
)

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=List[ProductInventoryRecord])
async def list_products(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
):
    items = await asyncio.to_thread(get_all_products_with_stock)

    if search:
        term = search.strip().lower()
        items = [
            item
            for item in items
            if term in item["name"].lower()
            or term in item["product_id"].lower()
            or term in item["category"].lower()
        ]

    if category and category.lower() != "all":
        items = [item for item in items if item["category"].lower() == category.lower()]

    if status and status.lower() != "all":
        normalized = status.strip().lower()
        if normalized == "low":
            items = [item for item in items if item["stock_status"] == "Low Stock"]
        elif normalized == "in_stock":
            items = [item for item in items if item["stock_status"] == "In Stock"]
        else:
            items = [item for item in items if item["stock_status"].lower() == normalized]

    return items


@router.get("/{product_id}", response_model=ProductDetailResponse)
async def product_detail(product_id: str):
    try:
        return await asyncio.to_thread(get_product_detail, product_id)
    except ProductNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except DomainValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
