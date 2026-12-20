import { METERLINE_DISCOUNT, ROUTABLE_SHARE } from "@/lib/engine/assumptions";
import { getModel } from "@/lib/engine/engine";
import { MODELS, PRICES_CHECKED_ON, PROVIDER_LABELS } from "@/lib/engine/models";
import type { LineResult, PlanOption, Report } from "@/lib/engine/types";
import { QUALITY_LABELS, TASK_LABELS, TIER_LABELS } from "@/lib/engine/types";
import { count, pct, usd } from "@/lib/format";
import { LeverChart } from "./LeverChart";

/** Pure presentation of a report. Renders on the server for every shared URL. */
export function ReportView({ report, cta }: { report: Report; cta: React.ReactNode }) {
  const savingsPct = report.currentMonthly > 0 ? report.monthlySavings / report.currentMonthly : 0;
  return (
    <div className="space-y-8">
      <section aria-labelledby="headline-h">
        <h1 id="headline-h" className="text-2xl font-bold tracking-tight sm:text-3xl">
          {report.verdict === "efficient"
            ? "Your LLM setup is already efficient."
            : `You could save ${usd(report.annualSavings, { compact: true })} a year on LLM APIs.`}
        </h1>
        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          <Stat label="Current monthly spend" value={usd(report.currentMonthly)} />
          <Stat label="Optimised monthly spend" value={usd(report.optimisedMonthly)} />
          <Stat
            label="Annual savings"
            value={usd(report.annualSavings)}
            note={savingsPct > 0 ? `${pct(savingsPct)} less` : undefined}
            emphasis
          />
        </dl>
      </section>

      {cta}

      <section aria-labelledby="levers-h" className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <h2 id="levers-h" className="text-lg font-semibold">
          Where the savings come from
        </h2>
        <div className="mt-4">
          <LeverChart levers={report.levers} />
        </div>
        {report.optimisedMonthly > 0 && (
          <p className="mt-5 rounded-lg bg-brand-soft p-3 text-sm">
            <strong>On top of this:</strong> Meterline committed capacity would take another{" "}
            <strong>{usd(report.meterlineMonthly)}/month</strong> off the optimised bill (assumed flat{" "}
            {pct(METERLINE_DISCOUNT)} off list price).
          </p>
        )}
      </section>

      <section aria-labelledby="lines-h" className="space-y-4">
        <h2 id="lines-h" className="text-lg font-semibold">
          Workload by workload
        </h2>
        {report.lines.map((r) => (
          <LineCard key={r.line.id} r={r} />
        ))}
      </section>

      <Methodology />
    </div>
  );
}

function Stat(props: { label: string; value: string; note?: string; emphasis?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 ${props.emphasis ? "border-brand bg-brand-soft" : "border-border bg-surface"}`}
    >
      <dt className="text-sm text-muted">{props.label}</dt>
      <dd className="mt-1 text-3xl font-bold tracking-tight tabular sm:text-4xl">{props.value}</dd>
      {props.note && <dd className="text-sm font-medium text-brand-strong">{props.note}</dd>}
    </div>
  );
}

function planLabel(p: PlanOption): string {
  const parts = [getModel(MODELS, p.modelId).name];
  if (p.routerModelId) parts.push(`+ ${pct(p.routedShare)} routed to ${getModel(MODELS, p.routerModelId).name}`);
  const levers = [p.useCaching && "caching", p.useBatch && "batch"].filter(Boolean);
  if (levers.length) parts.push(`with ${levers.join(" + ")}`);
  return parts.join(" ");
}

function tradeOff(r: LineResult, p: PlanOption, cheapest: number): string {
  const model = getModel(MODELS, p.modelId);
  const notes: string[] = [];
  if (p.modelId === r.currentModel.id) notes.push("No migration: same model, levers only");
  else if (model.provider !== r.currentModel.provider)
    notes.push(`New provider (${PROVIDER_LABELS[model.provider]}): re-test prompts, new API key and SDK`);
  else notes.push("Same provider: usually a one-line model change");
  if (p.tier === 1 && r.line.quality !== "frontier") notes.push("higher tier than you need");
  if (p.routerModelId) notes.push("needs a router that can spot easy requests");
  if (p.monthlyCost === cheapest) notes.push("lowest cost");
  return notes.join("; ");
}

function LineCard({ r }: { r: LineResult }) {
  const saved = r.currentMonthlyCost - r.optimisedMonthlyCost;
  const cheapest = Math.min(...r.alternatives.map((a) => a.monthlyCost));
  return (
    <article className="rounded-xl border border-border bg-surface p-5 shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{r.line.label || "Workload"}</h3>
        <p className="text-sm text-muted">
          {TASK_LABELS[r.line.taskType]} · {count(r.line.requestsPerMonth)} req/mo · {count(r.line.avgInputTokens)} in /{" "}
          {count(r.line.avgOutputTokens)} out · {QUALITY_LABELS[r.line.quality]}
        </p>
      </header>

      <div className="mt-4 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
        <div>
          <div className="text-xs uppercase tracking-wide text-muted">Today</div>
          <div className="font-medium">{r.currentModel.name}</div>
          <div className="tabular text-lg">{usd(r.currentMonthlyCost)}/mo</div>
        </div>
        <div aria-hidden="true" className="hidden text-2xl text-muted sm:block">
          →
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-muted">Recommended</div>
          <div className="font-medium">{planLabel(r.recommended)}</div>
          <div className="tabular text-lg">{usd(r.optimisedMonthlyCost)}/mo</div>
        </div>
        <div className="rounded-lg bg-brand-soft px-3 py-2 text-right">
          <div className="text-xs text-muted">Saves</div>
          <div className="text-lg font-bold tabular text-brand-strong">{usd(saved)}/mo</div>
        </div>
      </div>
      <p className="mt-3 text-sm">{r.reason}</p>
      {r.warnings.map((w) => (
        <p key={w} className="mt-2 rounded-lg bg-warn-bg p-2 text-sm text-warn-fg">
          {w}
        </p>
      ))}

      {r.alternatives.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="mb-2 text-left font-medium">Top options that meet your quality requirement</caption>
            <thead className="text-muted">
              <tr className="border-b border-border">
                <th scope="col" className="py-2 pr-3 font-medium">Option</th>
                <th scope="col" className="py-2 pr-3 font-medium">Quality tier</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Monthly cost</th>
                <th scope="col" className="py-2 font-medium">Trade-off</th>
              </tr>
            </thead>
            <tbody>
              {r.alternatives.map((a) => (
                <tr key={a.modelId} className="border-b border-border last:border-0 align-top">
                  <td className="py-2 pr-3">{planLabel(a)}</td>
                  <td className="py-2 pr-3">{TIER_LABELS[a.tier]}</td>
                  <td className="py-2 pr-3 text-right tabular">{usd(a.monthlyCost)}</td>
                  <td className="py-2 text-muted">{tradeOff(r, a, cheapest)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

function Methodology() {
  return (
    <details className="rounded-xl border border-border bg-surface p-5 text-sm shadow-sm">
      <summary className="cursor-pointer font-semibold">How we calculate this (and what we assume)</summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5">
        <li>
          <strong>Today&apos;s cost</strong> = requests × (input tokens × input price + output tokens × output price),
          at list price with no caching or batch. Prices were checked on {PRICES_CHECKED_ON} from each provider&apos;s
          official pricing page.
        </li>
        <li>
          <strong>Model switch.</strong> We only consider models whose benchmark-backed quality tier for your task type
          meets your requirement. We never recommend paying more than you do today.
        </li>
        <li>
          <strong>Routing.</strong> We assume a router can send a share of easy requests to the cheapest small model
          rated at least Basic for the task: {Object.entries(ROUTABLE_SHARE)
            .map(([t, s]) => `${TASK_LABELS[t as keyof typeof TASK_LABELS].toLowerCase()} ${pct(s)}`)
            .join(", ")}
          . These are deliberately conservative.
        </li>
        <li>
          <strong>Caching</strong> is applied to the model you would end up on, never to the one being replaced. Cache
          writes are modelled per cache lifetime, so low-traffic workloads get little benefit, and prefixes below a
          provider&apos;s minimum aren&apos;t cached.
        </li>
        <li>
          <strong>Batch</strong> discounts only the share of traffic that can wait, after caching. For providers where
          the two discounts don&apos;t stack, batched requests pay the better of the two.
        </li>
        <li>
          Each lever is measured against the step before it, so the four numbers add up exactly to the total. DeepSeek
          is priced at its peak rate.
        </li>
      </ol>
    </details>
  );
}
