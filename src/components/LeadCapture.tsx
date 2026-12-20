"use client";

import { useId, useState } from "react";
import { SPEND_BAND_LABELS, SPEND_BANDS } from "@/lib/leads";

type Kind = "report" | "price-alert" | "call";

const COPY: Record<Kind, { title: string; body: string; button: string; done: string }> = {
  report: {
    title: "Email me this report",
    body: "Get a link to this report so you can share it with your team. No account needed.",
    button: "Send me the report",
    done: "Done! Check your inbox for the link.",
  },
  call: {
    title: "Book a 20-minute savings review with Meterline",
    body: "Meterline's routing gateway and committed capacity can capture more of these savings, without rewriting your app.",
    button: "Request a call",
    done: "Thanks! Meterline will email you within one working day to find a time.",
  },
  "price-alert": {
    title: "Tell me when prices drop for my stack",
    body: "Providers cut prices several times a year. We'll re-run this report and email you only if your numbers change.",
    button: "Notify me",
    done: "You're on the list. We'll only email you when your numbers change.",
  },
};

export function LeadCapture({ reportId, kind }: { reportId: string; kind: Kind }) {
  const uid = useId();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const copy = COPY[kind];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          kind,
          email: form.get("email"),
          company: form.get("company") || undefined,
          role: form.get("role") || undefined,
          spendBand: form.get("spendBand") || undefined,
          website: form.get("website") || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Something went wrong.");
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-lg bg-brand-soft p-4 font-medium">
        {copy.done}
      </p>
    );
  }

  const field = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-base";
  return (
    <form onSubmit={submit} aria-labelledby={`${uid}-h`} className="space-y-3">
      <h2 id={`${uid}-h`} className="text-lg font-semibold">
        {copy.title}
      </h2>
      <p className="text-sm text-muted">{copy.body}</p>
      <div>
        <label htmlFor={`${uid}-email`} className="text-sm font-medium">
          Work email
        </label>
        <input id={`${uid}-email`} name="email" type="email" required autoComplete="email" maxLength={254} className={field} />
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Add company details (optional)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor={`${uid}-company`} className="text-sm font-medium">
              Company
            </label>
            <input id={`${uid}-company`} name="company" autoComplete="organization" maxLength={120} className={field} />
          </div>
          <div>
            <label htmlFor={`${uid}-role`} className="text-sm font-medium">
              Role
            </label>
            <input id={`${uid}-role`} name="role" autoComplete="organization-title" maxLength={80} className={field} />
          </div>
          <div>
            <label htmlFor={`${uid}-spend`} className="text-sm font-medium">
              Monthly LLM spend
            </label>
            <select id={`${uid}-spend`} name="spendBand" defaultValue="" className={field}>
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((b) => (
                <option key={b} value={b}>
                  {SPEND_BAND_LABELS[b]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </details>
      {/* Honeypot for bots: hidden from people and assistive tech. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : copy.button}
      </button>
      <p className="text-xs text-muted">
        Your email and company are never shown on the public report. We store them only to send what you asked for.
      </p>
      {state === "error" && (
        <p role="alert" className="text-sm text-warn-fg">
          {error}
        </p>
      )}
    </form>
  );
}
