# Pricing sources

All prices are US dollars per 1M tokens, Standard tier, requests under 272K input tokens.

## OpenAI
- GPT-6.3 Astra: input $8.00 / output $40.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6.2 Sol: input $2.00 / output $10.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6 Luna: input $0.10 / output $0.50 — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (cached input read): Astra $0.40, Sol $0.10, Luna $0.01 — same URL — checked 2026-12-19
- Batch: 50% off Standard input and output for all three — same URL — checked 2026-12-19

## Anthropic
- Claude Fable 5.2: input $8.00 / output $40.00 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5: input $2.00 / output $10.00 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 (prompts up to 100K tokens): input $0.10 / output $0.50 — same URL — checked 2026-12-19
- Prompt caching, cache hit (read): Fable 5.2 $0.20, Sonnet 5.5 $0.10, Haiku 5.5 $0.01 per 1M tokens — same URL — checked 2026-12-19
- Batch API: 50% off input and output — same URL — checked 2026-12-19

## Google (Gemini API, paid tier, Standard)
- Gemini Carbon: input $4.00 / output $20.00 - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-19
- Gemini Helium: input $1.50 / output $7.50 - same URL - checked 2026-12-19
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 - same URL - checked 2026-12-19
- Context caching (cached input read): Carbon $0.20, Helium $0.075, 3.5 Flash-Lite $0.03 - same URL - checked 2026-12-19. Cache storage fees are not modelled.
- Batch: 50% off Standard input and output for all three - same URL - checked 2026-12-19

## Mistral (API, Standard, global endpoint)
- Mistral Large 4: input $0.70 / output $2.10 - https://docs.mistral.ai/inference/pricing - checked 2026-12-19
- Mistral Small 4: input $0.15 / output $0.60 - same URL - checked 2026-12-19
- Ministral 3 (3B): input $0.10 / output $0.10 - same URL - checked 2026-12-19
- Cached input read: Large 4 $0.07; Small 4 and Ministral 3 (3B) have no cached price listed - same URL - checked 2026-12-19
- Batch: assumed 50% off Standard. Mistral's FAQ is quoted as saying batch reduces the price by 50% (via https://www.withorb.com/pricing-atlas/mistral); to be re-verified on the official page's Batch toggle.

## DeepSeek (API, peak-hour rates)
- DeepSeek V4 Pro: input (cache miss) $1.32 / output $3.96 - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-19
- DeepSeek Flash: input (cache miss) $0.30 / output $1.20 - same URL - checked 2026-12-19
- Cache hit (read): V4 Pro $0.044, Flash $0.006 - same URL - checked 2026-12-19
- Off-peak rates are half of peak (peak hours 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri, excluding Chinese public holidays) - same URL - checked 2026-12-19
- DeepSeek has no batch API. The 50% batch discount in the engine models running delay-tolerant traffic during off-peak hours (assumption).
- DeepSeek currently sells only two models, so it has no separate "smallest" tier.

## Open-weight models hosted on Groq (GroqCloud)
- GPT-OSS 120B: input $0.15 / output $0.60 - https://console.groq.com/docs/models - checked 2026-12-19
- GPT-OSS 20B: input $0.075 / output $0.30 - same URL - checked 2026-12-19
- Batch: 50% off synchronous pricing - https://console.groq.com/docs/batch - checked 2026-12-19
- Prompt caching: not modelled for these models. Only third-party sources state a 50% discount, so cached input is treated as unavailable until verified on Groq's prompt caching docs.
- Groq's Llama models list "Contact Sales" instead of a price, so they are not included. Only two sizes are listed, so there is no separate mid-tier.