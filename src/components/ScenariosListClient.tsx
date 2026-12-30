"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  FolderKanban,
  GitCompareArrows,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { formatDateTime, formatInr } from "@/lib/format";

export interface ScenarioListItem {
  id: string;
  name: string;
  createdAt: string;
  summary: {
    users: number | null;
    vmSize: string | null;
    peakRps: number | null;
    serviceModel: string | null;
    deploymentModel: string | null;
    cheapestOptionLabel: string | null;
    cheapestMonthlyTotal: number | null;
    slaBreachCount: number | null;
    overProvisioningWastePercent: number | null;
    breakEvenMonth: number | null;
  };
}

export function ScenariosListClient() {
  const [scenarios, setScenarios] = useState<ScenarioListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/scenarios", { cache: "no-store" });
        const data = (await res.json()) as {
          scenarios?: ScenarioListItem[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "Failed to load saved scenarios.");
          setScenarios([]);
          return;
        }
        setScenarios(data.scenarios ?? []);
      } catch {
        if (!active) return;
        setError("Network error while loading scenarios.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = scenarios.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.summary.serviceModel ?? "").toLowerCase().includes(q) ||
      (item.summary.deploymentModel ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600">
            Browse scenarios saved to PostgreSQL, open shareable reports, or compare two side-by-side.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/compare"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <GitCompareArrows className="h-4 w-4" />
            Compare
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Simulation
          </Link>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by scenario name or model…"
          className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          <span className="text-sm">Loading scenarios from PostgreSQL…</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 flex items-start gap-3 text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold">Database connection required</h3>
            <p className="text-xs leading-relaxed text-amber-800">{error}</p>
            <p className="text-xs text-amber-700 pt-1">
              Once your Neon or Supabase{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                DATABASE_URL
              </code>{" "}
              is pasted into{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                .env.local
              </code>
              , run{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                npx prisma db push
              </code>{" "}
              to sync tables locally.
            </p>
          </div>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {scenarios.length === 0 ? "No saved scenarios yet" : "No matching scenarios"}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {scenarios.length === 0
              ? "Run a simulation on the Simulator page and click Save & Share Scenario to create a persistent report."
              : "Try clearing your search filter to see all saved scenarios."}
          </p>
          {scenarios.length === 0 && (
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go to Simulator
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <Link
              key={item.id}
              href={`/scenario/${item.id}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-400 hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2">
                    {item.name}
                  </h3>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {item.summary.serviceModel && (
                    <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {item.summary.serviceModel}
                    </span>
                  )}
                  {item.summary.deploymentModel && (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {item.summary.deploymentModel} Cloud
                    </span>
                  )}
                  {item.summary.vmSize && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 capitalize">
                      {item.summary.vmSize} VM
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-400 text-[11px]">Lowest / Mo</div>
                    <div className="font-mono font-bold text-slate-900">
                      {item.summary.cheapestMonthlyTotal !== null
                        ? formatInr(item.summary.cheapestMonthlyTotal)
                        : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[11px]">SLA Breaches</div>
                    <div
                      className={`font-mono font-bold ${
                        (item.summary.slaBreachCount ?? 0) > 0
                          ? "text-rose-600"
                          : "text-emerald-600"
                      }`}
                    >
                      {item.summary.slaBreachCount ?? "—"} hrs
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[11px]">Users / Peak RPS</div>
                    <div className="font-mono font-medium text-slate-700">
                      {item.summary.users ?? "—"} / {item.summary.peakRps ?? "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[11px]">Break-Even</div>
                    <div className="font-mono font-medium text-slate-700">
                      {item.summary.breakEvenMonth
                        ? `Month ${item.summary.breakEvenMonth}`
                        : "Cloud wins"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Calendar className="h-3 w-3" />
                {formatDateTime(item.createdAt)}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
