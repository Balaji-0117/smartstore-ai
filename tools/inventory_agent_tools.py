import json
from langchain.tools import tool
from tools.inventory_tools import (
    get_all_products,
    check_stock,
    get_low_stock_products
)

from tools.replenishment_tools import (
    get_replenishment_recommendation,
    get_all_replenishment_recommendations
)

@tool
def list_products() -> str:
    """List all products available in the supermarket database.

    Use this tool to find product IDs when the user
    refers to products by their names.
    """

    result = get_all_products()
    return json.dumps(result, default=str)

@tool
def check_product_stock(product_id: str) ->str:
    """Check the current stock of a product using its product ID.

    Returns on-hand, reserved and available stock.
    Example product ID: P001.
    """
    result = check_stock(product_id)
    return json.dumps(result, default=str)

@tool
def identify_low_stock_products() -> str:
    """Identify products that need attention because
    their inventory position is at or below the reorder point.
    """
    result = get_low_stock_products()
    return json.dumps(result, default=str)

@tool
def recommend_product_replenishment(product_id: str) -> str:
    """Calculate the recommended purchase quantity for
    one product using forecasted demand and current inventory.
    """
    result = get_replenishment_recommendation(product_id)
    return json.dumps(result, default=str)

@tool
def recommend_all_replenishments() -> str:
    """Generate forecast-based replenishment recommendations
    for all supermarket products.
    """
    result = get_all_replenishment_recommendations()
    return json.dumps(result, default=str)