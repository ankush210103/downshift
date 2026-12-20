import { NextResponse } from "next/server";
import { z } from "zod";
import { extractWorkload, MAX_DESCRIPTION_CHARS } from "@/lib/intake/extract";
import { clientIp, rateLimit } from "@/lib/server/limits";

const bodySchema = z.object({ description: z.string().trim().min(10).max(MAX_DESCRIPTION_CHARS) });

/**
 * POST /api/intake  { description }  ->  { ok, lines, notes } | { ok: false, error, reason }
 *
 * Limits, cheapest check first:
 *   1. body size / length (1,500 chars)
 *   2. 5 requests per minute and 25 per day per IP
 *   3. global daily spend cap on the LLM key (reserved before every call)
 * Every failure returns a message the UI shows above the manual form.
 */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reason: "invalid", error: `Describe your workload in 10–${MAX_DESCRIPTION_CHARS} characters.` },
      { status: 400 },
    );
  }

  const ip = clientIp(req.headers);
  const allowed =
    (await rateLimit("intake-min", ip, 5, 60)) && (await rateLimit("intake-day", ip, 25, 86_400));
  if (!allowed) {
    return NextResponse.json(
      { ok: false, reason: "rate", error: "Too many AI requests from your network. Use the form below, or try again later." },
      { status: 429 },
    );
  }

  const result = await extractWorkload(parsed.data.description);
  if (!result.ok) {
    const status = "reason" in result && result.reason === "disabled" ? 503 : 422;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result);
}
