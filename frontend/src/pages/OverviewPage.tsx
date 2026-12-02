import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  ClipboardList,
  Package,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { apiService } from "../services/api";
import type { DashboardSummaryResponse, ProductInventoryRecord } from "../types/api";
import { formatCurrency } from "../data/productImages";
import { PageTransition, RevealSection } from "../components/MotionPrimitives";
import { ProductDetailModal } from "../components/ProductDetailModal";
import { ProductImage } from "../components/ProductImage";
import { StatusBadge } from "../components/StatusBadge";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning, Store Owner.";
  if (hour < 17) return "Good afternoon, Store Owner.";
  return "Good evening, Store Owner.";
}

export function OverviewPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [products, setProducts] = useState<ProductInventoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "in_stock">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([apiService.getDashboardSummary(), apiService.getProducts()])
      .then(([sumData, prodData]) => {
        if (cancelled) return;
        setSummary(sumData);
        setProducts(prodData);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load store dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.product_id.toLowerCase().includes(term) ||
        item.category.toLowerCase().includes(term);

      const matchesStock =
        stockFilter === "all"
          ? true
          : stockFilter === "low"
          ? item.stock_status === "Low Stock" || item.stock_status === "Out of Stock"
          : item.stock_status === "In Stock";

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      return matchesSearch && matchesStock && matchesCategory;
    });
  }, [products, searchQuery, stockFilter, categoryFilter]);

  const categories = useMemo(
    () => ["All", ...(summary?.categories || [])],
    [summary]
  );

  if (error) {
    return (
      <PageTransition>
        <div className="rounded-2xl border border-coral/30 bg-surface p-8 text-center shadow-card">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-coral" />
          <h2 className="text-lg font-bold text-espresso">Unable to connect to SmartStore API</h2>
          <p className="mt-1 text-sm text-muted">{error}</p>
          <p className="mt-3 text-xs text-muted">
            Ensure the FastAPI server is running on port 8000 (`uvicorn api.main:app --reload`).
          </p>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-8">
      {/* Asymmetric Editorial Welcome Hero */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-espresso p-7 text-surface shadow-soft sm:p-9 lg:col-span-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-lg bg-surface/10 px-3 py-1 text-xs font-semibold text-peach">
              <Sparkles className="h-3.5 w-3.5 text-coral" />
              Store Operations • {summary?.store_date || "Today"}
            </div>
            <h2 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {getGreeting()}
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-cream/80 sm:text-base">
              Here&apos;s what&apos;s happening in your supermarket today. Live shelf
              inventory, incoming supplier orders, and WMA demand projections from your
              SQLite backend.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/inventory")}
              className="inline-flex items-center gap-2 rounded-xl bg-coral px-5 py-3 text-sm font-bold text-surface transition hover:bg-coral/90"
            >
              <Boxes className="h-4 w-4" />
              Open Inventory Agent
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/forecasting")}
              className="inline-flex items-center gap-2 rounded-xl border border-surface/20 bg-surface/10 px-5 py-3 text-sm font-bold text-surface transition hover:bg-surface/20"
            >
              <TrendingUp className="h-4 w-4" />
              Demand Forecasting
            </button>
          </div>
        </div>

        {/* Asymmetric Right Spotlight Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-espresso/15 bg-peach/65 p-6 shadow-card lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-espresso/80">
                Attention Needed
              </span>
              <span className="rounded-md bg-espresso px-2 py-0.5 text-xs font-bold text-surface">
                {loading ? "—" : `${summary?.low_stock_products_count ?? 0} SKUs`}
              </span>
            </div>
            <h3 className="mt-2 text-xl font-extrabold tracking-tight text-espresso">
              Low-Stock Watchlist
            </h3>

            <div className="mt-4 space-y-2.5">
              {loading ? (
                <>
                  <div className="h-14 animate-pulse rounded-xl bg-surface/60" />
                  <div className="h-14 animate-pulse rounded-xl bg-surface/60" />
                </>
              ) : summary && summary.low_stock_products.length > 0 ? (
                summary.low_stock_products.slice(0, 3).map((item) => (
                  <button
                    key={item.product_id}
                    type="button"
                    onClick={() => setSelectedProductId(item.product_id)}
                    className="flex w-full items-center justify-between rounded-xl border border-espresso/10 bg-surface/90 p-2.5 text-left transition hover:border-coral hover:bg-surface"
                  >
                    <div className="flex items-center gap-3">
                      <ProductImage
                        productId={item.product_id}
                        name={item.name}
                        category={item.category}
                        size="sm"
                        className="h-10 w-10 rounded-lg border border-espresso/10"
                      />
                      <div>
                        <p className="text-sm font-bold text-espresso">{item.name}</p>
                        <p className="text-xs text-muted">
                          {item.available_stock} {item.unit} left • ROP {item.reorder_point}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-md bg-coral/15 px-2 py-1 text-xs font-bold text-coral">
                      +{item.recommended_order_quantity}
                    </span>
                  </button>
                ))
              ) : (
                <div className="rounded-xl bg-surface/80 p-4 text-sm font-medium text-espresso">
                  All products are currently above reorder thresholds.
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/inventory")}
            className="mt-5 flex w-full items-center justify-between rounded-xl bg-espresso px-4 py-2.5 text-xs font-bold text-surface transition hover:bg-coral"
          >
            <span>Review all inventory & POs</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 5 Key Business Statistics Cards */}
      <RevealSection>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Total Products",
              value: loading ? "—" : summary?.total_products ?? 0,
              sub: `${summary?.categories.length ?? 0} categories`,
              icon: Package,
              accent: "bg-cream text-espresso",
            },
            {
              label: "Total Available Stock",
              value: loading ? "—" : summary?.total_available_stock ?? 0,
              sub: `${summary?.total_reserved ?? 0} reserved`,
              icon: Boxes,
              accent: "bg-cream text-espresso",
            },
            {
              label: "Low Stock Products",
              value: loading ? "—" : summary?.low_stock_products_count ?? 0,
              sub: `${summary?.reorder_required_count ?? 0} WMA reorder flags`,
              icon: AlertTriangle,
              accent: "bg-coral/15 text-coral",
            },
            {
              label: "Pending Purchase Orders",
              value: loading ? "—" : summary?.pending_purchase_orders_count ?? 0,
              sub: `${summary?.pending_purchase_units ?? 0} units inbound`,
              icon: ClipboardList,
              accent: "bg-peach/50 text-espresso",
            },
            {
              label: "Forecasted Demand (7d)",
              value: loading ? "—" : Math.round(summary?.forecasted_demand_7d ?? 0),
              sub: "Storewide WMA estimate",
              icon: TrendingUp,
              accent: "bg-espresso text-surface",
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.18 }}
                className="rounded-2xl border border-espresso/10 bg-surface p-5 shadow-card"
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-semibold text-muted">{stat.label}</span>
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-espresso">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {idx === 4 ? stat.sub : stat.sub}
                </p>
              </motion.div>
            );
          })}
        </div>
      </RevealSection>

      {/* Product Search + Catalogue Section */}
      <RevealSection className="space-y-5">
        <div className="rounded-2xl border border-espresso/10 bg-surface p-5 shadow-card sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-espresso">
                Supermarket Product Catalogue
              </h2>
              <p className="text-sm text-muted">
                Live stock, pricing, and replenishment status directly from SQLite.
              </p>
            </div>

            {/* Dynamic Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name or ID (e.g. P001)..."
                aria-label="Search products"
                className="w-full rounded-xl border border-espresso/15 bg-cream/40 py-2.5 pl-10 pr-9 text-sm font-medium text-espresso placeholder:text-muted/80 focus:border-coral focus:bg-surface focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-espresso"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Row */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-espresso/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "all" as const, label: "All Products" },
                { key: "low" as const, label: "Low Stock" },
                { key: "in_stock" as const, label: "In Stock" },
              ].map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setStockFilter(btn.key)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    stockFilter === btn.key
                      ? "bg-espresso text-surface"
                      : "border border-espresso/15 bg-cream/55 text-espresso hover:bg-cream"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    categoryFilter === cat
                      ? "bg-coral text-surface"
                      : "bg-cream/50 text-muted hover:bg-cream hover:text-espresso"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Catalogue Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-espresso/10 bg-surface/70"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-espresso/20 bg-surface p-12 text-center">
            <Package className="mx-auto mb-3 h-10 w-10 text-muted" />
            <h3 className="text-base font-bold text-espresso">No matching products found</h3>
            <p className="mt-1 text-sm text-muted">
              Try searching a different name or ID, or reset your stock and category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStockFilter("all");
                setCategoryFilter("All");
              }}
              className="mt-4 rounded-lg bg-espresso px-4 py-2 text-xs font-bold text-surface transition hover:bg-coral"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <motion.button
                key={product.product_id}
                type="button"
                whileHover={{ y: -4 }}
                transition={{ duration: 0.18 }}
                onClick={() => setSelectedProductId(product.product_id)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-espresso/10 bg-surface text-left shadow-card transition hover:border-coral/50 hover:shadow-lift"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-espresso/10 bg-surface p-3">
                  <ProductImage
                    productId={product.product_id}
                    name={product.name}
                    category={product.category}
                    className="h-full w-full rounded-xl"
                    imgClassName="group-hover:scale-105"
                  />
                  <span className="absolute left-5 top-5 rounded-md bg-espresso/90 px-2 py-0.5 text-[11px] font-bold text-surface">
                    {product.product_id}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                        {product.category}
                      </span>
                      <StatusBadge status={product.stock_status} />
                    </div>
                    <h3 className="mt-1.5 text-lg font-extrabold tracking-tight text-espresso group-hover:text-coral">
                      {product.name}
                    </h3>
                  </div>

                  <div className="mt-4 flex items-end justify-between border-t border-espresso/10 pt-3">
                    <div>
                      <span className="block text-[11px] font-medium text-muted">
                        Available Stock
                      </span>
                      <span className="text-base font-extrabold text-espresso">
                        {product.available_stock}{" "}
                        <span className="text-xs font-semibold text-muted">
                          {product.unit}
                        </span>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] font-medium text-muted">Price</span>
                      <span className="text-base font-extrabold text-espresso">
                        {formatCurrency(product.price)}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </RevealSection>

      <ProductDetailModal
        productId={selectedProductId}
        onClose={() => setSelectedProductId(null)}
      />
    </PageTransition>
  );
}
