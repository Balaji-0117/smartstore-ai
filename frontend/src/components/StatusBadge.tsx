interface StatusBadgeProps {
  status: string;
  className?: string;
}

const STATUS_STYLES: Record<string, string> = {
  "In Stock": "bg-emerald-900/10 text-emerald-900 border-emerald-900/20",
  "STOCK SUFFICIENT": "bg-emerald-900/10 text-emerald-900 border-emerald-900/20",
  Available: "bg-emerald-900/10 text-emerald-900 border-emerald-900/20",
  available: "bg-emerald-900/10 text-emerald-900 border-emerald-900/20",
  "Low Stock": "bg-coral/15 text-coral border-coral/30",
  "REORDER REQUIRED": "bg-coral/15 text-coral border-coral/30",
  "Out of Stock": "bg-red-900/15 text-red-900 border-red-900/25",
  Overdue: "bg-red-900/15 text-red-900 border-red-900/25",
  Pending: "bg-peach/45 text-espresso border-espresso/15",
  "Partially Received": "bg-peach/65 text-espresso border-espresso/20",
  "Coming Soon": "bg-cream text-muted border-espresso/15",
  coming_soon: "bg-cream text-muted border-espresso/15",
};

const LABEL_OVERRIDES: Record<string, string> = {
  available: "Available",
  coming_soon: "Coming Soon",
  "REORDER REQUIRED": "Reorder Required",
  "STOCK SUFFICIENT": "Stock Sufficient",
};

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const style =
    STATUS_STYLES[status] || "bg-cream text-espresso border-espresso/15";
  const label = LABEL_OVERRIDES[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}
