import type {
  AgentChatResponse,
  AgentStatusApiItem,
  DashboardSummaryResponse,
  ForecastRequestPayload,
  ForecastResponse,
  HealthResponse,
  InventoryOverviewResponse,
  LowStockProductItem,
  ProductDetailResponse,
  ProductInventoryRecord,
  ReplenishmentResponse,
  ReportsOverviewResponse,
} from "../types/api";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data && typeof data.detail === "string") {
        message = data.detail;
      }
    } catch {
      // Ignore parse failure
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export const apiService = {
  getHealth: () => request<HealthResponse>("/health"),

  getDashboardSummary: () => request<DashboardSummaryResponse>("/dashboard/summary"),

  getProducts: (params?: { search?: string; category?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.category && params.category !== "All") query.set("category", params.category);
    if (params?.status && params.status !== "all") query.set("status", params.status);
    const qs = query.toString();
    return request<ProductInventoryRecord[]>(`/products${qs ? `?${qs}` : ""}`);
  },

  getProductDetail: (productId: string) =>
    request<ProductDetailResponse>(`/products/${encodeURIComponent(productId)}`),

  getInventoryOverview: () => request<InventoryOverviewResponse>("/inventory"),

  getLowStockProducts: () => request<LowStockProductItem[]>("/inventory/low-stock"),

  getReplenishment: (
    productId: string,
    params?: {
      lead_time_days?: number;
      safety_stock_days?: number;
      coverage_days?: number;
      forecast_window?: number;
      method?: "sma" | "wma";
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.lead_time_days !== undefined)
      query.set("lead_time_days", String(params.lead_time_days));
    if (params?.safety_stock_days !== undefined)
      query.set("safety_stock_days", String(params.safety_stock_days));
    if (params?.coverage_days !== undefined)
      query.set("coverage_days", String(params.coverage_days));
    if (params?.forecast_window !== undefined)
      query.set("forecast_window", String(params.forecast_window));
    if (params?.method) query.set("method", params.method);
    const qs = query.toString();
    return request<ReplenishmentResponse>(
      `/inventory/${encodeURIComponent(productId)}/replenishment${qs ? `?${qs}` : ""}`
    );
  },

  getForecast: (productId: string, payload: ForecastRequestPayload) =>
    request<ForecastResponse>(`/forecast/${encodeURIComponent(productId)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getAgentsStatus: () => request<AgentStatusApiItem[]>("/agents/status"),

  chatInventoryAgent: (question: string) =>
    request<AgentChatResponse>("/agents/inventory/chat", {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  chatForecastingAgent: (question: string) =>
    request<AgentChatResponse>("/agents/forecasting/chat", {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  getReportsOverview: () => request<ReportsOverviewResponse>("/reports/overview"),
};
