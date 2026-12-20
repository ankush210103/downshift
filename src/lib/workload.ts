import { z } from "zod";
import { MODELS } from "./engine/models";
import { QUALITY_LEVELS, TASK_TYPES, type WorkloadLine } from "./engine/types";
import {
  fromBase64Url,
  MAX_LINES,
  MAX_REQUESTS,
  MAX_TOKENS,
  QUALITY_CODES,
  TASK_CODES,
  type Packed,
} from "./workload-core";

export * from "./workload-core";

/**
 * The single validation schema for a workload line, used by the form, the
 * reports API and the LLM intake. Bounds are deliberately generous but finite
 * so a typo (or a hostile request) can't produce a $10^15 report.
 */

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().max(80),
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().int().min(0).max(MAX_REQUESTS),
  avgInputTokens: z.number().int().min(1).max(MAX_TOKENS),
  avgOutputTokens: z.number().int().min(1).max(MAX_TOKENS),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_LEVELS),
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const workloadSchema = z.array(workloadLineSchema).min(1).max(MAX_LINES);

/** Returns null for anything that doesn't decode to a valid workload. */
export function decodeWorkload(encoded: string): WorkloadLine[] | null {
  try {
    const raw: unknown = JSON.parse(fromBase64Url(encoded));
    if (!Array.isArray(raw)) return null;
    const lines = raw.map((p: Packed, i) => ({
      id: `l${i}`,
      label: p[0],
      modelId: p[1],
      requestsPerMonth: p[2],
      avgInputTokens: p[3],
      avgOutputTokens: p[4],
      taskType: TASK_CODES[p[5]],
      quality: QUALITY_CODES[p[6]],
      cachedPrefixShare: p[7] / 100,
      batchableShare: p[8] / 100,
    }));
    const parsed = workloadSchema.safeParse(lines);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

