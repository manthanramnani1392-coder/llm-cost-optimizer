import type { ModelPricing } from "./types";

const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";

export const MODELS: ModelPricing[] = [
  {
    id: "openai-gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    inputPerMTok: 8.0,
    outputPerMTok: 40.0,
    cachedInputPerMTok: 0.4,
    batchDiscount: 0.5,
    sourceUrl: OPENAI_URL,
    checkedOn: "2026-12-19",
  },
  {
    id: "openai-gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    inputPerMTok: 2.0,
    outputPerMTok: 10.0,
    cachedInputPerMTok: 0.1,
    batchDiscount: 0.5,
    sourceUrl: OPENAI_URL,
    checkedOn: "2026-12-19",
  },
  {
    id: "openai-gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    inputPerMTok: 0.1,
    outputPerMTok: 0.5,
    cachedInputPerMTok: 0.01,
    batchDiscount: 0.5,
    sourceUrl: OPENAI_URL,
    checkedOn: "2026-12-19",
  },
];