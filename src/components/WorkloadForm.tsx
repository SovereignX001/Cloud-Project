"use client";

import {
  Activity,
  Cpu,
  HardDrive,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Zap,
} from "lucide-react";
import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMS,
  type VmSizeKey,
} from "@/config/cloudwise.config";
import type { WorkloadInput } from "@/lib/schemas";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  activeTemplateId?: string | null;
  onSelectTemplate: (templateId: string, inputs: WorkloadInput) => void;
}

const VM_SIZES: VmSizeKey[] = ["small", "medium", "large"];

export function WorkloadForm({
  value,
  onChange,
  activeTemplateId,
  onSelectTemplate,
}: WorkloadFormProps) {
  const maxRpsInCurve = Math.max(...value.trafficCurve, 100);
  const sliderMax = Math.max(1000, Math.ceil(maxRpsInCurve / 200) * 200);

  function updateField<K extends keyof WorkloadInput>(
    key: K,
    nextVal: WorkloadInput[K]
  ) {
    onChange({ ...value, [key]: nextVal });
  }

  function updateHourRps(hour: number, raw: number) {
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(100000, raw)) : 0;
    const nextCurve = [...value.trafficCurve];
    nextCurve[hour] = Math.round(clamped);
    updateField("trafficCurve", nextCurve);
  }

  function scaleCurve(multiplier: number) {
    const nextCurve = value.trafficCurve.map((rps) =>
      Math.max(0, Math.min(100000, Math.round(rps * multiplier)))
    );
    updateField("trafficCurve", nextCurve);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
      {/* Header + Templates */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Workload Parameters
            </h2>
            <p className="text-xs text-slate-500">
              Configure your startup workload or load a one-click preset below
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {WORKLOAD_TEMPLATES.map((template) => {
            const isSelected = activeTemplateId === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => onSelectTemplate(template.id, template.inputs)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500"
                    : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-slate-900">
                    {template.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      isSelected
                        ? "bg-indigo-600 text-white"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {template.badge}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-slate-500">
                  {template.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Numeric Core Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            Active Users
          </span>
          <input
            type="number"
            min={1}
            max={1000000}
            value={value.users}
            onChange={(e) =>
              updateField(
                "users",
                Math.max(1, Math.min(1000000, Number(e.target.value) || 1))
              )
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <span className="text-[11px] text-slate-400">
            SaaS bills ₹{ABES_CLOUD_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <HardDrive className="h-3.5 w-3.5 text-slate-400" />
            Storage (GB)
          </span>
          <input
            type="number"
            min={0}
            max={1000000}
            value={value.storageGb}
            onChange={(e) =>
              updateField(
                "storageGb",
                Math.max(0, Math.min(1000000, Number(e.target.value) || 0))
              )
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <span className="text-[11px] text-slate-400">
            ₹{ABES_CLOUD_RATE_CARD.storage.ratePerGbMonthInr} per GB-month
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Network className="h-3.5 w-3.5 text-slate-400" />
            Data Transfer Out (GB)
          </span>
          <input
            type="number"
            min={0}
            max={1000000}
            value={value.dataOutGb}
            onChange={(e) =>
              updateField(
                "dataOutGb",
                Math.max(0, Math.min(1000000, Number(e.target.value) || 0))
              )
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <span className="text-[11px] text-slate-400">
            ₹{ABES_CLOUD_RATE_CARD.transfer.ratePerGbInr} per GB egress
          </span>
        </label>
      </div>

      {/* VM Size Selector */}
      <div className="space-y-2.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Cpu className="h-3.5 w-3.5 text-slate-400" />
          Preferred IaaS VM Size (used for Elasticity Simulator & Mixed Plan)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {VM_SIZES.map((size) => {
            const spec = ABES_CLOUD_RATE_CARD.iaas[size];
            const selected = value.vmSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => updateField("vmSize", size)}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  selected
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-slate-900 capitalize">
                    {size} VM
                  </span>
                  <span className="text-sm font-bold text-indigo-600">
                    ₹{spec.hourlyRateInr}/hr
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {spec.vcpu} vCPU · {spec.ramGb} GB RAM
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-600">
                  Capacity: {spec.capacityRps} req/s (
                  {Math.round(spec.capacityRps * SYSTEM_PARAMS.TARGET_UTILISATION)}{" "}
                  eff. @ {Math.round(SYSTEM_PARAMS.TARGET_UTILISATION * 100)}%)
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Requirement Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={value.osControlNeeded}
          onClick={() => updateField("osControlNeeded", !value.osControlNeeded)}
          className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
            value.osControlNeeded
              ? "border-indigo-500 bg-indigo-50/60"
              : "border-slate-200 bg-slate-50/40 hover:bg-white"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Zap
              className={`h-4 w-4 ${
                value.osControlNeeded ? "text-indigo-600" : "text-slate-400"
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-slate-900">
                OS-level control needed
              </div>
              <div className="text-[11px] text-slate-500">
                Custom kernel, root access, system packages
              </div>
            </div>
          </div>
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
              value.osControlNeeded ? "bg-indigo-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                value.osControlNeeded ? "translate-x-4.5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={value.dataOnCampus}
          onClick={() => updateField("dataOnCampus", !value.dataOnCampus)}
          className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
            value.dataOnCampus
              ? "border-indigo-500 bg-indigo-50/60"
              : "border-slate-200 bg-slate-50/40 hover:bg-white"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`h-4 w-4 ${
                value.dataOnCampus ? "text-indigo-600" : "text-slate-400"
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-slate-900">
                Data must stay on campus
              </div>
              <div className="text-[11px] text-slate-500">
                Compliance / residency restricts public storage
              </div>
            </div>
          </div>
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
              value.dataOnCampus ? "bg-indigo-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                value.dataOnCampus ? "translate-x-4.5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
      </div>

      {/* 24-Hour Traffic Curve Editor */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-semibold text-slate-800">
              24-Hour Traffic Curve (Requests / Second)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scaleCurve(0.5)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
            >
              0.5×
            </button>
            <button
              type="button"
              onClick={() => scaleCurve(1.5)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
            >
              1.5×
            </button>
            <button
              type="button"
              onClick={() => scaleCurve(2)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
            >
              2×
            </button>
          </div>
        </div>

        {/* Visual Mini Sparkbar Preview */}
        <div className="flex items-end gap-1 h-16 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
          {value.trafficCurve.map((rps, hour) => {
            const pct = maxRpsInCurve > 0 ? Math.max(4, (rps / maxRpsInCurve) * 100) : 4;
            return (
              <div
                key={hour}
                className="flex-1 h-full flex flex-col justify-end group relative"
                title={`${hour.toString().padStart(2, "0")}:00 — ${rps} req/s`}
              >
                <div
                  className="w-full rounded-t bg-indigo-500/80 group-hover:bg-indigo-600 transition-all"
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* 24 Hour Sliders + Inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {value.trafficCurve.map((rps, hour) => (
            <div
              key={hour}
              className="rounded-xl border border-slate-200 bg-slate-50/40 px-2.5 py-2 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] font-semibold text-slate-600">
                  {hour.toString().padStart(2, "0")}h
                </span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={rps}
                  onChange={(e) => updateHourRps(hour, Number(e.target.value))}
                  aria-label={`Hour ${hour} requests per second`}
                  className="w-16 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-right font-mono text-[11px] font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <input
                type="range"
                min={0}
                max={sliderMax}
                step={5}
                value={Math.min(rps, sliderMax)}
                onChange={(e) => updateHourRps(hour, Number(e.target.value))}
                aria-label={`Slider for hour ${hour}`}
                className="w-full h-1.5 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
