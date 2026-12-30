import jsPDF from "jspdf";
import { ABES_CLOUD_RATE_CARD, APP_METADATA, SYSTEM_PARAMS } from "@/config/cloudwise.config";
import type { EstimateResponse } from "@/lib/schemas";

function inrAscii(amount: number): string {
  return `INR ${Math.round(amount).toLocaleString("en-IN")}`;
}

export function exportEstimatePdf(
  estimate: EstimateResponse,
  scenarioName = "CloudWise Estimate Report"
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 16;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(APP_METADATA.appName, margin, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`${APP_METADATA.hackathon} • ${scenarioName}`, margin, 21);
  doc.text(
    `Generated: ${new Date().toLocaleDateString("en-IN")}`,
    pageWidth - margin,
    21,
    { align: "right" }
  );

  y = 38;
  doc.setTextColor(15, 23, 42);

  // Section 1: Recommendation Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Architecture Recommendation", margin, y);
  y += 6;
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 26, 2, 2, "F");
  doc.setTextColor(55, 48, 163);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(
    `Service Model: ${estimate.recommendation.serviceModel}   |   Deployment Model: ${estimate.recommendation.deploymentModel}`,
    margin + 4,
    y + 7
  );
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const serviceLines = doc.splitTextToSize(
    estimate.recommendation.serviceReason,
    pageWidth - margin * 2 - 8
  );
  doc.text(serviceLines.slice(0, 2), margin + 4, y + 13);
  const deployLines = doc.splitTextToSize(
    estimate.recommendation.deploymentReason,
    pageWidth - margin * 2 - 8
  );
  doc.text(deployLines.slice(0, 2), margin + 4, y + 20);
  y += 34;

  // Section 2: Workload Inputs
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Workload Profile", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const vmSpec = ABES_CLOUD_RATE_CARD.iaas[estimate.inputs.vmSize];
  const profileItems = [
    `Users: ${estimate.inputs.users.toLocaleString("en-IN")}`,
    `Peak RPS: ${estimate.costs.peakRps} req/s (Avg: ${estimate.costs.avgRps})`,
    `Storage: ${estimate.inputs.storageGb} GB`,
    `Data Out: ${estimate.inputs.dataOutGb} GB/mo`,
    `Selected VM: ${vmSpec.label} (${vmSpec.vcpu} vCPU, ${vmSpec.ramGb} GB)`,
    `OS Control: ${estimate.inputs.osControlNeeded ? "Yes" : "No"}`,
    `Data On Campus: ${estimate.inputs.dataOnCampus ? "Yes" : "No"}`,
    `Target Util: ${Math.round(SYSTEM_PARAMS.TARGET_UTILISATION * 100)}%`,
  ];
  profileItems.forEach((item, idx) => {
    const col = idx % 2 === 0 ? margin : pageWidth / 2 + 2;
    const rowY = y + Math.floor(idx / 2) * 5.5;
    doc.text(item, col, rowY);
  });
  y += 28;

  // Section 3: Monthly Cost Comparison Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. Monthly Cost Comparison (30-day month, INR)", margin, y);
  y += 6;

  // Table header
  const colX = [margin, margin + 62, margin + 96, margin + 125, margin + 154];
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, pageWidth - margin * 2, 7, "F");
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.text("Option", colX[0] + 2, y + 4.8);
  doc.text("Compute", colX[1], y + 4.8);
  doc.text("Storage", colX[2], y + 4.8);
  doc.text("Transfer", colX[3], y + 4.8);
  doc.text("Total / Mo", colX[4], y + 4.8);
  y += 7;

  doc.setFont("helvetica", "normal");
  for (const opt of estimate.costs.summaryOptions) {
    const isCheapest = opt.id === estimate.costs.cheapestOption.id;
    if (isCheapest) {
      doc.setFillColor(236, 253, 245);
      doc.rect(margin, y, pageWidth - margin * 2, 6.8, "F");
      doc.setFont("helvetica", "bold");
    } else {
      doc.setFont("helvetica", "normal");
    }
    doc.setFontSize(8.2);
    doc.text(opt.label.slice(0, 32), colX[0] + 2, y + 4.6);
    doc.text(inrAscii(opt.compute), colX[1], y + 4.6);
    doc.text(inrAscii(opt.storage), colX[2], y + 4.6);
    doc.text(inrAscii(opt.transfer), colX[3], y + 4.6);
    doc.text(inrAscii(opt.total), colX[4], y + 4.6);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 6.8, pageWidth - margin, y + 6.8);
    y += 6.8;
  }
  y += 6;

  // Mixed Plan highlight
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Mixed Plan Optimizer (Bonus):", margin, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  y += 5;
  doc.text(
    `Optimal split: ${estimate.costs.mixedPlan.optimalReservedInstances} Reserved base + up to ${estimate.costs.mixedPlan.peakOnDemandInstances} On-Demand burst VMs = ${inrAscii(estimate.costs.mixedPlan.total)}/mo (saves ${inrAscii(estimate.costs.mixedPlan.savingsVsOnDemandInr)}/mo vs pure On-Demand).`,
    margin,
    y,
    { maxWidth: pageWidth - margin * 2 }
  );
  y += 12;

  // Section 4: Elasticity Simulation Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("4. 24-Hour Elasticity Simulation", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    `Over-Provisioning Waste Avoided: ${estimate.simulation.overProvisioningWastePercent}%`,
    margin,
    y
  );
  doc.text(
    `Monthly Savings (Elastic vs Fixed Peak): ${inrAscii(estimate.simulation.moneySavedMonthly)}`,
    margin,
    y + 5.5
  );
  doc.text(
    `SLA Breach Hours (scale-up delay ${estimate.simulation.scaleUpDelayHours}h): ${
      estimate.simulation.slaBreachHours.length > 0
        ? estimate.simulation.slaBreachHours
            .map((h) => `${h.toString().padStart(2, "0")}:00`)
            .join(", ")
        : "None (0 breaches)"
    }`,
    margin,
    y + 11,
    { maxWidth: pageWidth - margin * 2 }
  );
  y += 22;

  // Section 5: 36-Month Break-Even Analysis
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("5. 36-Month Break-Even Analysis", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    `On-Premise (${estimate.costs.breakEven.onPremServers} servers): ${inrAscii(estimate.costs.breakEven.onPremUpfrontCapex)} upfront CapEx + ${inrAscii(estimate.costs.breakEven.onPremMonthlyRecurring)}/mo recurring`,
    margin,
    y
  );
  doc.text(
    `Cheapest Cloud Option: ${estimate.costs.breakEven.cheapestCloudLabel} at ${inrAscii(estimate.costs.breakEven.cheapestCloudMonthlyTotal)}/mo`,
    margin,
    y + 5.5
  );
  doc.setFont("helvetica", "bold");
  doc.text(
    estimate.costs.breakEven.breakEvenMonth
      ? `Break-Even Month: Month ${estimate.costs.breakEven.breakEvenMonth}`
      : "Break-Even Month: None — Cloud stays cheaper through Month 36",
    margin,
    y + 11.5
  );

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${APP_METADATA.studentName} (${APP_METADATA.rollNo}) • ${APP_METADATA.hackathon} • All figures in INR using ABES Cloud rate card`,
    pageWidth / 2,
    doc.internal.pageSize.getHeight() - 10,
    { align: "center" }
  );

  const safeSlug = scenarioName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "cloudwise-report";
  doc.save(`${safeSlug}.pdf`);
}
