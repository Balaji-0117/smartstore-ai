import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CalendarClock,
  RefreshCw,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiService } from "../services/api";
import type { ProductDetailResponse, ReplenishmentResponse } from "../types/api";
import { formatCurrency } from "../data/productImages";
import { ProductImage } from "./ProductImage";
import { StatusBadge } from "./StatusBadge";

interface ProductDetailModalProps {
  productId: string | null;
  onClose: () => void;
}

export function ProductDetailModal({ productId, onClose }: ProductDetailModalProps) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState<ProductDetailResponse | null>(null);
  const [replenishment, setReplenishment] = useState<ReplenishmentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [repLoading, setRepLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setDetail(null);
      setReplenishment(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setReplenishment(null);

    apiService
      .getProductDetail(productId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load product details");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  useEffect(() => {
    if (!productId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [productId, onClose]);

  const handleFetchReplenishment = async () => {
    if (!productId) return;
    setRepLoading(true);
    try {
      const res = await apiService.getReplenishment(productId);
      setReplenishment(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load replenishment");
    } finally {
      setRepLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {productId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/55 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-espresso/15 bg-surface p-6 shadow-lift sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg border border-espresso/15 bg-cream/60 text-espresso transition hover:bg-espresso hover:text-surface"
            >
              <X className="h-4 w-4" />
            </button>

            {loading ? (
              <div className="space-y-4 py-8">
                <div className="h-24 animate-pulse rounded-xl bg-cream/80" />
                <div className="grid grid-cols-3 gap-3">
                  <div className="h-20 animate-pulse rounded-xl bg-cream/80" />
                  <div className="h-20 animate-pulse rounded-xl bg-cream/80" />
                  <div className="h-20 animate-pulse rounded-xl bg-cream/80" />
                </div>
                <div className="h-44 animate-pulse rounded-xl bg-cream/80" />
              </div>
            ) : error ? (
              <div className="py-10 text-center">
                <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-coral" />
                <p className="font-semibold text-espresso">{error}</p>
              </div>
            ) : detail ? (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <ProductImage
                    productId={detail.product_id}
                    name={detail.name}
                    category={detail.category}
                    size="lg"
                    className="h-28 w-28 shrink-0 rounded-xl border border-espresso/10"
                  />
                  <div className="min-w-0 flex-1 pr-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-espresso px-2 py-0.5 text-xs font-semibold text-surface">
                        {detail.product_id}
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                        {detail.category}
                      </span>
                      <StatusBadge status={detail.stock_status} />
                    </div>
                    <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-espresso sm:text-3xl">
                      {detail.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Unit Price:{" "}
                      <span className="font-bold text-espresso">
                        {formatCurrency(detail.price)}
                      </span>{" "}
                      / {detail.unit}
                    </p>
                  </div>
                </div>

                {/* Stock Metrics Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-espresso/10 bg-cream/55 p-3.5">
                    <p className="text-xs font-medium text-muted">Available</p>
                    <p className="mt-1 text-2xl font-extrabold text-espresso">
                      {detail.available_stock}
                    </p>
                    <p className="text-xs text-muted">{detail.unit}(s)</p>
                  </div>
                  <div className="rounded-xl border border-espresso/10 bg-cream/55 p-3.5">
                    <p className="text-xs font-medium text-muted">On Hand / Reserved</p>
                    <p className="mt-1 text-2xl font-extrabold text-espresso">
                      {detail.on_hand}
                      <span className="text-sm font-semibold text-muted">
                        {" "}
                        / {detail.reserved}
                      </span>
                    </p>
                    <p className="text-xs text-muted">Physical stock</p>
                  </div>
                  <div className="rounded-xl border border-espresso/10 bg-cream/55 p-3.5">
                    <p className="text-xs font-medium text-muted">Incoming Stock</p>
                    <p className="mt-1 text-2xl font-extrabold text-espresso">
                      {detail.incoming_stock}
                    </p>
                    <p className="text-xs text-muted">
                      {detail.overdue_stock > 0
                        ? `${detail.overdue_stock} overdue`
                        : "On schedule"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-espresso/10 bg-cream/55 p-3.5">
                    <p className="text-xs font-medium text-muted">Reorder Point</p>
                    <p className="mt-1 text-2xl font-extrabold text-coral">
                      {detail.reorder_point}
                    </p>
                    <p className="text-xs text-muted">
                      Forecast {detail.forecast_daily_demand}/day
                    </p>
                  </div>
                </div>

                {/* Incoming POs */}
                {detail.incoming_orders.length > 0 && (
                  <div className="rounded-xl border border-espresso/10 bg-peach/20 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-bold text-espresso">
                      <CalendarClock className="h-4 w-4 text-coral" />
                      Open Purchase Orders
                    </div>
                    <div className="space-y-2">
                      {detail.incoming_orders.map((po) => (
                        <div
                          key={po.order_id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-espresso">{po.order_id}</span>
                          <span className="text-muted">
                            Remaining: <strong className="text-espresso">{po.remaining_quantity}</strong>{" "}
                            {detail.unit}(s)
                          </span>
                          <span className="text-muted">
                            ETA: <strong className="text-espresso">{po.expected_delivery_date}</strong>
                          </span>
                          <StatusBadge status={po.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent 14-day sales sparkline */}
                {detail.recent_sales.length > 0 && (
                  <div className="rounded-xl border border-espresso/10 bg-white/70 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-espresso">
                        Recent 14-Day Sales History
                      </h3>
                      <span className="text-xs text-muted">
                        7d avg: {detail.average_daily_demand} {detail.unit}/day
                      </span>
                    </div>
                    <div className="h-36 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={detail.recent_sales}>
                          <defs>
                            <linearGradient id="modalSalesFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#F45B35" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#F45B35" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <XAxis
                            dataKey="date"
                            tickFormatter={(val: string) => val.slice(5)}
                            tick={{ fontSize: 11, fill: "#8A7468" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: "#8A7468" }}
                            axisLine={false}
                            tickLine={false}
                            width={32}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#321505",
                              border: "none",
                              borderRadius: "8px",
                              color: "#FFF8F2",
                              fontSize: "12px",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="quantity"
                            stroke="#F45B35"
                            strokeWidth={2}
                            fill="url(#modalSalesFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Inline Replenishment Result */}
                {replenishment && (
                  <div className="rounded-xl border border-coral/30 bg-cream/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-espresso">
                        Replenishment Analysis ({replenishment.forecast_method})
                      </h3>
                      <StatusBadge status={replenishment.status} />
                    </div>
                    <p className="mt-2 text-sm text-espresso">
                      {replenishment.suggested_action}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-muted">Inventory Pos:</span>{" "}
                        <strong>{replenishment.inventory_position}</strong>
                      </div>
                      <div>
                        <span className="text-muted">Target Stock:</span>{" "}
                        <strong>{replenishment.target_stock}</strong>
                      </div>
                      <div>
                        <span className="text-muted">Safety Stock:</span>{" "}
                        <strong>{replenishment.safety_stock}</strong>
                      </div>
                      <div>
                        <span className="text-muted">Order Qty:</span>{" "}
                        <strong className="text-coral">
                          {replenishment.recommended_order_quantity} {replenishment.unit}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleFetchReplenishment}
                    disabled={repLoading}
                    className="inline-flex items-center gap-2 rounded-lg bg-coral px-4 py-2.5 text-sm font-bold text-surface transition hover:bg-coral/90 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${repLoading ? "animate-spin" : ""}`} />
                    {repLoading ? "Calculating..." : "Check Replenishment"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/forecasting?product=${detail.product_id}`);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-espresso px-4 py-2.5 text-sm font-bold text-surface transition hover:bg-espresso/90"
                  >
                    <TrendingUp className="h-4 w-4" />
                    Forecast Demand
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/inventory?product=${detail.product_id}`);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-espresso/20 bg-surface px-4 py-2.5 text-sm font-semibold text-espresso transition hover:bg-cream"
                  >
                    <Boxes className="h-4 w-4" />
                    Open in Inventory
                  </button>
                </div>
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
