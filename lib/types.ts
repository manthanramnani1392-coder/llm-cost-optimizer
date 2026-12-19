export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "open-weight";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityNeed = "frontier" | "good_enough" | "cheapest";

/** 1 = frontier, 2 = strong mid-tier, 3 = small and cheap */
export type QualityTier = 1 | 2 | 3;

/** Prices are in US dollars per 1 million tokens. */
export interface ModelPricing {
  id: string;
  provider: Provider;
  name: string;
  inputPerMTok: number;
  outputPerMTok: number;
  /** Price to read cached input, if the provider offers caching. */
  cachedInputPerMTok: number | null;
  /** Fraction taken off the price for batch requests, e.g. 0.5 means 50% off. */
  batchDiscount: number | null;
  sourceUrl: string;
  checkedOn: string; // YYYY-MM-DD
}

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityNeed;
  /** Share of input that is a repeated prefix, from 0 to 1. */
  repeatedPrefixShare: number;
  /** Share of requests that can wait up to 24 hours, from 0 to 1. */
  batchableShare: number;
}