
from tools.inventory_tools import (
    get_all_products,
    check_stock,
    get_incoming_stock,
    get_average_daily_demand,
    calculate_reorder_point,
    calculate_order_quantity,
    get_low_stock_products
)


print("\n========== 1. ALL PRODUCTS ==========")

products = get_all_products()

for product in products:
    print(product["product_id"], product["name"])


print("\n========== 2. CHECK STOCK ==========")

print(check_stock("P001"))


print("\n========== 3. INCOMING STOCK ==========")

print(get_incoming_stock("P001", 7))


print("\n========== 4. AVERAGE DAILY DEMAND ==========")

print(get_average_daily_demand("P001", 7))


print("\n========== 5. REORDER POINT ==========")

rop = calculate_reorder_point(
    average_daily_demand=35,
    lead_time_days=2,
    safety_stock=20
)

print("Reorder Point:", rop)


print("\n========== 6. ORDER QUANTITY ==========")

order = calculate_order_quantity(
    target_stock=265,
    on_hand=100,
    reserved=10,
    incoming_stock=200
)

print(order)


print("\n========== 7. LOW STOCK PRODUCTS ==========")

low_stock = get_low_stock_products()

for product in low_stock:

    print(
        product["name"],
        "| Available:", product["available_stock"],
        "| Reorder Point:", product["reorder_point"],
        "| Recommended Order:",
        product["recommended_order_quantity"]
    )
