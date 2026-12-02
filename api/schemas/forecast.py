from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class ForecastRequest(BaseModel):
    method: Literal["sma", "wma"] = "wma"
    window: int = Field(default=7, ge=1, le=60)
    forecast_days: int = Field(default=7, ge=1, le=30)
    history_days: int = Field(default=30, ge=7, le=90)


class SalesPoint(BaseModel):
    date: str
    quantity: int


class ForecastPoint(BaseModel):
    date: str
    predicted_quantity: float


class MethodComparison(BaseModel):
    sma_daily: float
    wma_daily: float
    sma_total: float
    wma_total: float


class ForecastResponse(BaseModel):
    product_id: str
    product_name: str
    category: str
    unit: str
    method: str
    based_on_days: int
    forecast_days: int
    history_days: int
    daily_predicted_demand: float
    total_predicted_demand: float
    total_historical_sales: int
    average_historical_daily_sales: float
    history: List[SalesPoint]
    forecast: List[ForecastPoint]
    comparison: Optional[MethodComparison] = None
    note: str


class ForecastEvaluateRequest(BaseModel):
    actual: List[float] = Field(min_length=1)
    predicted: List[float] = Field(min_length=1)


class ForecastEvaluateResponse(BaseModel):
    mean_absolute_error: float
    number_of_predictions: int
