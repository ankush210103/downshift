import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/server/limits";
import { saveReport } from "@/lib/server/reports";
import { workloadSchema } from "@/lib/workload";

const bodySchema = z.object({ lines: workloadSchema });

/** POST /api/reports { lines } -> { id }. Stores inputs only; no personal data. */
export async function POST(req: Request) {
  if (!(await rateLimit("reports", clientIp(req.headers), 30, 3_600))) {
    return NextResponse.json({ error: "Too many reports from your network. Try again later." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workload." }, { status: 400 });
  }
  const id = await saveReport(parsed.data.lines);
  return NextResponse.json({ id });
}
