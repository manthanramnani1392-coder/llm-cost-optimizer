import type { QualityNeed, QualityTier, TaskType } from "./types";

/**
 * 1 = frontier, 2 = strong mid-tier, 3 = small and cheap.
 * TEMPORARY: placed by each provider's own naming. Benchmark sources
 * for each placement still need to be added in MODEL_TIERS.md.
 */
export const MODEL_TIER: Record<string, QualityTier> = {
  "openai-gpt-6.3-astra": 1,
  "openai-gpt-6.2-sol": 2,
  "openai-gpt-6-luna": 3,
  "anthropic-claude-fable-5.2": 1,
  "anthropic-claude-sonnet-5.5": 2,
  "anthropic-claude-haiku-5.5": 3,
  "google-gemini-carbon": 1,
  "google-gemini-helium": 2,
  "google-gemini-3.5-flash-lite": 3,
  "mistral-large-4": 2,
  "mistral-small-4": 3,
  "mistral-ministral-3-3b": 3,
  "deepseek-v4-pro": 2,
  "deepseek-flash": 3,
  "groq-gpt-oss-120b": 2,
  "groq-gpt-oss-20b": 3,
};

/** Highest tier NUMBER that is still acceptable (1 is best, 3 is smallest). */
export function maxTierFor(task: TaskType, quality: QualityNeed): QualityTier {
  if (quality === "frontier") return 1;
  const needsStrong = task === "code_generation" || task === "agentic";
  if (quality === "good_enough") {
    return task === "classification_extraction" ? 3 : 2;
  }
  return needsStrong ? 2 : 3;
}

/** Assumed share of requests that are easy enough for a small model. */
export const EASY_SHARE: Record<TaskType, number> = {
  chat: 0.4,
  classification_extraction: 0,
  summarisation: 0.3,
  code_generation: 0.2,
  rag_qa: 0.3,
  agentic: 0.1,
};