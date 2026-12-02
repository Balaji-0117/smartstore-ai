import { useEffect, useState } from "react";
import { CheckCircle2, Database, MousePointer, Server, ShieldCheck } from "lucide-react";
import { apiService } from "../services/api";
import type { HealthResponse } from "../types/api";
import { PageTransition } from "../components/MotionPrimitives";

interface SettingsPageProps {
  customCursorEnabled: boolean;
  onToggleCustomCursor: (val: boolean) => void;
}

export function SettingsPage({
  customCursorEnabled,
  onToggleCustomCursor,
}: SettingsPageProps) {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition className="space-y-6">
      <div className="rounded-2xl bg-espresso p-7 text-surface shadow-soft">
        <span className="text-xs font-bold uppercase tracking-wider text-peach">
          System Configuration
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Platform Diagnostics & Interface Settings
        </h2>
        <p className="mt-1 text-sm text-cream/80">
          Inspect live backend connectivity and customize desktop interaction preferences. API keys remain secured in `.env` on the server.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Backend Status Card */}
        <div className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <Server className="h-5 w-5 text-coral" />
            <h3 className="text-lg font-extrabold text-espresso">Backend Services</h3>
          </div>

          {loading ? (
            <div className="h-28 animate-pulse rounded-xl bg-cream/70" />
          ) : (
            <dl className="divide-y divide-espresso/10 text-sm">
              <div className="flex items-center justify-between py-3">
                <dt className="flex items-center gap-2 text-muted">
                  <Database className="h-4 w-4" /> SQLite Database
                </dt>
                <dd className="font-bold text-espresso">
                  {health?.database_connected ? "Connected" : "Unavailable"}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="flex items-center gap-2 text-muted">
                  <ShieldCheck className="h-4 w-4" /> Groq LLM Environment
                </dt>
                <dd className="font-bold text-espresso">
                  {health?.llm_configured
                    ? `Configured (${health.llm_model})`
                    : "Not Configured"}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="flex items-center gap-2 text-muted">
                  <CheckCircle2 className="h-4 w-4" /> API Health
                </dt>
                <dd className="font-bold uppercase text-coral">
                  {health?.status || "Offline"}
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* UI Preferences Card */}
        <div className="rounded-2xl border border-espresso/10 bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <MousePointer className="h-5 w-5 text-coral" />
            <h3 className="text-lg font-extrabold text-espresso">
              Interaction & Accessibility
            </h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-espresso/10 bg-cream/50 p-4">
              <div className="pr-4">
                <p className="text-sm font-bold text-espresso">
                  Custom Desktop Pointer
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Subtle interactive ring cursor on fine-pointer desktops. Automatically disabled on touch devices and when reduced motion is active.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={customCursorEnabled}
                onClick={() => onToggleCustomCursor(!customCursorEnabled)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                  customCursorEnabled ? "bg-coral" : "bg-espresso/25"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-surface shadow transition ${
                    customCursorEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
