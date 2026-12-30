import { SimulatorClient } from "@/components/SimulatorClient";
import { runEstimate } from "@/lib/estimator";
import { DEFAULT_WORKLOAD } from "@/lib/templates";

export default function HomePage() {
  const initialEstimate = runEstimate(DEFAULT_WORKLOAD);
  return <SimulatorClient initialEstimate={initialEstimate} />;
}
