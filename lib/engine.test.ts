import { describe, expect, it } from "vitest";
import { COMMITTED_DISCOUNT, analyseLine, getModel, topOptions } from "./engine";
import { MODEL_TIER } from "./tiers";
import type { WorkloadLine } from "./types";

const base: WorkloadLine = {
  id: "line-1",
  modelId: "openai-gpt-6.3-astra",
  requestsPerMonth: 1_000_000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0,
  batchableShare: 0,
};

describe("cost engine", () => {
  it("calculates current monthly cost from per-token prices", () => {
    // 1000M input tokens x $8 + 500M output tokens x $40 = $28,000
    const result = analyseLine(base);
    expect(result.costs.current).toBeCloseTo(28000, 6);
  });

  it("never recommends a model below the required quality tier", () => {
    const result = analyseLine({ ...base, quality: "frontier" });
    expect(MODEL_TIER[result.recommendedModelId]).toBe(1);
    expect(result.costs.afterDowngrade).toBeLessThanOrEqual(result.costs.current);
  });

  it("does not invent savings for an already cheapest setup", () => {
    const result = analyseLine({
      ...base,
      modelId: "mistral-ministral-3-3b",
      taskType: "classification_extraction",
      quality: "cheapest",
    });
    expect(result.savings.downgrade).toBe(0);
    expect(result.savings.routing).toBe(0);
    expect(result.savings.batch).toBe(0);
    expect(result.savings.caching).toBe(0);
    // Only the flat committed-capacity discount remains.
    expect(result.savings.total).toBeCloseTo(result.costs.current * COMMITTED_DISCOUNT, 6);
  });

  it("applies batch pricing only to the share of traffic that can wait", () => {
    // Frontier line moves to Gemini Carbon ($14,000). Half the traffic is
    // batchable at 50% off, so batch saves 14,000 x 0.5 x 0.5 = $3,500.
    const result = analyseLine({ ...base, quality: "frontier", batchableShare: 0.5 });
    expect(result.savings.batch).toBeCloseTo(3500, 6);
  });

  it("does not double-count caching on a model that was replaced", () => {
    const withPrefix = { ...base, quality: "frontier" as const, repeatedPrefixShare: 0.5 };
    const result = analyseLine(withPrefix);

    // Naive caching on the ORIGINAL model (Astra) would save $3,800.
    const astra = getModel("openai-gpt-6.3-astra");
    const naive = 1000 * 0.5 * (astra.inputPerMTok - (astra.cachedInputPerMTok ?? 0));
    expect(naive).toBeCloseTo(3800, 6);

    // The engine caches on the FINAL model (Gemini Carbon) instead:
    // 500M cached tokens x ($4.00 - $0.20) = $1,900.
    expect(result.savings.caching).toBeCloseTo(1900, 6);
    expect(result.savings.caching).toBeLessThan(naive);
  });

  it("applies levers in order and each lever only reduces cost", () => {
    const result = analyseLine({
      ...base,
      repeatedPrefixShare: 0.5,
      batchableShare: 0.5,
    });
    const c = result.costs;
    expect(c.afterDowngrade).toBeLessThanOrEqual(c.current);
    expect(c.afterRouting).toBeLessThanOrEqual(c.afterDowngrade);
    expect(c.afterBatch).toBeLessThanOrEqual(c.afterRouting);
    expect(c.afterCaching).toBeLessThanOrEqual(c.afterBatch);
    expect(c.afterCommitted).toBeLessThanOrEqual(c.afterCaching);
  });

  it("lever savings add up exactly to the total savings", () => {
    const result = analyseLine({
      ...base,
      repeatedPrefixShare: 0.5,
      batchableShare: 0.5,
    });
    const s = result.savings;
    const sum = s.downgrade + s.routing + s.batch + s.caching + s.committed;
    expect(sum).toBeCloseTo(s.total, 6);
    expect(s.total).toBeCloseTo(result.costs.current - result.costs.afterCommitted, 6);
  });

  it("takes a flat 20% off after all other levers", () => {
    expect(COMMITTED_DISCOUNT).toBe(0.2);
    const result = analyseLine(base);
    expect(result.costs.afterCommitted).toBeCloseTo(result.costs.afterCaching * 0.8, 6);
  });

  it("throws a clear error for an unknown model", () => {
    expect(() => getModel("not-a-real-model")).toThrow("Unknown model");
  });
  it("lists up to three options, cheapest first, all meeting the quality need", () => {
    const options = topOptions({ ...base, quality: "frontier" });
    expect(options.length).toBeLessThanOrEqual(3);
    expect(options.every((o) => o.tier === 1)).toBe(true);
    const costs = options.map((o) => o.monthlyCost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });});