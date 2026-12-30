import { ScenarioDetailClient } from "@/components/ScenarioDetailClient";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ScenarioDetailClient id={id} />;
}
