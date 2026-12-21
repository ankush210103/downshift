# Downshift

**Live: https://downshift-theta.vercel.app**

Downshift is a free tool for the engineers and founders who pay their company's LLM API bill. You describe your workload in a sentence or a short form. It shows what you spend today, which cheaper models meet your quality bar for each task, and how much prompt caching, batch pricing and routing would save. Every price and quality tier is cited. It doubles as Meterline's lead-generation tool: high-savings teams are offered a call, and every report has a shareable link with a generated preview card.

| Home | AI intake, review before calculating | Report | Mobile | Share card |
|---|---|---|---|---|
| ![Home](docs/screenshots/01-home.png) | ![AI intake with guess badges](docs/screenshots/05-ai-intake-review.png) | ![Report](docs/screenshots/06-report-from-intake.png) | ![Mobile report](docs/screenshots/03-report-mobile.png) | ![OG image](docs/screenshots/04-share-card.png) |

**Demo video (1 min 50 s, captioned):** [docs/demo/downshift-demo.mp4](docs/demo/downshift-demo.mp4). It covers: plain-English description → AI fills the form → review the guesses → report → share link and preview card. It's a scripted recording of the live site, with captions in place of narration.

## Quick start

```bash
git clone https://github.com/ankush210103/downshift && cd downshift
npm install
npm run dev          # http://localhost:3000
npm test             # 34 tests (engine, catalog, LLM-output validation, share encoding)
npm run lint && npm run typecheck
```

The app runs with **no environment variables at all**. In that mode:

- AI intake is off, with a clear message; the manual form works.
- Share links encode the workload in the URL.
- Rate limits are per instance.
- Lead capture says it isn't switched on.

Copy [`.env.example`](.env.example) to `.env.local` to enable the rest:

| Variable | What it enables |
|---|---|
| `GEMINI_API_KEY` **or** `ANTHROPIC_API_KEY` | Plain-English intake. Gemini is used if its key is set (free tier available); otherwise Anthropic |
| `INTAKE_PROVIDER`, `INTAKE_MODEL` | Optional overrides (defaults: `gemini-3.1-flash-lite` / `claude-haiku-5-5`) |
| `LLM_DAILY_CAP_USD` | Hard daily LLM spend cap across all visitors (default `4`) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Report storage with short ids, leads, shared rate limits, the spend ledger |
| `IP_HASH_SALT` | Salt for hashing IPs before they're stored |
| `RESEND_API_KEY`, `EMAIL_FROM` | Report emails |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for OG tags and emails (Vercel's production URL is used if unset) |
| `NEXT_PUBLIC_BOOK_CALL_URL` | Where "book a call" goes |

**Database:** create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor. It creates four tables with row-level security on, plus the atomic rate-limit and spend-cap functions.

**Deploy:** `npx vercel deploy --prod`, or import the GitHub repo in Vercel. Add the environment variables in the project settings.

## How it works

- [ARCHITECTURE.md](ARCHITECTURE.md): system diagram, data flow, lever order, cost and latency bounds, scaling to 10K reports a day
- [PRICING_SOURCES.md](PRICING_SOURCES.md): every price, with its URL and the date checked
- [MODEL_TIERS.md](MODEL_TIERS.md): quality tiers per task type, with a benchmark for each placement
- [PROMPTS.md](PROMPTS.md): the intake prompt, its schema, and the validation and fallback rules
- [TESTS.md](TESTS.md): every test and what it covers

## Decisions

1. **The LLM only fills the form; it never does the maths.**
   - Costs and recommendations come from a pure TypeScript engine, so the same input always gives the same report, and it can be tested and audited.
   - The AI's only job is the hardest part for users: guessing token counts. Even then the user reviews every guessed value, marked "AI guess", before anything is calculated.
   - The trade-off is that the AI can't handle nuance like "mostly short messages but some long ones". The form's averages can't either, and the review step is where the user corrects it.

2. **The recommendation is the cheapest *fully-levered* option, attributed in a fixed lever order.**
   - We compare every model that meets the tier, *with* its own caching and batch pricing. A model with cheap cache reads can beat one with a cheaper list price.
   - Savings are then attributed in the order downgrade → routing → caching → batch, each measured against the previous step. This means:
     - caching is never counted on a model we're replacing;
     - the four numbers add up exactly to the total (a test proves it).
   - The cost is that "downgrade" can be slightly negative in rare cases where a pricier model unlocks bigger caching savings. We show that honestly instead of hiding it.

3. **Benchmarks back the tiers; missing evidence means "not recommended".**
   - Every tier placement cites a public leaderboard (arena.ai, Artificial Analysis, Vectara).
   - Models with no current benchmark numbers (GPT-OSS 20B and Qwen3.8 27B on Groq) are never recommended, even though they're cheap. This loses some savings on paper, but a recommendation we can't defend would lose the user's trust, and the brief's reviewer is an engineer who manages an LLM budget.

4. **Shareable without a database.**
   - Report ids are either a short database id or `x.<base64>`, which carries the workload itself.
   - Since reports store only inputs and the engine is deterministic, the page, the OG image and the metadata all recompute the same numbers. If Supabase is down or unconfigured, sharing still works.
   - The cost is long URLs in fallback mode, and price updates change old reports. That is intended: a report always shows today's prices.

5. **A hard spend cap that fails closed, rather than a soft budget.**
   - Before each LLM call we atomically reserve its *worst-case* cost in Postgres (input capped at 1,500 characters, `max_tokens` 4,000, intake-model pricing), and refund the difference afterwards. Concurrent requests can't overshoot the $4/day cap, which is under the brief's $5.
   - If the ledger is unreachable, we don't call the LLM.
   - The cost is that a database outage disables AI intake, but the manual form always works, so nothing breaks.

Smaller ones, with reasons in the code:

- light theme only;
- no chart library (four bars don't need one);
- zod kept out of the client bundle (−120 KB);
- Next's `cacheComponents` turned off;
- DeepSeek priced at its peak rate, which is conservative.

## Business docs

[GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [METRICS.md](METRICS.md) · [LANDING_COPY.md](LANDING_COPY.md) · [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) · [BUILD_LOG.md](BUILD_LOG.md) · [RETRO.md](RETRO.md)

## How AI was used

Built with Claude Code (Claude Opus 5.5) as a coding assistant. Commits are marked `Co-Authored-By: Claude`, and [RETRO.md](RETRO.md) explains what it was and wasn't trusted with.
