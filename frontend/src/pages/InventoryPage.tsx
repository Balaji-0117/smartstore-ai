import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { apiService } from "../services/api";
import { AGENTS_CONFIG } from "../data/agentsConfig";
import type {
  AgentChatResponse,
  InventoryOverviewResponse,
  ReplenishmentResponse,
} from "../types/api";
import { PageTransition, RevealSection } from "../components/MotionPrimitives";
import { ProductImage } from "../components/ProductImage";
import { StatusBadge } from "../components/StatusBadge";
import { StructuredAgentResult } from "../components/StructuredAgentResult";

type SortKey = "product_id" | "name" | "on_hand" | "reserved" | "available_stock";

export function InventoryPage() {
  const [searchParams] = useSearchParams();
  const initialProduct = searchParams.get("product") || "P001";

  const [overview, setOverview] = useState<InventoryOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("product_id");
  const [sortAsc, setSortAsc] = useState(true);

  // Replenishment Recommendation state
  const [selectedProductId, setSelectedProductId] = useState(initialProduct);
  const [leadTimeDays, setLeadTimeDays] = useState(2);
  const [repMethod, setRepMethod] = useState<"wma" | "sma">("wma");
  const [replenishment, setReplenishment] = useState<ReplenishmentResponse | null>(null);
  const [repLoading, setRepLoading] = useState(false);
  const [repError, setRepError] = useState<string | null>(null);

  // Inventory Agent state
  const [question, setQuestion] = useState("");
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<AgentChatResponse | null>(null);

  const inventoryAgentConfig = AGENTS_CONFIG.find((a) => a.id === "inventory")!;

  useEffect(() => {
    apiService
      .getInventoryOverview()
      .then((data) => {
        setOverview(data);
        if (data.items.length > 0 && !data.items.some((i) => i.product_id === selectedProductId)) {
          setSelectedProductId(data.items[0].product_id);
        }
      })
      .catch((err) => setError(err.message || "Failed to load inventory data."))
      .finally(() => setLoading(false));
  }, []);

  const fetchReplenishment = async (pid: string, lead = leadTimeDays, method = repMethod) => {
    setSelectedProductId(pid);
    setRepLoading(true);
    setRepError(null);
    try {
      const res = await apiService.getReplenishment(pid, {
        lead_time_days: lead,
        method,
      });
      setReplenishment(res);
    } catch (err) {
      setRepError(err instanceof Error ? err.message : "Failed to compute replenishment.");
    } finally {
      setRepLoading(false);
    }
  };

  useEffect(() => {
    if (overview && selectedProductId) {
      fetchReplenishment(selectedProductId, leadTimeDays, repMethod);
    }
  }, [overview]);

  const categories = useMemo(
    () =>
      overview
        ? ["All", ...Array.from(new Set(overview.items.map((i) => i.category))).sort()]
        : ["All"],
    [overview]
  );

  const filteredItems = useMemo(() => {
    if (!overview) return [];
    const term = search.trim().toLowerCase();
    const list = overview.items.filter((item) => {
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.product_id.toLowerCase().includes(term);
      const matchesCat = categoryFilter === "All" || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === "All" || item.stock_status === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    });

    return [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortAsc ? cmp : -cmp;
    });
  }, [overview, search, categoryFilter, statusFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const runInventoryAgent = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setAgentLoading(true);
    setAgentError(null);
    try {
      const res = await apiService.chatInventoryAgent(trimmed);
      setAgentResult(res);
    } catch (err) {
      setAgentError(
        err instanceof Error ? err.message : "Inventory agent request failed."
      );
    } finally {
      setAgentLoading(false);
    }
  };

  const handleAgentSubmit = (e: FormEvent) => {
    e.preventDefault();
    runInventoryAgent(question);
  };

  return (
    <PageTransition className="space-y-8">
      {/* Summary Header Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            label: "Total Products",
            value: overview?.total_products ?? "—",
            sub: "Active SKUs",
            icon: Boxes,
          },
          {
            label: "Available Stock",
            value: overview?.total_available_stock ?? "—",
            sub: `On hand: ${overview?.total_on_hand ?? 0}`,
            icon: CheckCircle2,
          },
          {
            label: "Reserved Stock",
            value: overview?.total_reserved ?? "—",
            sub: "Allocated orders",
            icon: Boxes,
          },
          {
            label: "Low-Stock Products",
            value: overview?.low_stock_count ?? "—",
            sub: "Below reorder point",
            icon: AlertTriangle,
            highlight: true,
          },
          {
            label: "Incoming Stock",
            value: overview?.total_incoming_stock ?? "—",
            sub:
              overview && overview.total_overdue_stock > 0
                ? `${overview.total_overdue_stock} overdue units`
                : "Scheduled PO deliveries",
            icon: Truck,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-4 shadow-card ${
                card.highlight
                  ? "border-coral/35 bg-peach/35"
                  : "border-espresso/10 bg-surface"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">{card.label}</span>
                <Icon
                  className={`h-4 w-4 ${
                    card.highlight ? "text-coral" : "text-espresso/75"
                  }`}
                />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-espresso sm:text-3xl">
                {loading ? "—" : card.value}
              </p>
              <p className="mt-1 text-xs text-muted">{card.sub}</p>
            </div>
          );
        })}
      </section>

      {error && (
        <div className="rounded-xl border border-coral/30 bg-surface p-5 text-sm font-medium text-coral">
          {error}
        </div>
      )}

      {/* Low-Stock Alert Strip */}
      <RevealSection className="rounded-2xl border border-coral/30 bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-coral/15 text-coral">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-espresso">
                Low-Stock Attention Queue
              </h2>
              <p className="text-xs text-muted">
                Products whose inventory position is at or below the calculated reorder point.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              runInventoryAgent(
                "Analyze current store inventory, highlight low-stock items, and summarize recommended reorder quantities."
              )
            }
            disabled={agentLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-xs font-bold text-surface transition hover:bg-coral disabled:opacity-60"
          >
            {agentLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Request AI Inventory Analysis
          </button>
        </div>

        {loading ? (
          <div className="mt-4 h-24 animate-pulse rounded-xl bg-cream/70" />
        ) : overview && overview.low_stock_items.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {overview.low_stock_items.map((item) => (
              <div
                key={item.product_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-espresso/10 bg-cream/55 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <ProductImage
                    productId={item.product_id}
                    name={item.name}
                    category={item.category}
                    size="sm"
                    className="h-12 w-12 rounded-xl border border-espresso/10"
                  />
                  <div>
                    <span className="text-[11px] font-bold text-muted">
                      {item.product_id} • {item.category}
                    </span>
                    <p className="font-extrabold text-espresso">{item.name}</p>
                    <p className="text-xs text-muted">
                      Avail: <strong className="text-coral">{item.available_stock}</strong>{" "}
                      • ROP: {item.reorder_point}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fetchReplenishment(item.product_id)}
                  className="shrink-0 rounded-lg bg-coral px-3 py-1.5 text-xs font-bold text-surface transition hover:bg-coral/90"
                >
                  Order +{item.recommended_order_quantity}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">No products are currently flagged as low stock.</p>
        )}
      </RevealSection>

      {/* Inventory Table + Structured Replenishment Side-by-Side */}
      <RevealSection className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Inventory Table */}
        <div className="rounded-2xl border border-espresso/10 bg-surface p-5 shadow-card xl:col-span-8">
          <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-espresso">Live Stock Ledger</h2>
              <p className="text-xs text-muted">
                Click any product row to generate its replenishment breakdown.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter..."
                  className="w-40 rounded-lg border border-espresso/15 bg-cream/40 py-1.5 pl-8 pr-3 text-xs font-medium text-espresso focus:border-coral focus:outline-none"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Category filter"
                className="rounded-lg border border-espresso/15 bg-cream/40 px-2.5 py-1.5 text-xs font-semibold text-espresso"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === "All" ? "All Categories" : c}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Status filter"
                className="rounded-lg border border-espresso/15 bg-cream/40 px-2.5 py-1.5 text-xs font-semibold text-espresso"
              >
                <option value="All">All Statuses</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-xs">
              <thead>
                <tr className="border-y border-espresso/10 bg-cream/40 text-muted">
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 font-bold hover:text-espresso"
                    >
                      Product <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-bold">Category</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("on_hand")}
                      className="inline-flex items-center gap-1 font-bold hover:text-espresso"
                    >
                      On Hand <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("reserved")}
                      className="inline-flex items-center gap-1 font-bold hover:text-espresso"
                    >
                      Reserved <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("available_stock")}
                      className="inline-flex items-center gap-1 font-bold hover:text-espresso"
                    >
                      Available <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-bold">Incoming</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10">
                {filteredItems.map((item) => {
                  const isSelected = item.product_id === selectedProductId;
                  return (
                    <tr
                      key={item.product_id}
                      onClick={() => fetchReplenishment(item.product_id)}
                      className={`cursor-pointer transition ${
                        isSelected ? "bg-peach/30" : "hover:bg-cream/45"
                      }`}
                    >
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <ProductImage
                            productId={item.product_id}
                            name={item.name}
                            category={item.category}
                            size="sm"
                            className="h-9 w-9 rounded-lg border border-espresso/10"
                          />
                          <div>
                            <div className="font-bold text-espresso">{item.name}</div>
                            <div className="text-[11px] text-muted">{item.product_id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted">{item.category}</td>
                      <td className="px-3 py-3 font-semibold text-espresso">
                        {item.on_hand}
                      </td>
                      <td className="px-3 py-3 text-muted">{item.reserved}</td>
                      <td className="px-3 py-3 font-extrabold text-espresso">
                        {item.available_stock}{" "}
                        <span className="font-normal text-muted">{item.unit}</span>
                      </td>
                      <td className="px-3 py-3 text-espresso">
                        {item.incoming_stock > 0 ? (
                          <span className="font-semibold text-emerald-900">
                            +{item.incoming_stock}
                          </span>
                        ) : item.overdue_stock > 0 ? (
                          <span className="font-semibold text-coral">
                            {item.overdue_stock} overdue
                          </span>
                        ) : (
                          <span className="text-muted">0</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={item.stock_status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Structured Replenishment Recommendation Card */}
        <div className="rounded-2xl border border-espresso/15 bg-surface p-5 shadow-card xl:col-span-4">
          <div className="flex items-center justify-between border-b border-espresso/10 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Replenishment Calculator
              </span>
              <h2 className="text-lg font-extrabold text-espresso">
                Order Recommendation
              </h2>
            </div>
            {replenishment && <StatusBadge status={replenishment.status} />}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-muted">Product</label>
              <select
                value={selectedProductId}
                onChange={(e) => fetchReplenishment(e.target.value)}
                className="w-full rounded-lg border border-espresso/15 bg-cream/50 px-2.5 py-2 font-semibold text-espresso"
              >
                {overview?.items.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.product_id} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-muted">Lead Time (days)</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={leadTimeDays}
                  onChange={(e) => {
                    const val = Math.max(1, Number(e.target.value) || 1);
                    setLeadTimeDays(val);
                  }}
                  className="w-full rounded-lg border border-espresso/15 bg-cream/50 px-2.5 py-2 font-semibold text-espresso"
                />
                <select
                  value={repMethod}
                  onChange={(e) => {
                    const m = e.target.value as "wma" | "sma";
                    setRepMethod(m);
                    fetchReplenishment(selectedProductId, leadTimeDays, m);
                  }}
                  className="rounded-lg border border-espresso/15 bg-cream/50 px-2 py-2 font-bold uppercase text-espresso"
                >
                  <option value="wma">WMA</option>
                  <option value="sma">SMA</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchReplenishment(selectedProductId, leadTimeDays, repMethod)}
            disabled={repLoading}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-espresso px-4 py-2 text-xs font-bold text-surface transition hover:bg-coral disabled:opacity-60"
          >
            {repLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Recalculate Recommendation
          </button>

          {repError && (
            <p className="mt-3 text-xs font-semibold text-coral">{repError}</p>
          )}

          {replenishment && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3 rounded-xl bg-cream/55 p-3">
                <ProductImage
                  productId={replenishment.product_id}
                  name={replenishment.product_name}
                  category={replenishment.category}
                  className="h-12 w-12 rounded-xl border border-espresso/10"
                />
                <div>
                  <p className="font-extrabold text-espresso">
                    {replenishment.product_name}
                  </p>
                  <p className="text-xs text-muted">
                    {replenishment.product_id} • {replenishment.forecast_method} demand
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-espresso/10 text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-muted">Current Available Stock</dt>
                  <dd className="font-bold text-espresso">
                    {replenishment.available_stock} {replenishment.unit}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-muted">Incoming Stock (on schedule)</dt>
                  <dd className="font-bold text-espresso">
                    {replenishment.incoming_stock} {replenishment.unit}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-muted">Forecast Daily Demand</dt>
                  <dd className="font-bold text-espresso">
                    {replenishment.forecast_daily_demand} {replenishment.unit}/day
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-muted">Reorder Point</dt>
                  <dd className="font-bold text-espresso">{replenishment.reorder_point}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-muted">Recommended Order Qty</dt>
                  <dd className="text-sm font-extrabold text-coral">
                    {replenishment.recommended_order_quantity} {replenishment.unit}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-espresso/10 bg-peach/30 p-3 text-xs leading-relaxed text-espresso">
                <strong className="block font-bold">Suggested Action:</strong>
                {replenishment.suggested_action}
              </div>
            </div>
          )}
        </div>
      </RevealSection>

      {/* Dedicated Inventory Management Agent Workspace */}
      <RevealSection className="rounded-2xl border border-espresso/15 bg-surface p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-2 border-b border-espresso/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-coral">
              Agent Workspace • LangChain + Groq
            </span>
            <h2 className="text-xl font-extrabold text-espresso">
              Inventory Management Agent
            </h2>
            <p className="text-sm text-muted">
              Ask stock questions, request low-stock audits, or verify replenishment recommendations.
            </p>
          </div>
          <StatusBadge status="Available" />
        </div>

        <form onSubmit={handleAgentSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Which products are running low? or How much milk should I order?"
            className="flex-1 rounded-xl border border-espresso/15 bg-cream/40 px-4 py-3 text-sm font-medium text-espresso placeholder:text-muted focus:border-coral focus:bg-surface focus:outline-none"
          />
          <button
            type="submit"
            disabled={agentLoading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-coral px-5 py-3 text-sm font-bold text-surface transition hover:bg-coral/90 disabled:opacity-60"
          >
            {agentLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {agentLoading ? "Analyzing..." : "Ask Inventory Agent"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {inventoryAgentConfig.examplePrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => runInventoryAgent(prompt)}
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
              Inventory Management Agent is querying SQLite tools...
            </div>
            <div className="h-20 animate-pulse rounded-lg bg-surface/80" />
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
