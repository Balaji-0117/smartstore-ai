import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  GitBranch,
  Layers,
} from "lucide-react";
import { AGENTS_CONFIG } from "../data/agentsConfig";
import { apiService } from "../services/api";
import type { AgentStatusApiItem } from "../types/api";
import { PageTransition, RevealSection } from "../components/MotionPrimitives";
import { StatusBadge } from "../components/StatusBadge";

export function AgentsPage() {
  const navigate = useNavigate();
  const [liveStatus, setLiveStatus] = useState<Record<string, AgentStatusApiItem>>({});

  useEffect(() => {
    apiService
      .getAgentsStatus()
      .then((items) => {
        const map: Record<string, AgentStatusApiItem> = {};
        for (const item of items) map[item.id] = item;
        setLiveStatus(map);
      })
      .catch(() => {
        // Fallback to static registry metadata when API is unreachable
      });
  }, []);

  const availableCount = AGENTS_CONFIG.filter((a) => a.status === "available").length;

  return (
    <PageTransition className="space-y-8">
      {/* Architecture Header */}
      <section className="rounded-2xl bg-espresso p-7 text-surface shadow-soft sm:p-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-lg bg-surface/10 px-3 py-1 text-xs font-bold text-peach">
              <Layers className="h-3.5 w-3.5 text-coral" />
              Multi-Agent Platform Architecture
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Specialized AI Agents, Shared Store Truth
            </h2>
            <p className="text-sm leading-relaxed text-cream/80 sm:text-base">
              Instead of one generic assistant, SmartStore AI divides supermarket operations across independent specialist agents connected directly to your SQLite database and validated Python business engines.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-surface/15 bg-surface/5 p-4 text-xs sm:w-72">
            <div>
              <span className="text-cream/70">Active Agents</span>
              <p className="mt-1 text-2xl font-extrabold text-peach">
                {availableCount} / {AGENTS_CONFIG.length}
              </p>
            </div>
            <div>
              <span className="text-cream/70">Orchestration</span>
              <p className="mt-1 text-sm font-bold text-surface">
                Independent Workspaces
              </p>
              <span className="text-[11px] text-cream/65">LangGraph Supervisor planned</span>
            </div>
          </div>
        </div>

        {/* Visual Architecture Flow Tiers */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-surface/15 bg-surface/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-peach">
              <Database className="h-4 w-4 text-coral" />
              Layer 1 • Data & Python Tools
            </div>
            <p className="mt-2 text-xs leading-relaxed text-cream/85">
              SQLite (`smartstore.db`) + deterministic `inventory_tools`, `forecasting_tools`, and `replenishment_tools` ensure zero hallucinated math.
            </p>
          </div>

          <div className="rounded-xl border border-coral/40 bg-coral/15 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-surface">
              <CheckCircle2 className="h-4 w-4 text-peach" />
              Layer 2 • Specialized Agents
            </div>
            <p className="mt-2 text-xs leading-relaxed text-cream/90">
              Each domain agent runs via LangChain + Groq with scoped `@tool` wrappers, independently testable from its dedicated workspace.
            </p>
          </div>

          <div className="rounded-xl border border-surface/15 bg-surface/5 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cream/75">
              <GitBranch className="h-4 w-4 text-peach" />
              Layer 3 • LangGraph Supervisor
            </div>
            <p className="mt-2 text-xs leading-relaxed text-cream/70">
              Planned central coordinator to route multi-domain store owner queries across all 5 tested agents.
            </p>
          </div>
        </div>
      </section>

      {/* Independent Agent Cards */}
      <RevealSection>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-xl font-extrabold tracking-tight text-espresso">
              Supermarket Agent Roster
            </h3>
            <p className="text-sm text-muted">
              Select an available agent to open its workspace, or inspect upcoming Phase 3 capabilities.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {AGENTS_CONFIG.map((agent) => {
            const Icon = agent.icon;
            const live = liveStatus[agent.id];
            const isAvailable = (live?.status || agent.status) === "available";
            const route = live?.route || agent.route;

            return (
              <motion.div
                key={agent.id}
                whileHover={isAvailable ? { y: -4 } : undefined}
                transition={{ duration: 0.18 }}
                className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                  isAvailable
                    ? "border-espresso/15 bg-surface shadow-card hover:border-coral/50 hover:shadow-lift"
                    : "border-espresso/10 bg-surface/65 opacity-90"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                        isAvailable
                          ? "bg-peach/65 text-espresso"
                          : "bg-cream text-muted"
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <StatusBadge status={isAvailable ? "Available" : "Coming Soon"} />
                  </div>

                  <div className="mt-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      {agent.shortLabel}
                    </span>
                    <h4 className="mt-0.5 text-xl font-extrabold tracking-tight text-espresso">
                      {agent.name}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {live?.description || agent.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-espresso/10 pt-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-espresso">
                      Responsibilities
                    </span>
                    <ul className="mt-2.5 space-y-1.5">
                      {(live?.responsibilities || agent.responsibilities).map((resp) => (
                        <li
                          key={resp}
                          className="flex items-center gap-2 text-xs font-medium text-espresso/85"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAvailable ? "bg-coral" : "bg-muted/60"
                            }`}
                          />
                          {resp}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-2">
                  {isAvailable && route ? (
                    <button
                      type="button"
                      onClick={() => navigate(route)}
                      className="flex w-full items-center justify-between rounded-xl bg-espresso px-4 py-3 text-sm font-bold text-surface transition hover:bg-coral"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <div className="flex w-full items-center justify-between rounded-xl border border-dashed border-espresso/20 bg-cream/60 px-4 py-3 text-xs font-bold text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Scheduled for Phase 3
                      </span>
                      <span>Coming Soon</span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </RevealSection>
    </PageTransition>
  );
}
