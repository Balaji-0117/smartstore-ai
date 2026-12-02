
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
6. Milestone 5.2: Inventory Management Agent (`tools/inventory_agent_tools.py`, `agents/inventory_agent.py`, verified via REST API & live Groq tool execution).
7. Milestone 5.3: Demand Forecasting Agent (`tools/forecasting_agent_tools.py`, `agents/forecasting_agent.py`, verified via REST API & live Groq tool execution).
8. FastAPI integration layer (`api/`) connecting SQLite, business tools, and both LangChain + Groq agents.
9. React + Vite + TypeScript + Tailwind frontend (`frontend/`) with Overview, Products, Inventory, Demand Forecasting, AI Agents Architecture, Reports, Settings, animations, and desktop custom cursor.

### Current Phase
Phase 3: Implement remaining domain agents (Procurement Agent, Business Analytics Agent, Customer Insights Agent) and central LangGraph supervisor orchestration.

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
