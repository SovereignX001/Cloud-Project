import {
  ABES_CLOUD_RATE_CARD,
  RECOMMENDER_THRESHOLDS,
} from "@/config/cloudwise.config";
import type {
  DeploymentModel,
  RecommendationResult,
  RecommendationRule,
  ServiceModel,
  WorkloadInput,
} from "@/lib/schemas";

/**
 * Explicit, declarative recommendation rules.
 * Exported directly so the "How We Decide" page renders live rules straight from code.
 */
export const RECOMMENDATION_RULES: readonly RecommendationRule[] = [
  // Service Model Rules (evaluated in ascending priority order)
  {
    id: "SVC-01",
    category: "service",
    priority: 1,
    title: "OS-Level Control Required",
    condition: "osControlNeeded === true",
    outcome: "IaaS",
    rationale:
      "When your startup requires custom OS kernels, system packages, firewalls, or root access, Infrastructure-as-a-Service (IaaS) is the only cloud service model that provides full VM-level control.",
  },
  {
    id: "SVC-02",
    category: "service",
    priority: 2,
    title: "Small Team, No OS Control",
    condition: `osControlNeeded === false && users <= ${RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS} && spikyRatio < ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}`,
    outcome: "SaaS",
    rationale: `For teams up to ${RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS} users with steady traffic and no OS customization needs, SaaS (₹${ABES_CLOUD_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo) minimizes DevOps overhead and delivers unlimited capacity out of the box.`,
  },
  {
    id: "SVC-03",
    category: "service",
    priority: 3,
    title: "High-Scale or Elastic Managed App",
    condition: `osControlNeeded === false && (users > ${RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS} || spikyRatio >= ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD})`,
    outcome: "PaaS",
    rationale: `For larger user bases (> ${RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS} users) or spiky workloads (peak/avg ≥ ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}×) without OS-level requirements, PaaS scales automatically one instance at a time at ₹${ABES_CLOUD_RATE_CARD.paas.hourlyRateInr}/hr with zero server patching.`,
  },

  // Deployment Model Rules (evaluated in ascending priority order)
  {
    id: "DEP-01",
    category: "deployment",
    priority: 1,
    title: "Campus Data Residency + Elastic Bursts",
    condition: `dataOnCampus === true && spikyRatio >= ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}`,
    outcome: "Hybrid",
    rationale: `Sensitive data remains hosted on-campus while elastic peak traffic (peak/avg ≥ ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}×) bursts cleanly into public cloud compute.`,
  },
  {
    id: "DEP-02",
    category: "deployment",
    priority: 2,
    title: "Strict On-Campus Residency (Steady Demand)",
    condition: `dataOnCampus === true && spikyRatio < ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}`,
    outcome: "Private",
    rationale:
      "All data must stay on campus and traffic is relatively predictable, making a dedicated Private Cloud the safest and most compliant deployment model.",
  },
  {
    id: "DEP-03",
    category: "deployment",
    priority: 3,
    title: "Standard Cloud-Native Workload",
    condition: "dataOnCampus === false",
    outcome: "Public",
    rationale:
      "Without strict on-campus residency constraints, Public Cloud unlocks instant elasticity, zero upfront CapEx, and pay-as-you-go pricing.",
  },
] as const;

export function recommendArchitecture(input: WorkloadInput): RecommendationResult {
  const peakRps = Math.max(...input.trafficCurve, 0);
  const avgRps =
    input.trafficCurve.reduce((sum, rps) => sum + rps, 0) / input.trafficCurve.length;
  const spikyRatio = avgRps > 0 ? Math.round((peakRps / avgRps) * 100) / 100 : 1;

  // Evaluate Service Model rules
  let serviceModel: ServiceModel;
  let serviceRuleId: string;
  let serviceReason: string;

  if (input.osControlNeeded) {
    serviceModel = "IaaS";
    serviceRuleId = "SVC-01";
    serviceReason = `Rule SVC-01 matched: OS-level control is enabled, requiring full VM access via IaaS (${ABES_CLOUD_RATE_CARD.iaas[input.vmSize].label}).`;
  } else if (
    input.users <= RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS &&
    spikyRatio < RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "SVC-02";
    serviceReason = `Rule SVC-02 matched: ${input.users} users (≤ ${RECOMMENDER_THRESHOLDS.SAAS_MAX_USERS}) with steady traffic (peak/avg ${spikyRatio}× < ${RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD}×) and no OS control needed makes turnkey SaaS ideal.`;
  } else {
    serviceModel = "PaaS";
    serviceRuleId = "SVC-03";
    serviceReason = `Rule SVC-03 matched: No OS control needed with ${input.users} users and peak/avg ratio ${spikyRatio}× favors elastic, managed PaaS scaling 1 instance at a time.`;
  }

  // Evaluate Deployment Model rules
  let deploymentModel: DeploymentModel;
  let deploymentRuleId: string;
  let deploymentReason: string;

  if (
    input.dataOnCampus &&
    spikyRatio >= RECOMMENDER_THRESHOLDS.SPIKY_RATIO_THRESHOLD
  ) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "DEP-01";
    deploymentReason = `Rule DEP-01 matched: Data must stay on campus while traffic is spiky (${spikyRatio}× peak/avg), so keep sensitive data local and burst compute to Public Cloud.`;
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "DEP-02";
    deploymentReason = `Rule DEP-02 matched: Data must stay on campus and demand is steady (${spikyRatio}× peak/avg), favoring a dedicated Private Cloud.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "DEP-03";
    deploymentReason =
      "Rule DEP-03 matched: No on-campus data residency requirement allows full use of Public Cloud elasticity and pay-per-use economics.";
  }

  const summary = `Recommended: ${serviceModel} on a ${deploymentModel} Cloud — ${serviceReason} ${deploymentReason}`;

  return {
    serviceModel,
    deploymentModel,
    serviceRuleId,
    deploymentRuleId,
    serviceReason,
    deploymentReason,
    summary,
    triggeredRuleIds: [serviceRuleId, deploymentRuleId],
    workloadMetrics: {
      peakRps,
      avgRps: Math.round(avgRps * 100) / 100,
      spikyRatio,
      users: input.users,
    },
  };
}
