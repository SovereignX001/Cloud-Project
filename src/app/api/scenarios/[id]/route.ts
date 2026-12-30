import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.trim().length === 0) {
    return NextResponse.json(
      { error: "Scenario ID is required." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL is not configured yet. Add your PostgreSQL URL to .env.local and run `npx prisma db push`.",
      },
      { status: 503 }
    );
  }

  try {
    const scenario = await prisma.scenario.findUnique({
      where: { id },
    });

    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: scenario.id,
      name: scenario.name,
      inputs: scenario.inputs,
      results: scenario.results,
      createdAt: scenario.createdAt.toISOString(),
    });
  } catch (error) {
    console.error("[scenarios/[id] API] Database error:", error);
    if (
      error instanceof Prisma.PrismaClientInitializationError ||
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      return NextResponse.json(
        {
          error:
            "Database is unavailable. Please verify DATABASE_URL and run `npx prisma db push`.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error while loading scenario." },
      { status: 500 }
    );
  }
}
