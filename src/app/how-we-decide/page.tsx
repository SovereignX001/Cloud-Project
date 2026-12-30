import {
  BookOpen,
  Code2,
  Cpu,
  HardDrive,
  Layers,
  Network,
  Server,
  Shield,
  Sliders,
} from "lucide-react";
import {
  ABES_CLOUD_RATE_CARD,
  RECOMMENDER_THRESHOLDS,
  SYSTEM_PARAMS,
} from "@/config/cloudwise.config";
import { RECOMMENDATION_RULES } from "@/lib/recommender";

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter((r) => r.category === "service");
  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "deployment"
  );

  const systemRows = [
    {
      name: "TARGET_UTILISATION",
      value: `${SYSTEM_PARAMS.TARGET_UTILISATION} (${Math.round(
        SYSTEM_PARAMS.TARGET_UTILISATION * 100
      )}%)`,
      desc: "Target load ceiling per running instance used in capacity sizing.",
    },
    {
      name: "MIN_INSTANCES",
      value: String(SYSTEM_PARAMS.MIN_INSTANCES),
      desc: "Minimum running instances maintained at every hour.",
    },
    {
      name: "SCALE_UP_DELAY_HOURS",
      value: `${SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS} hour`,
      desc: "A newly triggered instance serves traffic only from the next hour.",
    },
    {
      name: "HOURS_PER_MONTH",
      value: `${SYSTEM_PARAMS.HOURS_PER_MONTH} hours`,
      desc: "Standard 30-day billing month (30 × 24 hours).",
    },
    {
      name: "ON_PREM_AMORTIZATION_MONTHS",
      value: `${SYSTEM_PARAMS.ON_PREM_AMORTIZATION_MONTHS} months`,
      desc: "Depreciation and break-even window for on-premise servers.",
    },
    {
      name: "SAAS_MAX_USERS",
      value: `${RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS} users`,
      desc: "Rule threshold below which steady, low-ops teams favor SaaS.",
    },
    {
      name: "SPIKY_RATIO_THRESHOLD",
      value: `${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}× peak/avg`,
      desc: "Peak-to-average ratio indicating spiky, elastic traffic.",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-0.5 text-xs font-semibold text-indigo-700">
          <Code2 className="h-3.5 w-3.5" />
          Rendered live from source code
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
          <BookOpen className="h-7 w-7 text-indigo-600" />
          How We Decide
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Every recommendation rule, sizing formula, system parameter, and ABES Cloud rate below is imported directly from{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
            src/lib/recommender.ts
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
            src/config/cloudwise.config.ts
          </code>
          . Nothing is hardcoded in the UI.
        </p>
      </div>

      {/* Sizing Formula Card */}
      <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wide text-indigo-700">
          Core Hourly Instance Sizing Formula
        </div>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs sm:text-sm text-emerald-300">
          {`instancesNeeded = Math.max(MIN_INSTANCES, Math.ceil(rps / (capacity * TARGET_UTILISATION)))`}
        </pre>
        <p className="text-xs text-slate-600">
          With{" "}
          <span className="font-mono font-semibold">
            MIN_INSTANCES = {SYSTEM_PARAMS.MIN_INSTANCES}
          </span>{" "}
          and{" "}
          <span className="font-mono font-semibold">
            TARGET_UTILISATION = {SYSTEM_PARAMS.TARGET_UTILISATION}
          </span>
          , each instance keeps a 30% headroom buffer for reliability and sudden micro-bursts.
        </p>
      </section>

      {/* Service Model Rules */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-900">
            Service Model Rules (evaluated in priority order)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {serviceRules.map((rule) => (
            <article
              key={rule.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  {rule.id} · P{rule.priority}
                </span>
                <span className="rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
                  {rule.outcome}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{rule.title}</h3>
              <code className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-indigo-700 break-words">
                {rule.condition}
              </code>
              <p className="text-xs leading-relaxed text-slate-600">
                {rule.rationale}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-600" />
          <h2 className="text-xl font-bold text-slate-900">
            Deployment Model Rules (evaluated in priority order)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {deploymentRules.map((rule) => (
            <article
              key={rule.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  {rule.id} · P{rule.priority}
                </span>
                <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-semibold text-white">
                  {rule.outcome}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{rule.title}</h3>
              <code className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-emerald-700 break-words">
                {rule.condition}
              </code>
              <p className="text-xs leading-relaxed text-slate-600">
                {rule.rationale}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* System Parameters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-900">
            Centralized System Parameters
          </h2>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Parameter</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {systemRows.map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                    {row.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                    {row.value}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">
              {ABES_CLOUD_RATE_CARD.providerName} Rate Card (INR ₹)
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Reserved IaaS: {Math.round(ABES_CLOUD_RATE_CARD.reservedIaas.discountFraction * 100)}% off, billed {ABES_CLOUD_RATE_CARD.reservedIaas.billingHoursPerMonth} hrs/month
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(["small", "medium", "large"] as const).map((key) => {
            const vm = ABES_CLOUD_RATE_CARD.iaas[key];
            const reservedRate =
              vm.hourlyRateInr * (1 - ABES_CLOUD_RATE_CARD.reservedIaas.discountFraction);
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Cpu className="h-4 w-4 text-indigo-600" />
                    {vm.label}
                  </span>
                  <span className="font-mono font-bold text-indigo-600">
                    ₹{vm.hourlyRateInr}/hr
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  {vm.vcpu} vCPU · {vm.ramGb} GB RAM · {vm.capacityRps} req/s
                </div>
                <div className="text-[11px] text-emerald-700 font-medium">
                  Reserved: ₹{reservedRate.toFixed(2)}/hr (40% off)
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500">PaaS App Instance</div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              ₹{ABES_CLOUD_RATE_CARD.paas.hourlyRateInr}/hour
            </div>
            <div className="text-[11px] text-slate-500">
              {ABES_CLOUD_RATE_CARD.paas.capacityRps} req/s · scales 1 at a time
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500">SaaS Subscription</div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              ₹{ABES_CLOUD_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo
            </div>
            <div className="text-[11px] text-slate-500">Unlimited request capacity</div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <HardDrive className="h-3.5 w-3.5" /> Storage
            </div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              ₹{ABES_CLOUD_RATE_CARD.storage.ratePerGbMonthInr}/GB-month
            </div>
            <div className="text-[11px] text-slate-500">Applied equally across options</div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Network className="h-3.5 w-3.5" /> Data Transfer Out
            </div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              ₹{ABES_CLOUD_RATE_CARD.transfer.ratePerGbInr}/GB
            </div>
            <div className="text-[11px] text-slate-500">Outbound egress bandwidth</div>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <span className="font-bold">On-Premise Server (= VM Large):</span> ₹
          {ABES_CLOUD_RATE_CARD.onPremise.capexPerServerInr.toLocaleString("en-IN")}{" "}
          one-time CapEx amortized over{" "}
          {ABES_CLOUD_RATE_CARD.onPremise.amortizationMonths} months (₹
          {(
            ABES_CLOUD_RATE_CARD.onPremise.capexPerServerInr /
            ABES_CLOUD_RATE_CARD.onPremise.amortizationMonths
          ).toFixed(2)}
          /mo) + ₹
          {ABES_CLOUD_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr.toLocaleString(
            "en-IN"
          )}
          /month power & upkeep · {ABES_CLOUD_RATE_CARD.onPremise.capacityRps} req/s per server.
        </div>
      </section>
    </div>
  );
}
