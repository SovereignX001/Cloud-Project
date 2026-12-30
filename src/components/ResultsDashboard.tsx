"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  PiggyBank,
  Server,
  Shield,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatInr, formatInrCompact, formatNumber } from "@/lib/format";
import type { EstimateResponse } from "@/lib/schemas";

interface ResultsDashboardProps {
  estimate: EstimateResponse;
}

function shortOptionLabel(id: string, fallback: string): string {
  if (id.startsWith("iaas-ondemand")) return "IaaS On-Demand";
  if (id.startsWith("iaas-reserved")) return "IaaS Reserved";
  if (id.startsWith("iaas-mixed")) return "Mixed (Optimal)";
  if (id === "paas") return "PaaS";
  if (id === "saas") return "SaaS";
  if (id === "on-premise") return "On-Premise";
  return fallback;
}

export function ResultsDashboard({ estimate }: ResultsDashboardProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { recommendation, costs, simulation } = estimate;

  const costChartData = costs.summaryOptions.map((opt) => ({
    name: shortOptionLabel(opt.id, opt.label),
    Compute: Math.round(opt.compute),
    Storage: Math.round(opt.storage),
    Transfer: Math.round(opt.transfer),
    total: Math.round(opt.total),
  }));

  const breakEvenChartData = costs.breakEven.points.map((pt) => ({
    month: `M${pt.month}`,
    monthNum: pt.month,
    OnPremise: Math.round(pt.onPremCumulative),
    CheapestCloud: Math.round(pt.cheapestCloudCumulative),
  }));

  const breachHourSet = new Set(simulation.slaBreachHours);

  return (
    <div className="space-y-6">
      {/* Recommendation Card */}
      <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 border border-indigo-400/40 px-3 py-1 text-xs font-semibold text-indigo-200">
                <Award className="h-3.5 w-3.5" />
                Recommended Architecture
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-mono text-slate-300">
                Rules: {recommendation.triggeredRuleIds.join(" + ")}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {recommendation.serviceModel}
              </h2>
              <span className="text-slate-400 font-light">on</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-300">
                {recommendation.deploymentModel} Cloud
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-white/8 border border-white/10 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-300 mb-1">
                  <Layers className="h-3.5 w-3.5" />
                  Service Model Reasoning
                </div>
                <p className="text-xs leading-relaxed text-slate-200">
                  {recommendation.serviceReason}
                </p>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/10 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300 mb-1">
                  <Shield className="h-3.5 w-3.5" />
                  Deployment Model Reasoning
                </div>
                <p className="text-xs leading-relaxed text-slate-200">
                  {recommendation.deploymentReason}
                </p>
              </div>
            </div>
          </div>

          <div className="shrink-0 rounded-xl bg-white/10 border border-white/15 p-4 min-w-[210px] space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
              Lowest Monthly Option
            </div>
            <div className="text-2xl font-bold text-white">
              {formatInr(costs.cheapestOption.total)}
              <span className="text-xs font-normal text-slate-300">/mo</span>
            </div>
            <div className="text-xs font-medium text-emerald-300">
              {costs.cheapestOption.label}
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between text-[11px] text-slate-300">
              <span>Peak RPS</span>
              <span className="font-mono font-semibold text-white">
                {formatNumber(recommendation.workloadMetrics.peakRps)}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-300">
              <span>Peak / Avg Ratio</span>
              <span className="font-mono font-semibold text-white">
                {recommendation.workloadMetrics.spikyRatio}×
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Elasticity KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              Over-Provisioning Waste
            </span>
            <TrendingDown className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {simulation.overProvisioningWastePercent}%
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Idle capacity avoided vs fixed {simulation.fixedPeakInstances}-VM peak fleet
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              Monthly Savings (Elastic)
            </span>
            <PiggyBank className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-indigo-600">
            {formatInr(simulation.moneySavedMonthly)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            vs {formatInr(simulation.fixedPeakMonthlyComputeInr)} fixed peak compute
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              SLA Breach Hours
            </span>
            {simulation.slaBreachCount > 0 ? (
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
          </div>
          <div
            className={`text-2xl font-bold ${
              simulation.slaBreachCount > 0 ? "text-rose-600" : "text-emerald-600"
            }`}
          >
            {simulation.slaBreachCount}{" "}
            <span className="text-sm font-medium text-slate-400">/ 24h</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 truncate">
            {simulation.slaBreachCount > 0
              ? `Hours: ${simulation.slaBreachHours
                  .map((h) => `${h.toString().padStart(2, "0")}h`)
                  .join(", ")}`
              : "Zero breaches with current traffic ramp"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              Optimal Mixed Split
            </span>
            <Server className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {costs.mixedPlan.optimalReservedInstances}R +{" "}
            {costs.mixedPlan.peakOnDemandInstances}OD
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Saves {formatInr(costs.mixedPlan.savingsVsOnDemandInr)}/mo (
            {costs.mixedPlan.savingsVsOnDemandPercent}%) vs pure On-Demand
          </p>
        </div>
      </section>

      {/* Monthly Cost Comparison Table + Stacked Bar Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Monthly Cost Comparison (30-Day Month)
            </h3>
            <p className="text-xs text-slate-500">
              Compute, Storage ({formatInr(costs.storageCost)}), and Data Transfer Out (
              {formatInr(costs.transferCost)}) broken out separately in INR
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 w-fit">
            Optimal Mixed Plan: {formatInr(costs.mixedPlan.total)}/mo
          </span>
        </div>

        {/* Stacked Bar Chart */}
        <div className="h-80 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={costChartData}
                margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  tickFormatter={(v: number) => formatInrCompact(v)}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  width={72}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatInr(value),
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Compute" stackId="a" fill="#4f46e5" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Transfer" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-xl bg-slate-50 animate-pulse" />
          )}
        </div>

        {/* Breakdown Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Hosting Option</th>
                <th className="px-4 py-3 text-right">Peak Units</th>
                <th className="px-4 py-3 text-right">Compute</th>
                <th className="px-4 py-3 text-right">Storage</th>
                <th className="px-4 py-3 text-right">Transfer</th>
                <th className="px-4 py-3 text-right">Total / Mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costs.summaryOptions.map((opt) => {
                const isCheapest = opt.id === costs.cheapestOption.id;
                const isMixed = opt.category === "iaas-mixed";
                return (
                  <tr
                    key={opt.id}
                    className={
                      isCheapest
                        ? "bg-emerald-50/70 font-medium"
                        : isMixed
                        ? "bg-indigo-50/40"
                        : "hover:bg-slate-50/60"
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {opt.label}
                        </span>
                        {isCheapest && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Cheapest
                          </span>
                        )}
                        {isMixed && !isCheapest && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Optimal Mix
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {opt.notes}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                      {opt.category === "saas" ? "Unlimited" : opt.peakInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                      {formatInr(opt.compute)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                      {formatInr(opt.storage)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                      {formatInr(opt.transfer)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-bold text-slate-900">
                      {formatInr(opt.total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 24-Hour Elasticity Simulator Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              24-Hour Elasticity Simulator ({simulation.instanceLabel})
            </h3>
            <p className="text-xs text-slate-500">
              Compares <span className="font-medium text-indigo-600">instances needed</span>,{" "}
              <span className="font-medium text-emerald-600">instances active</span>{" "}
              (with {simulation.scaleUpDelayHours}-hour scale-up delay), and{" "}
              <span className="font-medium text-slate-500">fixed peak provisioning</span>. Red bands mark SLA breaches.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            Scale-up delay: {simulation.scaleUpDelayHours}h
          </div>
        </div>

        <div className="h-80 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={simulation.hourly}
                margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                {simulation.hourly
                  .filter((pt) => pt.slaBreach)
                  .map((pt) => {
                    const prevLabel =
                      pt.hour > 0
                        ? simulation.hourly[pt.hour - 1].hourLabel
                        : pt.hourLabel;
                    const nextLabel =
                      pt.hour < simulation.hourly.length - 1
                        ? simulation.hourly[pt.hour + 1].hourLabel
                        : pt.hourLabel;
                    return (
                      <ReferenceArea
                        key={pt.hour}
                        x1={prevLabel}
                        x2={nextLabel}
                        fill="#fecdd3"
                        fillOpacity={0.45}
                      />
                    );
                  })}
                <XAxis
                  dataKey="hourLabel"
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  label={{
                    value: "Instances",
                    angle: -90,
                    position: "insideLeft",
                    style: { fontSize: 11, fill: "#64748b" },
                  }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as (typeof simulation.hourly)[number];
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-md text-xs space-y-1">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span>{pt.hourLabel}</span>
                          {pt.slaBreach && (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                              SLA Breach
                            </span>
                          )}
                        </div>
                        <div className="text-slate-600">
                          Traffic: <span className="font-mono font-semibold">{pt.rps} req/s</span>
                        </div>
                        <div className="text-indigo-700">
                          Needed: <span className="font-mono font-semibold">{pt.instancesNeeded}</span>
                        </div>
                        <div className={pt.slaBreach ? "text-rose-600 font-semibold" : "text-emerald-700"}>
                          Active: <span className="font-mono font-semibold">{pt.instancesActive}</span>
                        </div>
                        <div className="text-slate-500">
                          Fixed Peak: <span className="font-mono font-semibold">{pt.fixedPeakInstances}</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="stepAfter"
                  dataKey="fixedPeakInstances"
                  name="Fixed Peak"
                  stroke="#94a3b8"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="stepAfter"
                  dataKey="instancesNeeded"
                  name="Instances Needed"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="stepAfter"
                  dataKey="instancesActive"
                  name="Instances Active"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={(props) => {
                    const { cx, cy, payload } = props as {
                      cx?: number;
                      cy?: number;
                      payload?: { hour: number; slaBreach: boolean };
                    };
                    if (!cx || !cy || !payload || !breachHourSet.has(payload.hour)) {
                      return <circle key={payload?.hour ?? "none"} r={0} />;
                    }
                    return (
                      <circle
                        key={`breach-${payload.hour}`}
                        cx={cx}
                        cy={cy}
                        r={5}
                        fill="#e11d48"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    );
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-xl bg-slate-50 animate-pulse" />
          )}
        </div>
      </section>

      {/* 36-Month Break-Even Analysis Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              36-Month Break-Even Analysis (Bonus)
            </h3>
            <p className="text-xs text-slate-500">
              Cumulative total spend: On-Premise ({costs.breakEven.onPremServers} servers,{" "}
              {formatInr(costs.breakEven.onPremUpfrontCapex)} upfront +{" "}
              {formatInr(costs.breakEven.onPremMonthlyRecurring)}/mo) vs. cheapest Cloud (
              {costs.breakEven.cheapestCloudLabel} at{" "}
              {formatInr(costs.breakEven.cheapestCloudMonthlyTotal)}/mo)
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0 border ${
              costs.breakEven.breakEvenMonth
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            {costs.breakEven.breakEvenMonth
              ? `Break-Even at Month ${costs.breakEven.breakEvenMonth}`
              : "Cloud stays cheaper for all 36 months"}
          </div>
        </div>

        <div className="h-80 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={breakEvenChartData}
                margin={{ top: 12, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  interval={2}
                />
                <YAxis
                  tickFormatter={(v: number) => formatInrCompact(v)}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  width={76}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatInr(value),
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {costs.breakEven.breakEvenMonth && (
                  <ReferenceLine
                    x={`M${costs.breakEven.breakEvenMonth}`}
                    stroke="#d97706"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                    label={{
                      value: `Break-even M${costs.breakEven.breakEvenMonth}`,
                      position: "top",
                      fill: "#b45309",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="OnPremise"
                  name="On-Premise Cumulative"
                  stroke="#e11d48"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="CheapestCloud"
                  name={`Cheapest Cloud (${shortOptionLabel(
                    costs.breakEven.cheapestCloudOptionId,
                    costs.breakEven.cheapestCloudLabel
                  )})`}
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-xl bg-slate-50 animate-pulse" />
          )}
        </div>
      </section>
    </div>
  );
}
