import { MODELS } from "./engine/models";
import { QUALITY_LEVELS, TASK_TYPES, type WorkloadLine } from "./engine/types";

/**
 * Workload helpers that run in the browser. No zod here on purpose: it would
 * add ~120 KB to the client bundle. The server re-validates every request with
 * the zod schema in workload.ts, so this check is for UX, not for trust.
 */
export const MAX_LINES = 10;
export const MAX_REQUESTS = 10_000_000_000;
export const MAX_TOKENS = 100_000;

const MODEL_IDS = new Set(MODELS.map((m) => m.id));
const int = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
const share = (n: number) => typeof n === "number" && n >= 0 && n <= 1;

/** Field names that are out of range, or [] if the line is valid. */
export function lineErrors(l: WorkloadLine): (keyof WorkloadLine)[] {
  const bad: (keyof WorkloadLine)[] = [];
  if (typeof l.label !== "string" || l.label.length > 80) bad.push("label");
  if (!MODEL_IDS.has(l.modelId)) bad.push("modelId");
  if (!int(l.requestsPerMonth, 0, MAX_REQUESTS)) bad.push("requestsPerMonth");
  if (!int(l.avgInputTokens, 1, MAX_TOKENS)) bad.push("avgInputTokens");
  if (!int(l.avgOutputTokens, 1, MAX_TOKENS)) bad.push("avgOutputTokens");
  if (!(TASK_TYPES as readonly string[]).includes(l.taskType)) bad.push("taskType");
  if (!(QUALITY_LEVELS as readonly string[]).includes(l.quality)) bad.push("quality");
  if (!share(l.cachedPrefixShare)) bad.push("cachedPrefixShare");
  if (!share(l.batchableShare)) bad.push("batchableShare");
  return bad;
}

export function isValidWorkload(lines: unknown): lines is WorkloadLine[] {
  return (
    Array.isArray(lines) &&
    lines.length >= 1 &&
    lines.length <= MAX_LINES &&
    lines.every((l) => l && typeof l === "object" && lineErrors(l as WorkloadLine).length === 0)
  );
}

export function newLineId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function defaultLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: newLineId(),
    label: "Support chatbot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good",
    cachedPrefixShare: 0.6,
    batchableShare: 0,
    ...overrides,
  };
}

/* ------------------------------------------------------------------------ */
/* Compact URL encoding: lets a report be shared with no database at all.   */
/* ------------------------------------------------------------------------ */

export const TASK_CODES = TASK_TYPES;
export const QUALITY_CODES = QUALITY_LEVELS;

export type Packed = [string, string, number, number, number, number, number, number, number];

export function encodeWorkload(lines: readonly WorkloadLine[]): string {
  const packed: Packed[] = lines.map((l) => [
    l.label,
    l.modelId,
    l.requestsPerMonth,
    l.avgInputTokens,
    l.avgOutputTokens,
    TASK_CODES.indexOf(l.taskType),
    QUALITY_CODES.indexOf(l.quality),
    Math.round(l.cachedPrefixShare * 100),
    Math.round(l.batchableShare * 100),
  ]);
  return toBase64Url(JSON.stringify(packed));
}

export function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
