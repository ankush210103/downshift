import { NextResponse } from "next/server";
import { z } from "zod";
import { buildReport } from "@/lib/engine/engine";
import { MODELS } from "@/lib/engine/models";
import { usd } from "@/lib/format";
import { db } from "@/lib/server/db";
import { sendReportEmail } from "@/lib/server/email";
import { clientIp, ipKey, rateLimit } from "@/lib/server/limits";
import { loadReport } from "@/lib/server/reports";
import { SPEND_BANDS } from "@/lib/leads";



const bodySchema = z.object({
  reportId: z.string().min(3).max(2_000),
  email: z.email().max(254),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(80).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  kind: z.enum(["report", "price-alert", "call"]),
  // Honeypot: real users never see or fill this field.
  website: z.string().max(0).optional(),
});

/**
 * POST /api/leads — store the lead, then email the report link.
 * Limits: 5 per IP per hour, honeypot field, strict validation, 2 KB of input.
 */
export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  if (!(await rateLimit("leads", ip, 5, 3_600))) {
    return NextResponse.json({ error: "Too many submissions. Try again in an hour." }, { status: 429 });
  }
  const text = await req.text();
  if (text.length > 4_000) return NextResponse.json({ error: "Request too large." }, { status: 413 });

  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    // fall through to validation error
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    // Bots that fill the honeypot get a fake success, so they don't retry.
    if ((json as { website?: string } | null)?.website) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const lead = parsed.data;

  const lines = await loadReport(lead.reportId);
  if (!lines) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  const report = buildReport(MODELS, lines);

  let stored = false;
  if (db) {
    try {
      await db.insert("leads", {
        report_id: lead.reportId.slice(0, 2_000),
        email: lead.email.toLowerCase(),
        company: lead.company || null,
        role: lead.role || null,
        spend_band: lead.spendBand ?? null,
        kind: lead.kind,
        monthly_savings_usd: Math.round(report.monthlySavings),
        current_monthly_usd: Math.round(report.currentMonthly),
        ip_hash: ipKey(ip),
      });
      stored = true;
    } catch (err) {
      console.error("lead insert failed", err);
      return NextResponse.json({ error: "We couldn't save that right now. Please try again." }, { status: 502 });
    }
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
  const emailed = await sendReportEmail({
    to: lead.email,
    reportUrl: `${origin}/r/${lead.reportId}`,
    monthlySavings: usd(report.monthlySavings),
    kind: lead.kind === "price-alert" ? "price-alert" : "report",
  });

  if (!stored && !emailed) {
    // Neither a database nor email is configured: don't pretend it worked.
    return NextResponse.json(
      { error: "Saving reports by email isn't switched on for this deployment yet. Copy the share link instead." },
      { status: 503 },
    );
  }
  return NextResponse.json({ ok: true, stored, emailed });
}
