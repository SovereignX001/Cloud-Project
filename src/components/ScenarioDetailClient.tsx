"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  FileDown,
  Loader2,
} from "lucide-react";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { ABES_CLOUD_RATE_CARD } from "@/config/cloudwise.config";
import { formatDateTime } from "@/lib/format";
import { exportEstimatePdf } from "@/lib/pdf";
import type { EstimateResponse, WorkloadInput } from "@/lib/schemas";

interface ScenarioDetail {
  id: string;
  name: string;
  createdAt: string;
  inputs: WorkloadInput;
  results: EstimateResponse;
}

export function ScenarioDetailClient({ id }: { id: string }) {
  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/scenarios/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        setStatusCode(res.status);
        const data = (await res.json()) as ScenarioDetail & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "Could not load scenario.");
          return;
        }
        setScenario(data);
      } catch {
        if (!active) return;
        setError("Network error while loading scenario.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        <span className="text-sm">Loading scenario report…</span>
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          {statusCode === 404 ? "Scenario Not Found" : "Unable to Load Scenario"}
        </h1>
        <p className="text-sm text-slate-600">
          {error ?? "This scenario ID does not exist."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Saved Scenarios
          </Link>
          <Link
            href="/"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Open Simulator
          </Link>
        </div>
      </div>
    );
  }

  const vmSpec = ABES_CLOUD_RATE_CARD.iaas[scenario.inputs.vmSize];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Saved Scenarios
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {scenario.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Saved {formatDateTime(scenario.createdAt)}
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
              ID: {scenario.id}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Share Link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => exportEstimatePdf(scenario.results, scenario.name)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <FileDown className="h-4 w-4" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Read-only input summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
          Saved Workload Inputs (Read-Only)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <div className="text-slate-400">Users</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">
              {scenario.inputs.users.toLocaleString("en-IN")}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Storage</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">
              {scenario.inputs.storageGb} GB
            </div>
          </div>
          <div>
            <div className="text-slate-400">Data Out</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">
              {scenario.inputs.dataOutGb} GB/mo
            </div>
          </div>
          <div>
            <div className="text-slate-400">VM Size</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {vmSpec?.label ?? scenario.inputs.vmSize}
            </div>
          </div>
          <div>
            <div className="text-slate-400">OS Control</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {scenario.inputs.osControlNeeded ? "Required" : "Not needed"}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Data On Campus</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {scenario.inputs.dataOnCampus ? "Yes" : "No"}
            </div>
          </div>
        </div>
      </section>

      <ResultsDashboard estimate={scenario.results} />
    </div>
  );
}
