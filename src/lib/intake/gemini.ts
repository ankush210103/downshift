import { z } from "zod";
import { llmIntakeSchema } from "./schema";

/**
 * Gemini API over plain REST (generateContent). No SDK: one endpoint, and it
 * keeps the dependency list short. Docs: https://ai.google.dev/gemini-api/docs/structured-output
 */
export const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/** JSON Schema for structured output, derived from the same zod schema we validate with. */
export function geminiResponseSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(llmIntakeSchema) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
}

export type GeminiSchemaField = "responseFormat" | "responseJsonSchema";

/**
 * Request body. Google's docs show two spellings for the JSON schema field, so
 * the caller can retry with the other one if the first is rejected (HTTP 400).
 */
export function geminiRequestBody(
  systemPrompt: string,
  userText: string,
  maxOutputTokens: number,
  schemaField: GeminiSchemaField,
) {
  const schema = geminiResponseSchema();
  const output =
    schemaField === "responseFormat"
      ? { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } } }
      : { responseMimeType: "application/json", responseJsonSchema: schema };
  return {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userText }] }],
    generationConfig: {
      ...output,
      maxOutputTokens,
      // Extraction doesn't need reasoning; "minimal" is the lowest level Flash-Lite allows.
      thinkingConfig: { thinkingLevel: "minimal" },
    },
  };
}

export interface GeminiUsage {
  inputTokens: number;
  outputTokens: number;
}

export type GeminiParse =
  | { ok: true; data: unknown; usage: GeminiUsage }
  | { ok: false; error: string; usage: GeminiUsage };

/** Pull the JSON payload and token usage out of a generateContent response. Never throws. */
export function parseGeminiResponse(body: unknown): GeminiParse {
  const r = (body ?? {}) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
  };
  const u = r.usageMetadata ?? {};
  const usage = {
    inputTokens: u.promptTokenCount ?? 0,
    // Thinking tokens are billed as output.
    outputTokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0),
  };
  const candidate = r.candidates?.[0];
  if (!candidate) return { ok: false, error: "No candidates (blocked or empty response).", usage };
  if (candidate.finishReason && candidate.finishReason !== "STOP") {
    return { ok: false, error: `Generation stopped: ${candidate.finishReason}.`, usage };
  }
  const text = candidate.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return { ok: true, data: JSON.parse(text), usage };
  } catch {
    return { ok: false, error: "Response was not valid JSON.", usage };
  }
}
