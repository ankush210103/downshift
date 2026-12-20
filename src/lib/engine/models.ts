import type { ModelPricing, QualityTier, TaskType } from "./types";

/**
 * Model catalog. Prices: PRICING_SOURCES.md (checked 2026-12-21).
 * Tiers: MODEL_TIERS.md (benchmark source per placement).
 *
 * Tier order in the tuple below:
 *   [chat, classification, summarisation, code, rag, agentic]
 * 1 = frontier, 2 = strong, 3 = basic, 4 = not recommended.
 */
export const PRICES_CHECKED_ON = "2026-12-21";

type TierTuple = [QualityTier, QualityTier, QualityTier, QualityTier, QualityTier, QualityTier];
const t = ([chat, classification, summarisation, code, rag, agentic]: TierTuple): Record<
  TaskType,
  QualityTier
> => ({ chat, classification, summarisation, code, rag, agentic });

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://aistudio.google.com/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";

/** Assumed where a provider does not publish a minimum or TTL (see PRICING_SOURCES.md). */
const DEFAULT_MIN = 1024;
const DEFAULT_TTL = 5;

export const MODELS: readonly ModelPricing[] = [
  // ---------- OpenAI ----------
  {
    id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", sizeClass: "flagship",
    inputPerM: 8, outputPerM: 40,
    cache: { writePerM: 10, readPerM: 0.4, minTokens: DEFAULT_MIN, ttlMinutes: 30 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([1, 1, 1, 1, 1, 1]), sourceUrl: OPENAI,
  },
  {
    id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", sizeClass: "mid",
    inputPerM: 2, outputPerM: 10,
    cache: { writePerM: 2.5, readPerM: 0.1, minTokens: DEFAULT_MIN, ttlMinutes: 30 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([2, 2, 2, 2, 2, 2]), sourceUrl: OPENAI,
  },
  {
    id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", sizeClass: "small",
    inputPerM: 0.1, outputPerM: 0.5,
    cache: { writePerM: 0.125, readPerM: 0.01, minTokens: DEFAULT_MIN, ttlMinutes: 30 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([3, 3, 3, 3, 3, 3]), sourceUrl: OPENAI,
  },

  // ---------- Anthropic ----------
  {
    id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", sizeClass: "flagship",
    inputPerM: 8, outputPerM: 40,
    cache: { writePerM: 10, readPerM: 0.2, minTokens: 512, ttlMinutes: 5 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([1, 1, 1, 1, 1, 1]), sourceUrl: ANTHROPIC,
  },
  {
    id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", sizeClass: "flagship",
    inputPerM: 4, outputPerM: 20,
    cache: { writePerM: 5, readPerM: 0.2, minTokens: 512, ttlMinutes: 5 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([1, 1, 1, 1, 1, 1]), sourceUrl: ANTHROPIC,
  },
  {
    id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", sizeClass: "mid",
    inputPerM: 2, outputPerM: 10,
    cache: { writePerM: 2.5, readPerM: 0.1, minTokens: 512, ttlMinutes: 5 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([2, 2, 2, 1, 2, 2]), sourceUrl: ANTHROPIC,
  },
  {
    id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", sizeClass: "small",
    inputPerM: 0.1, outputPerM: 0.5,
    cache: { writePerM: 0.125, readPerM: 0.01, minTokens: 512, ttlMinutes: 5 },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([3, 3, 3, 3, 3, 3]), sourceUrl: ANTHROPIC,
  },

  // ---------- Google ----------
  {
    id: "gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", sizeClass: "flagship",
    inputPerM: 4, outputPerM: 20,
    cache: { writePerM: 5, readPerM: 0.2, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([1, 1, 2, 1, 1, 1]), sourceUrl: GOOGLE,
  },
  {
    id: "gemini-4-neon", provider: "google", name: "Gemini 4 Neon", sizeClass: "flagship",
    inputPerM: 3, outputPerM: 15,
    cache: { writePerM: 3.75, readPerM: 0.15, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([1, 1, 2, 1, 1, 1]), sourceUrl: GOOGLE,
  },
  {
    id: "gemini-helium", provider: "google", name: "Gemini Helium", sizeClass: "mid",
    inputPerM: 1.5, outputPerM: 7.5,
    cache: { writePerM: 1.875, readPerM: 0.075, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([2, 2, 2, 2, 2, 2]), sourceUrl: GOOGLE,
  },
  {
    id: "gemini-3.1-flash-lite", provider: "google", name: "Gemini 3.1 Flash-Lite", sizeClass: "small",
    inputPerM: 0.25, outputPerM: 1.5,
    cache: { writePerM: 0.25, readPerM: 0.025, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([3, 3, 3, 4, 3, 4]), sourceUrl: GOOGLE,
  },

  // ---------- Mistral ----------
  {
    id: "mistral-large-4-0", provider: "mistral", name: "Mistral Large 4", sizeClass: "flagship",
    inputPerM: 0.7, outputPerM: 2.1,
    cache: { writePerM: 0.7, readPerM: 0.07, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([3, 3, 3, 3, 3, 3]), sourceUrl: MISTRAL,
  },
  {
    id: "mistral-5-flash", provider: "mistral", name: "Mistral 5 Flash", sizeClass: "mid",
    inputPerM: 0.21, outputPerM: 0.6,
    cache: { writePerM: 0.21, readPerM: 0.025, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([3, 2, 3, 3, 3, 3]), sourceUrl: MISTRAL,
  },
  {
    id: "mistral-5-nano", provider: "mistral", name: "Mistral 5 Nano", sizeClass: "small",
    inputPerM: 0.105, outputPerM: 0.3,
    cache: { writePerM: 0.105, readPerM: 0.0125, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: true,
    tiers: t([3, 3, 3, 3, 3, 3]), sourceUrl: MISTRAL,
  },

  // ---------- DeepSeek (peak prices; no mid tier, no batch API) ----------
  {
    id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", sizeClass: "flagship",
    inputPerM: 1.32, outputPerM: 3.96,
    cache: { writePerM: 1.32, readPerM: 0.044, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: null, batchStacksWithCache: false,
    tiers: t([2, 3, 3, 3, 3, 3]), sourceUrl: DEEPSEEK,
  },
  {
    id: "deepseek-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", sizeClass: "small",
    inputPerM: 0.3, outputPerM: 1.2,
    cache: { writePerM: 0.3, readPerM: 0.006, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: null, batchStacksWithCache: false,
    tiers: t([3, 2, 3, 2, 3, 2]), sourceUrl: DEEPSEEK,
  },

  // ---------- Open-weight on Groq ----------
  {
    id: "openai/gpt-oss-120b", provider: "groq", name: "GPT-OSS 120B (Groq)", sizeClass: "flagship",
    inputPerM: 0.33, outputPerM: 0.71,
    cache: { writePerM: 0.33, readPerM: 0.17, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: false,
    tiers: t([4, 3, 4, 4, 4, 4]), sourceUrl: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
  },
  {
    id: "qwen/qwen3.8-27b", provider: "groq", name: "Qwen3.8 27B (Groq, preview)", sizeClass: "mid",
    inputPerM: 0.8, outputPerM: 4,
    cache: null,
    batchDiscount: null, batchStacksWithCache: false,
    // No public benchmark found for this preview model: never recommended.
    tiers: t([4, 4, 4, 4, 4, 4]), sourceUrl: "https://console.groq.com/docs/models",
  },
  {
    id: "openai/gpt-oss-20b", provider: "groq", name: "GPT-OSS 20B (Groq)", sizeClass: "small",
    inputPerM: 0.17, outputPerM: 0.36,
    cache: { writePerM: 0.17, readPerM: 0.09, minTokens: DEFAULT_MIN, ttlMinutes: DEFAULT_TTL },
    batchDiscount: 0.5, batchStacksWithCache: false,
    // No current benchmark numbers seen: never recommended.
    tiers: t([4, 4, 4, 4, 4, 4]), sourceUrl: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
  },
];

export const PROVIDER_LABELS = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
} as const;
