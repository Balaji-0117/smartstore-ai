import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Info,
  Loader2,
  Play,
  Send,
  TrendingUp,
} from "lucide-react";
import { AGENTS_CONFIG } from "../data/agentsConfig";
import { apiService } from "../services/api";
import type {
  AgentChatResponse,
  ForecastResponse,
  ProductInventoryRecord,
} from "../types/api";
import { PageTransition, RevealSection } from "../components/MotionPrimitives";
import { ProductImage } from "../components/ProductImage";
import { StatusBadge } from "../components/StatusBadge";
import { StructuredAgentResult } from "../components/StructuredAgentResult";

export function ForecastingPage() {
  const [searchParams] = useSearchParams();
  const initialProduct = searchParams.get("product") || "P001";

  const [products, setProducts] = useState<ProductInventoryRecord[]>([]);
  const [selectedProductId, setSelectedProductId] = useState(initialProduct);
  const [method, setMethod] = useState<"wma" | "sma">("wma");
  const [forecastDays, setForecastDays] = useState(7);
  const [windowDays, setWindowDays] = useState(7);
  const [historyDays, setHistoryDays] = useState(30);

  const [forecastData, setForecastData] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Demand Forecasting Agent state
  const [question, setQuestion] = useState("");
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<AgentChatResponse | null>(null);

  const forecastAgentConfig = AGENTS_CONFIG.find((a) => a.id === "forecasting")!;

  useEffect(() => {
    apiService
      .getProducts()
      .then((list) => {
        setProducts(list);
        if (list.length > 0 && !list.some((p) => p.product_id === selectedProductId)) {
          setSelectedProductId(list[0].product_id);
        }
      })
      .catch((err) => setError(err.message || "Failed to load products."));
  }, []);

  const generateForecast = async (
    pid = selectedProductId,
    m = method,
    fDays = forecastDays,
    wDays = windowDays,
    hDays = historyDays
  ) => {
    setLoading(true);
    setError(null);
    const safeHistory = Math.max(hDays, wDays);
    try {
      const res = await apiService.getForecast(pid, {
        method: m,
        window: wDays,
        forecast_days: fDays,
        history_days: safeHistory,
      });
      setForecastData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate forecast.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateForecast(selectedProductId, method, forecastDays, windowDays, historyDays);
  }, [selectedProductId]);

  const combinedChartData = useMemo(() => {
    if (!forecastData) return [];
    const hist = forecastData.history.map((h) => ({
      date: h.date,
      historicalSales: h.quantity,
      predictedDemand: null as number | null,
      phase: "Historical",
    }));
    const lastHistDate = hist.length > 0 ? hist[hist.length - 1].date : undefined;
    // Connect the last historical point smoothly to the forecast curve
    if (hist.length > 0 && forecastData.forecast.length > 0) {
      hist[hist.length - 1] = {
        ...hist[hist.length - 1],
        predictedDemand: hist[hist.length - 1].historicalSales,
      };
    }
    const pred = forecastData.forecast.map((f) => ({
      date: f.date,
      historicalSales: null as number | null,
      predictedDemand: f.predicted_quantity,
      phase: "Forecast",
    }));
    return { rows: [...hist, ...pred], boundaryDate: lastHistDate };
  }, [forecastData]);

  const chartRows = Array.isArray(combinedChartData) ? [] : combinedChartData.rows;
  const boundaryDate = Array.isArray(combinedChartData)
    ? undefined
    : combinedChartData.boundaryDate;

  const runForecastAgent = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setAgentLoading(true);
    setAgentError(null);
    try {
      const res = await apiService.chatForecastingAgent(trimmed);
      setAgentResult(res);
    } catch (err) {
      setAgentError(
        err instanceof Error ? err.message : "Forecasting agent request failed."
      );
    } finally {
      setAgentLoading(false);
    }
  };

  const handleAgentSubmit = (e: FormEvent) => {
    e.preventDefault();
    runForecastAgent(question);
  };

  return (
    <PageTransition className="space-y-8">
      {/* Controls & Parameters Card */}
      <section className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card">
        <div className="flex flex-col gap-2 border-b border-espresso/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-coral">
              Analytical Workspace
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-espresso">
              Demand Forecasting Engine
            </h2>
            <p className="text-sm text-muted">
              Generate Simple (SMA) and Weighted (WMA) moving-average projections from recorded SQLite daily sales.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-muted">
              Product
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-xl border border-espresso/15 bg-cream/45 px-3 py-2.5 text-sm font-bold text-espresso focus:border-coral focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.product_id} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-muted">
              Forecast Method
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as "wma" | "sma")}
              className="w-full rounded-xl border border-espresso/15 bg-cream/45 px-3 py-2.5 text-sm font-bold text-espresso focus:border-coral focus:outline-none"
            >
              <option value="wma">WMA (Weighted Moving Avg)</option>
              <option value="sma">SMA (Simple Moving Avg)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-muted">
              Forecast Horizon
            </label>
            <select
              value={forecastDays}
              onChange={(e) => setForecastDays(Number(e.target.value))}
              className="w-full rounded-xl border border-espresso/15 bg-cream/45 px-3 py-2.5 text-sm font-bold text-espresso focus:border-coral focus:outline-none"
            >
              <option value={3}>Next 3 Days</option>
              <option value={7}>Next 7 Days</option>
              <option value={14}>Next 14 Days</option>
              <option value={30}>Next 30 Days</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-muted">
              Moving Window / History
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={windowDays}
                onChange={(e) => setWindowDays(Number(e.target.value))}
                aria-label="Moving average window"
                className="rounded-xl border border-espresso/15 bg-cream/45 px-2.5 py-2.5 text-xs font-bold text-espresso"
              >
                <option value={7}>Win: 7d</option>
                <option value={14}>Win: 14d</option>
              </select>
              <select
                value={historyDays}
                onChange={(e) => setHistoryDays(Number(e.target.value))}
                aria-label="History window"
                className="rounded-xl border border-espresso/15 bg-cream/45 px-2.5 py-2.5 text-xs font-bold text-espresso"
              >
                <option value={14}>Hist: 14d</option>
                <option value={30}>Hist: 30d</option>
              </select>
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() =>
                generateForecast(
                  selectedProductId,
                  method,
                  forecastDays,
                  windowDays,
                  historyDays
                )
              }
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral px-5 py-2.5 text-sm font-bold text-surface transition hover:bg-coral/90 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Generate Forecast
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-coral/35 bg-surface p-5 text-sm font-semibold text-coral">
          {error}
        </div>
      )}

      {/* Visual Forecast Summary & Method Comparison */}
      {forecastData && (
        <RevealSection className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl bg-espresso p-6 text-surface shadow-soft lg:col-span-7">
            <div className="flex flex-wrap items-center gap-4">
              <ProductImage
                productId={forecastData.product_id}
                name={forecastData.product_name}
                category={forecastData.category}
                className="h-20 w-20 rounded-2xl border border-surface/15"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-coral px-2 py-0.5 text-xs font-bold text-surface">
                    {forecastData.method}
                  </span>
                  <span className="text-xs font-semibold text-peach">
                    {forecastData.product_id} • {forecastData.category}
                  </span>
                </div>
                <h3 className="mt-2 text-2xl font-extrabold leading-snug tracking-tight">
                  Expected {forecastData.product_name} demand over the next{" "}
                  {forecastData.forecast_days} days:{" "}
                  <span className="text-peach">
                    {forecastData.total_predicted_demand} {forecastData.unit}(s)
                  </span>
                </h3>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-surface/15 pt-4 text-xs">
              <div>
                <span className="block text-cream/70">Predicted Daily Rate</span>
                <strong className="mt-0.5 text-lg font-extrabold text-surface">
                  {forecastData.daily_predicted_demand}
                </strong>{" "}
                <span className="text-cream/75">{forecastData.unit}/day</span>
              </div>
              <div>
                <span className="block text-cream/70">
                  {forecastData.history_days}d Historical Avg
                </span>
                <strong className="mt-0.5 text-lg font-extrabold text-surface">
                  {forecastData.average_historical_daily_sales}
                </strong>{" "}
                <span className="text-cream/75">{forecastData.unit}/day</span>
              </div>
              <div>
                <span className="block text-cream/70">
                  {forecastData.history_days}d Total Sold
                </span>
                <strong className="mt-0.5 text-lg font-extrabold text-surface">
                  {forecastData.total_historical_sales}
                </strong>{" "}
                <span className="text-cream/75">{forecastData.unit}</span>
              </div>
            </div>

            <p className="mt-4 flex items-center gap-2 rounded-xl bg-surface/10 px-3.5 py-2 text-xs text-peach">
              <Info className="h-4 w-4 shrink-0 text-coral" />
              {forecastData.note}
            </p>
          </div>

          {/* SMA vs WMA Comparison */}
          <div className="flex flex-col justify-between rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  Method Benchmark ({forecastData.based_on_days}d window)
                </span>
                <TrendingUp className="h-4 w-4 text-coral" />
              </div>
              <h3 className="mt-1 text-lg font-extrabold text-espresso">
                SMA vs. WMA Comparison
              </h3>

              {forecastData.comparison && (
                <div className="mt-4 space-y-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      forecastData.method === "WMA"
                        ? "border-coral bg-peach/30"
                        : "border-espresso/10 bg-cream/45"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase text-espresso">
                        WMA (Weighted Moving Average)
                      </span>
                      {forecastData.method === "WMA" && (
                        <span className="rounded bg-coral px-2 py-0.5 text-[10px] font-bold text-surface">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-xl font-extrabold text-espresso">
                        {forecastData.comparison.wma_daily}{" "}
                        <span className="text-xs font-medium text-muted">/day</span>
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {forecastData.forecast_days}d total:{" "}
                        <strong className="text-espresso">
                          {forecastData.comparison.wma_total}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 ${
                      forecastData.method === "SMA"
                        ? "border-coral bg-peach/30"
                        : "border-espresso/10 bg-cream/45"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase text-espresso">
                        SMA (Simple Moving Average)
                      </span>
                      {forecastData.method === "SMA" && (
                        <span className="rounded bg-coral px-2 py-0.5 text-[10px] font-bold text-surface">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-xl font-extrabold text-espresso">
                        {forecastData.comparison.sma_daily}{" "}
                        <span className="text-xs font-medium text-muted">/day</span>
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {forecastData.forecast_days}d total:{" "}
                        <strong className="text-espresso">
                          {forecastData.comparison.sma_total}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              WMA weights recent days more heavily than older days inside the window, while SMA treats all days in the window equally.
            </p>
          </div>
        </RevealSection>
      )}

      {/* Historical vs Predicted Chart */}
      {forecastData && (
        <RevealSection className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-extrabold text-espresso">
                Historical Sales vs. Predicted Demand
              </h3>
              <p className="text-xs text-muted">
                Solid espresso area shows actual recorded sales; dashed coral line indicates projected daily demand.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-espresso">
                <span className="h-2.5 w-2.5 rounded-full bg-espresso" />
                Historical Sales
              </span>
              <span className="inline-flex items-center gap-1.5 text-coral">
                <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                Predicted Demand ({forecastData.method})
              </span>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartRows} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="histGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#321505" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#321505" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(50, 21, 5, 0.08)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v: string) => v.slice(5)}
                  tick={{ fontSize: 11, fill: "#8A7468" }}
                />
                <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} width={38} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#321505",
                    border: "none",
                    borderRadius: "10px",
                    color: "#FFF8F2",
                    fontSize: "12px",
                  }}
                />
                <Legend />
                {boundaryDate && (
                  <ReferenceLine
                    x={boundaryDate}
                    stroke="#8A7468"
                    strokeDasharray="4 4"
                    label={{
                      value: "Forecast Start",
                      position: "top",
                      fill: "#8A7468",
                      fontSize: 11,
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="historicalSales"
                  name="Historical Sales"
                  stroke="#321505"
                  strokeWidth={2.5}
                  fill="url(#histGradient)"
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="predictedDemand"
                  name={`Predicted (${forecastData.method})`}
                  stroke="#F45B35"
                  strokeWidth={3}
                  strokeDasharray="6 4"
                  dot={{ r: 4, fill: "#F45B35" }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </RevealSection>
      )}

      {/* Demand Forecasting Agent Workspace */}
      <RevealSection className="rounded-2xl border border-espresso/15 bg-surface p-6 shadow-card">
        <div className="flex flex-col gap-2 border-b border-espresso/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-coral">
              Agent Workspace • LangChain + Groq
            </span>
            <h2 className="text-xl font-extrabold text-espresso">
              Demand Forecasting Agent
            </h2>
            <p className="text-sm text-muted">
              Ask natural-language forecasting questions to analyze historical sales or compare SMA vs. WMA predictions.
            </p>
          </div>
          <StatusBadge status="Available" />
        </div>

        <form onSubmit={handleAgentSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Predict milk demand for the next 7 days."
            className="flex-1 rounded-xl border border-espresso/15 bg-cream/40 px-4 py-3 text-sm font-medium text-espresso placeholder:text-muted focus:border-coral focus:bg-surface focus:outline-none"
          />
          <button
            type="submit"
            disabled={agentLoading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-espresso px-5 py-3 text-sm font-bold text-surface transition hover:bg-coral disabled:opacity-60"
          >
            {agentLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {agentLoading ? "Forecasting..." : "Ask Forecasting Agent"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {forecastAgentConfig.examplePrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => runForecastAgent(prompt)}
              disabled={agentLoading}
              className="rounded-lg border border-espresso/15 bg-cream/65 px-3 py-1.5 text-xs font-semibold text-espresso transition hover:border-coral hover:bg-peach/45 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {agentError && (
          <div className="mt-5 rounded-xl border border-coral/35 bg-coral/10 p-4 text-sm font-semibold text-coral">
            {agentError}
          </div>
        )}

        {agentLoading && (
          <div className="mt-5 space-y-3 rounded-xl border border-espresso/10 bg-cream/45 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-espresso">
              <Loader2 className="h-4 w-4 animate-spin text-coral" />
              Demand Forecasting Agent is retrieving sales history and running models...
            </div>
            <div className="h-24 animate-pulse rounded-lg bg-surface/80" />
          </div>
        )}

        {!agentLoading && agentResult && (
          <div className="mt-6">
            <StructuredAgentResult result={agentResult} />
          </div>
        )}
      </RevealSection>
    </PageTransition>
  );
}
