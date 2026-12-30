import type { WorkloadInput } from "@/lib/schemas";

export interface WorkloadTemplate {
  id: string;
  name: string;
  badge: string;
  description: string;
  inputs: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    badge: "Campus Hybrid",
    description:
      "Morning attendance spikes, exam result bursts, and campus data residency requirements.",
    inputs: {
      users: 1200,
      trafficCurve: [
        15, 10, 8, 8, 12, 25, 65, 180, 460, 520, 440, 380,
        320, 410, 480, 390, 260, 180, 140, 190, 240, 160, 80, 30,
      ],
      storageGb: 600,
      dataOutGb: 450,
      osControlNeeded: true,
      dataOnCampus: true,
      vmSize: "medium",
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    badge: "Spiky Elastic",
    description:
      "Sharp lunch (12–2 PM) and dinner (7–10 PM) traffic surges ideal for elastic scaling.",
    inputs: {
      users: 2500,
      trafficCurve: [
        60, 35, 20, 15, 15, 25, 60, 120, 150, 110, 140, 360,
        720, 680, 290, 160, 190, 310, 580, 860, 920, 640, 320, 140,
      ],
      storageGb: 1000,
      dataOutGb: 1200,
      osControlNeeded: false,
      dataOnCampus: false,
      vmSize: "medium",
    },
  },
  {
    id: "steady-saas",
    name: "Steady SaaS",
    badge: "Low-Ops Team",
    description:
      "Small startup team with predictable daytime usage and no OS customization needs.",
    inputs: {
      users: 120,
      trafficCurve: [
        18, 16, 15, 15, 18, 22, 30, 45, 70, 92, 105, 110,
        98, 108, 112, 102, 88, 65, 48, 38, 30, 25, 22, 20,
      ],
      storageGb: 150,
      dataOutGb: 120,
      osControlNeeded: false,
      dataOnCampus: false,
      vmSize: "small",
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInput = WORKLOAD_TEMPLATES[1].inputs;
