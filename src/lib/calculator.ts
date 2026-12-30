import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMS,
  type VmSizeKey,
} from "@/config/cloudwise.config";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostCalculationResult,
  CostOptionBreakdown,
  MixedPlanCandidate,
  MixedPlanResult,
  WorkloadInput,
} from "@/lib/schemas";

/** Round INR currency values cleanly to 2 decimal places */
function roundInr(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Core instance sizing formula using centralized config constants:
 * Math.max(MIN_INSTANCES, Math.ceil(rps / (capacity * TARGET_UTILISATION)))
 */
export function calculateInstancesNeeded(rps: number, capacityRps: number): number {
  if (rps <= 0) {
    return SYSTEM_PARAMS.MIN_INSTANCES;
  }
  const effectiveCapacity = capacityRps * SYSTEM_PARAMS.TARGET_UTILISATION;
  return Math.max(SYSTEM_PARAMS.MIN_INSTANCES, Math.ceil(rps / effectiveCapacity));
}

/** Calculate hourly instance counts for a full 24-hour traffic curve */
export function calculateHourlyInstances(
  trafficCurve: number[],
  capacityRps: number
): number[] {
  return trafficCurve.map((rps) => calculateInstancesNeeded(rps, capacityRps));
}

/**
 * Mixed Plan Optimizer (Bonus):
 * Finds the cheapest blend of Reserved IaaS instances (for steady base load)
 * and On-Demand IaaS instances (for peaks) by iterating base reserved count
 * from 0 to peakInstances.
 */
function optimizeMixedPlan(
  trafficCurve: number[],
  vmSize: VmSizeKey,
  storageCost: number,
  transferCost: number
): MixedPlanResult {
  const vm = ABES_CLOUD_RATE_CARD.iaas[vmSize];
  const discount = ABES_CLOUD_RATE_CARD.reservedIaas.discountFraction;
  const reservedHours = ABES_CLOUD_RATE_CARD.reservedIaas.billingHoursPerMonth;
  const days = SYSTEM_PARAMS.DAYS_PER_MONTH;

  const hourlyNeeded = calculateHourlyInstances(trafficCurve, vm.capacityRps);
  const peakInstances = Math.max(...hourlyNeeded, SYSTEM_PARAMS.MIN_INSTANCES);

  const reservedMonthlyRatePerInstance = vm.hourlyRateInr * (1 - discount) * reservedHours;
  const pureOnDemandCompute =
    days * hourlyNeeded.reduce((sum, count) => sum + count * vm.hourlyRateInr, 0);
  const pureOnDemandTotal = roundInr(pureOnDemandCompute + storageCost + transferCost);

  const candidates: MixedPlanCandidate[] = [];
  let bestReservedCount = 0;
  let bestCompute = Number.POSITIVE_INFINITY;

  for (let baseReserved = 0; baseReserved <= peakInstances; baseReserved += 1) {
    const reservedCompute = baseReserved * reservedMonthlyRatePerInstance;
    const onDemandDailyCompute = hourlyNeeded.reduce((sum, needed) => {
      const burstInstances = Math.max(0, needed - baseReserved);
      return sum + burstInstances * vm.hourlyRateInr;
    }, 0);
    const totalCompute = roundInr(reservedCompute + days * onDemandDailyCompute);
    const total = roundInr(totalCompute + storageCost + transferCost);

    candidates.push({
      reservedInstances: baseReserved,
      compute: totalCompute,
      total,
    });

    if (totalCompute < bestCompute) {
      bestCompute = totalCompute;
      bestReservedCount = baseReserved;
    }
  }

  const optimalTotal = roundInr(bestCompute + storageCost + transferCost);
  const savingsVsOnDemandInr = roundInr(Math.max(0, pureOnDemandTotal - optimalTotal));
  const savingsVsOnDemandPercent =
    pureOnDemandTotal > 0
      ? roundInr((savingsVsOnDemandInr / pureOnDemandTotal) * 100)
      : 0;

  return {
    vmSize,
    peakInstances,
    optimalReservedInstances: bestReservedCount,
    peakOnDemandInstances: Math.max(0, peakInstances - bestReservedCount),
    compute: roundInr(bestCompute),
    storage: roundInr(storageCost),
    transfer: roundInr(transferCost),
    total: optimalTotal,
    pureOnDemandTotal,
    savingsVsOnDemandInr,
    savingsVsOnDemandPercent,
    candidates,
  };
}

/**
 * 36-Month Break-Even Analysis (Bonus):
 * Compares cumulative cash outflow of On-Premise (upfront CapEx + monthly power/upkeep + storage/transfer)
 * versus the cheapest Cloud option across months 1..ON_PREM_AMORTIZATION_MONTHS.
 */
function calculateBreakEven(
  onPremServers: number,
  storageCost: number,
  transferCost: number,
  cheapestCloud: CostOptionBreakdown
): BreakEvenAnalysis {
  const onPremSpec = ABES_CLOUD_RATE_CARD.onPremise;
  const totalMonths = SYSTEM_PARAMS.ON_PREM_AMORTIZATION_MONTHS;

  const onPremUpfrontCapex = roundInr(onPremServers * onPremSpec.capexPerServerInr);
  const onPremMonthlyRecurring = roundInr(
    onPremServers * onPremSpec.monthlyPowerAndUpkeepInr + storageCost + transferCost
  );

  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= totalMonths; month += 1) {
    const onPremCumulative = roundInr(onPremUpfrontCapex + month * onPremMonthlyRecurring);
    const cheapestCloudCumulative = roundInr(month * cheapestCloud.total);
    const difference = roundInr(onPremCumulative - cheapestCloudCumulative);

    if (breakEvenMonth === null && onPremCumulative <= cheapestCloudCumulative) {
      breakEvenMonth = month;
    }

    points.push({
      month,
      onPremCumulative,
      cheapestCloudCumulative,
      difference,
    });
  }

  return {
    onPremServers,
    onPremUpfrontCapex,
    onPremMonthlyRecurring,
    cheapestCloudOptionId: cheapestCloud.id,
    cheapestCloudLabel: cheapestCloud.label,
    cheapestCloudMonthlyTotal: cheapestCloud.total,
    breakEvenMonth,
    points,
  };
}

/**
 * Full monthly cost comparison across all ABES Cloud options, plus
 * Mixed Plan Optimization and 36-Month Break-Even Analysis.
 */
export function calculateCosts(input: WorkloadInput): CostCalculationResult {
  const days = SYSTEM_PARAMS.DAYS_PER_MONTH;
  const hoursPerMonth = SYSTEM_PARAMS.HOURS_PER_MONTH;

  const storageCost = roundInr(
    input.storageGb * ABES_CLOUD_RATE_CARD.storage.ratePerGbMonthInr
  );
  const transferCost = roundInr(
    input.dataOutGb * ABES_CLOUD_RATE_CARD.transfer.ratePerGbInr
  );

  const peakRps = Math.max(...input.trafficCurve, 0);
  const minRps = Math.min(...input.trafficCurve, 0);
  const avgRps = roundInr(
    input.trafficCurve.reduce((sum, rps) => sum + rps, 0) / input.trafficCurve.length
  );

  // a) On-demand IaaS (Small, Medium, Large)
  const vmSizes: VmSizeKey[] = ["small", "medium", "large"];
  const iaasOnDemandBySize = {} as Record<VmSizeKey, CostOptionBreakdown>;
  const iaasReservedBySize = {} as Record<VmSizeKey, CostOptionBreakdown>;

  for (const size of vmSizes) {
    const vm = ABES_CLOUD_RATE_CARD.iaas[size];
    const hourlyNeeded = calculateHourlyInstances(input.trafficCurve, vm.capacityRps);
    const dailyInstanceHours = hourlyNeeded.reduce((sum, n) => sum + n, 0);
    const monthlyInstanceHours = days * dailyInstanceHours;
    const peakInstances = Math.max(...hourlyNeeded, SYSTEM_PARAMS.MIN_INSTANCES);

    const onDemandCompute = roundInr(monthlyInstanceHours * vm.hourlyRateInr);
    iaasOnDemandBySize[size] = {
      id: `iaas-ondemand-${size}`,
      label: `On-Demand ${vm.label}`,
      category: "iaas-ondemand",
      vmSize: size,
      capacityRps: vm.capacityRps,
      peakInstances,
      monthlyInstanceHours,
      compute: onDemandCompute,
      storage: storageCost,
      transfer: transferCost,
      total: roundInr(onDemandCompute + storageCost + transferCost),
      notes: `${vm.vcpu} vCPU, ${vm.ramGb} GB RAM @ ₹${vm.hourlyRateInr}/hr (elastic hourly scaling)`,
    };

    // b) Reserved IaaS (40% off, charged for all 720 hours/month sized for peak)
    const reservedRate =
      vm.hourlyRateInr * (1 - ABES_CLOUD_RATE_CARD.reservedIaas.discountFraction);
    const reservedHoursTotal = peakInstances * hoursPerMonth;
    const reservedCompute = roundInr(reservedHoursTotal * reservedRate);
    iaasReservedBySize[size] = {
      id: `iaas-reserved-${size}`,
      label: `Reserved ${vm.label}`,
      category: "iaas-reserved",
      vmSize: size,
      capacityRps: vm.capacityRps,
      peakInstances,
      monthlyInstanceHours: reservedHoursTotal,
      compute: reservedCompute,
      storage: storageCost,
      transfer: transferCost,
      total: roundInr(reservedCompute + storageCost + transferCost),
      notes: `40% discount (₹${roundInr(reservedRate)}/hr), billed ${hoursPerMonth} hrs/mo for ${peakInstances} peak VM(s)`,
    };
  }

  // Bonus: Mixed Plan Optimizer for selected VM size
  const mixedPlan = optimizeMixedPlan(
    input.trafficCurve,
    input.vmSize,
    storageCost,
    transferCost
  );
  const selectedVm = ABES_CLOUD_RATE_CARD.iaas[input.vmSize];
  const mixedPlanOption: CostOptionBreakdown = {
    id: `iaas-mixed-${input.vmSize}`,
    label: `Mixed Plan (${selectedVm.label})`,
    category: "iaas-mixed",
    vmSize: input.vmSize,
    capacityRps: selectedVm.capacityRps,
    peakInstances: mixedPlan.peakInstances,
    monthlyInstanceHours:
      mixedPlan.optimalReservedInstances * hoursPerMonth +
      days *
        calculateHourlyInstances(input.trafficCurve, selectedVm.capacityRps).reduce(
          (sum, needed) => sum + Math.max(0, needed - mixedPlan.optimalReservedInstances),
          0
        ),
    compute: mixedPlan.compute,
    storage: storageCost,
    transfer: transferCost,
    total: mixedPlan.total,
    notes: `${mixedPlan.optimalReservedInstances} Reserved base + up to ${mixedPlan.peakOnDemandInstances} On-Demand burst (saves ₹${mixedPlan.savingsVsOnDemandInr.toLocaleString("en-IN")}/mo vs pure On-Demand)`,
  };

  // c) PaaS (hourly elastic scaling)
  const paasSpec = ABES_CLOUD_RATE_CARD.paas;
  const paasHourlyNeeded = calculateHourlyInstances(
    input.trafficCurve,
    paasSpec.capacityRps
  );
  const paasMonthlyInstanceHours =
    days * paasHourlyNeeded.reduce((sum, n) => sum + n, 0);
  const paasPeakInstances = Math.max(...paasHourlyNeeded, SYSTEM_PARAMS.MIN_INSTANCES);
  const paasCompute = roundInr(paasMonthlyInstanceHours * paasSpec.hourlyRateInr);
  const paas: CostOptionBreakdown = {
    id: "paas",
    label: paasSpec.label,
    category: "paas",
    capacityRps: paasSpec.capacityRps,
    peakInstances: paasPeakInstances,
    monthlyInstanceHours: paasMonthlyInstanceHours,
    compute: paasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: roundInr(paasCompute + storageCost + transferCost),
    notes: `₹${paasSpec.hourlyRateInr}/hr per instance (${paasSpec.capacityRps} req/s), scales 1 instance at a time`,
  };

  // d) SaaS (users * 150)
  const saasSpec = ABES_CLOUD_RATE_CARD.saas;
  const saasCompute = roundInr(input.users * saasSpec.monthlyRatePerUserInr);
  const saas: CostOptionBreakdown = {
    id: "saas",
    label: saasSpec.label,
    category: "saas",
    capacityRps: null,
    peakInstances: 1,
    monthlyInstanceHours: hoursPerMonth,
    compute: saasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: roundInr(saasCompute + storageCost + transferCost),
    notes: `${input.users.toLocaleString("en-IN")} users × ₹${saasSpec.monthlyRatePerUserInr}/user/mo (unlimited capacity)`,
  };

  // e) On-premise (servers needed for peak × (240000 / 36 + 3000))
  const onPremSpec = ABES_CLOUD_RATE_CARD.onPremise;
  const onPremServers = calculateInstancesNeeded(peakRps, onPremSpec.capacityRps);
  const monthlyPerServer =
    onPremSpec.capexPerServerInr / onPremSpec.amortizationMonths +
    onPremSpec.monthlyPowerAndUpkeepInr;
  const onPremCompute = roundInr(onPremServers * monthlyPerServer);
  const onPremise: CostOptionBreakdown = {
    id: "on-premise",
    label: onPremSpec.label,
    category: "on-premise",
    capacityRps: onPremSpec.capacityRps,
    peakInstances: onPremServers,
    monthlyInstanceHours: onPremServers * hoursPerMonth,
    compute: onPremCompute,
    storage: storageCost,
    transfer: transferCost,
    total: roundInr(onPremCompute + storageCost + transferCost),
    notes: `${onPremServers} server(s) × (₹${onPremSpec.capexPerServerInr.toLocaleString("en-IN")}/${onPremSpec.amortizationMonths} + ₹${onPremSpec.monthlyPowerAndUpkeepInr.toLocaleString("en-IN")} power/upkeep)`,
  };

  // Full list (all VM sizes + mixed + PaaS + SaaS + On-Prem)
  const options: CostOptionBreakdown[] = [
    iaasOnDemandBySize.small,
    iaasOnDemandBySize.medium,
    iaasOnDemandBySize.large,
    iaasReservedBySize.small,
    iaasReservedBySize.medium,
    iaasReservedBySize.large,
    mixedPlanOption,
    paas,
    saas,
    onPremise,
  ];

  // Primary comparison list (selected VM size for IaaS options)
  const summaryOptions: CostOptionBreakdown[] = [
    iaasOnDemandBySize[input.vmSize],
    iaasReservedBySize[input.vmSize],
    mixedPlanOption,
    paas,
    saas,
    onPremise,
  ];

  const cheapestOption = options.reduce((min, opt) =>
    opt.total < min.total ? opt : min
  );
  const cloudOptions = options.filter((opt) => opt.category !== "on-premise");
  const cheapestCloudOption = cloudOptions.reduce((min, opt) =>
    opt.total < min.total ? opt : min
  );

  const breakEven = calculateBreakEven(
    onPremServers,
    storageCost,
    transferCost,
    cheapestCloudOption
  );

  return {
    storageCost,
    transferCost,
    peakRps,
    avgRps,
    minRps,
    selectedVmSize: input.vmSize,
    options,
    summaryOptions,
    iaasOnDemandBySize,
    iaasReservedBySize,
    paas,
    saas,
    onPremise,
    mixedPlan,
    cheapestOption,
    cheapestCloudOption,
    breakEven,
  };
}
