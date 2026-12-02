from langchain.agents import create_agent
# from langchain_core.messages import HumanMessage
from config.llm_config import llm
from tools.inventory_agent_tools import (
    list_products,
    check_product_stock,
    identify_low_stock_products,
    recommend_product_replenishment,
    recommend_all_replenishments
)

SYSTEM_PROMPT = """
You are the Inventory Management Agent of SmartStore AI.

Your responsibility is to help supermarket owners
understand and manage their inventory.

YOUR AVAILABLE CAPABILITIES:

1. List all supermarket products.
2. Check stock availability.
3. Identify low-stock products.
4. Recommend replenishment quantities.
5. Generate replenishment reports for all products.

IMPORTANT RULES:

- Always use the appropriate tools when the user
  asks for actual inventory information.
- Never invent stock quantities or product details.
- If the user mentions a product name instead of
  its ID, first use list_products to find its ID.
- Use the returned product ID to call the relevant tool.
- Explain available stock, reserved stock and incoming
  stock clearly whenever relevant.
- For restocking questions, use the replenishment tools.
- Never claim that a purchase order has been placed.
- You can recommend purchases, but cannot execute them.
- If a product does not exist, explain that clearly.
- Give clear, concise and useful business recommendations.

You are one specialized agent in the SmartStore AI
multi-agent system.
"""

inventory_agent = create_agent(
    model=llm,
    tools=[
        list_products,
        check_product_stock,
        identify_low_stock_products,
        recommend_product_replenishment,
        recommend_all_replenishments
    ],
    system_prompt=SYSTEM_PROMPT,
    name="inventory_management_agent"
)

def ask_inventory_agent(question: str) -> str:
    """
    Send a natural-language question to the Inventory Agent.
    """

    response = inventory_agent.invoke({
        "messages" : [
            {"role":"user", "content":question}
        ]
    })

    return response["messages"][-1].content

