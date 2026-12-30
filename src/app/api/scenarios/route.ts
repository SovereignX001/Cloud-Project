import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { runEstimate } from "@/lib/estimator";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { EstimateResponse, WorkloadInput } from "@/lib/schemas";
import { saveScenarioSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

function extractSummary(row: {
  id: string;
  name: string;
  inputs: Prisma.JsonValue;
  results: Prisma.JsonValue;
  createdAt: Date;
}) {
  const inputs = row.inputs as unknown as Partial<WorkloadInput> | null;
  const results = row.results as unknown as Partial<EstimateResponse> | null;

  return {
    id: row.id,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
    summary: {
      users: inputs?.users ?? null,
      vmSize: inputs?.vmSize ?? null,
      peakRps: results?.costs?.peakRps ?? null,
      serviceModel: results?.recommendation?.serviceModel ?? null,
      deploymentModel: results?.recommendation?.deploymentModel ?? null,
      cheapestOptionLabel: results?.costs?.cheapestOption?.label ?? null,
      cheapestMonthlyTotal: results?.costs?.cheapestOption?.total ?? null,
      slaBreachCount: results?.simulation?.slaBreachCount ?? null,
      overProvisioningWastePercent:
        results?.simulation?.overProvisioningWastePercent ?? null,
      breakEvenMonth: results?.costs?.breakEven?.breakEvenMonth ?? null,
    },
  };
}

function handleDatabaseError(error: unknown) {
  console.error("[scenarios API] Database error:", error);
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientKnownRequestError
  ) {
    return NextResponse.json(
      {
        error:
          "Database is unavailable. Please configure DATABASE_URL in .env.local and run `npx prisma db push`.",
      },
      { status: 503 }
    );
  }
  return NextResponse.json(
    { error: "Unexpected error while accessing scenarios." },
    { status: 500 }
  );
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL is still using the placeholder value. Add your PostgreSQL connection string in .env.local and run `npx prisma db push`.",
        scenarios: [],
      },
      { status: 503 }
    );
  }

  try {
    const rows = await prisma.scenario.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        inputs: true,
        results: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      scenarios: rows.map(extractSummary),
    });
  } catch (error) {
    return handleDatabaseError(error);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed for scenario input.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL is not configured yet. Add your PostgreSQL URL to .env.local and run `npx prisma db push` to save scenarios.",
      },
      { status: 503 }
    );
  }

  const { name, ...workload } = parsed.data;
  const estimate = runEstimate(workload);

  try {
    const created = await prisma.scenario.create({
      data: {
        name,
        inputs: workload as unknown as Prisma.InputJsonValue,
        results: estimate as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        name: created.name,
        createdAt: created.createdAt.toISOString(),
        inputs: created.inputs,
        results: created.results,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleDatabaseError(error);
  }
}
