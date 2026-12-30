"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, FileDown, Loader2, RefreshCw, Share2 } from "lucide-react";
import { AiAutoFill } from "@/components/AiAutoFill";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { SaveScenarioModal } from "@/components/SaveScenarioModal";
import { WorkloadForm } from "@/components/WorkloadForm";
import { exportEstimatePdf } from "@/lib/pdf";
import type { EstimateResponse, WorkloadInput } from "@/lib/schemas";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

interface SimulatorClientProps {
  initialEstimate: EstimateResponse;
}

export function SimulatorClient({ initialEstimate }: SimulatorClientProps) {
  const [workload, setWorkload] = useState<WorkloadInput>(initialEstimate.inputs);
  const [estimate, setEstimate] = useState<EstimateResponse>(initialEstimate);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    "food-delivery"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(workload),
          signal: controller.signal,
        });
        const data = (await res.json()) as EstimateResponse & {
          error?: string;
          details?: Array<{ message: string }>;
        };
        if (!res.ok) {
          setError(
            data.details?.[0]?.message ??
              data.error ??
              "Failed to compute estimate."
          );
          return;
        }
        setEstimate(data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Could not reach /api/estimate. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [workload]);

  const activeTemplateName =
    WORKLOAD_TEMPLATES.find((t) => t.id === activeTemplateId)?.name ??
    "Custom Workload";

  function handleFormChange(next: WorkloadInput) {
    setActiveTemplateId(null);
    setWorkload(next);
  }

  function handleSelectTemplate(templateId: string, inputs: WorkloadInput) {
    setActiveTemplateId(templateId);
    setWorkload(inputs);
  }

  function handleAiApply(parsed: WorkloadInput) {
    setActiveTemplateId(null);
    setWorkload(parsed);
  }

  return (
    <div className="space-y-6">
      {/* Page Hero Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-0.5 text-xs font-semibold text-indigo-700">
            Cloud Hackathon 2026 · Problem 2
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Cloud Service-Model & Cost Advisor
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Compare IaaS, Reserved, Mixed Plan, PaaS, SaaS, and On-Premise costs in INR (₹),
            simulate 24-hour elastic scaling with scale-up delay, and find your 36-month break-even point.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 mr-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Recalculating…
            </span>
          )}
          <button
            type="button"
            onClick={() => exportEstimatePdf(estimate, `CloudWise - ${activeTemplateName}`)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <FileDown className="h-4 w-4" />
            Export PDF Report
          </button>
          <button
            type="button"
            onClick={() => setSaveModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            Save & Share Scenario
          </button>
        </div>
      </div>

      {/* Optional AI Plain-English Auto-Fill */}
      <AiAutoFill onApply={handleAiApply} />

      {/* Workload Form */}
      <WorkloadForm
        value={workload}
        onChange={handleFormChange}
        activeTemplateId={activeTemplateId}
        onSelectTemplate={handleSelectTemplate}
      />

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setWorkload({ ...workload })}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {/* Full Results Dashboard */}
      <ResultsDashboard estimate={estimate} />

      <SaveScenarioModal
        key={saveModalOpen ? `${activeTemplateName}-open` : "closed"}
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        workload={workload}
        defaultName={`${activeTemplateName} (${workload.users} users)`}
      />
    </div>
  );
}
