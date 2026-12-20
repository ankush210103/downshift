import { describe, expect, it } from "vitest";
import { validateIntakeOutput } from "../schema";
import { INTAKE_SYSTEM_PROMPT } from "../prompt";
import { MODELS } from "../../engine/models";

const goodLine = {
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 160_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good",
  cachedPrefixShare: 0.7,
  batchableShare: 0,
  inferred: ["avgInputTokens", "avgOutputTokens"],
};

describe("validateIntakeOutput (LLM output trust boundary)", () => {
  it("accepts a well-formed response and keeps the inferred flags", () => {
    const r = validateIntakeOutput({ lines: [goodLine], notes: "I assumed 4 calls per chat." });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].inferred).toEqual(["avgInputTokens", "avgOutputTokens"]);
    expect(r.lines[0].id).toMatch(/\w+/);
  });

  it("rejects responses that are not the expected shape", () => {
    expect(validateIntakeOutput(null).ok).toBe(false);
    expect(validateIntakeOutput("lines: []").ok).toBe(false);
    expect(validateIntakeOutput({ lines: [{ ...goodLine, taskType: "poetry" }], notes: "" }).ok).toBe(false);
  });

  it("rejects out-of-range numbers instead of passing them to the engine", () => {
    const shares = validateIntakeOutput({ lines: [{ ...goodLine, cachedPrefixShare: 70 }], notes: "" });
    expect(shares.ok).toBe(false);
    const negative = validateIntakeOutput({ lines: [{ ...goodLine, requestsPerMonth: -5 }], notes: "" });
    expect(negative.ok).toBe(false);
    const huge = validateIntakeOutput({ lines: [{ ...goodLine, avgInputTokens: 5_000_000 }], notes: "" });
    expect(huge.ok).toBe(false);
  });

  it("rejects an empty extraction so the UI falls back to the manual form", () => {
    const r = validateIntakeOutput({ lines: [], notes: "That isn't an LLM workload." });
    expect(r.ok).toBe(false);
  });

  it("replaces an unknown model id with a default and flags it for review", () => {
    const r = validateIntakeOutput({ lines: [{ ...goodLine, modelId: "gpt-4", inferred: [] }], notes: "" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(MODELS.some((m) => m.id === r.lines[0].modelId)).toBe(true);
    expect(r.lines[0].inferred).toContain("modelId");
  });

  it("rejects more than 10 lines", () => {
    const r = validateIntakeOutput({ lines: Array(11).fill(goodLine), notes: "" });
    expect(r.ok).toBe(false);
  });
});

describe("intake prompt", () => {
  it("lists every catalog model id so the LLM can only pick priced models", () => {
    for (const m of MODELS) expect(INTAKE_SYSTEM_PROMPT).toContain(`- ${m.id}:`);
  });

  it("is a constant with no per-request data, so it can be cached", () => {
    expect(INTAKE_SYSTEM_PROMPT).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });
});
