
from tools.forecasting_tools import (
    get_product_sales,
    simple_moving_average,
    weighted_moving_average,
    forecast_demand,
    evaluate_forecast
)


# 1. Retrieve historical sales
print("\n--- HISTORICAL SALES ---")

sales_data = get_product_sales("P001", days=7)
print(sales_data)


# 2. Extract quantities
sales = [
    item["quantity"]
    for item in sales_data["history"]
]

print("\nDaily Sales:", sales)


# 3. Test Simple Moving Average
print("\n--- SIMPLE MOVING AVERAGE ---")

sma = simple_moving_average(sales, window=7)
print("SMA Prediction:", sma)


# 4. Test Weighted Moving Average
print("\n--- WEIGHTED MOVING AVERAGE ---")

weights = [1, 2, 3, 4, 5, 6, 7]

wma = weighted_moving_average(sales, weights)
print("WMA Prediction:", wma)


# 5. Test complete forecasting function
print("\n--- DEMAND FORECAST ---")

forecast = forecast_demand(
    product_id="P001",
    method="wma",
    window=7,
    forecast_days=7
)

print(forecast)


# 6. Test forecast accuracy
print("\n--- FORECAST ACCURACY ---")

actual = [30, 40, 50]
predicted = [35, 38, 45]

accuracy = evaluate_forecast(actual, predicted)

print(accuracy)
