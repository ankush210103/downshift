import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LeadCapture } from "@/components/LeadCapture";
import { ReportView } from "@/components/ReportView";
import { ShareBar } from "@/components/ShareBar";
import { buildReport } from "@/lib/engine/engine";
import { MODELS } from "@/lib/engine/models";
import type { Report } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/server/reports";
import { BOOK_CALL_URL, siteUrl } from "@/lib/site";

/** Load once per request, shared by generateMetadata and the page. */
const getReport = cache(async (id: string): Promise<Report | null> => {
  const lines = await loadReport(decodeURIComponent(id));
  return lines ? buildReport(MODELS, lines) : null;
});

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return { title: "Report not found" };
  const title =
    report.verdict === "efficient"
      ? "This LLM stack is already efficient"
      : `This team could save ${usd(report.monthlySavings)}/month on LLM APIs`;
  const description = `${usd(report.currentMonthly)}/mo today → ${usd(report.optimisedMonthly)}/mo optimised. See the model switches, caching, batch and routing behind it, then check your own stack.`;
  return {
    title,
    description,
    alternates: { canonical: `/r/${id}` },
    openGraph: { title, description, url: `/r/${id}` },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false },
  };
}

export default async function ReportPage({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();

  const url = `${siteUrl()}/r/${id}`;
  const shareText =
    report.verdict === "efficient"
      ? "Ran our LLM stack through Downshift: already efficient 💪"
      : `Downshift found ${usd(report.monthlySavings)}/month in LLM API savings for our stack.`;

  const cta =
    report.verdict === "high" ? (
      <section className="rounded-xl border-2 border-brand bg-surface p-5 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-strong">
          Over {usd(1000)}/month on the table
        </p>
        <p className="mt-1 text-lg">
          Meterline&apos;s routing gateway applies these switches per request, and committed capacity takes another{" "}
          <strong>{usd(report.meterlineMonthly)}/month</strong> off. No rewrite needed.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto]">
          <LeadCapture reportId={id} kind="call" />
          <a href={BOOK_CALL_URL} className="self-start text-sm underline">
            Or email Meterline directly
          </a>
        </div>
      </section>
    ) : report.verdict === "efficient" ? (
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <p className="text-lg">
          We found less than {usd(50)}/month to save. Your models and pricing levers already fit your workload, and we
          won&apos;t invent savings that aren&apos;t there.
        </p>
        <div className="mt-4">
          <LeadCapture reportId={id} kind="price-alert" />
        </div>
      </section>
    ) : null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-sm underline">
          ← Edit workload
        </Link>
        <ShareBar url={url} text={shareText} />
      </div>
      <ReportView report={report} cta={cta} />
      {report.verdict !== "efficient" && (
        <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">
          <LeadCapture reportId={id} kind="report" />
        </section>
      )}
      <section className="rounded-xl bg-brand-soft p-5 text-center">
        <p className="text-lg font-semibold">Is your stack overpaying too?</p>
        <Link
          href="/"
          className="mt-3 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-strong"
        >
          Check my LLM costs, free
        </Link>
      </section>
    </div>
  );
}
