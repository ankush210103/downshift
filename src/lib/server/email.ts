import "server-only";

/**
 * Transactional email through Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email).
 * Plain fetch: one endpoint doesn't justify an SDK. Returns false (never throws)
 * so a mail outage never loses the lead, which is already stored by then.
 */
export async function sendReportEmail(opts: {
  to: string;
  reportUrl: string;
  monthlySavings: string;
  kind: "report" | "price-alert";
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Downshift <onboarding@resend.dev>";
  if (!key) return false;

  const subject =
    opts.kind === "price-alert"
      ? "You're on the list: we'll email you when prices drop for your stack"
      : `Your LLM cost report: ${opts.monthlySavings}/month in potential savings`;

  const intro =
    opts.kind === "price-alert"
      ? "Your setup is already efficient. We'll re-run your report when a provider changes prices and email you only if your numbers move."
      : `Here's your saved report. It shows ${opts.monthlySavings}/month in potential savings and how each lever contributes.`;

  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#191919;max-width:560px;margin:auto;padding:24px">
<h1 style="font-size:20px">Downshift</h1>
<p>${intro}</p>
<p><a href="${opts.reportUrl}" style="display:inline-block;background:#0f6e62;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Open your report</a></p>
<p style="color:#666;font-size:13px">Prices are list prices from each provider's official pricing page. You received this because you asked for it at Downshift. Reply to unsubscribe.</p>
</body></html>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [opts.to], subject, html }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) console.error("resend failed", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("resend error", err);
    return false;
  }
}
