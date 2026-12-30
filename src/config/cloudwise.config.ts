/**
 * CloudWise Centralized Configuration
 * Cloud Hackathon 2026 — Problem 2 (ABES Cloud Rate Card, all prices in INR ₹)
 *
 * Single source of truth for all system parameters and pricing constants.
 * Every calculator, simulator, recommender, API route, and UI reference
 * must import values exclusively from this file.
 */

export const SYSTEM_PARAMS = {
  /** Target CPU/throughput utilisation per instance (70%) */
  TARGET_UTILISATION: 0.7,
  /** Minimum number of running instances at every hour */
  MIN_INSTANCES: 1,
  /** Hours before newly provisioned instances can serve traffic */
  SCALE_UP_DELAY_HOURS: 1,
  /** Hours in a standard billing month (30 days × 24 hours) */
  HOURS_PER_MONTH: 720,
  /** Days in a standard billing month */
  DAYS_PER_MONTH: 30,
  /** Hours in a single traffic curve cycle */
  HOURS_PER_DAY: 24,
  /** On-premise hardware amortization period in months */
  ON_PREM_AMORTIZATION_MONTHS: 36,
} as const;

export type VmSizeKey = "small" | "medium" | "large";

export interface VmSpec {
  readonly key: VmSizeKey;
  readonly label: string;
  readonly vcpu: number;
  readonly ramGb: number;
  readonly hourlyRateInr: number;
  readonly capacityRps: number;
}

export const ABES_CLOUD_RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  providerName: "ABES Cloud",

  /** On-demand IaaS virtual machines */
  iaas: {
    small: {
      key: "small",
      label: "IaaS VM Small",
      vcpu: 2,
      ramGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      key: "medium",
      label: "IaaS VM Medium",
      vcpu: 4,
      ramGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      key: "large",
      label: "IaaS VM Large",
      vcpu: 8,
      ramGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } satisfies Record<VmSizeKey, VmSpec>,

  /** Reserved IaaS discount applied to 720 hours/month at same capacity */
  reservedIaas: {
    discountFraction: 0.4,
    billingHoursPerMonth: SYSTEM_PARAMS.HOURS_PER_MONTH,
  },

  /** PaaS elastic app instance (scales 1 instance at a time) */
  paas: {
    label: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
    scaleStep: 1,
  },

  /** SaaS subscription (unlimited request capacity) */
  saas: {
    label: "SaaS Subscription",
    monthlyRatePerUserInr: 150,
  },

  /** On-premise server (equivalent capacity to VM Large) */
  onPremise: {
    label: "On-Premise Server",
    equivalentVm: "large" as VmSizeKey,
    capexPerServerInr: 240000,
    amortizationMonths: SYSTEM_PARAMS.ON_PREM_AMORTIZATION_MONTHS,
    monthlyPowerAndUpkeepInr: 3000,
    capacityRps: 400,
  },

  /** Shared storage pricing */
  storage: {
    ratePerGbMonthInr: 2,
  },

  /** Outbound data transfer pricing */
  transfer: {
    ratePerGbInr: 5,
  },
} as const;

/** Thresholds used by the rule-based recommender (referenced in UI & code) */
export const RECOMMENDER_THRESHOLDS = {
  /** Below or equal to this user count favors SaaS when no OS control is needed */
  SAAS_MAX_USERS: 250,
  /** Peak-to-average RPS ratio indicating spiky/elastic demand */
  SPIKY_RATIO_THRESHOLD: 2.0,
  /** High user count threshold where PaaS/IaaS beats per-seat SaaS */
  LARGE_USER_THRESHOLD: 1000,
} as const;

export const APP_METADATA = {
  appName: "CloudWise",
  subtitle: "Cloud Service-Model & Cost Advisor for Startups",
  hackathon: "Cloud Hackathon 2026 — Problem 2",
  studentName: "Deval Singh",
  rollNo: "2500320100435",
} as const;
