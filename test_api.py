import asyncio
import httpx

from api.main import app


async def run_api_tests():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        root = await client.get("/")
        assert root.status_code == 200, root.text

        health = await client.get("/api/health")
        assert health.status_code == 200, health.text
        health_data = health.json()
        assert health_data["database_connected"] is True

        summary = await client.get("/api/dashboard/summary")
        assert summary.status_code == 200, summary.text
        summary_data = summary.json()
        assert summary_data["total_products"] == 10
        assert summary_data["pending_purchase_orders_count"] == 3

        products = await client.get("/api/products")
        assert products.status_code == 200, products.text
        assert len(products.json()) == 10

        filtered = await client.get("/api/products?search=milk")
        assert filtered.status_code == 200
        assert len(filtered.json()) == 1
        assert filtered.json()[0]["product_id"] == "P001"

        detail = await client.get("/api/products/p001")
        assert detail.status_code == 200, detail.text
        assert detail.json()["name"] == "Milk"

        missing = await client.get("/api/products/P999")
        assert missing.status_code == 404

        inventory = await client.get("/api/inventory")
        assert inventory.status_code == 200, inventory.text
        assert inventory.json()["total_products"] == 10

        low_stock = await client.get("/api/inventory/low-stock")
        assert low_stock.status_code == 200, low_stock.text

        replenishment = await client.get("/api/inventory/P002/replenishment")
        assert replenishment.status_code == 200, replenishment.text
        assert "recommended_order_quantity" in replenishment.json()

        forecast = await client.post(
            "/api/forecast/P001",
            json={"method": "sma", "window": 7, "forecast_days": 7, "history_days": 30},
        )
        assert forecast.status_code == 200, forecast.text
        fc_data = forecast.json()
        assert fc_data["method"] == "SMA"
        assert len(fc_data["history"]) == 30
        assert len(fc_data["forecast"]) == 7

        bad_forecast = await client.post(
            "/api/forecast/P001",
            json={"method": "invalid", "window": 7, "forecast_days": 7, "history_days": 30},
        )
        assert bad_forecast.status_code == 422

        reports = await client.get("/api/reports/overview")
        assert reports.status_code == 200, reports.text
        assert reports.json()["total_inventory_value"] > 0

        agents = await client.get("/api/agents/status")
        assert agents.status_code == 200, agents.text
        assert len(agents.json()) == 5

        print("ALL API INTEGRATION ASSERTIONS PASSED!")
        print(
            f"Summary -> products={summary_data['total_products']}, "
            f"available={summary_data['total_available_stock']}, "
            f"low_stock={summary_data['low_stock_products_count']}, "
            f"pending_pos={summary_data['pending_purchase_orders_count']}, "
            f"forecast_7d={summary_data['forecasted_demand_7d']}"
        )


if __name__ == "__main__":
    asyncio.run(run_api_tests())
