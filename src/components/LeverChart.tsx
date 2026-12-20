import type { LeverBreakdown } from "@/lib/engine/types";
import { usd } from "@/lib/format";

const LEVERS: { key: keyof LeverBreakdown; label: string; hint: string }[] = [
  { key: "downgrade", label: "Model switch", hint: "Cheaper model that meets your quality tier" },
  { key: "routing", label: "Routing", hint: "Easy requests sent to a small model" },
  { key: "caching", label: "Prompt caching", hint: "Repeated prefix billed at cache-read price" },
  { key: "batch", label: "Batch pricing", hint: "Traffic that can wait, at batch discount" },
];

/**
 * Horizontal bars, one series, so one hue (validated #0f8a7a on white) and no
 * legend. Value labels sit at the bar tip. Each bar has a hover
 * tooltip with its share of the total; a visually hidden table carries the
 * same numbers for screen readers.
 */
export function LeverChart({ levers }: { levers: LeverBreakdown }) {
  const total = LEVERS.reduce((a, l) => a + Math.max(0, levers[l.key]), 0);
  const max = Math.max(...LEVERS.map((l) => levers[l.key]), 1);

  return (
    <figure className="m-0">
      <figcaption className="mb-3 text-sm text-muted">
        Monthly savings by lever, applied in this order so nothing is counted twice.
      </figcaption>
      <div aria-hidden="true" className="space-y-3">
        {LEVERS.map((l) => {
          const v = levers[l.key];
          const width = v > 0 ? Math.max(1, (v / max) * 100) : 0;
          const share = total > 0 && v > 0 ? Math.round((v / total) * 100) : 0;
          return (
            <div key={l.key} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 sm:grid-cols-[10rem_1fr]">
              <div className="text-sm">
                <div className="font-medium">{l.label}</div>
              </div>
              <div className="group relative flex items-center gap-2">
                <div className="h-5 flex-1">
                  <div
                    className="h-5 rounded-r bg-series-1"
                    style={{ width: `${width}%`, minWidth: v > 0 ? 2 : 0 }}
                  />
                </div>
                <span className="w-24 shrink-0 text-right text-sm tabular">
                  {v > 0.005 ? usd(v) : v < -0.005 ? `−${usd(-v)}` : "—"}
                </span>
                <span
                  role="tooltip"
                  className="pointer-events-none absolute -top-9 left-0 z-10 hidden whitespace-nowrap rounded bg-foreground px-2 py-1 text-xs text-white group-hover:block"
                >
                  {l.hint}: {usd(v)}/mo{share ? ` · ${share}% of savings` : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>Monthly savings by lever</caption>
        <thead>
          <tr>
            <th scope="col">Lever</th>
            <th scope="col">Monthly savings</th>
          </tr>
        </thead>
        <tbody>
          {LEVERS.map((l) => (
            <tr key={l.key}>
              <th scope="row">{l.label}</th>
              <td>{usd(levers[l.key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
