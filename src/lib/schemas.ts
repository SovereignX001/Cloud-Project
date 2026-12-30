import { z } from "zod";
import { SYSTEM_PARAMS, type VmSizeKey } from "@/config/cloudwise.config";

export const vmSizeSchema = z.enum(["small", "medium", "large"]);

export const workloadInputSchema = z.object({
  users: z
    .number({ message: "Users must be a number" })
    .int("Users must be a whole number")
    .min(1, "At least 1 user is required")
    .max(1_000_000, "Users cannot exceed 1,000,000"),
  trafficCurve: z
    .array(
      z
        .number({ message: "Each hourly RPS value must be a number" })
        .min(0, "RPS cannot be negative")
        .max(100_000, "RPS cannot exceed 100,000")
    )
    .length(
      SYSTEM_PARAMS.HOURS_PER_DAY,
      `Traffic curve must contain exactly ${SYSTEM_PARAMS.HOURS_PER_DAY} hourly values`
    ),
  storageGb: z
    .number({ message: "Storage must be a number" })
    .min(0, "Storage cannot be negative")
    .max(1_000_000, "Storage cannot exceed 1,000,000 GB"),
  dataOutGb: z
    .number({ message: "Data transfer out must be a number" })
    .min(0, "Data transfer cannot be negative")
    .max(1_000_000, "Data transfer cannot exceed 1,000,000 GB"),
  osControlNeeded: z.boolean(),
  dataOnCampus: z.boolean(),
  vmSize: vmSizeSchema,
});

export type WorkloadInput = z.infer<typeof workloadInputSchema>;

export const saveScenarioSchema = workloadInputSchema.extend({
  name: z
    .string({ message: "Scenario name is required" })
    .trim()
    .min(2, "Scenario name must be at least 2 characters")
    .max(100, "Scenario name must be 100 characters or fewer"),
});

export type SaveScenarioInput = z.infer<typeof saveScenarioSchema>;

export interface CostOptionBreakdown {
  id: string;
  label: string;
  category: "iaas-ondemand" | "iaas-reserved" | "iaas-mixed" | "paas" | "saas" | "on-premise";
  vmSize?: VmSizeKey;
  capacityRps: number | null;
  peakInstances: number;
  monthlyInstanceHours: number;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  notes: string;
}

export interface MixedPlanCandidate {
  reservedInstances: number;
  compute: number;
  total: number;
}

export interface MixedPlanResult {
  vmSize: VmSizeKey;
  peakInstances: number;
  optimalReservedInstances: number;
  peakOnDemandInstances: number;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  pureOnDemandTotal: number;
  savingsVsOnDemandInr: number;
  savingsVsOnDemandPercent: number;
  candidates: MixedPlanCandidate[];
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulative: number;
  cheapestCloudCumulative: number;
  difference: number;
}

export interface BreakEvenAnalysis {
  onPremServers: number;
  onPremUpfrontCapex: number;
  onPremMonthlyRecurring: number;
  cheapestCloudOptionId: string;
  cheapestCloudLabel: string;
  cheapestCloudMonthlyTotal: number;
  breakEvenMonth: number | null;
  points: BreakEvenPoint[];
}

export interface CostCalculationResult {
  storageCost: number;
  transferCost: number;
  peakRps: number;
  avgRps: number;
  minRps: number;
  selectedVmSize: VmSizeKey;
  options: CostOptionBreakdown[];
  summaryOptions: CostOptionBreakdown[];
  iaasOnDemandBySize: Record<VmSizeKey, CostOptionBreakdown>;
  iaasReservedBySize: Record<VmSizeKey, CostOptionBreakdown>;
  paas: CostOptionBreakdown;
  saas: CostOptionBreakdown;
  onPremise: CostOptionBreakdown;
  mixedPlan: MixedPlanResult;
  cheapestOption: CostOptionBreakdown;
  cheapestCloudOption: CostOptionBreakdown;
  breakEven: BreakEvenAnalysis;
}

export interface HourlySimulationPoint {
  hour: number;
  hourLabel: string;
  rps: number;
  instancesNeeded: number;
  instancesActive: number;
  fixedPeakInstances: number;
  slaBreach: boolean;
  effectiveCapacityActiveRps: number;
  effectiveCapacityNeededRps: number;
}

export interface SimulationSummary {
  vmSize: VmSizeKey;
  instanceLabel: string;
  instanceCapacityRps: number;
  effectiveCapacityPerInstanceRps: number;
  hourlyRateInr: number;
  scaleUpDelayHours: number;
  fixedPeakInstances: number;
  elasticInstanceHoursPerDay: number;
  fixedPeakInstanceHoursPerDay: number;
  overProvisioningWastePercent: number;
  moneySavedMonthly: number;
  fixedPeakMonthlyComputeInr: number;
  elasticMonthlyComputeInr: number;
  slaBreachHours: number[];
  slaBreachCount: number;
  hourly: HourlySimulationPoint[];
}

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface RecommendationRule {
  id: string;
  category: "service" | "deployment";
  priority: number;
  title: string;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  rationale: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceRuleId: string;
  deploymentRuleId: string;
  serviceReason: string;
  deploymentReason: string;
  summary: string;
  triggeredRuleIds: string[];
  workloadMetrics: {
    peakRps: number;
    avgRps: number;
    spikyRatio: number;
    users: number;
  };
}

export interface EstimateResponse {
  inputs: WorkloadInput;
  recommendation: RecommendationResult;
  costs: CostCalculationResult;
  simulation: SimulationSummary;
}
