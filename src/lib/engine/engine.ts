import {
  HIGH_SAVINGS_THRESHOLD,
  LOW_SAVINGS_THRESHOLD,
  MAX_TIER,
  METERLINE_DISCOUNT,
  MINUTES_PER_MONTH,
  ROUTABLE_SHARE,
} from "./assumptions";
import type {
  LeverBreakdown,
  LineResult,
  ModelPricing,
  PlanOption,
  Report,
  WorkloadLine,
} from "./types";
import { TASK_LABELS, TIER_LABELS } from "./types";

const PER_M = 1_000_000;

/** Lookup that fails loudly: an unknown model id is a programming error, not a $0 line. */
export function getModel(catalog: readonly ModelPricing[], id: string): ModelPricing {
  const model = catalog.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

export function tierFor(model: ModelPricing, line: WorkloadLine) {
  return model.tiers[line.taskType];
}

export function meetsRequirement(model: ModelPricing, line: WorkloadLine): boolean {
  return tierFor(model, line) <= MAX_TIER[line.quality];
}

/**
 * Expected number of cache writes in a month for `requests` evenly spread
 * requests and a cache that expires after `ttlMinutes` without a hit.
 *
 * We split the month into TTL-sized windows and count windows with at least
 * one request (Poisson arrivals): each such window pays one write, every other
 * request in it is a read. Low-traffic lines therefore get little or no
 * caching benefit, which is what happens in production.
 */
export function expectedCacheWrites(requests: number, ttlMinutes: number): number {
  if (requests <= 0) return 0;
  const windows = MINUTES_PER_MONTH / ttlMinutes;
  const writes = windows * (1 - Math.exp(-requests / windows));
  return Math.min(requests, writes);
}

interface SegmentOptions {
  caching: boolean;
  batch: boolean;
}

/**
 * Monthly cost of serving `requests` requests of this line's shape on one model.
 * Exported for tests; callers normally use planCost.
 */
export function segmentCost(
  model: ModelPricing,
  requests: number,
  line: WorkloadLine,
  opts: SegmentOptions,
): number {
  if (requests <= 0) return 0;
  const input = line.avgInputTokens;
  const output = line.avgOutputTokens;
  const prefix = input * line.cachedPrefixShare;

  const uncachedInput = (requests * input * model.inputPerM) / PER_M;
  let inputCost = uncachedInput;
  const cached = opts.caching && canCache(model, line);
  if (cached) {
    const cache = model.cache!;
    const writes = expectedCacheWrites(requests, cache.ttlMinutes);
    const reads = requests - writes;
    inputCost =
      (writes * prefix * cache.writePerM +
        reads * prefix * cache.readPerM +
        requests * (input - prefix) * model.inputPerM) /
      PER_M;
  }
  const outputCost = (requests * output * model.outputPerM) / PER_M;
  const total = inputCost + outputCost;

  if (!opts.batch || model.batchDiscount === null || line.batchableShare <= 0) return total;

  // Batch is applied last, to the batchable share only.
  const b = line.batchableShare;
  const d = model.batchDiscount;
  if (!cached || model.batchStacksWithCache) {
    // Anthropic/OpenAI: batch is a discount on whatever the request would otherwise cost.
    return total * (1 - b * d);
  }
  // Provider where batch and caching don't stack: batched requests pay the
  // uncached price at the batch discount, the rest keep their cache pricing.
  const uncachedBatched = (uncachedInput + outputCost) * (1 - d);
  return (1 - b) * total + b * Math.min(total, uncachedBatched);
}

export function canCache(model: ModelPricing, line: WorkloadLine): boolean {
  return (
    model.cache !== null &&
    line.cachedPrefixShare > 0 &&
    line.avgInputTokens * line.cachedPrefixShare >= model.cache.minTokens
  );
}

/** Cost of a full plan: primary model plus optional router share on a small model. */
export function planCost(
  catalog: readonly ModelPricing[],
  line: WorkloadLine,
  plan: Pick<PlanOption, "modelId" | "routerModelId" | "routedShare" | "useCaching" | "useBatch">,
): number {
  const primary = getModel(catalog, plan.modelId);
  const opts = { caching: plan.useCaching, batch: plan.useBatch };
  const routed = plan.routerModelId ? line.requestsPerMonth * plan.routedShare : 0;
  let cost = segmentCost(primary, line.requestsPerMonth - routed, line, opts);
  if (plan.routerModelId && routed > 0) {
    cost += segmentCost(getModel(catalog, plan.routerModelId), routed, line, opts);
  }
  return cost;
}

/** Cheapest small model (list price for this line's shape) that is at least "basic" for the task. */
export function cheapestRouterTarget(
  catalog: readonly ModelPricing[],
  line: WorkloadLine,
): ModelPricing | null {
  let best: ModelPricing | null = null;
  let bestCost = Infinity;
  for (const m of catalog) {
    if (m.sizeClass !== "small" || tierFor(m, line) > 3) continue;
    const c = segmentCost(m, 1, line, { caching: false, batch: false });
    if (c < bestCost) {
      best = m;
      bestCost = c;
    }
  }
  return best;
}

/** The best plan for one primary model: turn each lever on only if it lowers cost. */
export function bestPlanFor(
  catalog: readonly ModelPricing[],
  line: WorkloadLine,
  model: ModelPricing,
): PlanOption {
  const base = {
    modelId: model.id,
    routerModelId: null as string | null,
    routedShare: 0,
    useCaching: false,
    useBatch: false,
  };

  // Routing only makes sense if the router target is cheaper than the primary.
  const router = cheapestRouterTarget(catalog, line);
  const share = ROUTABLE_SHARE[line.taskType];
  if (router && router.id !== model.id && share > 0) {
    const withRouting = { ...base, routerModelId: router.id, routedShare: share };
    if (planCost(catalog, line, withRouting) < planCost(catalog, line, base)) {
      Object.assign(base, withRouting);
    }
  }

  const withCaching = { ...base, useCaching: true };
  if (planCost(catalog, line, withCaching) < planCost(catalog, line, base)) {
    base.useCaching = true;
  }

  if (line.batchableShare > 0 && model.batchDiscount !== null) {
    base.useBatch = true;
  }

  return {
    ...base,
    monthlyCost: planCost(catalog, line, base),
    tier: tierFor(model, line),
  };
}

/**
 * Attribute savings to levers in a fixed order so nothing is counted twice:
 *
 *   1. downgrade  current model, list price  -> recommended model, list price
 *   2. routing    recommended model          -> recommended + router split
 *   3. caching    on the post-routing models (never on the model being replaced)
 *   4. batch      on the post-caching cost
 *
 * Each step is measured against the previous one, so the four numbers always
 * sum to (current cost - optimised cost).
 */
export function attributeLevers(
  catalog: readonly ModelPricing[],
  line: WorkloadLine,
  plan: PlanOption,
): LeverBreakdown {
  const c0 = planCost(catalog, line, {
    modelId: line.modelId,
    routerModelId: null,
    routedShare: 0,
    useCaching: false,
    useBatch: false,
  });
  const step = { modelId: plan.modelId, routerModelId: null as string | null, routedShare: 0, useCaching: false, useBatch: false };
  const c1 = planCost(catalog, line, step);
  step.routerModelId = plan.routerModelId;
  step.routedShare = plan.routedShare;
  const c2 = planCost(catalog, line, step);
  step.useCaching = plan.useCaching;
  const c3 = planCost(catalog, line, step);
  step.useBatch = plan.useBatch;
  const c4 = planCost(catalog, line, step);
  return { downgrade: c0 - c1, routing: c1 - c2, caching: c2 - c3, batch: c3 - c4 };
}

function money(n: number): string {
  return n >= 100 ? `$${Math.round(n).toLocaleString("en-US")}` : `$${n.toFixed(2)}`;
}

function explain(
  catalog: readonly ModelPricing[],
  line: WorkloadLine,
  current: ModelPricing,
  plan: PlanOption,
  savings: LeverBreakdown,
): string {
  const total = savings.downgrade + savings.routing + savings.caching + savings.batch;
  if (total < 0.01) {
    return `${current.name} is already the cheapest option that meets "${line.quality}" for ${TASK_LABELS[line.taskType].toLowerCase()}, with the levers that apply to it.`;
  }
  const target = getModel(catalog, plan.modelId);
  const parts: string[] = [];
  if (target.id !== current.id) {
    parts.push(
      `${target.name} is rated ${TIER_LABELS[plan.tier]} for ${TASK_LABELS[line.taskType].toLowerCase()} and costs less per request`,
    );
  }
  if (plan.routerModelId) {
    parts.push(
      `${Math.round(plan.routedShare * 100)}% of easy requests can go to ${getModel(catalog, plan.routerModelId).name}`,
    );
  }
  if (plan.useCaching) parts.push(`caching the ${Math.round(line.cachedPrefixShare * 100)}% repeated prefix`);
  if (plan.useBatch) parts.push(`batching the ${Math.round(line.batchableShare * 100)}% of traffic that can wait`);
  const sentence = parts.join("; ");
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}, saving ${money(total)}/month.`;
}

export function analyseLine(catalog: readonly ModelPricing[], line: WorkloadLine): LineResult {
  const current = getModel(catalog, line.modelId);
  const warnings: string[] = [];

  const currentMonthlyCost = segmentCost(current, line.requestsPerMonth, line, {
    caching: false,
    batch: false,
  });

  const eligible = catalog.filter((m) => meetsRequirement(m, line));
  if (!meetsRequirement(current, line)) {
    warnings.push(
      `${current.name} is rated ${TIER_LABELS[tierFor(current, line)]} for this task, below what you asked for. We compare against it as-is and never recommend paying more.`,
    );
  }
  if (line.cachedPrefixShare > 0 && !canCache(current, line) && current.cache) {
    warnings.push(
      `Your repeated prefix (~${Math.round(line.avgInputTokens * line.cachedPrefixShare)} tokens) is below ${current.name}'s ${current.cache.minTokens}-token caching minimum.`,
    );
  }

  // Candidates: every eligible model plus the current one (staying put is always allowed).
  const candidates = eligible.some((m) => m.id === current.id) ? eligible : [...eligible, current];
  const plans = candidates
    .map((m) => bestPlanFor(catalog, line, m))
    // Never recommend something that costs more than today.
    .filter((p) => p.monthlyCost <= currentMonthlyCost + 1e-9 || p.modelId === current.id)
    .sort((a, b) => a.monthlyCost - b.monthlyCost || a.tier - b.tier);

  const recommended = plans[0] ?? bestPlanFor(catalog, line, current);
  const savings = attributeLevers(catalog, line, recommended);

  return {
    line,
    currentModel: current,
    currentMonthlyCost,
    optimisedMonthlyCost: recommended.monthlyCost,
    savings,
    recommended,
    alternatives: plans.slice(0, 3),
    reason: explain(catalog, line, current, recommended, savings),
    warnings,
  };
}

export function buildReport(catalog: readonly ModelPricing[], lines: readonly WorkloadLine[]): Report {
  const results = lines.map((l) => analyseLine(catalog, l));
  const levers: LeverBreakdown = { downgrade: 0, routing: 0, caching: 0, batch: 0 };
  for (const r of results) {
    levers.downgrade += r.savings.downgrade;
    levers.routing += r.savings.routing;
    levers.caching += r.savings.caching;
    levers.batch += r.savings.batch;
  }
  const currentMonthly = sum(results.map((r) => r.currentMonthlyCost));
  const optimisedMonthly = sum(results.map((r) => r.optimisedMonthlyCost));
  const monthlySavings = currentMonthly - optimisedMonthly;

  let verdict: Report["verdict"] = "moderate";
  if (monthlySavings > HIGH_SAVINGS_THRESHOLD) verdict = "high";
  else if (monthlySavings < LOW_SAVINGS_THRESHOLD) verdict = "efficient";

  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers,
    // Applied to the optimised spend, so it never stacks on savings already counted.
    meterlineMonthly: optimisedMonthly * METERLINE_DISCOUNT,
    verdict,
  };
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}
