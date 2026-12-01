import math

from tools.inventory_tools import (
    check_stock,
    get_incoming_stock,
    calculate_reorder_point
)

from tools.forecasting_tools import forecast_demand

def get_replenishment_recommendation(
    product_id,
    lead_time_days=2,
    safety_stock_days=1,
    coverage_days=7,
    forecast_window=7,
    method="wma"
):
    """
    Calculate a replenishment recommendation using forecasted demand.
    """

    # 1. Get product stock details
    stock = check_stock(product_id)

    if "error" in stock:
        return stock

    # 2. Forecast daily demand
    forecast = forecast_demand(
        product_id=product_id,
        method=method,
        window=forecast_window,
        forecast_days=1
    )

    if "error" in forecast:
        return forecast

    daily_demand = forecast["forecast"][0]["predicted_quantity"]

    # 3. Get incoming orders expected within supplier lead time
    incoming = get_incoming_stock(
        product_id,
        within_days=lead_time_days
    )

    incoming_quantity = incoming["incoming_stock"]

    # 4. Calculate safety stock and reorder point
    safety_stock = daily_demand * safety_stock_days

    reorder_point = calculate_reorder_point(
        daily_demand,
        lead_time_days,
        safety_stock
    )

    # 5. Calculate inventory position
    inventory_position = (
        stock["on_hand"]
        - stock["reserved"]
        + incoming_quantity
    )

    # 6. Calculate target stock and reorder quantity
    target_stock = (
        daily_demand * coverage_days
        + safety_stock
    )

    # 7. Determine stock status and order quantity
    if inventory_position <= reorder_point:
        status = "REORDER REQUIRED"

        recommended_quantity = max(
            0,
            math.ceil(target_stock - inventory_position)
        )
    else:
        status = "STOCK SUFFICIENT"
        recommended_quantity = 0


    return {
        "product_id": product_id,
        "product_name": stock["name"],
        "forecast_method": method.upper(),
        "forecast_daily_demand": daily_demand,
        "available_stock": stock["available_stock"],
        "incoming_stock": incoming_quantity,
        "inventory_position": inventory_position,
        "safety_stock": round(safety_stock, 2),
        "reorder_point": reorder_point,
        "target_stock": round(target_stock, 2),
        "recommended_order_quantity": recommended_quantity,
        "status": status,
        "unit":stock["unit"],
    }


def get_all_replenishment_recommendations(
    lead_time_days=2,
    safety_stock_days=1,
    coverage_days=7,
    forecast_window=7,
    method="wma"
):
    """
    Generate replenishment recommendations for every product.
    """

    from tools.inventory_tools import get_all_products

    products = get_all_products()
    recommendations = []

    for product in products:
        result = get_replenishment_recommendation(
            product_id=product["product_id"],
            lead_time_days=lead_time_days,
            safety_stock_days=safety_stock_days,
            coverage_days=coverage_days,
            forecast_window=forecast_window,
            method=method
        )

        if "error" not in result:
            recommendations.append(result)

    return recommendations
