import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpDown, Package, Search, X } from "lucide-react";
import { apiService } from "../services/api";
import type { ProductInventoryRecord } from "../types/api";
import { formatCurrency } from "../data/productImages";
import { PageTransition } from "../components/MotionPrimitives";
import { ProductDetailModal } from "../components/ProductDetailModal";
import { ProductImage } from "../components/ProductImage";
import { StatusBadge } from "../components/StatusBadge";

type SortOption = "id" | "name" | "price_desc" | "stock_asc";

export function ProductsPage() {
  const [products, setProducts] = useState<ProductInventoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState<"all" | "low" | "in_stock">("all");
  const [sortBy, setSortBy] = useState<SortOption>("id");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  useEffect(() => {
    apiService
      .getProducts()
      .then(setProducts)
      .catch((err) => setError(err.message || "Unable to fetch products."))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((p) => p.category))).sort()],
    [products]
  );

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.product_id.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchCat = category === "All" || p.category === category;
      const matchStatus =
        status === "all"
          ? true
          : status === "low"
          ? p.stock_status !== "In Stock"
          : p.stock_status === "In Stock";
      return matchSearch && matchCat && matchStatus;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "stock_asc") return a.available_stock - b.available_stock;
      return a.product_id.localeCompare(b.product_id);
    });
  }, [products, search, category, status, sortBy]);

  return (
    <PageTransition className="space-y-6">
      <div className="rounded-2xl bg-espresso p-6 text-surface shadow-soft sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-peach">
              SQLite Product Master
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Product Catalogue & Availability
            </h2>
            <p className="mt-1 text-sm text-cream/80">
              Browse all {products.length} store items, check live pricing and shelf stock, or open detailed analytics.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-peach" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, category, or ID..."
              className="w-full rounded-xl border border-surface/20 bg-surface/10 py-2.5 pl-10 pr-9 text-sm text-surface placeholder:text-cream/60 focus:border-coral focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/70 hover:text-surface"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-espresso/10 bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "all" as const, label: "All" },
            { key: "low" as const, label: "Low Stock" },
            { key: "in_stock" as const, label: "In Stock" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatus(item.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                status === item.key
                  ? "bg-espresso text-surface"
                  : "bg-cream/65 text-espresso hover:bg-cream"
              }`}
            >
              {item.label}
            </button>
          ))}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-espresso/15 bg-cream/55 px-3 py-1.5 text-xs font-semibold text-espresso focus:border-coral focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Categories" : c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <ArrowUpDown className="h-3.5 w-3.5 text-muted" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="rounded-lg border border-espresso/15 bg-cream/55 px-3 py-1.5 font-semibold text-espresso focus:border-coral focus:outline-none"
          >
            <option value="id">Sort: Product ID</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="stock_asc">Sort: Lowest Stock First</option>
            <option value="price_desc">Sort: Highest Price</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-coral/30 bg-surface p-6 text-sm text-coral">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-surface/70" />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-espresso/20 bg-surface p-10 text-center">
          <Package className="mx-auto mb-2 h-8 w-8 text-muted" />
          <p className="font-bold text-espresso">No products match your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleProducts.map((product) => (
            <motion.button
              key={product.product_id}
              type="button"
              whileHover={{ y: -4 }}
              onClick={() => setSelectedProductId(product.product_id)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-espresso/10 bg-surface text-left shadow-card transition hover:border-coral/50 hover:shadow-lift"
            >
              <div className="relative aspect-[4/3] w-full border-b border-espresso/10 bg-surface p-3">
                <ProductImage
                  productId={product.product_id}
                  name={product.name}
                  category={product.category}
                  className="h-full w-full rounded-xl"
                  imgClassName="group-hover:scale-105"
                />
                <span className="absolute left-5 top-5 rounded-md bg-espresso px-2 py-0.5 text-[11px] font-bold text-surface">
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
                  <h3 className="mt-1.5 text-lg font-extrabold text-espresso group-hover:text-coral">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    7d avg demand: {product.average_daily_demand} {product.unit}/day
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-espresso/10 pt-3">
                  <div>
                    <span className="block text-[11px] text-muted">Available</span>
                    <span className="text-base font-extrabold text-espresso">
                      {product.available_stock} {product.unit}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-muted">Price</span>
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

      <ProductDetailModal
        productId={selectedProductId}
        onClose={() => setSelectedProductId(null)}
      />
    </PageTransition>
  );
}
