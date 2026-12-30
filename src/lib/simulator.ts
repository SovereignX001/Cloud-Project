import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMS,
  type VmSizeKey,
} from "@/config/cloudwise.config";
import { calculateHourlyInstances } from "@/lib/calculator";
import type { HourlySimulationPoint, SimulationSummary } from "@/lib/schemas";

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Simulates 24-hour elastic scaling for the selected IaaS VM size,
 * strictly enforcing SCALE_UP_DELAY_HOURS from centralized config.
 *
 * When instancesNeeded rises at hour h, newly provisioned instances
 * only become active starting at hour h + SCALE_UP_DELAY_HOURS.
 * Hours where instancesActive < instancesNeeded are flagged as SLA breaches.
 */
export function simulateElasticity(
  trafficCurve: number[],
  vmSize: VmSizeKey
): SimulationSummary {
  const vm = ABES_CLOUD_RATE_CARD.iaas[vmSize];
  const delayHours = SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS;
  const days = SYSTEM_PARAMS.DAYS_PER_MONTH;

  const hourlyNeeded = calculateHourlyInstances(trafficCurve, vm.capacityRps);
  const fixedPeakInstances = Math.max(...hourlyNeeded, SYSTEM_PARAMS.MIN_INSTANCES);
  const effectiveCapPerInstance = vm.capacityRps * SYSTEM_PARAMS.TARGET_UTILISATION;

  // Pending scale-ups mapped by the hour at which they finish booting and become active
  const pendingArrivals = new Map<number, number>();
  let readyInstances = hourlyNeeded[0] ?? SYSTEM_PARAMS.MIN_INSTANCES;

  const hourly: HourlySimulationPoint[] = [];
  const slaBreachHours: number[] = [];

  for (let hour = 0; hour < trafficCurve.length; hour += 1) {
    const needed = hourlyNeeded[hour];

    if (hour > 0) {
      // Bring online any instances scheduled to arrive by this hour
      const arrived = pendingArrivals.get(hour) ?? 0;
      if (arrived > 0) {
        readyInstances += arrived;
        pendingArrivals.delete(hour);
      }

      // Scale down excess idle capacity immediately if demand drops
      if (readyInstances > needed) {
        readyInstances = Math.max(SYSTEM_PARAMS.MIN_INSTANCES, needed);
        // Cancel future pending scale-ups no longer needed above current demand
        for (const [arrivalHour] of pendingArrivals) {
          pendingArrivals.delete(arrivalHour);
        }
      }
    }

    const instancesActive = Math.max(
      SYSTEM_PARAMS.MIN_INSTANCES,
      Math.min(needed, readyInstances)
    );
    const slaBreach = instancesActive < needed;

    if (slaBreach) {
      slaBreachHours.push(hour);
    }

    // Check total pipeline (ready + already booting) and request delta if needed
    let inFlight = 0;
    for (const count of pendingArrivals.values()) {
      inFlight += count;
    }
    const pipeline = readyInstances + inFlight;
    if (needed > pipeline) {
      const deficit = needed - pipeline;
      const readyAtHour = hour + delayHours;
      pendingArrivals.set(
        readyAtHour,
        (pendingArrivals.get(readyAtHour) ?? 0) + deficit
      );
    }

    const rps = trafficCurve[hour];
    hourly.push({
      hour,
      hourLabel: `${hour.toString().padStart(2, "0")}:00`,
      rps,
      instancesNeeded: needed,
      instancesActive,
      fixedPeakInstances,
      slaBreach,
      effectiveCapacityActiveRps: roundTwo(instancesActive * effectiveCapPerInstance),
      effectiveCapacityNeededRps: roundTwo(needed * effectiveCapPerInstance),
    });
  }

  const elasticInstanceHoursPerDay = hourlyNeeded.reduce((sum, n) => sum + n, 0);
  const fixedPeakInstanceHoursPerDay = fixedPeakInstances * trafficCurve.length;

  const overProvisioningWastePercent =
    fixedPeakInstanceHoursPerDay > 0
      ? roundTwo(
          ((fixedPeakInstanceHoursPerDay - elasticInstanceHoursPerDay) /
            fixedPeakInstanceHoursPerDay) *
            100
        )
      : 0;

  const fixedPeakMonthlyComputeInr = roundTwo(
    fixedPeakInstanceHoursPerDay * days * vm.hourlyRateInr
  );
  const elasticMonthlyComputeInr = roundTwo(
    elasticInstanceHoursPerDay * days * vm.hourlyRateInr
  );
  const moneySavedMonthly = roundTwo(
    Math.max(0, fixedPeakMonthlyComputeInr - elasticMonthlyComputeInr)
  );

  return {
    vmSize,
    instanceLabel: vm.label,
    instanceCapacityRps: vm.capacityRps,
    effectiveCapacityPerInstanceRps: roundTwo(effectiveCapPerInstance),
    hourlyRateInr: vm.hourlyRateInr,
    scaleUpDelayHours: delayHours,
    fixedPeakInstances,
    elasticInstanceHoursPerDay,
    fixedPeakInstanceHoursPerDay,
    overProvisioningWastePercent,
    moneySavedMonthly,
    fixedPeakMonthlyComputeInr,
    elasticMonthlyComputeInr,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    hourly,
  };
}
