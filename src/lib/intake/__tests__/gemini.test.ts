import { describe, expect, it } from "vitest";
import { geminiRequestBody, parseGeminiResponse } from "../gemini";

const ok = (text: string, finishReason = "STOP") => ({
  candidates: [{ content: { parts: [{ text }] }, finishReason }],
  usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 300, thoughtsTokenCount: 50 },
});

describe("parseGeminiResponse", () => {
  it("extracts the JSON payload and counts thinking tokens as output", () => {
    const r = parseGeminiResponse(ok('{"lines":[],"notes":"x"}'));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual({ lines: [], notes: "x" });
    expect(r.usage).toEqual({ inputTokens: 1200, outputTokens: 350 });
  });

  it("fails cleanly on truncated output, blocked responses and non-JSON text", () => {
    expect(parseGeminiResponse(ok('{"lines":[', "MAX_TOKENS")).ok).toBe(false);
    expect(parseGeminiResponse({ candidates: [] }).ok).toBe(false);
    expect(parseGeminiResponse(ok("Sure! Here is your JSON")).ok).toBe(false);
    expect(parseGeminiResponse(null).ok).toBe(false);
  });
});

describe("geminiRequestBody", () => {
  it("sends the zod-derived JSON schema and minimal thinking", () => {
    const body = geminiRequestBody("sys", "user", 4000, "responseFormat");
    const schema = body.generationConfig.responseFormat?.text.schema as { properties?: object; $schema?: string };
    expect(schema.properties).toHaveProperty("lines");
    expect(schema.$schema).toBeUndefined();
    expect(body.generationConfig.thinkingConfig.thinkingLevel).toBe("minimal");
  });
});
