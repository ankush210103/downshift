import { ImageResponse } from "next/og";
import { buildReport } from "@/lib/engine/engine";
import { MODELS } from "@/lib/engine/models";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/server/reports";

export const alt = "Downshift LLM cost report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The share card: the savings figure is the whole point, so it's the biggest thing. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lines = await loadReport(decodeURIComponent(id));
  const report = lines ? buildReport(MODELS, lines) : null;

  const efficient = !report || report.verdict === "efficient";
  const headline = report
    ? efficient
      ? "Already efficient"
      : `${usd(report.monthlySavings)}/month`
    : "LLM cost report";
  const sub = report
    ? efficient
      ? "No savings worth chasing. Nice work."
      : `could be saved on LLM APIs: ${usd(report.annualSavings)} a year`
    : "Find the cheapest model that still does your job";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#fbfbf9",
          color: "#191919",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 36, fontWeight: 700 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: "#0f6e62" }} />
          Downshift
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 128, fontWeight: 800, color: "#0a4f46", letterSpacing: -4 }}>{headline}</div>
          <div style={{ fontSize: 44, color: "#3d3d3d", marginTop: 8 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#5c5c5c" }}>
          <div style={{ display: "flex" }}>
            {report ? `${usd(report.currentMonthly)}/mo today → ${usd(report.optimisedMonthly)}/mo optimised` : ""}
          </div>
          <div style={{ display: "flex" }}>Check your stack, free</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
