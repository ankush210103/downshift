import type { ModelPricing, TaskType, QualityTier, WorkloadLine } from "../types";

const allTiers = (t: QualityTier): Record<TaskType, QualityTier> => ({
  chat: t,
  classification: t,
  summarisation: t,
  code: t,
  rag: t,
  agentic: t,
});

/**
 * A tiny synthetic catalog with round numbers so expected values can be
 * worked out by hand. It deliberately does not use real prices: tests should
 * not break when a provider changes its pricing.
 */
export const CATALOG: ModelPricing[] = [
  {
    id: "big",
    provider: "anthropic",
    name: "Big",
    sizeClass: "flagship",
    inputPerM: 10,
    outputPerM: 50,
    cache: { writePerM: 12.5, readPerM: 1, minTokens: 1024, ttlMinutes: 5 },
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    tiers: allTiers(1),
    sourceUrl: "https://example.com",
  },
  {
    id: "mid",
    provider: "openai",
    name: "Mid",
    sizeClass: "mid",
    inputPerM: 2,
    outputPerM: 8,
    cache: { writePerM: 2, readPerM: 0.5, minTokens: 1024, ttlMinutes: 5 },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    tiers: { ...allTiers(2), classification: 1 },
    sourceUrl: "https://example.com",
  },
  {
    id: "small",
    provider: "google",
    name: "Small",
    sizeClass: "small",
    inputPerM: 0.1,
    outputPerM: 0.4,
    cache: null,
    batchDiscount: null,
    batchStacksWithCache: false,
    tiers: { ...allTiers(3), classification: 2 },
    sourceUrl: "https://example.com",
  },
];

export function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "Support bot",
    modelId: "big",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "frontier",
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}
