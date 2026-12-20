import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { MODELS } from "../models";
import { PROVIDERS, TASK_TYPES } from "../types";
import { buildReport, cheapestRouterTarget } from "../engine";

describe("model catalog", () => {
  it("covers all six required providers", () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    for (const p of PROVIDERS) expect(providers.has(p)).toBe(true);
  });

  it("has unique ids and sane prices", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    for (const m of MODELS) {
      expect(m.inputPerM).toBeGreaterThan(0);
      expect(m.outputPerM).toBeGreaterThan(0);
      if (m.cache) expect(m.cache.readPerM).toBeLessThan(m.inputPerM);
      for (const task of TASK_TYPES) expect([1, 2, 3, 4]).toContain(m.tiers[task]);
    }
  });

  it("lists every model id in PRICING_SOURCES.md", () => {
    const doc = readFileSync("PRICING_SOURCES.md", "utf8");
    for (const m of MODELS) expect(doc).toContain(`\`${m.id}\``);
  });
});

describe("realistic workload (the brief's example)", () => {
  // "Support bot on GPT-4-class models, ~40k chats/month, long system prompt,
  //  and a nightly job that tags 200k tickets."
  const report = buildReport(MODELS, [
    {
      id: "bot", label: "Support bot", modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 300,
      taskType: "chat", quality: "good", cachedPrefixShare: 0.7, batchableShare: 0,
    },
    {
      id: "tagger", label: "Nightly ticket tagging", modelId: "gpt-6.3-astra",
      requestsPerMonth: 200_000, avgInputTokens: 800, avgOutputTokens: 20,
      taskType: "classification", quality: "cheapest", cachedPrefixShare: 0.5, batchableShare: 1,
    },
  ]);

  it("never recommends a model rated 'not recommended' for the task", () => {
    for (const r of report.lines) {
      for (const alt of r.alternatives) expect(alt.tier).toBeLessThanOrEqual(3);
    }
  });

  it("never routes easy traffic to a model rated 'not recommended'", () => {
    for (const r of report.lines) {
      const target = cheapestRouterTarget(MODELS, r.line);
      if (target) expect(target.tiers[r.line.taskType]).toBeLessThanOrEqual(3);
    }
  });

  it("finds real savings and stays internally consistent", () => {
    expect(report.monthlySavings).toBeGreaterThan(0);
    expect(report.optimisedMonthly).toBeLessThan(report.currentMonthly);
    const leverSum = Object.values(report.levers).reduce((a, b) => a + b, 0);
    expect(leverSum).toBeCloseTo(report.monthlySavings, 6);
  });
});
