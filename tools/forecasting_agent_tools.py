
import json

from langchain.tools import tool

from tools.inventory_tools import get_all_products

from tools.forecasting_tools import (
    get_product_sales,
    forecast_demand
)


@tool
def list_products_for_forecasting() -> str:
    """List all products and their IDs.

    Use this tool to find a product ID when the
    user mentions a product by name.
    """

    result = get_all_products()

    return json.dumps(result, default=str)


@tool
def get_historical_sales(product_id: str, days: int = 30) -> str:
    """Retrieve historical daily sales for a product.

    Args:
        product_id: The product ID, such as P001.
        days: Number of historical days to retrieve.
    """

    result = get_product_sales(product_id, days)

    return json.dumps(result, default=str)


@tool
def predict_product_demand(
    product_id: str,
    method: str = "wma",
    forecast_days: int = 7,
    window: int = 7
) -> str:
    """Predict future demand for a supermarket product.

    Args:
        product_id: Product ID, such as P001.
        method: Forecasting method, either sma or wma.
        forecast_days: Number of future days to predict.
        window: Historical window used by the forecast.
    """

    result = forecast_demand(
        product_id=product_id,
        method=method,
        window=window,
        forecast_days=forecast_days
    )

    return json.dumps(result, default=str)


@tool
def predict_all_product_demand(
    method: str = "wma",
    forecast_days: int = 7,
    window: int = 7
) -> str:
    """Generate demand forecasts for every product.

    Use this when the user asks for forecasts
    across all supermarket products.
    """

    products = get_all_products()

    results = []

    for product in products:
        product_id = product["product_id"]

        forecast = forecast_demand(
            product_id=product_id,
            method=method,
            window=window,
            forecast_days=forecast_days
        )

        results.append({
            "product_id": product_id,
            "product_name": product["name"],
            "forecast": forecast
        })

    return json.dumps(results, default=str)
