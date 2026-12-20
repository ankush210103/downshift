# Build log

<!-- One entry per day, written on that day. Keep it honest: fill in your real hours. -->

## Day 1 — 2026-12-21
**Hours worked:** _fill in_
**Shipped today:**
- Next.js 16 + TypeScript project with Vitest and GitHub Actions CI (lint, type-check, test).
- Deterministic cost engine (`src/lib/engine`):
  - current cost;
  - downgrade within quality tier;
  - routing;
  - prompt caching, with a TTL-window model of cache writes;
  - batch;
  - Meterline 20% on the optimised spend.
  - Levers are attributed in a fixed order so they always sum to the total saving.
- Researched current prices for 6 providers (19 models) into PRICING_SOURCES.md, and benchmark-backed tiers per task type into MODEL_TIERS.md.
- 24 tests (18 engine, 6 catalog), including the no-double-counting proof.

**Learned:**
- The model lineup has moved a lot since I last looked. OpenAI is now GPT-6.x (Astra, Sol, Luna), and Gemini 4 uses element names.
- Groq's batch and cache discounts don't stack. I had assumed they did, so the engine now has a per-model `batchStacksWithCache` flag.
- Caching value depends on traffic density, not just prefix size. A line with 100 requests/month almost never hits a 5-minute cache, so I model cache writes per TTL window.

**Stuck on:**
- No current public leaderboard covers classification/extraction for Dec-2026 models (BFCL was last updated in April). Those tiers rest on proxies and provider positioning, and I documented that as a judgment call.
- Some Groq models have no benchmarks, so they are marked "not recommended" rather than guessed.

**Assumptions made (no questions allowed):**
- DeepSeek prices use the peak rate (conservative).
- Gemini cache writes use the 1.25× price that starts 2027-01-12.
- The routing split per task type is conservative relative to RouteLLM.

**Tomorrow:** Workload input form (multi-line, persisted to localStorage) and the results page with headline numbers, per-line breakdown, top-3 comparison and lever chart.
