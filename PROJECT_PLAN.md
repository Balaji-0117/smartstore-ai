
# SmartStore AI – Project Development Plan

## Project Objective
Build an AI-powered multi-agent supermarket
management system that helps supermarket owners
manage inventory, predict demand, manage suppliers,
and understand business performance.

## Current Development Status

### Completed
1. SQLite database setup.
2. Inventory management tools.
3. Demand forecasting engine.
4. Forecast-based replenishment integration.
5. Milestone 5.1: LangChain + Groq setup (Groq connection verified, LangChain dependencies installed, `.env` environment variables configured).

### In Progress
- Milestone 5.2: Inventory Management Agent (`tools/inventory_agent_tools.py`, `agents/inventory_agent.py`, `test_inventory_agent.py` created; offline tool wrappers verified, pending independent end-to-end agent verification before marking complete per Rule 9).

### Current Phase
Phase 2: Build and independently verify AI agents using LangChain and Groq (currently on Milestone 5.2 – Inventory Management Agent; Milestone 5.3 – Demand Forecasting Agent is next after Milestone 5.2 tests pass).

## Planned Agents

1. Inventory Management Agent
   - Stock checking
   - Low-stock detection
   - Inventory analysis
   - Replenishment recommendations

2. Demand Forecasting Agent
   - Historical sales retrieval
   - SMA forecasting
   - WMA forecasting
   - Forecast accuracy evaluation

3. Procurement Agent
   - Supplier analysis
   - Purchase order recommendations
   - Delivery tracking

4. Business Analytics Agent
   - Revenue analysis
   - Best-selling products
   - Slow-moving products
   - Business reports

5. Customer Insights Agent
   - Purchasing patterns
   - Product combinations
   - Customer trends

## Orchestration
Build a central supervisor using LangGraph
after individual agents are tested.

## Technology Stack
- Python
- SQLite
- LangChain
- Groq
- LangGraph
- Streamlit
- Pandas
- NumPy

## Development Rules
1. Preserve existing working code.
2. Reuse existing Python business functions.
3. Do not duplicate database logic.
4. Keep API keys in .env.
5. Test each module independently.
6. Do not make destructive database changes
   without approval.
7. Explain proposed architectural changes.
8. Update this plan when a milestone is completed.
9. Do not mark a task complete until tests pass.
