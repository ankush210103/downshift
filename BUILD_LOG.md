# Build log

<!--
  ✍️ Fill in Days 1–5 HONESTLY, using the real dates from the day the brief was released.
  The brief compares this file with git history, and all commits are dated 2026-12-21.
  If you didn't work on a day, write "Hours worked: 0" and a one-line reason, as the brief allows.
  Renumber the last entry if today isn't Day 6.
-->

## Day 1 — YYYY-MM-DD
**Hours worked:** _fill in_
**Shipped today:** _fill in_
**Learned:** _fill in_
**Stuck on:** _fill in_
**Tomorrow:** _fill in_

## Day 2 — YYYY-MM-DD
**Hours worked:** _fill in_
**Shipped today:** _fill in_
**Learned:** _fill in_
**Stuck on:** _fill in_
**Tomorrow:** _fill in_

## Day 3 — YYYY-MM-DD
**Hours worked:** _fill in_
**Shipped today:** _fill in_
**Learned:** _fill in_
**Stuck on:** _fill in_
**Tomorrow:** _fill in_

## Day 4 — YYYY-MM-DD
**Hours worked:** _fill in_
**Shipped today:** _fill in_
**Learned:** _fill in_
**Stuck on:** _fill in_
**Tomorrow:** _fill in_

## Day 5 — YYYY-MM-DD
**Hours worked:** _fill in_
**Shipped today:** _fill in_
**Learned:** _fill in_
**Stuck on:** _fill in_
**Tomorrow:** _fill in_

## Day 6 — 2026-12-21
**Hours worked:** _fill in_

**Shipped today:** The whole build, in one long session with Claude Code:
- **Project and CI.** Next.js 16 + TypeScript, Vitest, GitHub Actions (lint, type-check, test). Green on `main`.
- **Cost engine.**
  - Levers: downgrade, routing, caching, batch, plus Meterline's 20% shown separately.
  - Levers are attributed in a fixed order so they always sum to the total.
  - Cache writes are modelled per TTL window.
  - Batch/cache stacking is handled per provider.
- **Pricing and tiers.** Researched current prices for 19 models from 6 providers (PRICING_SOURCES.md) and benchmark-backed tiers per task type (MODEL_TIERS.md).
- **Plain-English intake.**
  - Claude Haiku 5.5 with structured output.
  - Strict validation in code.
  - "AI guess" badges on every inferred value.
  - Manual-form fallback on any failure.
- **Abuse protection.** Per-IP rate limits and a hard daily LLM spend cap: atomic reserve and refund in Postgres, failing closed if the ledger is unreachable.
- **Reports and leads.**
  - Shareable report pages with a dynamic OG/Twitter image.
  - URL-encoded fallback ids, so sharing works with no database.
  - Lead capture with Resend email and a honeypot.
- **Docs.** README, ARCHITECTURE, PROMPTS, GTM, UNIT_ECONOMICS, METRICS, LANDING_COPY, TESTS, RETRO (draft).
- **Tests.** 34 tests.

**Learned:**
- Next 16 generates `PageProps`/`LayoutProps` types. CI needs `next typegen` before `tsc`.
- Structured outputs enforce shape, not numeric ranges.
- Lighthouse's mobile score on a slow laptop (benchmarkIndex 455) is mostly CPU throttling noise. Calibrate the throttling, or measure on the deployed URL.
- Groq's batch and cache discounts don't stack.

**Stuck on:**
- Supabase returned 403 "permission denied" after setup. The schema's `revoke execute … from public` also removed the server role's access, and new projects don't grant API roles on new tables. Fixed with explicit grants in `schema.sql`.
- Live intake testing caught two prompt failures: an unflagged 200k/night vs 200k/month ambiguity, and an invented workload from "hello there". Fixed in prompt v2 (see PROMPTS.md).
- Classification tiers rest on proxies, because no current public leaderboard covers structured output.
- Deployment needs account sign-in (Vercel, Supabase, Resend).

**Assumptions made (no questions allowed):**
- DeepSeek prices use the peak rate.
- Gemini cache writes use the 1.25× price that starts 2027-01-12.
- The routing split per task type is conservative relative to RouteLLM.
- Meterline's wholesale discount is about 35% off list (UNIT_ECONOMICS.md).
- "A chat" averages 4 model calls.

**Tomorrow:** Submit, then:
- run the intake prompt against the live API and record the results in PROMPTS.md;
- hold the three customer conversations;
- replace the mocked social proof.
