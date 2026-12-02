from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.routes import agents, dashboard, forecast, inventory, products

app = FastAPI(
    title="SmartStore AI API",
    description="REST API connecting SmartStore AI React frontend with SQLite, inventory/forecasting tools, and LangChain + Groq agents.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {type(exc).__name__}"},
    )


app.include_router(dashboard.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(inventory.router, prefix="/api")
app.include_router(forecast.router, prefix="/api")
app.include_router(agents.router, prefix="/api")


@app.get("/")
async def root():
    return {
        "name": "SmartStore AI API",
        "docs": "/docs",
        "health": "/api/health",
    }
