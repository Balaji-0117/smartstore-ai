from datetime import date, datetime
from typing import Dict, List

from database import get_connection
from tools.forecasting_tools import evaluate_forecast, forecast_demand, get_product_sales
from tools.inventory_tools import (
    check_stock,
    get_all_products,
    get_average_daily_demand,
    get_incoming_stock,
    get_low_stock_products,
)
from tools.replenishment_tools import (
    get_all_replenishment_recommendations,
    get_replenishment_recommendation,
)


class ProductNotFoundError(LookupError):
    pass


class DomainValidationError(ValueError):
    pass


def normalize_product_id(product_id: str) -> str:
    cleaned = product_id.strip().upper()
    if not cleaned:
        raise DomainValidationError("Product ID cannot be empty.")
    return cleaned


def check_database_health() -> bool:
    conn = None
    try:
        conn = get_connection()
        conn.execute("SELECT 1").fetchone()
        return True
    except Exception:
        return False
    finally:
        if conn is not None:
            conn.close()


def get_pending_purchase_orders() -> List[dict]:
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT
                po.order_id,
                po.supplier_id,
                s.supplier_name,
                s.phone AS supplier_phone,
                po.product_id,
                p.name AS product_name,
                p.unit,
                po.quantity_ordered,
                po.quantity_received,
                (po.quantity_ordered - po.quantity_received) AS remaining_quantity,
                po.expected_delivery_date,
                po.status
            FROM purchase_orders po
            JOIN suppliers s ON po.supplier_id = s.supplier_id
            JOIN products p ON po.product_id = p.product_id
            WHERE po.status IN ('Pending', 'Partially Received')
            ORDER BY po.expected_delivery_date ASC, po.order_id ASC
            """
        )
        rows = cursor.fetchall()
    finally:
        conn.close()

    today_iso = date.today().isoformat()
    orders: List[dict] = []
    for row in rows:
        item = dict(row)
        expected = item.get("expected_delivery_date")
        item["is_overdue"] = bool(expected and expected < today_iso)
        orders.append(item)
    return orders


def _derive_stock_status(
    available_stock: int,
    is_low_stock: bool,
    replenishment_status: str,
) -> str:
    if available_stock <= 0:
        return "Out of Stock"
    if is_low_stock or replenishment_status == "REORDER REQUIRED":
        return "Low Stock"
    return "In Stock"


def _build_suggested_action(status: str, recommended_qty: int, unit: str, product_name: str) -> str:
    if status == "REORDER REQUIRED" and recommended_qty > 0:
        return (
            f"Recommended to order {recommended_qty} {unit}(s) of {product_name} "
            f"to restore target stock coverage (recommendation only)."
        )
    return f"Stock position for {product_name} is sufficient; no immediate order needed."


def get_all_products_with_stock() -> List[dict]:
    products = get_all_products()
    low_stock_list = get_low_stock_products()
    low_stock_map: Dict[str, dict] = {
        item["product_id"]: item for item in low_stock_list
    }
    replenishments = get_all_replenishment_recommendations()
    replenishment_map: Dict[str, dict] = {
        item["product_id"]: item for item in replenishments
    }

    combined: List[dict] = []
    for product in products:
        pid = product["product_id"]
        stock = check_stock(pid)
        incoming = get_incoming_stock(pid, within_days=30)
        avg_demand = get_average_daily_demand(pid, days=7)
        rep = replenishment_map.get(pid, {})
        is_low = pid in low_stock_map
        rep_status = rep.get("status", "STOCK SUFFICIENT")
        available = stock.get("available_stock", 0)

        combined.append(
            {
                "product_id": pid,
                "name": product["name"],
                "category": product["category"],
                "price": float(product["price"]),
                "unit": product["unit"],
                "on_hand": stock.get("on_hand", 0),
                "reserved": stock.get("reserved", 0),
                "available_stock": available,
                "incoming_stock": incoming.get("incoming_stock", 0),
                "overdue_stock": incoming.get("overdue_stock", 0),
                "stock_status": _derive_stock_status(available, is_low, rep_status),
                "is_low_stock": is_low,
                "replenishment_status": rep_status,
                "recommended_order_quantity": rep.get("recommended_order_quantity", 0),
                "average_daily_demand": avg_demand.get("average_daily_demand", 0.0),
                "forecast_daily_demand": rep.get("forecast_daily_demand", 0.0),
            }
        )

    return combined


def get_product_detail(product_id: str) -> dict:
    pid = normalize_product_id(product_id)
    stock = check_stock(pid)
    if "error" in stock:
        raise ProductNotFoundError(stock["error"])

    products = {item["product_id"]: item for item in get_all_products()}
    product = products[pid]
    incoming = get_incoming_stock(pid, within_days=30)
    avg_demand = get_average_daily_demand(pid, days=7)
    rep = get_replenishment_recommendation(pid)
    if "error" in rep:
        raise DomainValidationError(rep["error"])

    sales = get_product_sales(pid, days=14)
    low_stock_ids = {item["product_id"] for item in get_low_stock_products()}
    is_low = pid in low_stock_ids
    available = stock["available_stock"]

    return {
        "product_id": pid,
        "name": product["name"],
        "category": product["category"],
        "price": float(product["price"]),
        "unit": product["unit"],
        "on_hand": stock["on_hand"],
        "reserved": stock["reserved"],
        "available_stock": available,
        "incoming_stock": incoming["incoming_stock"],
        "overdue_stock": incoming["overdue_stock"],
        "stock_status": _derive_stock_status(available, is_low, rep["status"]),
        "is_low_stock": is_low,
        "replenishment_status": rep["status"],
        "recommended_order_quantity": rep["recommended_order_quantity"],
        "average_daily_demand": avg_demand["average_daily_demand"],
        "forecast_daily_demand": rep["forecast_daily_demand"],
        "reorder_point": rep["reorder_point"],
        "target_stock": rep["target_stock"],
        "safety_stock": rep["safety_stock"],
        "incoming_orders": incoming["orders"],
        "recent_sales": sales.get("history", []),
    }


def _enrich_low_stock_items(low_stock_list: List[dict], products_map: Dict[str, dict]) -> List[dict]:
    enriched: List[dict] = []
    for item in low_stock_list:
        pid = item["product_id"]
        product = products_map.get(pid, {})
        enriched.append(
            {
                **item,
                "category": product.get("category", "General"),
            }
        )
    return enriched


def get_dashboard_summary() -> dict:
    items = get_all_products_with_stock()
    products_map = {item["product_id"]: item for item in items}
    low_stock_items = _enrich_low_stock_items(get_low_stock_products(), products_map)
    pending_orders = get_pending_purchase_orders()

    total_7d_demand = 0.0
    for item in items:
        fc = forecast_demand(item["product_id"], method="wma", window=7, forecast_days=7)
        if "forecast" in fc:
            total_7d_demand += sum(point["predicted_quantity"] for point in fc["forecast"])

    categories = sorted({item["category"] for item in items})

    return {
        "store_date": date.today().isoformat(),
        "total_products": len(items),
        "total_on_hand": sum(item["on_hand"] for item in items),
        "total_reserved": sum(item["reserved"] for item in items),
        "total_available_stock": sum(item["available_stock"] for item in items),
        "low_stock_products_count": len(low_stock_items),
        "reorder_required_count": sum(
            1 for item in items if item["replenishment_status"] == "REORDER REQUIRED"
        ),
        "pending_purchase_orders_count": len(pending_orders),
        "pending_purchase_units": sum(po["remaining_quantity"] for po in pending_orders),
        "forecasted_demand_7d": round(total_7d_demand, 2),
        "categories": categories,
        "low_stock_products": low_stock_items,
        "pending_orders": pending_orders,
    }


def get_inventory_overview() -> dict:
    items = get_all_products_with_stock()
    products_map = {item["product_id"]: item for item in items}
    low_stock_items = _enrich_low_stock_items(get_low_stock_products(), products_map)

    return {
        "total_products": len(items),
        "total_on_hand": sum(item["on_hand"] for item in items),
        "total_reserved": sum(item["reserved"] for item in items),
        "total_available_stock": sum(item["available_stock"] for item in items),
        "total_incoming_stock": sum(item["incoming_stock"] for item in items),
        "total_overdue_stock": sum(item["overdue_stock"] for item in items),
        "low_stock_count": len(low_stock_items),
        "items": items,
        "low_stock_items": low_stock_items,
    }


def get_low_stock_report() -> List[dict]:
    products_map = {item["product_id"]: item for item in get_all_products()}
    return _enrich_low_stock_items(get_low_stock_products(), products_map)


def get_inventory_item(product_id: str) -> dict:
    pid = normalize_product_id(product_id)
    items = get_all_products_with_stock()
    for item in items:
        if item["product_id"] == pid:
            return item
    raise ProductNotFoundError(f"Product {pid} not found")


def get_replenishment_for_product(
    product_id: str,
    lead_time_days: int = 2,
    safety_stock_days: int = 1,
    coverage_days: int = 7,
    forecast_window: int = 7,
    method: str = "wma",
) -> dict:
    pid = normalize_product_id(product_id)
    if method.lower() not in {"sma", "wma"}:
        raise DomainValidationError("Method must be 'sma' or 'wma'")

    try:
        rep = get_replenishment_recommendation(
            product_id=pid,
            lead_time_days=lead_time_days,
            safety_stock_days=safety_stock_days,
            coverage_days=coverage_days,
            forecast_window=forecast_window,
            method=method.lower(),
        )
    except ValueError as exc:
        raise DomainValidationError(str(exc)) from exc

    if "error" in rep:
        if "not found" in rep["error"].lower():
            raise ProductNotFoundError(rep["error"])
        raise DomainValidationError(rep["error"])

    products = {item["product_id"]: item for item in get_all_products()}
    incoming = get_incoming_stock(pid, within_days=max(30, lead_time_days))

    return {
        **rep,
        "category": products.get(pid, {}).get("category", "General"),
        "overdue_stock": incoming.get("overdue_stock", 0),
        "incoming_orders": incoming.get("orders", []),
        "suggested_action": _build_suggested_action(
            rep["status"],
            rep["recommended_order_quantity"],
            rep["unit"],
            rep["product_name"],
        ),
    }


def get_forecast_for_product(
    product_id: str,
    method: str = "wma",
    window: int = 7,
    forecast_days: int = 7,
    history_days: int = 30,
) -> dict:
    pid = normalize_product_id(product_id)
    method_clean = method.strip().lower()
    if method_clean not in {"sma", "wma"}:
        raise DomainValidationError("Method must be 'sma' or 'wma'")
    if window <= 0 or forecast_days <= 0 or history_days <= 0:
        raise DomainValidationError("Window, forecast_days, and history_days must be positive.")
    if history_days < window:
        raise DomainValidationError("history_days must be greater than or equal to window.")

    sales = get_product_sales(pid, days=history_days)
    if "error" in sales:
        if "not found" in sales["error"].lower():
            raise ProductNotFoundError(sales["error"])
        raise DomainValidationError(sales["error"])

    forecast = forecast_demand(
        product_id=pid,
        method=method_clean,
        window=window,
        forecast_days=forecast_days,
    )
    if "error" in forecast:
        raise DomainValidationError(forecast["error"])

    sma_fc = forecast_demand(pid, method="sma", window=window, forecast_days=forecast_days)
    wma_fc = forecast_demand(pid, method="wma", window=window, forecast_days=forecast_days)

    products = {item["product_id"]: item for item in get_all_products()}
    product = products[pid]
    history_points = sales["history"]
    forecast_points = forecast["forecast"]

    total_hist = sum(point["quantity"] for point in history_points)
    avg_hist = round(total_hist / len(history_points), 2) if history_points else 0.0
    daily_pred = forecast_points[0]["predicted_quantity"] if forecast_points else 0.0
    total_pred = round(sum(point["predicted_quantity"] for point in forecast_points), 2)

    sma_daily = sma_fc["forecast"][0]["predicted_quantity"] if "forecast" in sma_fc else 0.0
    wma_daily = wma_fc["forecast"][0]["predicted_quantity"] if "forecast" in wma_fc else 0.0

    return {
        "product_id": pid,
        "product_name": forecast["product_name"],
        "category": product["category"],
        "unit": product["unit"],
        "method": forecast["method"],
        "based_on_days": forecast["based_on_days"],
        "forecast_days": forecast_days,
        "history_days": history_days,
        "daily_predicted_demand": daily_pred,
        "total_predicted_demand": total_pred,
        "total_historical_sales": total_hist,
        "average_historical_daily_sales": avg_hist,
        "history": history_points,
        "forecast": forecast_points,
        "comparison": {
            "sma_daily": sma_daily,
            "wma_daily": wma_daily,
            "sma_total": round(sma_daily * forecast_days, 2),
            "wma_total": round(wma_daily * forecast_days, 2),
        },
        "note": (
            "Forecast values are statistical estimates computed from recorded daily sales "
            "using the backend moving-average engine and are not guaranteed future sales."
        ),
    }


def evaluate_forecast_series(actual: List[float], predicted: List[float]) -> dict:
    try:
        return evaluate_forecast(actual, predicted)
    except ValueError as exc:
        raise DomainValidationError(str(exc)) from exc


def get_reports_overview() -> dict:
    items = get_all_products_with_stock()
    products_map = {item["product_id"]: item for item in items}

    cat_totals: Dict[str, dict] = {}
    total_value = 0.0
    for item in items:
        cat = item["category"]
        item_value = round(item["on_hand"] * item["price"], 2)
        total_value += item_value
        if cat not in cat_totals:
            cat_totals[cat] = {
                "category": cat,
                "product_count": 0,
                "total_on_hand": 0,
                "total_available": 0,
                "inventory_value": 0.0,
            }
        cat_totals[cat]["product_count"] += 1
        cat_totals[cat]["total_on_hand"] += item["on_hand"]
        cat_totals[cat]["total_available"] += item["available_stock"]
        cat_totals[cat]["inventory_value"] = round(
            cat_totals[cat]["inventory_value"] + item_value, 2
        )

    replenishment_summary = [
        get_replenishment_for_product(item["product_id"]) for item in items
    ]
    pending_orders = get_pending_purchase_orders()

    forecast_totals_7d = []
    for item in items:
        fc = forecast_demand(item["product_id"], method="wma", window=7, forecast_days=7)
        pts = fc.get("forecast", [])
        total_7d = round(sum(p["predicted_quantity"] for p in pts), 2)
        daily_val = pts[0]["predicted_quantity"] if pts else 0.0
        forecast_totals_7d.append(
            {
                "product_id": item["product_id"],
                "product_name": item["name"],
                "category": products_map[item["product_id"]]["category"],
                "unit": item["unit"],
                "daily_forecast_wma": daily_val,
                "total_7d_forecast": total_7d,
            }
        )

    upcoming_modules = [
        {
            "module": "Procurement & Supplier Analytics",
            "status": "Coming Soon",
            "reason": "Phase 3 backend Procurement Agent and supplier-cost analytics are not implemented yet.",
        },
        {
            "module": "Business Revenue & Margin Reports",
            "status": "Coming Soon",
            "reason": "Phase 3 Business Analytics Agent and cost-of-goods schema extensions are pending.",
        },
        {
            "module": "Customer Basket Insights",
            "status": "Coming Soon",
            "reason": "Phase 3 Customer Insights Agent requires basket/transaction-level tables.",
        },
    ]

    return {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "total_inventory_value": round(total_value, 2),
        "category_breakdown": sorted(cat_totals.values(), key=lambda x: x["category"]),
        "replenishment_summary": replenishment_summary,
        "pending_orders": pending_orders,
        "forecast_totals_7d": forecast_totals_7d,
        "upcoming_modules": upcoming_modules,
    }
