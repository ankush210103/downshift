import { describe, expect, it } from "vitest";
import {
  analyseLine,
  attributeLevers,
  buildReport,
  expectedCacheWrites,
  segmentCost,
} from "../engine";
import { METERLINE_DISCOUNT, ROUTABLE_SHARE } from "../assumptions";
import { CATALOG, line } from "./fixtures";

const big = CATALOG[0];

describe("current cost", () => {
  it("computes list-price monthly cost from per-token prices", () => {
    // 100k req * (2000 in * $10/M + 500 out * $50/M) = 100k * (0.02 + 0.025) = $4,500
    const r = analyseLine(CATALOG, line());
    expect(r.currentMonthlyCost).toBeCloseTo(4500, 6);
  });

  it("returns zero for a line with no traffic", () => {
    const r = analyseLine(CATALOG, line({ requestsPerMonth: 0 }));
    expect(r.currentMonthlyCost).toBe(0);
    expect(r.optimisedMonthlyCost).toBe(0);
  });

  it("throws on an unknown model rather than silently costing $0", () => {
    expect(() => analyseLine(CATALOG, line({ modelId: "nope" }))).toThrow(/Unknown model/);
  });
});

describe("model downgrade", () => {
  it("never recommends a model below the required tier", () => {
    const r = analyseLine(CATALOG, line({ quality: "frontier", taskType: "chat" }));
    expect(r.recommended.modelId).toBe("big");
    expect(r.savings.downgrade).toBe(0);
  });

  it("picks the cheapest model that meets the tier for that task type", () => {
    // "mid" is tier 1 for classification only, so frontier classification may move to it.
    const r = analyseLine(CATALOG, line({ quality: "frontier", taskType: "classification" }));
    expect(r.recommended.modelId).toBe("mid");
    expect(r.savings.downgrade).toBeGreaterThan(0);
  });

  it("lists at most three alternatives, cheapest first, all meeting the requirement", () => {
    const r = analyseLine(CATALOG, line({ quality: "cheapest" }));
    expect(r.alternatives.length).toBeLessThanOrEqual(3);
    const costs = r.alternatives.map((a) => a.monthlyCost);
    expect([...costs].sort((a, b) => a - b)).toEqual(costs);
  });
});

describe("prompt caching", () => {
  it("expects one write per TTL window when traffic is dense", () => {
    // 1M requests/month over 8,640 five-minute windows: every window has traffic.
    expect(expectedCacheWrites(1_000_000, 5)).toBeCloseTo(8640, 0);
  });

  it("gives almost no caching benefit to very sparse traffic", () => {
    // 100 requests a month almost never share a 5-minute window.
    const writes = expectedCacheWrites(100, 5);
    expect(writes).toBeGreaterThan(99);
  });

  it("does not cache prefixes below the provider minimum", () => {
    const l = line({ avgInputTokens: 1_000, cachedPrefixShare: 0.5 }); // 500-token prefix
    const r = analyseLine(CATALOG, l);
    expect(r.savings.caching).toBe(0);
    expect(r.warnings.join(" ")).toMatch(/caching minimum/);
  });

  it("saves money on a long repeated prefix", () => {
    const l = line({ cachedPrefixShare: 0.8 });
    const withCache = segmentCost(big, l.requestsPerMonth, l, { caching: true, batch: false });
    const without = segmentCost(big, l.requestsPerMonth, l, { caching: false, batch: false });
    expect(withCache).toBeLessThan(without);
  });
});

describe("batch pricing", () => {
  it("discounts only the share of traffic that can wait", () => {
    const l = line({ batchableShare: 0.4 });
    const batched = segmentCost(big, l.requestsPerMonth, l, { caching: false, batch: true });
    // 40% of $4,500 at 50% off = $900 saved
    expect(4500 - batched).toBeCloseTo(900, 6);
  });

  it("does not stack batch on cache pricing for providers where they don't combine", () => {
    const mid = CATALOG[1]; // batchStacksWithCache: false
    const l = line({ modelId: "mid", cachedPrefixShare: 0.8, batchableShare: 1 });
    const both = segmentCost(mid, l.requestsPerMonth, l, { caching: true, batch: true });
    const cacheOnly = segmentCost(mid, l.requestsPerMonth, l, { caching: true, batch: false });
    const batchOnly = segmentCost(mid, l.requestsPerMonth, l, { caching: false, batch: true });
    // With 100% batchable traffic you get the better of the two, never their product.
    expect(both).toBeCloseTo(Math.min(cacheOnly, batchOnly), 6);
    expect(both).toBeGreaterThan(cacheOnly * 0.5);
  });
});

describe("routing", () => {
  it("sends the assumed easy share to the cheapest small model when the user must stay frontier", () => {
    const r = analyseLine(CATALOG, line({ quality: "frontier", taskType: "chat" }));
    expect(r.recommended.routerModelId).toBe("small");
    expect(r.recommended.routedShare).toBe(ROUTABLE_SHARE.chat);
    expect(r.savings.routing).toBeGreaterThan(0);
  });
});

describe("lever interaction", () => {
  it("lever savings sum exactly to current minus optimised (no double counting)", () => {
    const l = line({
      quality: "frontier",
      taskType: "classification",
      cachedPrefixShare: 0.7,
      batchableShare: 0.5,
    });
    const r = analyseLine(CATALOG, l);
    const leverSum = r.savings.downgrade + r.savings.routing + r.savings.caching + r.savings.batch;
    expect(leverSum).toBeCloseTo(r.currentMonthlyCost - r.optimisedMonthlyCost, 6);
    expect(r.recommended.modelId).not.toBe(l.modelId);
  });

  it("measures caching on the recommended model, not the model being replaced", () => {
    const l = line({ quality: "frontier", taskType: "classification", cachedPrefixShare: 0.8 });
    const r = analyseLine(CATALOG, l);
    expect(r.recommended.modelId).toBe("mid");

    // Caching on "big" alone would save far more than caching on "mid".
    const cachingOnOldModel =
      segmentCost(big, l.requestsPerMonth, l, { caching: false, batch: false }) -
      segmentCost(big, l.requestsPerMonth, l, { caching: true, batch: false });
    expect(r.savings.caching).toBeLessThan(cachingOnOldModel);

    const recomputed = attributeLevers(CATALOG, l, r.recommended);
    expect(recomputed).toEqual(r.savings);
  });

  it("applies the Meterline discount to optimised spend, not to list spend", () => {
    const report = buildReport(CATALOG, [line({ quality: "cheapest" })]);
    expect(report.meterlineMonthly).toBeCloseTo(report.optimisedMonthly * METERLINE_DISCOUNT, 6);
  });
});

describe("report verdict", () => {
  it("flags an already-efficient setup instead of inventing savings", () => {
    const report = buildReport(CATALOG, [
      line({ modelId: "small", quality: "cheapest", requestsPerMonth: 10_000 }),
    ]);
    expect(report.monthlySavings).toBeLessThan(50);
    expect(report.verdict).toBe("efficient");
  });

  it("marks savings over $1,000/month as high", () => {
    const report = buildReport(CATALOG, [line({ quality: "cheapest" })]);
    expect(report.monthlySavings).toBeGreaterThan(1000);
    expect(report.verdict).toBe("high");
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
  });
});
