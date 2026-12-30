"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, GitCompareArrows, Loader2 } from "lucide-react";
import type { ScenarioListItem } from "@/components/ScenariosListClient";
import { formatInr, formatInrCompact } from "@/lib/format";
import type { EstimateResponse, WorkloadInput } from "@/lib/schemas";

interface FullScenario {
  id: string;
  name: string;
  createdAt: string;
  inputs: WorkloadInput;
  results: EstimateResponse;
}

export function CompareClient() {
  const [list, setList] = useState<ScenarioListItem[]>([]);
  const [leftId, setLeftId] = useState<string>("");
  const [rightId, setRightId] = useState<string>("");
  const [leftScenario, setLeftScenario] = useState<FullScenario | null>(null);
  const [rightScenario, setRightScenario] = useState<FullScenario | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingPair, setLoadingPair] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadList() {
      setLoadingList(true);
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
          return;
        }
        const items = data.scenarios ?? [];
        setList(items);
        if (items.length >= 1) setLeftId(items[0].id);
        if (items.length >= 2) setRightId(items[1].id);
      } catch {
        if (!active) return;
        setError("Network error while loading scenarios.");
      } finally {
        if (active) setLoadingList(false);
      }
    }
    loadList();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadPair() {
      if (!leftId && !rightId) return;
      setLoadingPair(true);
      try {
        const [lRes, rRes] = await Promise.all([
          leftId ? fetch(`/api/scenarios/${encodeURIComponent(leftId)}`) : null,
          rightId ? fetch(`/api/scenarios/${encodeURIComponent(rightId)}`) : null,
        ]);
        if (!active) return;
        setLeftScenario(lRes && lRes.ok ? ((await lRes.json()) as FullScenario) : null);
        setRightScenario(rRes && rRes.ok ? ((await rRes.json()) as FullScenario) : null);
      } finally {
        if (active) setLoadingPair(false);
      }
    }
    loadPair();
    return () => {
      active = false;
    };
  }, [leftId, rightId]);

  const compareChartData =
    leftScenario && rightScenario
      ? [
          {
            metric: "IaaS On-Demand",
            A: Math.round(
              leftScenario.results.costs.iaasOnDemandBySize[
                leftScenario.inputs.vmSize
              ].total
            ),
            B: Math.round(
              rightScenario.results.costs.iaasOnDemandBySize[
                rightScenario.inputs.vmSize
              ].total
            ),
          },
          {
            metric: "IaaS Reserved",
            A: Math.round(
              leftScenario.results.costs.iaasReservedBySize[
                leftScenario.inputs.vmSize
              ].total
            ),
            B: Math.round(
              rightScenario.results.costs.iaasReservedBySize[
                rightScenario.inputs.vmSize
              ].total
            ),
          },
          {
            metric: "Mixed Plan",
            A: Math.round(leftScenario.results.costs.mixedPlan.total),
            B: Math.round(rightScenario.results.costs.mixedPlan.total),
          },
          {
            metric: "PaaS",
            A: Math.round(leftScenario.results.costs.paas.total),
            B: Math.round(rightScenario.results.costs.paas.total),
          },
          {
            metric: "SaaS",
            A: Math.round(leftScenario.results.costs.saas.total),
            B: Math.round(rightScenario.results.costs.saas.total),
          },
          {
            metric: "On-Premise",
            A: Math.round(leftScenario.results.costs.onPremise.total),
            B: Math.round(rightScenario.results.costs.onPremise.total),
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
          <GitCompareArrows className="h-7 w-7 text-indigo-600" />
          Compare Scenarios Side-by-Side
        </h1>
        <p className="text-sm text-slate-600">
          Select any two saved scenarios to compare inputs, recommendations, monthly costs, and elasticity metrics.
        </p>
      </div>

      {loadingList && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm">Loading saved scenarios…</span>
        </div>
      )}

      {!loadingList && error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex items-start gap-3 text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
          <div className="text-xs leading-relaxed">
            <div className="font-bold text-sm mb-1">Database unavailable</div>
            {error}
          </div>
        </div>
      )}

      {!loadingList && !error && list.length < 2 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Save at least 2 scenarios to compare
          </h2>
          <p className="text-sm text-slate-500">
            You currently have {list.length} saved scenario{list.length === 1 ? "" : "s"}.
          </p>
          <Link
            href="/"
            className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Open Simulator
          </Link>
        </div>
      )}

      {!loadingList && !error && list.length >= 2 && (
        <>
          {/* Dropdown Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Scenario A
              </span>
              <select
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {list.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                Scenario B
              </span>
              <select
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {list.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loadingPair && (
            <div className="text-center text-xs text-slate-500 py-4 flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              Loading scenario details…
            </div>
          )}

          {leftScenario && rightScenario && (
            <div className="space-y-6">
              {/* Side-by-Side Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5 text-left w-1/3">Metric</th>
                      <th className="px-5 py-3.5 text-left w-1/3 text-indigo-700">
                        {leftScenario.name}
                      </th>
                      <th className="px-5 py-3.5 text-left w-1/3 text-emerald-700">
                        {rightScenario.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      {
                        label: "Service Model",
                        a: leftScenario.results.recommendation.serviceModel,
                        b: rightScenario.results.recommendation.serviceModel,
                      },
                      {
                        label: "Deployment Model",
                        a: `${leftScenario.results.recommendation.deploymentModel} Cloud`,
                        b: `${rightScenario.results.recommendation.deploymentModel} Cloud`,
                      },
                      {
                        label: "Active Users",
                        a: leftScenario.inputs.users.toLocaleString("en-IN"),
                        b: rightScenario.inputs.users.toLocaleString("en-IN"),
                      },
                      {
                        label: "Peak / Avg RPS",
                        a: `${leftScenario.results.costs.peakRps} / ${leftScenario.results.costs.avgRps}`,
                        b: `${rightScenario.results.costs.peakRps} / ${rightScenario.results.costs.avgRps}`,
                      },
                      {
                        label: "Storage / Data Out",
                        a: `${leftScenario.inputs.storageGb} GB / ${leftScenario.inputs.dataOutGb} GB`,
                        b: `${rightScenario.inputs.storageGb} GB / ${rightScenario.inputs.dataOutGb} GB`,
                      },
                      {
                        label: "Preferred VM Size",
                        a: leftScenario.inputs.vmSize.toUpperCase(),
                        b: rightScenario.inputs.vmSize.toUpperCase(),
                      },
                      {
                        label: "OS Control / Data On Campus",
                        a: `${leftScenario.inputs.osControlNeeded ? "Yes" : "No"} / ${
                          leftScenario.inputs.dataOnCampus ? "Yes" : "No"
                        }`,
                        b: `${rightScenario.inputs.osControlNeeded ? "Yes" : "No"} / ${
                          rightScenario.inputs.dataOnCampus ? "Yes" : "No"
                        }`,
                      },
                      {
                        label: "Cheapest Monthly Option",
                        a: `${formatInr(
                          leftScenario.results.costs.cheapestOption.total
                        )} (${leftScenario.results.costs.cheapestOption.label})`,
                        b: `${formatInr(
                          rightScenario.results.costs.cheapestOption.total
                        )} (${rightScenario.results.costs.cheapestOption.label})`,
                      },
                      {
                        label: "Mixed Plan (Optimal)",
                        a: `${formatInr(
                          leftScenario.results.costs.mixedPlan.total
                        )} (${
                          leftScenario.results.costs.mixedPlan.optimalReservedInstances
                        }R + ${
                          leftScenario.results.costs.mixedPlan.peakOnDemandInstances
                        }OD)`,
                        b: `${formatInr(
                          rightScenario.results.costs.mixedPlan.total
                        )} (${
                          rightScenario.results.costs.mixedPlan.optimalReservedInstances
                        }R + ${
                          rightScenario.results.costs.mixedPlan.peakOnDemandInstances
                        }OD)`,
                      },
                      {
                        label: "Over-Provisioning Waste",
                        a: `${leftScenario.results.simulation.overProvisioningWastePercent}%`,
                        b: `${rightScenario.results.simulation.overProvisioningWastePercent}%`,
                      },
                      {
                        label: "Elastic Monthly Savings",
                        a: formatInr(leftScenario.results.simulation.moneySavedMonthly),
                        b: formatInr(rightScenario.results.simulation.moneySavedMonthly),
                      },
                      {
                        label: "SLA Breach Hours",
                        a: `${leftScenario.results.simulation.slaBreachCount} hrs`,
                        b: `${rightScenario.results.simulation.slaBreachCount} hrs`,
                      },
                      {
                        label: "36-Month Break-Even",
                        a: leftScenario.results.costs.breakEven.breakEvenMonth
                          ? `Month ${leftScenario.results.costs.breakEven.breakEvenMonth}`
                          : "Cloud stays cheaper",
                        b: rightScenario.results.costs.breakEven.breakEvenMonth
                          ? `Month ${rightScenario.results.costs.breakEven.breakEvenMonth}`
                          : "Cloud stays cheaper",
                      },
                    ].map((row) => (
                      <tr key={row.label} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 text-xs font-semibold text-slate-600">
                          {row.label}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {row.a}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {row.b}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Monthly Cost Grouped Bar Chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Monthly Total Cost Comparison (INR)
                </h2>
                <div className="h-80 w-full">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={compareChartData}
                        margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="metric"
                          tick={{ fontSize: 11, fill: "#475569" }}
                        />
                        <YAxis
                          tickFormatter={(v: number) => formatInrCompact(v)}
                          tick={{ fontSize: 11, fill: "#475569" }}
                          width={74}
                        />
                        <Tooltip
                          formatter={(value: number, name: string) => [
                            formatInr(value),
                            name === "A" ? leftScenario.name : rightScenario.name,
                          ]}
                          contentStyle={{
                            borderRadius: 12,
                            border: "1px solid #e2e8f0",
                            fontSize: 12,
                          }}
                        />
                        <Legend
                          formatter={(value: string) =>
                            value === "A" ? leftScenario.name : rightScenario.name
                          }
                          wrapperStyle={{ fontSize: 12 }}
                        />
                        <Bar dataKey="A" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="B" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full w-full rounded-xl bg-slate-50 animate-pulse" />
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
