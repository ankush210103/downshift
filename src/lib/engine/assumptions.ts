import type { QualityRequirement, QualityTier, TaskType } from "./types";

/**
 * Every assumption the engine makes lives here so it can be read, cited and
 * changed in one place. ARCHITECTURE.md and the results page quote these.
 */

/** Meterline committed-capacity discount: flat 20% off list price (given in the brief). */
export const METERLINE_DISCOUNT = 0.2;

/** Worst tier each requirement accepts. */
export const MAX_TIER: Record<QualityRequirement, QualityTier> = {
  frontier: 1,
  good: 2,
  cheapest: 3,
};

/**
 * Share of requests a router can safely send to a small model, per task type.
 *
 * Deliberately conservative. RouteLLM (Ong et al., 2024, arXiv:2406.18665)
 * reports routers that keep ~95% of strong-model quality while sending most
 * MT-Bench traffic to a weaker model. We assume far less than that because a
 * production router must be tuned on the team's own traffic, and a wrong route
 * on agentic or code work is expensive to recover from.
 */
export const ROUTABLE_SHARE: Record<TaskType, number> = {
  classification: 0.4,
  chat: 0.3,
  rag: 0.25,
  summarisation: 0.25,
  code: 0.15,
  agentic: 0.1,
};

/** Savings thresholds for the results-page verdict (monthly $). */
export const HIGH_SAVINGS_THRESHOLD = 1000;
export const LOW_SAVINGS_THRESHOLD = 50;

/** Minutes in a 30-day month: the engine treats traffic as evenly spread. */
export const MINUTES_PER_MONTH = 30 * 24 * 60;
