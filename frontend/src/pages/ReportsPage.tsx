import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Clock, FileBarChart2, PackageCheck, Truck } from "lucide-react";
import { apiService } from "../services/api";
import { formatCurrency } from "../data/productImages";
import type { ReportsOverviewResponse } from "../types/api";
import { PageTransition, RevealSection } from "../components/MotionPrimitives";
import { ProductImage } from "../components/ProductImage";
import { StatusBadge } from "../components/StatusBadge";

export function ReportsPage() {
  const [report, setReport] = useState<ReportsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiService
      .getReportsOverview()
      .then(setReport)
      .catch((err) => setError(err.message || "Failed to load store reports."))
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return (
      <PageTransition>
        <div className="rounded-xl border border-coral/30 bg-surface p-6 text-sm text-coral">
          {error}
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-8">
      <section className="rounded-2xl bg-espresso p-7 text-surface shadow-soft">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-peach">
              <FileBarChart2 className="h-4 w-4 text-coral" />
              Live Operational Snapshot
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight">
              Inventory, PO & 7-Day Forecast Reports
            </h2>
            <p className="mt-1 text-sm text-cream/80">
              Compiled exclusively from live SQLite tables and existing inventory/forecasting engines.
            </p>
          </div>
          <div className="rounded-xl border border-surface/15 bg-surface/10 px-5 py-3">
            <span className="block text-xs text-peach">Total Stock Valuation (On-Hand)</span>
            <span className="text-2xl font-extrabold text-surface">
              {loading || !report ? "—" : formatCurrency(report.total_inventory_value)}
            </span>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-surface/70" />
      ) : report ? (
        <>
          {/* Category Valuation Chart & Table */}
          <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card lg:col-span-6">
              <h3 className="text-lg font-extrabold text-espresso">
                Inventory Value by Category
              </h3>
              <p className="mb-4 text-xs text-muted">
                On-hand stock multiplied by current catalog selling price.
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.category_breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(50,21,5,0.08)" />
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: "#8A7468" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} width={52} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#321505",
                        border: "none",
                        borderRadius: "8px",
                        color: "#FFF8F2",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="inventory_value" fill="#F45B35" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Open Purchase Orders */}
            <div className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-espresso">
                    Open Purchase Orders
                  </h3>
                  <p className="text-xs text-muted">
                    Inbound supplier deliveries tracked in `purchase_orders`.
                  </p>
                </div>
                <Truck className="h-5 w-5 text-coral" />
              </div>

              <div className="space-y-3">
                {report.pending_orders.map((po) => (
                  <div
                    key={po.order_id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-espresso/10 bg-cream/55 p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <ProductImage
                        productId={po.product_id}
                        name={po.product_name}
                        size="sm"
                        className="h-10 w-10 rounded-lg border border-espresso/10"
                      />
                      <div>
                        <p className="text-sm font-bold text-espresso">
                          {po.order_id} — {po.product_name}
                        </p>
                        <p className="text-xs text-muted">
                          {po.supplier_name} • ETA {po.expected_delivery_date}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-espresso">
                        {po.remaining_quantity} {po.unit}
                      </span>
                      <StatusBadge status={po.is_overdue ? "Overdue" : po.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </RevealSection>

          {/* 7-Day Forecast & Replenishment Overview */}
          <RevealSection className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card">
            <div className="mb-4 flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-coral" />
              <h3 className="text-lg font-extrabold text-espresso">
                7-Day Forecast & Replenishment Matrix
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-y border-espresso/10 bg-cream/40 text-muted">
                    <th className="px-3 py-2.5 font-bold">Product</th>
                    <th className="px-3 py-2.5 font-bold">Available</th>
                    <th className="px-3 py-2.5 font-bold">WMA Daily Demand</th>
                    <th className="px-3 py-2.5 font-bold">Reorder Point</th>
                    <th className="px-3 py-2.5 font-bold">Recommended Order</th>
                    <th className="px-3 py-2.5 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso/10">
                  {report.replenishment_summary.map((item) => (
                    <tr key={item.product_id} className="hover:bg-cream/35">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <ProductImage
                            productId={item.product_id}
                            name={item.product_name}
                            category={item.category}
                            size="sm"
                            className="h-8 w-8 rounded-lg border border-espresso/10"
                          />
                          <div>
                            <div className="font-bold text-espresso">
                              {item.product_name}
                            </div>
                            <div className="text-[11px] text-muted">{item.product_id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-espresso">
                        {item.available_stock} {item.unit}
                      </td>
                      <td className="px-3 py-2.5 text-espresso">
                        {item.forecast_daily_demand} /day
                      </td>
                      <td className="px-3 py-2.5 text-muted">{item.reorder_point}</td>
                      <td className="px-3 py-2.5 font-extrabold text-coral">
                        {item.recommended_order_quantity} {item.unit}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RevealSection>

          {/* Transparent Coming-Soon Phase 3 Modules */}
          <RevealSection className="rounded-2xl border border-dashed border-espresso/20 bg-surface/80 p-6">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted" />
              <h3 className="text-base font-extrabold text-espresso">
                Upcoming Phase 3 Reporting Modules (Not Yet Implemented)
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {report.upcoming_modules.map((mod) => (
                <div
                  key={mod.module}
                  className="rounded-xl border border-espresso/10 bg-cream/55 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-espresso">{mod.module}</span>
                    <StatusBadge status="Coming Soon" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{mod.reason}</p>
                </div>
              ))}
            </div>
          </RevealSection>
        </>
      ) : null}
    </PageTransition>
  );
}
