import { Fragment } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { AgentChatResponse } from "../types/api";
import { ProductImage } from "./ProductImage";
import { StatusBadge } from "./StatusBadge";

interface StructuredAgentResultProps {
  result: AgentChatResponse;
}

function renderInline(text: string) {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, i) =>
    seg.startsWith("**") && seg.endsWith("**") ? (
      <strong key={i} className="font-bold text-espresso">
        {seg.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{seg}</Fragment>
    )
  );
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isMarkdownSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  const blocks: JSX.Element[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      blocks.push(<div key={`sp-${i}`} className="h-1" />);
      i += 1;
      continue;
    }

    // Parse Markdown tables (| col1 | col2 |)
    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      isMarkdownSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-2 overflow-x-auto rounded-xl border border-espresso/10 bg-cream/30"
        >
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-espresso/10 bg-cream/70 text-espresso">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-bold">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-cream/50">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-espresso/90">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith("### ") || trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      blocks.push(
        <h4 key={`h-${i}`} className="pt-1 text-base font-bold text-espresso">
          {renderInline(trimmed.replace(/^#{1,3}\s+/, ""))}
        </h4>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      blocks.push(
        <div key={`li-${i}`} className="flex items-start gap-2 pl-2">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />
          <span>{renderInline(trimmed.slice(2))}</span>
        </div>
      );
      i += 1;
      continue;
    }

    blocks.push(<p key={`p-${i}`}>{renderInline(trimmed)}</p>);
    i += 1;
  }

  return (
    <div className="space-y-2 text-sm leading-relaxed text-espresso/90">
      {blocks}
    </div>
  );
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export function StructuredAgentResult({ result }: StructuredAgentResultProps) {
  return (
    <div className="space-y-5">
      {/* Owner Question Banner */}
      <div className="rounded-xl border border-espresso/10 bg-cream/65 px-4 py-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
          Asked {result.agent_name}
        </span>
        <p className="mt-0.5 text-sm font-semibold text-espresso">{result.question}</p>
      </div>

      {/* Natural Language Answer */}
      <div className="rounded-xl border border-espresso/10 bg-surface p-5 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 pb-2.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-coral" />
            <span className="text-xs font-bold uppercase tracking-wider text-espresso">
              Agent Summary
            </span>
          </div>
          {result.referenced_product_ids.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {result.referenced_product_ids.slice(0, 4).map((pid) => (
                <div
                  key={pid}
                  className="inline-flex items-center gap-1.5 rounded-md border border-espresso/15 bg-cream/70 px-2 py-0.5 text-xs font-semibold text-espresso"
                >
                  <ProductImage productId={pid} size="sm" className="h-4 w-4 rounded" />
                  {pid}
                </div>
              ))}
            </div>
          )}
        </div>
        {renderFormattedText(result.answer)}
      </div>

      {/* Structured Tool Output Visualizations */}
      {result.tool_calls.map((call, idx) => {
        const data = call.data;

        // 1. Low Stock Products Report
        if (call.tool_name === "identify_low_stock_products" && Array.isArray(data)) {
          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="rounded-xl border border-coral/25 bg-surface p-5 shadow-card"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-coral" />
                  <h4 className="text-sm font-bold text-espresso">
                    Structured Low-Stock Report ({data.length} flagged)
                  </h4>
                </div>
              </div>
              {data.length === 0 ? (
                <p className="text-sm text-muted">All products are currently above their reorder point.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-espresso/10 text-muted">
                        <th className="py-2 pr-3 font-semibold">Product</th>
                        <th className="py-2 pr-3 font-semibold">Available</th>
                        <th className="py-2 pr-3 font-semibold">Incoming</th>
                        <th className="py-2 pr-3 font-semibold">Reorder Pt</th>
                        <th className="py-2 font-semibold">Suggested Order</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso/10">
                      {data.map((row, rIdx) => {
                        if (!isRecord(row)) return null;
                        const pid = String(row.product_id || "");
                        const name = String(row.name || pid);
                        return (
                          <tr key={pid || rIdx} className="hover:bg-cream/40">
                            <td className="py-2.5 pr-3">
                              <div className="flex items-center gap-2.5">
                                <ProductImage
                                  productId={pid}
                                  name={name}
                                  size="sm"
                                  className="h-8 w-8 rounded-lg border border-espresso/10"
                                />
                                <div>
                                  <div className="font-bold text-espresso">{name}</div>
                                  <div className="text-[11px] text-muted">{pid}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 font-semibold text-espresso">
                              {String(row.available_stock)} {String(row.unit || "")}
                            </td>
                            <td className="py-2.5 pr-3 text-muted">
                              {String(row.incoming_stock)}
                            </td>
                            <td className="py-2.5 pr-3 text-muted">
                              {String(row.reorder_point)}
                            </td>
                            <td className="py-2.5">
                              <span className="rounded bg-coral/15 px-2 py-1 font-bold text-coral">
                                {String(row.recommended_order_quantity)} {String(row.unit || "")}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        }

        // 2. Single Product Stock Check
        if (call.tool_name === "check_product_stock" && isRecord(data) && !data.error) {
          const pid = String(data.product_id || "");
          const name = String(data.name || pid);
          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-espresso/10 bg-cream/55 p-4"
            >
              <div className="flex items-center gap-3">
                <ProductImage
                  productId={pid}
                  name={name}
                  category={String(data.category || "")}
                  className="h-14 w-14 rounded-xl border border-espresso/10"
                />
                <div>
                  <span className="text-xs font-semibold text-muted">
                    {pid} • {String(data.category || "")}
                  </span>
                  <h4 className="text-base font-bold text-espresso">{name}</h4>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <div>
                  <span className="block text-muted">On Hand</span>
                  <strong className="text-base text-espresso">{String(data.on_hand)}</strong>
                </div>
                <div>
                  <span className="block text-muted">Reserved</span>
                  <strong className="text-base text-espresso">{String(data.reserved)}</strong>
                </div>
                <div>
                  <span className="block text-muted">Available</span>
                  <strong className="text-base text-coral">
                    {String(data.available_stock)} {String(data.unit || "")}
                  </strong>
                </div>
              </div>
            </div>
          );
        }

        // 3. Single Product Replenishment Card
        if (call.tool_name === "recommend_product_replenishment" && isRecord(data) && !data.error) {
          const pid = String(data.product_id || "");
          const name = String(data.product_name || pid);
          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="rounded-xl border border-espresso/15 bg-surface p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-espresso/10 pb-3">
                <div className="flex items-center gap-3">
                  <ProductImage
                    productId={pid}
                    name={name}
                    className="h-12 w-12 rounded-xl border border-espresso/10"
                  />
                  <div>
                    <p className="text-xs font-semibold text-muted">
                      {pid} • Method: {String(data.forecast_method || "WMA")}
                    </p>
                    <h4 className="text-base font-bold text-espresso">
                      Replenishment Recommendation — {name}
                    </h4>
                  </div>
                </div>
                <StatusBadge status={String(data.status || "STOCK SUFFICIENT")} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-cream/55 p-3">
                  <span className="text-muted">Available Stock</span>
                  <p className="mt-1 text-lg font-extrabold text-espresso">
                    {String(data.available_stock)}
                  </p>
                </div>
                <div className="rounded-lg bg-cream/55 p-3">
                  <span className="text-muted">Incoming Stock</span>
                  <p className="mt-1 text-lg font-extrabold text-espresso">
                    {String(data.incoming_stock)}
                  </p>
                </div>
                <div className="rounded-lg bg-cream/55 p-3">
                  <span className="text-muted">Reorder Point</span>
                  <p className="mt-1 text-lg font-extrabold text-espresso">
                    {String(data.reorder_point)}
                  </p>
                </div>
                <div className="rounded-lg bg-coral/12 p-3">
                  <span className="text-muted">Recommended Order</span>
                  <p className="mt-1 text-lg font-extrabold text-coral">
                    {String(data.recommended_order_quantity)} {String(data.unit || "")}
                  </p>
                </div>
              </div>
            </div>
          );
        }

        // 4. All Products Replenishments Table
        if (call.tool_name === "recommend_all_replenishments" && Array.isArray(data)) {
          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="rounded-xl border border-espresso/10 bg-surface p-5 shadow-card"
            >
              <h4 className="mb-3 text-sm font-bold text-espresso">
                Storewide Replenishment Report
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-espresso/10 text-muted">
                      <th className="py-2 pr-3 font-semibold">Product</th>
                      <th className="py-2 pr-3 font-semibold">Available</th>
                      <th className="py-2 pr-3 font-semibold">Forecast/Day</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Order Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/10">
                    {data.map((row, rIdx) => {
                      if (!isRecord(row)) return null;
                      const pid = String(row.product_id || "");
                      const name = String(row.product_name || pid);
                      return (
                        <tr key={pid || rIdx}>
                          <td className="py-2 pr-3">
                            <div className="flex items-center gap-2">
                              <ProductImage
                                productId={pid}
                                name={name}
                                size="sm"
                                className="h-7 w-7 rounded-md border border-espresso/10"
                              />
                              <span className="font-semibold text-espresso">{name}</span>
                            </div>
                          </td>
                          <td className="py-2 pr-3">{String(row.available_stock)}</td>
                          <td className="py-2 pr-3">{String(row.forecast_daily_demand)}</td>
                          <td className="py-2 pr-3">
                            <StatusBadge status={String(row.status || "")} />
                          </td>
                          <td className="py-2 font-bold text-coral">
                            {String(row.recommended_order_quantity)} {String(row.unit || "")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        // 5. Predicted Demand (Single Product)
        if (
          call.tool_name === "predict_product_demand" &&
          isRecord(data) &&
          Array.isArray(data.forecast)
        ) {
          const points = data.forecast as Array<{ date: string; predicted_quantity: number }>;
          const total = points.reduce((acc, p) => acc + Number(p.predicted_quantity || 0), 0);
          const pid = String(data.product_id || "");
          const name = String(data.product_name || pid);

          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="rounded-xl border border-espresso/15 bg-surface p-5 shadow-card"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ProductImage
                    productId={pid}
                    name={name}
                    className="h-11 w-11 rounded-xl border border-espresso/10"
                  />
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                      {String(data.method || "WMA")} • {String(data.based_on_days || 7)}-day window
                    </span>
                    <h4 className="text-base font-bold text-espresso">
                      Expected {name} demand over {points.length} days:{" "}
                      <span className="text-coral">{total.toFixed(1)} units</span>
                    </h4>
                  </div>
                </div>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={points}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(50,21,5,0.08)" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v: string) => v.slice(5)}
                      tick={{ fontSize: 11, fill: "#8A7468" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} width={34} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#321505",
                        border: "none",
                        borderRadius: "8px",
                        color: "#FFF8F2",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="predicted_quantity" fill="#F45B35" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                <Info className="h-3.5 w-3.5 shrink-0" />
                Forecast values are statistical estimates, not guaranteed sales.
              </p>
            </div>
          );
        }

        // 6. Historical Sales (Single Product)
        if (
          call.tool_name === "get_historical_sales" &&
          isRecord(data) &&
          Array.isArray(data.history)
        ) {
          const history = data.history as Array<{ date: string; quantity: number }>;
          const total = history.reduce((acc, p) => acc + Number(p.quantity || 0), 0);
          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="rounded-xl border border-espresso/10 bg-surface p-5 shadow-card"
            >
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold text-espresso">
                  Historical Sales — {String(data.product_name || data.product_id)} ({history.length} days)
                </h4>
                <span className="text-xs font-bold text-espresso">
                  Total Sold: {total} units
                </span>
              </div>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(50,21,5,0.08)" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v: string) => v.slice(5)}
                      tick={{ fontSize: 11, fill: "#8A7468" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} width={32} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#321505",
                        border: "none",
                        borderRadius: "8px",
                        color: "#FFF8F2",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="quantity" fill="#321505" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        }

        // 7. Storewide Demand Forecast Table
        if (call.tool_name === "predict_all_product_demand" && Array.isArray(data)) {
          return (
            <div
              key={`${call.tool_name}-${idx}`}
              className="rounded-xl border border-espresso/15 bg-surface p-5 shadow-card"
            >
              <h4 className="mb-3 text-sm font-bold text-espresso">
                Storewide Demand Projections
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-espresso/10 text-muted">
                      <th className="py-2 pr-3 font-semibold">Product</th>
                      <th className="py-2 pr-3 font-semibold">Method</th>
                      <th className="py-2 pr-3 font-semibold">Daily Estimate</th>
                      <th className="py-2 font-semibold">Period Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/10">
                    {data.map((entry, eIdx) => {
                      if (!isRecord(entry) || !isRecord(entry.forecast)) return null;
                      const pid = String(entry.product_id || "");
                      const name = String(entry.product_name || pid);
                      const fc = entry.forecast;
                      const pts = Array.isArray(fc.forecast)
                        ? (fc.forecast as Array<{ predicted_quantity: number }>)
                        : [];
                      const daily = pts[0]?.predicted_quantity ?? 0;
                      const total = pts.reduce(
                        (acc, p) => acc + Number(p.predicted_quantity || 0),
                        0
                      );
                      return (
                        <tr key={pid || eIdx} className="hover:bg-cream/40">
                          <td className="py-2 pr-3">
                            <div className="flex items-center gap-2">
                              <ProductImage
                                productId={pid}
                                name={name}
                                size="sm"
                                className="h-7 w-7 rounded-md border border-espresso/10"
                              />
                              <span className="font-semibold text-espresso">{name}</span>
                            </div>
                          </td>
                          <td className="py-2 pr-3 font-semibold text-muted">
                            {String(fc.method || "WMA")}
                          </td>
                          <td className="py-2 pr-3 text-espresso">{daily}/day</td>
                          <td className="py-2 font-bold text-coral">
                            {total.toFixed(1)} ({pts.length}d)
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
