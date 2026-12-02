from typing import List, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    database_connected: bool
    llm_configured: bool
    llm_model: Optional[str] = None


class PurchaseOrderItem(BaseModel):
    order_id: str
    supplier_id: str
    supplier_name: str
    supplier_phone: Optional[str] = None
    product_id: str
    product_name: str
    unit: str
    quantity_ordered: int
    quantity_received: int
    remaining_quantity: int
    expected_delivery_date: Optional[str] = None
    status: str
    is_overdue: bool


class IncomingOrderSummary(BaseModel):
    order_id: str
    remaining_quantity: int
    expected_delivery_date: str
    status: str


class ProductInventoryRecord(BaseModel):
    product_id: str
    name: str
    category: str
    price: float
    unit: str
    on_hand: int
    reserved: int
    available_stock: int
    incoming_stock: int
    overdue_stock: int
    stock_status: str
    is_low_stock: bool
    replenishment_status: str
    recommended_order_quantity: int
    average_daily_demand: float
    forecast_daily_demand: float


class ProductDetailResponse(ProductInventoryRecord):
    reorder_point: float
    target_stock: float
    safety_stock: float
    incoming_orders: List[IncomingOrderSummary] = Field(default_factory=list)
    recent_sales: List[dict] = Field(default_factory=list)


class LowStockProductItem(BaseModel):
    product_id: str
    name: str
    category: str
    unit: str
    available_stock: int
    incoming_stock: int
    average_daily_demand: float
    reorder_point: float
    inventory_position: int
    recommended_order_quantity: int


class ReplenishmentResponse(BaseModel):
    product_id: str
    product_name: str
    category: str
    forecast_method: str
    forecast_daily_demand: float
    available_stock: int
    incoming_stock: int
    overdue_stock: int
    inventory_position: int
    safety_stock: float
    reorder_point: float
    target_stock: float
    recommended_order_quantity: int
    status: str
    unit: str
    suggested_action: str
    incoming_orders: List[IncomingOrderSummary] = Field(default_factory=list)


class DashboardSummaryResponse(BaseModel):
    store_date: str
    total_products: int
    total_on_hand: int
    total_reserved: int
    total_available_stock: int
    low_stock_products_count: int
    reorder_required_count: int
    pending_purchase_orders_count: int
    pending_purchase_units: int
    forecasted_demand_7d: float
    categories: List[str]
    low_stock_products: List[LowStockProductItem]
    pending_orders: List[PurchaseOrderItem]


class InventoryOverviewResponse(BaseModel):
    total_products: int
    total_on_hand: int
    total_reserved: int
    total_available_stock: int
    total_incoming_stock: int
    total_overdue_stock: int
    low_stock_count: int
    items: List[ProductInventoryRecord]
    low_stock_items: List[LowStockProductItem]


class CategoryValuationItem(BaseModel):
    category: str
    product_count: int
    total_on_hand: int
    total_available: int
    inventory_value: float


class ReportsOverviewResponse(BaseModel):
    generated_at: str
    total_inventory_value: float
    category_breakdown: List[CategoryValuationItem]
    replenishment_summary: List[ReplenishmentResponse]
    pending_orders: List[PurchaseOrderItem]
    forecast_totals_7d: List[dict]
    upcoming_modules: List[dict]
