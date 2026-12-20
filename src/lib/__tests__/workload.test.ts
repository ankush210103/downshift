import { describe, expect, it } from "vitest";
import { decodeWorkload, defaultLine, encodeWorkload } from "../workload";

describe("share URL encoding", () => {
  it("round-trips a workload through the URL-safe encoding", () => {
    const lines = [
      defaultLine({ label: "Support bot — EU", cachedPrefixShare: 0.65 }),
      defaultLine({ label: "Tagger", modelId: "claude-haiku-5-5", taskType: "classification", batchableShare: 1 }),
    ];
    const encoded = encodeWorkload(lines);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    const decoded = decodeWorkload(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded!.map(({ id: _id, ...l }) => l)).toEqual(lines.map(({ id: _id, ...l }) => l));
  });

  it("returns null for tampered or garbage input instead of throwing", () => {
    expect(decodeWorkload("not-base64!!")).toBeNull();
    expect(decodeWorkload(encodeWorkload([defaultLine()]).slice(0, 10))).toBeNull();
    const bogusModel = btoa(JSON.stringify([["x", "gpt-0", 1, 1, 1, 0, 0, 0, 0]]));
    expect(decodeWorkload(bogusModel)).toBeNull();
  });
});
