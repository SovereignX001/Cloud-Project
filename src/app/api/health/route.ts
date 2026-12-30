import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    roll_no: process.env.STUDENT_ROLL_NO || "2500320100435",
    problem: Number(process.env.PROBLEM_NUMBER || 2),
    commit:
      process.env.GIT_COMMIT_SHA ||
      process.env.RENDER_GIT_COMMIT ||
      "local-dev",
  });
}
