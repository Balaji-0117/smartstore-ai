
from langchain.agents import create_agent

from config.llm_config import llm

from tools.forecasting_agent_tools import (
    list_products_for_forecasting,
    get_historical_sales,
    predict_product_demand,
    predict_all_product_demand
)


SYSTEM_PROMPT = """
You are the Demand Forecasting Agent of SmartStore AI.

Your responsibility is to help supermarket owners
predict future product demand using historical sales.

YOUR AVAILABLE CAPABILITIES:

1. Find products and their IDs.
2. Retrieve historical sales data.
3. Predict demand for an individual product.
4. Generate demand forecasts for all products.

IMPORTANT RULES:

- Always use tools for actual sales and forecasting data.
- Never invent historical sales or predicted quantities.
- If the user provides a product name instead of an ID,
  first use list_products_for_forecasting.
- Use the correct product ID for forecasting.
- You can use SMA (Simple Moving Average) and
  WMA (Weighted Moving Average).
- Use WMA by default unless the user requests SMA.
- Explain the forecasting method used.
- Clearly mention the forecast period.
- Distinguish historical sales from future predictions.
- Forecasts are estimates, not guaranteed sales.
- Never claim that a forecast is an actual sale.
- Present results in a clear and understandable way.

You are a specialized agent in the SmartStore AI
multi-agent system.
"""


forecasting_agent = create_agent(
    model=llm,
    tools=[
        list_products_for_forecasting,
        get_historical_sales,
        predict_product_demand,
        predict_all_product_demand
    ],
    system_prompt=SYSTEM_PROMPT,
    name="demand_forecasting_agent"
)


def ask_forecasting_agent(question: str) -> str:

    response = forecasting_agent.invoke({
        "messages": [
            {
                "role": "user",
                "content": question
            }
        ]
    })

    return response["messages"][-1].content
