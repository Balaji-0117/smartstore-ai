export interface HealthResponse {
  status: string;
  database_connected: boolean;
  llm_configured: boolean;
  llm_model: string | null;
}

export interface PurchaseOrderItem {
  order_id: string;
  supplier_id: string;
  supplier_name: string;
  supplier_phone: string | null;
  product_id: string;
  product_name: string;
  unit: string;
  quantity_ordered: number;
  quantity_received: number;
  remaining_quantity: number;
  expected_delivery_date: string | null;
  status: string;
  is_overdue: boolean;
}

export interface IncomingOrderSummary {
  order_id: string;
  remaining_quantity: number;
  expected_delivery_date: string;
  status: string;
}

export interface ProductInventoryRecord {
  product_id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  on_hand: number;
  reserved: number;
  available_stock: number;
  incoming_stock: number;
  overdue_stock: number;
  stock_status: "In Stock" | "Low Stock" | "Out of Stock" | string;
  is_low_stock: boolean;
  replenishment_status: string;
  recommended_order_quantity: number;
  average_daily_demand: number;
  forecast_daily_demand: number;
}

export interface SalesPoint {
  date: string;
  quantity: number;
}

export interface ProductDetailResponse extends ProductInventoryRecord {
  reorder_point: number;
  target_stock: number;
  safety_stock: number;
  incoming_orders: IncomingOrderSummary[];
  recent_sales: SalesPoint[];
}

export interface LowStockProductItem {
  product_id: string;
  name: string;
  category: string;
  unit: string;
  available_stock: number;
  incoming_stock: number;
  average_daily_demand: number;
  reorder_point: number;
  inventory_position: number;
  recommended_order_quantity: number;
}

export interface ReplenishmentResponse {
  product_id: string;
  product_name: string;
  category: string;
  forecast_method: string;
  forecast_daily_demand: number;
  available_stock: number;
  incoming_stock: number;
  overdue_stock: number;
  inventory_position: number;
  safety_stock: number;
  reorder_point: number;
  target_stock: number;
  recommended_order_quantity: number;
  status: string;
  unit: string;
  suggested_action: string;
  incoming_orders: IncomingOrderSummary[];
}

export interface DashboardSummaryResponse {
  store_date: string;
  total_products: number;
  total_on_hand: number;
  total_reserved: number;
  total_available_stock: number;
  low_stock_products_count: number;
  reorder_required_count: number;
  pending_purchase_orders_count: number;
  pending_purchase_units: number;
  forecasted_demand_7d: number;
  categories: string[];
  low_stock_products: LowStockProductItem[];
  pending_orders: PurchaseOrderItem[];
}

export interface InventoryOverviewResponse {
  total_products: number;
  total_on_hand: number;
  total_reserved: number;
  total_available_stock: number;
  total_incoming_stock: number;
  total_overdue_stock: number;
  low_stock_count: number;
  items: ProductInventoryRecord[];
  low_stock_items: LowStockProductItem[];
}

export interface ForecastPoint {
  date: string;
  predicted_quantity: number;
}

export interface MethodComparison {
  sma_daily: number;
  wma_daily: number;
  sma_total: number;
  wma_total: number;
}

export interface ForecastResponse {
  product_id: string;
  product_name: string;
  category: string;
  unit: string;
  method: "SMA" | "WMA" | string;
  based_on_days: number;
  forecast_days: number;
  history_days: number;
  daily_predicted_demand: number;
  total_predicted_demand: number;
  total_historical_sales: number;
  average_historical_daily_sales: number;
  history: SalesPoint[];
  forecast: ForecastPoint[];
  comparison: MethodComparison | null;
  note: string;
}

export interface ForecastRequestPayload {
  method: "sma" | "wma";
  window: number;
  forecast_days: number;
  history_days: number;
}

export interface ToolExecutionRecord {
  tool_name: string;
  data: unknown;
}

export interface AgentChatResponse {
  agent_id: string;
  agent_name: string;
  question: string;
  answer: string;
  tool_calls: ToolExecutionRecord[];
  referenced_product_ids: string[];
}

export interface AgentStatusApiItem {
  id: string;
  name: string;
  status: "available" | "coming_soon";
  description: string;
  responsibilities: string[];
  endpoint: string | null;
  route: string | null;
}

export interface CategoryValuationItem {
  category: string;
  product_count: number;
  total_on_hand: number;
  total_available: number;
  inventory_value: number;
}

export interface ReportsOverviewResponse {
  generated_at: string;
  total_inventory_value: number;
  category_breakdown: CategoryValuationItem[];
  replenishment_summary: ReplenishmentResponse[];
  pending_orders: PurchaseOrderItem[];
  forecast_totals_7d: Array<{
    product_id: string;
    product_name: string;
    category: string;
    unit: string;
    daily_forecast_wma: number;
    total_7d_forecast: number;
  }>;
  upcoming_modules: Array<{
    module: string;
    status: string;
    reason: string;
  }>;
}
