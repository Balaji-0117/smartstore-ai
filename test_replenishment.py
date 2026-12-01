
from tools.replenishment_tools import (
    get_replenishment_recommendation,
    get_all_replenishment_recommendations
)


# Test 1: Single product recommendation
print("\n--- MILK REPLENISHMENT REPORT ---")

result = get_replenishment_recommendation(
    product_id="P001",
    lead_time_days=2,
    safety_stock_days=1,
    coverage_days=7,
    forecast_window=7,
    method="wma"
)

for key, value in result.items():
    print(f"{key}: {value}")


# Test 2: All products
print("\n--- ALL PRODUCTS REPLENISHMENT REPORT ---")

all_results = get_all_replenishment_recommendations()

for item in all_results:
    print(
        item["product_name"],
        "| Status:", item["status"],
        "| Order Quantity:", item["recommended_order_quantity"],
        item.get("unit", "")
    )
