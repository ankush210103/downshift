import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODELS } from "../engine/models";
import { refundLlmSpend, reserveLlmSpend } from "../server/limits";
import { GEMINI_ENDPOINT, geminiRequestBody, parseGeminiResponse, type GeminiSchemaField } from "./gemini";
import { INTAKE_SYSTEM_PROMPT } from "./prompt";
import { llmIntakeSchema, validateIntakeOutput, type IntakeValidation } from "./schema";

export const MAX_DESCRIPTION_CHARS = 1_500;
const MAX_OUTPUT_TOKENS = 4_000;
const TIMEOUT_MS = 20_000;
/** Per attempt when a fallback model may follow, so the whole call stays under ~30 s. */
const GEMINI_ATTEMPT_TIMEOUT_MS = 14_000;

/**
 * Provider choice: Gemini if GEMINI_API_KEY is set (its free tier costs nothing),
 * otherwise Anthropic if ANTHROPIC_API_KEY is set. INTAKE_PROVIDER forces one.
 */
type Provider = "gemini" | "anthropic";

function provider(): Provider | null {
  const forced = process.env.INTAKE_PROVIDER;
  if (forced === "gemini" || forced === "anthropic") return forced;
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

const DEFAULT_MODEL: Record<Provider, string> = {
  gemini: "gemini-3.1-flash-lite",
  anthropic: "claude-haiku-5-5",
};

function modelFor(p: Provider): string {
  return process.env.INTAKE_MODEL ?? DEFAULT_MODEL[p];
}

/**
 * Second Gemini model, tried once when the first is overloaded (503) or out of
 * quota (429). Both are on Gemini's free tier. Set INTAKE_FALLBACK_MODEL="" to disable.
 */
function geminiFallback(): string | null {
  const v = process.env.INTAKE_FALLBACK_MODEL;
  if (v === "") return null;
  return v ?? "gemini-helium";
}

/** $ per 1M tokens for the intake model; unknown models are priced as a flagship so the cap stays safe. */
function pricesFor(model: string) {
  const m = MODELS.find((x) => x.id === model);
  return { inPerM: m?.inputPerM ?? 8, outPerM: m?.outputPerM ?? 40 };
}

/** Upper bound on one call's cost, reserved against the daily cap before calling. */
function worstCaseCostUsd(model: string, descriptionChars: number): number {
  const { inPerM, outPerM } = pricesFor(model);
  const inputTokens = Math.ceil((INTAKE_SYSTEM_PROMPT.length + descriptionChars) / 3) + 100;
  return (inputTokens * inPerM + MAX_OUTPUT_TOKENS * outPerM) / 1_000_000;
}

type CallResult = { ok: true; data: unknown; costUsd: number } | { ok: false; error: string; costUsd: number };

export type ExtractResult =
  | IntakeValidation
  | { ok: false; error: string; reason: "disabled" | "budget" | "failed" };

export async function extractWorkload(description: string): Promise<ExtractResult> {
  const p = provider();
  if (!p) return { ok: false, reason: "disabled", error: "AI intake is turned off on this deployment." };

  const model = modelFor(p);
  const fallback = p === "gemini" ? geminiFallback() : null;
  // Reserve for the pricier of the two models, so a fallback can never break the cap.
  const reserved = Math.max(
    worstCaseCostUsd(model, description.length),
    fallback ? worstCaseCostUsd(fallback, description.length) : 0,
  );
  if (!(await reserveLlmSpend(reserved))) {
    return { ok: false, reason: "budget", error: "Today's AI budget is used up." };
  }

  let costUsd = reserved;
  try {
    const userText = `<description>\n${description}\n</description>`;
    const result = p === "gemini" ? await callGeminiWithFallback(model, fallback, userText) : await callAnthropic(model, userText);
    costUsd = result.costUsd;
    if (!result.ok) {
      console.error(`intake ${p} failed:`, result.error);
      return { ok: false, reason: "failed", error: "The AI could not read that description." };
    }
    // Whatever the provider promised about the schema, we check ranges ourselves.
    return validateIntakeOutput(result.data);
  } catch (err) {
    console.error(`intake ${p} error`, err);
    return { ok: false, reason: "failed", error: "The AI request failed or timed out." };
  } finally {
    await refundLlmSpend(reserved - costUsd);
  }
}

/* ------------------------------- Gemini -------------------------------- */

type GeminiResult = CallResult & { status?: number };

async function callGeminiWithFallback(model: string, fallback: string | null, userText: string): Promise<CallResult> {
  const first = await callGemini(model, userText);
  // Only capacity errors are worth retrying elsewhere; bad output is not.
  if (first.ok || !fallback || fallback === model || (first.status !== 503 && first.status !== 429)) return first;
  console.warn(`gemini ${model} returned ${first.status}; retrying once on ${fallback}`);
  const second = await callGemini(fallback, userText);
  return { ...second, costUsd: first.costUsd + second.costUsd };
}

async function callGemini(model: string, userText: string): Promise<GeminiResult> {
  const { inPerM, outPerM } = pricesFor(model);
  let schemaField: GeminiSchemaField = "responseFormat";
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
      body: JSON.stringify(geminiRequestBody(INTAKE_SYSTEM_PROMPT, userText, MAX_OUTPUT_TOKENS, schemaField)),
      signal: AbortSignal.timeout(GEMINI_ATTEMPT_TIMEOUT_MS),
    });
    if (res.status === 400 && attempt === 0) {
      // Google's docs show two spellings of the JSON-schema field; try the other once.
      console.warn("gemini 400 with responseFormat, retrying with responseJsonSchema:", await res.text());
      schemaField = "responseJsonSchema";
      continue;
    }
    if (!res.ok) {
      // 429 RESOURCE_EXHAUSTED = free-tier quota used up. Nothing was billed.
      return { ok: false, status: res.status, error: `HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`, costUsd: 0 };
    }
    const parsed = parseGeminiResponse(await res.json());
    const costUsd = (parsed.usage.inputTokens * inPerM + parsed.usage.outputTokens * outPerM) / 1_000_000;
    return parsed.ok ? { ok: true, data: parsed.data, costUsd } : { ok: false, error: parsed.error, costUsd };
  }
  return { ok: false, error: "Gemini rejected both schema formats.", costUsd: 0 };
}

/* ------------------------------ Anthropic ------------------------------ */

let anthropic: Anthropic | null = null;

async function callAnthropic(model: string, userText: string): Promise<CallResult> {
  anthropic ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  const { inPerM, outPerM } = pricesFor(model);
  try {
    const response = await anthropic.messages.parse({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: [{ type: "text", text: INTAKE_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userText }],
      output_config: { effort: "low", format: zodOutputFormat(llmIntakeSchema) },
    });
    const u = response.usage;
    const input =
      u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1;
    const costUsd = (input * inPerM + u.output_tokens * outPerM) / 1_000_000;
    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
      return { ok: false, error: `stop_reason ${response.stop_reason}`, costUsd };
    }
    return { ok: true, data: response.parsed_output, costUsd };
  } catch (err) {
    if (err instanceof Anthropic.APIError) return { ok: false, error: `API ${err.status}: ${err.message}`, costUsd: 0 };
    throw err;
  }
}
