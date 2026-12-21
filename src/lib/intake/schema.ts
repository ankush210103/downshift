import { z } from "zod";
import { MODELS } from "../engine/models";
import { QUALITY_LEVELS, TASK_TYPES, type WorkloadLine } from "../engine/types";
import { MAX_LINES, newLineId, workloadLineSchema } from "../workload";

/** Fields the model may mark as guessed rather than stated by the user. */
export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

/**
 * Schema sent to the API as structured output. It is intentionally loose
 * (structured outputs don't enforce numeric ranges); the strict check is
 * validateIntakeOutput below, which runs in our code on whatever comes back.
 */
export const llmIntakeSchema = z.object({
  lines: z.array(
    z.object({
      label: z.string(),
      modelId: z.string(),
      requestsPerMonth: z.number(),
      avgInputTokens: z.number(),
      avgOutputTokens: z.number(),
      taskType: z.enum(TASK_TYPES),
      quality: z.enum(QUALITY_LEVELS),
      cachedPrefixShare: z.number(),
      batchableShare: z.number(),
      inferred: z.array(z.enum(INFERABLE_FIELDS)),
    }),
  ),
  notes: z.string(),
});
export type LlmIntake = z.infer<typeof llmIntakeSchema>;

export interface IntakeLine extends WorkloadLine {
  inferred: InferableField[];
}

export type IntakeValidation =
  | { ok: true; lines: IntakeLine[]; notes: string }
  | { ok: false; error: string };

const FALLBACK_MODEL = "gpt-6.3-astra";
const knownModel = new Set(MODELS.map((m) => m.id));

/**
 * The trust boundary for LLM output. Anything the model returns is checked
 * here before the user sees it; on failure the UI drops to the manual form.
 *
 *  - Wrong shape, out-of-range numbers or no lines   -> reject the whole response.
 *  - A model id we don't price                        -> replace with a default and
 *                                                        flag it as inferred, so the
 *                                                        user is asked to check it.
 */
export function validateIntakeOutput(raw: unknown): IntakeValidation {
  const shape = llmIntakeSchema.safeParse(raw);
  if (!shape.success) return { ok: false, error: "The response did not match the expected shape." };
  const { lines, notes } = shape.data;
  if (lines.length === 0) {
    // The model explains what was missing; pass that on instead of a generic error.
    const hint = notes.trim().slice(0, 300);
    return { ok: false, error: hint ? `No workload found. ${hint}` : "No workload was found in the description." };
  }
  if (lines.length > MAX_LINES) return { ok: false, error: `More than ${MAX_LINES} workload lines.` };

  const out: IntakeLine[] = [];
  for (const l of lines) {
    const inferred = new Set<InferableField>(l.inferred);
    let modelId = l.modelId;
    if (!knownModel.has(modelId)) {
      modelId = FALLBACK_MODEL;
      inferred.add("modelId");
    }
    const candidate = {
      id: newLineId(),
      label: l.label.slice(0, 80) || "Workload",
      modelId,
      requestsPerMonth: Math.round(l.requestsPerMonth),
      avgInputTokens: Math.round(l.avgInputTokens),
      avgOutputTokens: Math.round(l.avgOutputTokens),
      taskType: l.taskType,
      quality: l.quality,
      cachedPrefixShare: l.cachedPrefixShare,
      batchableShare: l.batchableShare,
    };
    const strict = workloadLineSchema.safeParse(candidate);
    if (!strict.success) {
      const field = strict.error.issues[0]?.path.join(".") ?? "a field";
      return { ok: false, error: `Value out of range for ${field} in "${candidate.label}".` };
    }
    out.push({ ...strict.data, inferred: [...inferred] });
  }
  return { ok: true, lines: out, notes: notes.slice(0, 500) };
}
