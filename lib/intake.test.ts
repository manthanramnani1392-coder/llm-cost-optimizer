import { describe, expect, it } from "vitest";
import { parseIntake, toWorkloadLine } from "./intake";

const validLine = {
  modelId: "openai-gpt-6.3-astra",
  requestsPerMonth: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  inferredFields: ["avgInputTokens", "repeatedPrefixShare"],
};

describe("intake validation", () => {
  it("accepts a valid AI answer and keeps the inferred field names", () => {
    const result = parseIntake(JSON.stringify({ lines: [validLine] }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lines[0].inferredFields).toContain("avgInputTokens");
    }
  });

  it("accepts an answer wrapped in a code fence", () => {
    const fenced = "```json\n" + JSON.stringify({ lines: [validLine] }) + "\n```";
    expect(parseIntake(fenced).ok).toBe(true);
  });

  it("rejects text that is not JSON", () => {
    const result = parseIntake("Sure! Here is your workload.");
    expect(result.ok).toBe(false);
  });

  it("rejects a model id that is not in the price list", () => {
    const bad = { lines: [{ ...validLine, modelId: "made-up-model" }] };
    expect(parseIntake(JSON.stringify(bad)).ok).toBe(false);
  });

  it("rejects out-of-range numbers such as a share above 100%", () => {
    const bad = { lines: [{ ...validLine, repeatedPrefixShare: 1.5 }] };
    expect(parseIntake(JSON.stringify(bad)).ok).toBe(false);
  });

  it("converts a checked line into an engine line without the inferred list", () => {
    const result = parseIntake(JSON.stringify({ lines: [validLine] }));
    if (!result.ok) throw new Error("expected a valid result");
    const line = toWorkloadLine(result.lines[0], 0);
    expect("inferredFields" in line).toBe(false);
    expect(line.requestsPerMonth).toBe(40000);
  });
});