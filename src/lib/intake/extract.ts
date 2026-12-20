import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODELS } from "../engine/models";
import { refundLlmSpend, reserveLlmSpend } from "../server/limits";
import { INTAKE_SYSTEM_PROMPT } from "./prompt";
import { llmIntakeSchema, validateIntakeOutput, type IntakeValidation } from "./schema";

export const MAX_DESCRIPTION_CHARS = 1_500;

/** Haiku 5.5 is the cheapest model that handles this extraction; override with INTAKE_MODEL. */
const MODEL = process.env.INTAKE_MODEL ?? "claude-haiku-5-5";
const MAX_OUTPUT_TOKENS = 4_000;
const TIMEOUT_MS = 20_000;

/** Upper bound on one call's cost, used to reserve budget before calling. */
function worstCaseCostUsd(descriptionChars: number): number {
  const priced = MODELS.find((m) => m.id === MODEL);
  // Unknown model: assume flagship-level prices so the cap stays safe.
  const inPerM = priced?.inputPerM ?? 8;
  const outPerM = priced?.outputPerM ?? 40;
  const inputTokens = Math.ceil((INTAKE_SYSTEM_PROMPT.length + descriptionChars) / 3) + 100;
  return (inputTokens * inPerM + MAX_OUTPUT_TOKENS * outPerM) / 1_000_000;
}

export type ExtractResult =
  | IntakeValidation
  | { ok: false; error: string; reason: "disabled" | "budget" | "failed" };

let client: Anthropic | null = null;

export async function extractWorkload(description: string): Promise<ExtractResult> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { ok: false, reason: "disabled", error: "AI intake is turned off on this deployment." };
  }
  const reserved = worstCaseCostUsd(description.length);
  if (!(await reserveLlmSpend(reserved))) {
    return { ok: false, reason: "budget", error: "Today's AI budget is used up." };
  }

  client ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  let actualCost = reserved;
  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: [{ type: "text", text: INTAKE_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `<description>\n${description}\n</description>` }],
      output_config: { effort: "low", format: zodOutputFormat(llmIntakeSchema) },
    });

    const priced = MODELS.find((m) => m.id === MODEL);
    if (priced) {
      const u = response.usage;
      const input =
        u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1;
      actualCost = (input * priced.inputPerM + u.output_tokens * priced.outputPerM) / 1_000_000;
    }

    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
      return { ok: false, reason: "failed", error: "The AI could not read that description." };
    }
    // The SDK has already parsed the JSON; we still validate ranges ourselves.
    return validateIntakeOutput(response.parsed_output);
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      console.error("intake API error", err.status, err.message);
    } else {
      console.error("intake error", err);
    }
    return { ok: false, reason: "failed", error: "The AI request failed or timed out." };
  } finally {
    await refundLlmSpend(reserved - actualCost);
  }
}
