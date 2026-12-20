import { MODELS } from "./models";
import { EASY_SHARE, MODEL_TIER, maxTierFor } from "./tiers";
import type { ModelPricing, QualityTier, WorkloadLine } from "./types";

/** Meterline's assumed flat discount on list price. */
export const COMMITTED_DISCOUNT = 0.2;
const MILLION = 1_000_000;

export function getModel(id: string): ModelPricing {
  const model = MODELS.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model: ${id}`);
  return model;
}

interface Slice {
  model: ModelPricing;
  /** Share of the line's requests handled by this model, from 0 to 1. */
  share: number;
}

interface Options {
  cache: boolean;
  batch: boolean;
}

const PLAIN: Options = { cache: false, batch: false };

export function sliceCost(line: WorkloadLine, slice: Slice, opts: Options): number {
  const { model } = slice;
  const requests = line.requestsPerMonth * slice.share;
  const inputM = (requests * line.avgInputTokens) / MILLION;
  const outputM = (requests * line.avgOutputTokens) / MILLION;

  const cachedPrice = model.cachedInputPerMTok;
  const canCache = opts.cache && cachedPrice !== null;
  const cachedM = canCache ? inputM * line.repeatedPrefixShare : 0;
  const freshM = inputM - cachedM;

  const raw =
    freshM * model.inputPerMTok +
    cachedM * (cachedPrice ?? 0) +
    outputM * model.outputPerMTok;

  const discount = opts.batch && model.batchDiscount !== null ? model.batchDiscount : 0;
  return raw * (1 - line.batchableShare * discount);
}

function totalCost(line: WorkloadLine, slices: Slice[], opts: Options): number {
  return slices.reduce((sum, s) => sum + sliceCost(line, s, opts), 0);
}

function plainCost(line: WorkloadLine, model: ModelPricing): number {
  return sliceCost(line, { model, share: 1 }, PLAIN);
}

export interface LineResult {
  lineId: string;
  currentModelId: string;
  recommendedModelId: string;
  routedModelId: string | null;
  routedShare: number;
  costs: {
    current: number;
    afterDowngrade: number;
    afterRouting: number;
    afterBatch: number;
    afterCaching: number;
    afterCommitted: number;
  };
  savings: {
    downgrade: number;
    routing: number;
    batch: number;
    caching: number;
    committed: number;
    total: number;
  };
}

/**
 * Levers are applied in this order so they never double-count:
 * downgrade -> routing -> batch -> caching -> committed capacity.
 * Caching is worked out on the FINAL model(s), not the original one.
 */
export function analyseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  const currentCost = plainCost(line, current);

  // 1. Downgrade: cheapest model that still meets the quality need.
  const maxTier = maxTierFor(line.taskType, line.quality);
  let recommended = current;
  let afterDowngrade = currentCost;
  for (const model of MODELS) {
    if (MODEL_TIER[model.id] > maxTier) continue;
    const c = plainCost(line, model);
    if (c < afterDowngrade) {
      recommended = model;
      afterDowngrade = c;
    }
  }

  // 2. Routing: send the easy share to the cheapest small model.
  let slices: Slice[] = [{ model: recommended, share: 1 }];
  let routed: ModelPricing | null = null;
  const easy = line.quality === "frontier" ? 0 : EASY_SHARE[line.taskType];
  if (easy > 0 && MODEL_TIER[recommended.id] < 3) {
    const smalls = MODELS.filter((m) => MODEL_TIER[m.id] === 3);
    const small = smalls.reduce((a, b) =>
      plainCost(line, a) <= plainCost(line, b) ? a : b,
    );
    const candidate: Slice[] = [
      { model: recommended, share: 1 - easy },
      { model: small, share: easy },
    ];
    if (totalCost(line, candidate, PLAIN) < afterDowngrade) {
      slices = candidate;
      routed = small;
    }
  }
  const afterRouting = totalCost(line, slices, PLAIN);

  // 3. Batch pricing on the share of traffic that can wait.
  const afterBatch = totalCost(line, slices, { cache: false, batch: true });

  // 4. Prompt caching on the final model(s).
  const afterCaching = totalCost(line, slices, { cache: true, batch: true });

  // 5. Committed capacity: flat discount on what is left.
  const afterCommitted = afterCaching * (1 - COMMITTED_DISCOUNT);

  return {
    lineId: line.id,
    currentModelId: current.id,
    recommendedModelId: recommended.id,
    routedModelId: routed ? routed.id : null,
    routedShare: routed ? easy : 0,
    costs: {
      current: currentCost,
      afterDowngrade,
      afterRouting,
      afterBatch,
      afterCaching,
      afterCommitted,
    },
    savings: {
      downgrade: currentCost - afterDowngrade,
      routing: afterDowngrade - afterRouting,
      batch: afterRouting - afterBatch,
      caching: afterBatch - afterCaching,
      committed: afterCaching - afterCommitted,
      total: currentCost - afterCommitted,
    },
  };
}

export interface WorkloadResult {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  byLever: LineResult["savings"];
}

export function analyseWorkload(lines: WorkloadLine[]): WorkloadResult {
  const results = lines.map(analyseLine);
  const sum = (pick: (r: LineResult) => number) =>
    results.reduce((total, r) => total + pick(r), 0);

  const currentMonthly = sum((r) => r.costs.current);
  const optimisedMonthly = sum((r) => r.costs.afterCommitted);
  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings: currentMonthly - optimisedMonthly,
    annualSavings: (currentMonthly - optimisedMonthly) * 12,
    byLever: {
      downgrade: sum((r) => r.savings.downgrade),
      routing: sum((r) => r.savings.routing),
      batch: sum((r) => r.savings.batch),
      caching: sum((r) => r.savings.caching),
      committed: sum((r) => r.savings.committed),
      total: sum((r) => r.savings.total),
    },
  };
}

export interface ModelOption {
  modelId: string;
  monthlyCost: number;
  tier: QualityTier;
  tradeOff: string;
}

const TRADE_OFFS: Record<QualityTier, string> = {
  1: "Frontier quality for the hardest work, at the highest price.",
  2: "Strong all-rounder for most production work at a mid price.",
  3: "Cheapest option, but may struggle on complex or subtle requests.",
};

/** The cheapest models that still meet the quality need, before other levers. */
export function topOptions(line: WorkloadLine, count = 3): ModelOption[] {
  const maxTier = maxTierFor(line.taskType, line.quality);
  return MODELS.filter((m) => MODEL_TIER[m.id] <= maxTier)
    .map((m) => ({
      modelId: m.id,
      monthlyCost: plainCost(line, m),
      tier: MODEL_TIER[m.id],
      tradeOff: TRADE_OFFS[MODEL_TIER[m.id]],
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, count);
}