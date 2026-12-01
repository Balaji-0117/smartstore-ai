import math
from database import get_connection
from datetime import date, timedelta

def get_all_products():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    SELECT *
    FROM products
    ORDER BY product_id
""")

    products = cursor.fetchall()
    conn.close()

    return [
        dict(product)
        for product in products
    ]


def check_stock(product_id):

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""

        SELECT
            p.product_id,
            p.name,
            p.category,
            p.unit,
            i.on_hand,
            i.reserved,
            (i.on_hand - i.reserved) AS available_stock

        FROM products p

        JOIN inventory i
        ON p.product_id = i.product_id

        WHERE p.product_id = ?

    """, (product_id,))

    result = cursor.fetchone()

    conn.close()

    if result is None:
        return {
            "error": f"Product {product_id} not found"
        }

    return dict(result)

def get_incoming_stock(product_id, within_days=7):
    conn = get_connection()
    cursor = conn.cursor()

    today = date.today()
    end_date = today + timedelta(days=within_days)

    cursor.execute("""

        SELECT
            order_id,
            quantity_ordered,
            quantity_received,
            expected_delivery_date,
            status

        FROM purchase_orders

        WHERE product_id = ?

        AND status IN ('Pending', 'Partially Received')

        AND expected_delivery_date IS NOT NULL

        AND expected_delivery_date <= ?

    """, (product_id, end_date.isoformat()))

    orders = cursor.fetchall()
    conn.close()

    incoming_quantity = 0
    overdue_quantity = 0
    order_details = []

    for order in orders:

        remaining = (
            order["quantity_ordered"]
            - order["quantity_received"]
        )

        delivery_date = date.fromisoformat(
            order["expected_delivery_date"]
        )

        if delivery_date < today:
            overdue_quantity += remaining
        else:
            incoming_quantity += remaining

        order_details.append({
            "order_id": order["order_id"],
            "remaining_quantity": remaining,
            "expected_delivery_date": delivery_date.isoformat(),
            "status": order["status"]
        })

    return {
        "product_id": product_id,
        "incoming_stock": incoming_quantity,
        "overdue_stock": overdue_quantity,
        "orders": order_details
    }

def get_average_daily_demand(product_id, days=7):

    if days <= 0:
        return {"error": "Days must be positive"}

    conn = get_connection()
    cursor = conn.cursor()

    start_date = (
        date.today() - timedelta(days=days - 1)
    ).isoformat()

    cursor.execute("""

        SELECT COALESCE(SUM(quantity), 0) AS total_sales

        FROM sales

        WHERE product_id = ?
        AND sale_date >= ?

        AND sale_date <= ?

    """, (
        product_id,
        start_date,
        date.today().isoformat()
    ))

    result = cursor.fetchone()

    conn.close()

    total_sales = result["total_sales"]

    average_demand = total_sales / days

    return {
        "product_id": product_id,
        "history_days": days,
        "total_sales": total_sales,
        "average_daily_demand": round(
            average_demand, 2
        )
    }

def calculate_reorder_point(
    average_daily_demand,
    lead_time_days,
    safety_stock
):

    if average_daily_demand < 0:
        raise ValueError("Demand cannot be negative")

    if lead_time_days < 0:
        raise ValueError("Lead time cannot be negative")

    if safety_stock < 0:
        raise ValueError("Safety stock cannot be negative")

    reorder_point = (
        average_daily_demand * lead_time_days
    ) + safety_stock

    return round(reorder_point, 2)

def calculate_order_quantity(
    target_stock,
    on_hand,
    reserved,
    incoming_stock
):

    values = [
        target_stock,
        on_hand,
        reserved,
        incoming_stock
    ]

    if any(value < 0 for value in values):
        raise ValueError("Quantities cannot be negative")

    inventory_position = (
        on_hand - reserved + incoming_stock
    )

    quantity = max(
        0,
        target_stock - inventory_position
    )

    return {
        "inventory_position": inventory_position,
        "target_stock": target_stock,
        "recommended_order_quantity": math.ceil(quantity)
    }

def get_low_stock_products(
    lead_time_days=2,
    safety_stock_days=1,
    coverage_days=7,
    history_days=7
):

    products = get_all_products()

    low_stock_products = []

    for product in products:

        product_id = product["product_id"]

        # 1. Get current stock
        stock = check_stock(product_id)

        # 2. Get average daily demand
        demand = get_average_daily_demand(
            product_id,
            history_days
        )

        average_demand = demand["average_daily_demand"]

        # 3. Get incoming stock
        incoming = get_incoming_stock(
            product_id,
            lead_time_days
        )

        incoming_quantity = incoming["incoming_stock"]

        # 4. Calculate safety stock
        safety_stock = (
            average_demand * safety_stock_days
        )

        # 5. Calculate reorder point
        reorder_point = calculate_reorder_point(
            average_demand,
            lead_time_days,
            safety_stock
        )

        # 6. Calculate inventory position
        inventory_position = (
            stock["on_hand"]
            - stock["reserved"]
            + incoming_quantity
        )

        # 7. Check whether replenishment is needed
        if inventory_position <= reorder_point:

            # 8. Calculate target stock
            target_stock = (
                average_demand * coverage_days
                + safety_stock
            )

            # 9. Calculate order quantity
            order = calculate_order_quantity(
                target_stock,
                stock["on_hand"],
                stock["reserved"],
                incoming_quantity
            )

            low_stock_products.append({

                "product_id": product_id,
                "name": product["name"],
                "unit": product["unit"],

                "available_stock": stock["available_stock"],

                "incoming_stock": incoming_quantity,

                "average_daily_demand": average_demand,

                "reorder_point": reorder_point,

                "inventory_position": inventory_position,

                "recommended_order_quantity":
                    order["recommended_order_quantity"]

            })

    return low_stock_products
