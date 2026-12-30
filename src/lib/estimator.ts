import { calculateCosts } from "@/lib/calculator";
import { recommendArchitecture } from "@/lib/recommender";
import type { EstimateResponse, WorkloadInput } from "@/lib/schemas";
import { simulateElasticity } from "@/lib/simulator";

/** Run the complete stateless estimation pipeline for a validated workload */
export function runEstimate(inputs: WorkloadInput): EstimateResponse {
  const recommendation = recommendArchitecture(inputs);
  const costs = calculateCosts(inputs);
  const simulation = simulateElasticity(inputs.trafficCurve, inputs.vmSize);

  return {
    inputs,
    recommendation,
    costs,
    simulation,
  };
}
