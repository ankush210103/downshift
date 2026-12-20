# Pricing sources

Every price in [`src/lib/engine/models.ts`](src/lib/engine/models.ts), with the official URL and the date it was checked. All prices are USD per 1M tokens, standard (non-priority) tier, shortest context band.

**Rules the engine follows**

- When a provider has several context bands, we use the shortest one (for example, Haiku 5.5 up to 100K tokens and OpenAI up to 272K tokens). The intake form caps average input at 100K tokens per request, so the higher bands never apply.
- If a provider's caching has no separate write fee (cached input is billed at the normal rate the first time), we record **write = input price**.
- If a provider has announced a price change that takes effect within 30 days, we use the **new** price. A monthly forecast should not quote a price that expires in three weeks. Each such case is marked ⚠.
- **DeepSeek charges different rates by time of day.** We use the **peak** rate. This is conservative: it understates savings when switching to DeepSeek. Off-peak is 50% cheaper.
- **Minimum cacheable prefix and cache lifetime (TTL).** These come from each provider's caching docs where they are given. Where a provider doesn't publish one, we assume 1,024 tokens and 5 minutes, and mark it *(assumed)*.

## OpenAI

- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (30-minute write at 1.25× input): Astra write $10.00 / read $0.40; Sol write $2.50 / read $0.10; Luna write $0.125 / read $0.01 — https://developers.openai.com/api/docs/pricing — checked 2026-12-21. Minimum prefix 1,024 tokens *(assumed)*, TTL 30 min.
- Batch API: 50% off input and output; stacks with cached input (the batch table lists cached-input prices) — https://developers.openai.com/api/docs/pricing — checked 2026-12-21

## Anthropic

- Claude Fable 5.2 (`claude-fable-5-2`): input $8.00 / output $40.00 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.10 / output $0.50 (prompts ≤100K tokens) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (5-minute write): Fable 5.2 write $10.00 / read $0.20; Opus 5.5 write $5.00 / read $0.20; Sonnet 5.5 write $2.50 / read $0.10; Haiku 5.5 write $0.125 / read $0.01 — https://platform.claude.com/docs/en/about-claude/pricing#prompt-caching — checked 2026-12-21. Minimum prefix 512 tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Batch API: 50% off; stacks with caching — https://platform.claude.com/docs/en/about-claude/pricing#batch-processing — checked 2026-12-21

## Google (Gemini API)

- Gemini Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini Neon (`gemini-4-neon`): input $3.00 / output $15.00 — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini Helium (`gemini-helium`): input $1.50 / output $7.50 — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`): input $0.25 / output $1.50 — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (implicit): Carbon write $5.00 ⚠ / read $0.20; Neon write $3.75 ⚠ / read $0.15; Helium write $1.875 ⚠ / read $0.075; Flash-Lite write $0.25 / read $0.025 — https://aistudio.google.com/docs/pricing — checked 2026-12-21. ⚠ Gemini 4 cache writes are free until 2027-01-12, then cost 1.25× input; we use the 1.25× price. Minimum prefix 1,024 tokens *(assumed)*, TTL 5 min *(assumed)*.
- Batch API: 50% off — https://aistudio.google.com/docs/pricing — checked 2026-12-21

## Mistral

- Mistral Large 4 (`mistral-large-4-0`): input $0.70 / output $2.10 — https://docs.mistral.ai/inference/pricing — checked 2026-12-21. (mistral.ai/pricing shows "Mistral Large" at $0.50/$1.50 as an example. We use the docs table, which matches the model page https://docs.mistral.ai/models/mistral-large-4-0.)
- Mistral 5 Flash (`mistral-5-flash`): input $0.21 / output $0.60 — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Mistral 5 Nano (`mistral-5-nano`): input $0.105 / output $0.30 — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Prompt caching (read only, no write fee): Large 4 read $0.07; 5 Flash read $0.025; 5 Nano read $0.0125 — https://docs.mistral.ai/inference/pricing — checked 2026-12-21. Minimum prefix 1,024 tokens *(assumed)*, TTL 5 min *(assumed)*.
- Batch: 50% off, from the general statement on https://mistral.ai/pricing — checked 2026-12-21. The docs show no per-model batch prices.

## DeepSeek

- DeepSeek-V4-Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- DeepSeek-V4.1-Flash (`deepseek-flash`): input $0.30 / output $1.20 (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Prompt caching (automatic, no write fee): V4-Pro read $0.044; Flash read $0.006 — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21. Minimum prefix 1,024 tokens *(assumed)*, TTL 5 min *(assumed)*.
- Batch: not offered.
- DeepSeek has only two API models, so it has **no mid tier**. This is noted in MODEL_TIERS.md.

## Groq (open-weight models)

- GPT-OSS 120B (`openai/gpt-oss-120b`): input $0.33 / output $0.71 — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-21
- Qwen3.8 27B (`qwen/qwen3.8-27b`, preview): input $0.80 / output $4.00 — https://console.groq.com/docs/models — checked 2026-12-21
- GPT-OSS 20B (`openai/gpt-oss-20b`): input $0.17 / output $0.36 — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-21
- Prompt caching (gpt-oss models only, 50% off cached input, no write fee): 120B read $0.17; 20B read $0.09 — https://console.groq.com/docs/prompt-caching — checked 2026-12-21. Minimum prefix 1,024 tokens *(assumed)*, TTL 5 min *(assumed)*.
- Batch: 50% off for the gpt-oss models; **does not stack with caching** — https://console.groq.com/docs/batch — checked 2026-12-21
- Groq's Llama models are priced "Contact Sales", so they are left out. groq.com/pricing no longer lists per-token prices, so these come from the console docs.

## Meterline

- Committed-capacity discount: flat 20% off list price. This is an assumption given in the assignment brief, not a published price.
