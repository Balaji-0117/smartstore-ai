from database import get_connection
from datetime import date, timedelta

def get_product_sales(product_id, days=30):
    """
    Retrieve daily sales history for a product.
    Missing sales dates are treated as zero sales.
    """

    if days <= 0:
        return {"error": "Days must be positive"}

    today = date.today()
    start_date = today - timedelta(days=days-1)

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT sale_date, SUM(quantity) AS quantity
        FROM sales
        WHERE product_id = ?
          AND sale_date >= ?
          AND sale_date <= ?
        GROUP BY sale_date
        ORDER BY sale_date ASC
    """, (product_id, start_date.isoformat(), today.isoformat()))

    rows = cursor.fetchall()
    conn.close()

    # Check whether the product exists
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT name FROM products WHERE product_id = ?",
        (product_id,)
    )
    product = cursor.fetchone()
    conn.close()

    if product is None:
        return {"error": f"Product {product_id} not found"}

    # Convert database records into a date-to-sales dictionary
    sales_by_date = {
        row["sale_date"]: row["quantity"]
        for row in rows
    }

    # Fill missing dates with zero sales
    daily_sales = []

    for i in range(days):
        current_date = start_date + timedelta(days=i)

        daily_sales.append({
            "date": current_date.isoformat(),
            "quantity": sales_by_date.get(current_date.isoformat(), 0)
        })

    return {
        "product_id": product_id,
        "product_name": product["name"],
        "history": daily_sales
    }

def simple_moving_average(sales, window=7):

    if window <= 0:
        raise ValueError("Window must be positive")

    if len(sales) < window:
        raise ValueError("Not enough sales data")

    recent_sales = sales[-window:]

    average = sum(recent_sales) / window

    return round(average, 2)


def weighted_moving_average(sales, weights=None):

    if weights is None:
        weights = [1, 2, 3, 4, 5, 6, 7]

    if len(sales) != len(weights):
        raise ValueError("Sales and weights must have equal length")

    if not sales:
        raise ValueError("Sales data cannot be empty")

    if any(weight < 0 for weight in weights):
        raise ValueError("Weights cannot be negative")

    total_weight = sum(weights)

    if total_weight == 0:
        raise ValueError("Total weight must be positive")

    weighted_sum = sum(
        sale * weight
        for sale, weight in zip(sales, weights)
    )

    return round(weighted_sum / total_weight, 2)


def forecast_demand(product_id, method="sma", window=7, forecast_days=7):

    if window <= 0 or forecast_days <= 0:
        return {"error": "Window and forecast days must be positive"}

    result = get_product_sales(product_id, days=window)

    if "error" in result:
        return result

    sales = [
        item["quantity"]
        for item in result["history"]
    ]

    if method.lower() == "sma":
        predicted_demand = simple_moving_average(sales, window)

    elif method.lower() == "wma":
        weights = list(range(1, window + 1))
        predicted_demand = weighted_moving_average(sales, weights)

    else:
        return {"error": "Method must be 'sma' or 'wma'"}

    forecast = []

    for day in range(1, forecast_days + 1):
        future_date = date.today() + timedelta(days=day)

        forecast.append({
            "date": future_date.isoformat(),
            "predicted_quantity": predicted_demand
        })

    return {
        "product_id": product_id,
        "product_name": result["product_name"],
        "method": method.upper(),
        "based_on_days": window,
        "forecast": forecast
    }

def evaluate_forecast(actual, predicted):

    if len(actual) != len(predicted):
        raise ValueError("Actual and predicted lengths must match")

    if not actual:
        raise ValueError("Forecast data cannot be empty")

    errors = [
        abs(a - p)
        for a, p in zip(actual, predicted)
    ]

    mae = sum(errors) / len(errors)

    return {
        "mean_absolute_error": round(mae, 2),
        "number_of_predictions": len(actual)
    }