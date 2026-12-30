import { NextResponse } from "next/server";
import { z } from "zod";
import { workloadInputSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  prompt: z.string().trim().min(5, "Please describe your workload in at least 5 characters.").max(1000),
});

function isHfKeyConfigured(): boolean {
  const key = process.env.HUGGINGFACE_API_KEY ?? "";
  return key.length > 0 && key !== "hf_your_free_token_here" && key.startsWith("hf_");
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model output did not contain a JSON object.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsedRequest = requestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: parsedRequest.error.issues[0]?.message ?? "Invalid prompt." },
      { status: 400 }
    );
  }

  if (!isHfKeyConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI auto-fill is unavailable because HUGGINGFACE_API_KEY is not configured in .env.local. Use a one-click template or enter values manually below.",
        configured: false,
      },
      { status: 503 }
    );
  }

  const systemPrompt = [
    "Convert the user's cloud workload description into ONLY a valid JSON object matching this exact schema:",
    "{",
    '  "users": integer (1..1000000),',
    '  "trafficCurve": array of EXACTLY 24 non-negative numbers representing hourly requests/sec (00:00 to 23:00),',
    '  "storageGb": number (>= 0),',
    '  "dataOutGb": number (>= 0),',
    '  "osControlNeeded": boolean,',
    '  "dataOnCampus": boolean,',
    '  "vmSize": "small" | "medium" | "large"',
    "}",
    "Output JSON only with no explanation.",
  ].join("\n");

  try {
    const response = await fetch(
      "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "Qwen/Qwen2.5-7B-Instruct",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: parsedRequest.data.prompt },
          ],
          temperature: 0.1,
          max_tokens: 500,
        }),
      }
    );

    if (!response.ok) {
      const statusText = await response.text().catch(() => "");
      console.error("[parse-workload] HF API error:", response.status, statusText);
      return NextResponse.json(
        {
          error:
            "Hugging Face inference request failed. Verify your HUGGINGFACE_API_KEY or use a template below.",
          configured: true,
        },
        { status: 502 }
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content ?? "";
    const rawObject = extractJsonObject(content);
    const validated = workloadInputSchema.safeParse(rawObject);

    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "AI returned values outside the valid schema. Try being more specific or choose a template below.",
          configured: true,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ workload: validated.data });
  } catch (error) {
    console.error("[parse-workload] Unexpected error:", error);
    return NextResponse.json(
      {
        error:
          "Could not reach Hugging Face API right now. Please try a one-click template or fill the form manually.",
        configured: true,
      },
      { status: 502 }
    );
  }
}
