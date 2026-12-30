"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import type { WorkloadInput } from "@/lib/schemas";

interface AiAutoFillProps {
  onApply: (workload: WorkloadInput) => void;
}

const EXAMPLE_PROMPTS = [
  "A campus ERP for 1,200 students peaking at 500 req/s in mornings, data must stay on campus, need root OS control, 500 GB storage.",
  "A food delivery startup with 3,000 users, huge lunch and dinner spikes up to 900 req/s, 1 TB storage, no OS control needed.",
];

export function AiAutoFill({ onApply }: AiAutoFillProps) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleParse(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (prompt.trim().length < 5) {
      setError("Enter at least a short sentence describing your workload.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data = (await res.json()) as {
        workload?: WorkloadInput;
        error?: string;
      };

      if (!res.ok || !data.workload) {
        setError(
          data.error ??
            "Could not parse workload description. Use a template or adjust the form manually."
        );
        return;
      }

      onApply(data.workload);
      setSuccess("Workload form auto-filled from your description.");
    } catch {
      setError("Network error while calling AI parser. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-sky-50/80 p-5 shadow-sm">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Describe your workload in plain English
              </h2>
              <p className="text-xs text-slate-500">
                Optional AI auto-fill powered by Hugging Face (uses{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-700">
                  HUGGINGFACE_API_KEY
                </code>
                )
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
            Optional
          </span>
        </div>

        <form onSubmit={handleParse} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., 1500 college users, peak 600 req/s during exams, 500 GB storage, data must stay on campus..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Parsing…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Auto-Fill Form
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-500">Try:</span>
          {EXAMPLE_PROMPTS.map((example, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setPrompt(example);
                setError(null);
                setSuccess(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-colors text-left"
            >
              {idx === 0 ? "Campus ERP prompt" : "Food delivery prompt"}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}
      </div>
    </section>
  );
}
