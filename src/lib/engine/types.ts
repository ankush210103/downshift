/**
 * Domain types for the cost engine.
 *
 * Everything in src/lib/engine is pure and deterministic: no network, no LLM,
 * no Date.now(). Same input -> same report. That is what makes the
 * recommendations defensible and testable.
 */

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;
export type ProviderId = (typeof PROVIDERS)[number];

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

/** The user's quality requirement, mapped to the worst tier they accept. */
export const QUALITY_LEVELS = ["frontier", "good", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_LEVELS)[number];

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** 1 = frontier, 2 = strong, 3 = basic, 4 = not recommended (never suggested). Lower is better. */
export type QualityTier = 1 | 2 | 3 | 4;

export const TIER_LABELS: Record<QualityTier, string> = {
  1: "Frontier",
  2: "Strong",
  3: "Basic",
  4: "Not recommended",
};

export type SizeClass = "flagship" | "mid" | "small";

export interface CachePricing {
  /** $ per 1M tokens to write the prefix into the cache. */
  writePerM: number;
  /** $ per 1M tokens to read a cached prefix. */
  readPerM: number;
  /** Prefixes shorter than this are not cached by the provider. */
  minTokens: number;
  /** How long a cached prefix lives without being hit, in minutes. */
  ttlMinutes: number;
}

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  name: string;
  sizeClass: SizeClass;
  /** $ per 1M input tokens (standard tier, shortest context band). */
  inputPerM: number;
  /** $ per 1M output tokens. */
  outputPerM: number;
  cache: CachePricing | null;
  /** Fractional discount for async batch jobs, e.g. 0.5 = 50% off. null = not offered. */
  batchDiscount: number | null;
  /**
   * Whether the batch discount also applies on top of cached-input pricing.
   * True for Anthropic and OpenAI; false for Groq, whose docs say the two do not stack.
   */
  batchStacksWithCache: boolean;
  /** Quality tier per task type. Sourced in MODEL_TIERS.md. */
  tiers: Record<TaskType, QualityTier>;
  sourceUrl: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0..1 share of input tokens that is a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24h. */
  batchableShare: number;
}

export type Lever = "downgrade" | "routing" | "caching" | "batch";
export const LEVER_ORDER: readonly Lever[] = ["downgrade", "routing", "caching", "batch"];

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
}

/** One way of serving a line: a primary model plus an optional router target. */
export interface PlanOption {
  modelId: string;
  routerModelId: string | null;
  routedShare: number;
  useCaching: boolean;
  useBatch: boolean;
  monthlyCost: number;
  tier: QualityTier;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelPricing;
  currentMonthlyCost: number;
  /** Optimised cost before the Meterline discount. */
  optimisedMonthlyCost: number;
  savings: LeverBreakdown;
  recommended: PlanOption;
  /** Up to three cheapest options that meet the requirement, cheapest first. */
  alternatives: PlanOption[];
  reason: string;
  warnings: string[];
}

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverBreakdown;
  /** Extra monthly savings from Meterline committed capacity on the optimised spend. */
  meterlineMonthly: number;
  verdict: "high" | "moderate" | "efficient";
}
