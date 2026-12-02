import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileBarChart2,
  LayoutDashboard,
  Menu,
  Package,
  Settings as SettingsIcon,
  TrendingUp,
  X,
} from "lucide-react";
import { apiService } from "../services/api";
import type { HealthResponse } from "../types/api";

interface DashboardLayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Products", path: "/products", icon: Package },
  { label: "Inventory", path: "/inventory", icon: Boxes },
  { label: "Demand Forecasting", path: "/forecasting", icon: TrendingUp },
  { label: "AI Agents", path: "/agents", icon: Cpu },
  { label: "Reports", path: "/reports", icon: FileBarChart2 },
  { label: "Settings", path: "/settings", icon: SettingsIcon },
];

function BrandLogo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex items-center gap-3 overflow-hidden">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral text-surface shadow-sm">
        {/* Clean geometric retail stack emblem */}
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="7" rx="1.5" opacity="0.75" />
          <rect x="4" y="13" width="16" height="7" rx="1.5" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <span className="block truncate text-base font-extrabold tracking-tight text-surface">
            SmartStore AI
          </span>
          <span className="block truncate text-[11px] font-medium text-peach/80">
            Supermarket Suite
          </span>
        </div>
      )}
    </div>
  );
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    apiService
      .getHealth()
      .then(setHealth)
      .catch(() =>
        setHealth({
          status: "offline",
          database_connected: false,
          llm_configured: false,
          llm_model: null,
        })
      );
  }, []);

  const currentNav =
    NAV_ITEMS.find((item) => item.path === location.pathname) || NAV_ITEMS[0];

  const todayFormatted = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="flex min-h-screen bg-cream text-espresso">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 84 : 264 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col justify-between bg-espresso p-4 text-surface lg:flex"
      >
        <div className="space-y-7">
          <div className="flex items-center justify-between px-1 pt-1">
            <BrandLogo collapsed={collapsed} />
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-surface/15 text-cream/80 transition hover:bg-surface/10 hover:text-surface"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="space-y-1.5" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-coral text-surface shadow-sm"
                        : "text-cream/80 hover:bg-surface/10 hover:text-surface"
                    } ${collapsed ? "justify-center" : ""}`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Backend Status Footer */}
        <div
          className={`rounded-xl border border-surface/10 bg-surface/5 p-3 ${
            collapsed ? "text-center" : ""
          }`}
        >
          <div
            className={`flex items-center gap-2 ${collapsed ? "justify-center" : ""}`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                health?.database_connected ? "bg-emerald-400" : "bg-coral"
              }`}
            />
            {!collapsed && (
              <span className="text-xs font-semibold text-surface">
                {health?.database_connected ? "API & SQLite Live" : "Backend Offline"}
              </span>
            )}
          </div>
          {!collapsed && (
            <p className="mt-1 truncate text-[11px] text-peach/75">
              {health?.llm_configured
                ? `Groq: ${health.llm_model || "Configured"}`
                : "Groq key unconfigured"}
            </p>
          )}
        </div>
      </motion.aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-espresso/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 flex-col justify-between bg-espresso p-5 text-surface"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <BrandLogo collapsed={false} />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface/15 text-surface"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/"}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                            isActive
                              ? "bg-coral text-surface"
                              : "text-cream/85 hover:bg-surface/10"
                          }`
                        }
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              <div className="rounded-xl border border-surface/15 bg-surface/5 p-3 text-xs">
                <span className="font-semibold">
                  {health?.database_connected ? "SQLite Connected" : "API Disconnected"}
                </span>
                <span className="mt-0.5 block text-peach/75">
                  {health?.llm_configured ? "Groq Agent Engine Ready" : "LLM Offline"}
                </span>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-espresso/10 bg-surface/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-espresso/15 bg-cream/60 text-espresso lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-muted">
                SmartStore AI Platform
              </span>
              <h1 className="text-base font-extrabold tracking-tight text-espresso sm:text-lg">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-lg border border-espresso/10 bg-cream/70 px-3 py-1.5 text-xs font-semibold text-espresso sm:inline-block">
              {todayFormatted}
            </span>
            <NavLink
              to="/agents"
              className="inline-flex items-center gap-2 rounded-lg bg-espresso px-3.5 py-2 text-xs font-bold text-surface transition hover:bg-coral"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Agent Architecture</span>
              <span className="sm:hidden">Agents</span>
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
