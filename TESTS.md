# Tests

Run everything with:

```bash
npm install
npm test          # vitest run
```

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, type-check and these tests on every push to `main`.

## Cost engine — `src/lib/engine/__tests__/engine.test.ts`

The tests use a small synthetic catalog (`fixtures.ts`) with round numbers, so the expected values can be worked out by hand and don't change when real prices change.

| Test | Covers |
|---|---|
| computes list-price monthly cost from per-token prices | Baseline formula: 100k req × (2000 in × $10/M + 500 out × $50/M) = $4,500 |
| returns zero for a line with no traffic | Edge case: zero requests |
| throws on an unknown model rather than silently costing $0 | Fails loudly on bad input |
| never recommends a model below the required tier | Downgrade respects "must stay frontier" |
| picks the cheapest model that meets the tier for that task type | Tiers are per task type |
| lists at most three alternatives, cheapest first, all meeting the requirement | Top-3 comparison data |
| expects one write per TTL window when traffic is dense | Cache-write model, dense traffic |
| gives almost no caching benefit to very sparse traffic | Cache-write model, sparse traffic |
| does not cache prefixes below the provider minimum | Minimum cacheable prefix, plus a warning |
| saves money on a long repeated prefix | Caching lowers cost |
| discounts only the share of traffic that can wait | Batch math |
| sends the assumed easy share to the cheapest small model when the user must stay frontier | Routing lever and its assumed split |
| **lever savings sum exactly to current minus optimised (no double counting)** | The core interaction proof |
| measures caching on the recommended model, not the model being replaced | Caching on a replaced model isn't counted |
| applies the Meterline discount to optimised spend, not to list spend | No stacking with the Meterline discount |
| flags an already-efficient setup instead of inventing savings | Under $50/month gives the "efficient" verdict |
| marks savings over $1,000/month as high | High-savings verdict and the annual figure |

## Real catalog — `src/lib/engine/__tests__/catalog.test.ts`

| Test | Covers |
|---|---|
| covers all six required providers | Brief requirement |
| has unique ids and sane prices | Data integrity (positive prices, cache read below input price, valid tiers) |
| lists every model id in PRICING_SOURCES.md | Every price traces to a documented source |
| never recommends a model rated 'not recommended' for the task | Tier-4 models are excluded |
| never routes easy traffic to a model rated 'not recommended' | Router target is at least Basic |
| finds real savings and stays internally consistent | The brief's example workload, run end to end |

## Cost engine: non-stacking discounts (`engine.test.ts`)

| Test | Covers |
|---|---|
| does not stack batch on cache pricing for providers where they don't combine | Groq-style providers: you get the better of the two discounts, never their product |

## LLM output validation: `src/lib/intake/__tests__/schema.test.ts`

These tests cover `validateIntakeOutput`, the trust boundary between the LLM and the engine.

| Test | Covers |
|---|---|
| accepts a well-formed response and keeps the inferred flags | Happy path; "AI guess" flags survive |
| rejects responses that are not the expected shape | `null`, plain text, an unknown task type |
| rejects out-of-range numbers instead of passing them to the engine | share 70 instead of 0.7, negative requests, 5M tokens |
| rejects an empty extraction so the UI falls back to the manual form | Non-workload text |
| replaces an unknown model id with a default and flags it for review | "gpt-4" becomes a catalog id, marked inferred |
| rejects more than 10 lines | Size bound |
| lists every catalog model id so the LLM can only pick priced models | Prompt and catalog stay in sync |
| is a constant with no per-request data, so it can be cached | Prompt-caching hygiene |

## Gemini provider: `src/lib/intake/__tests__/gemini.test.ts`

| Test | Covers |
|---|---|
| extracts the JSON payload and counts thinking tokens as output | Response parsing and cost accounting for the spend cap |
| fails cleanly on truncated output, blocked responses and non-JSON text | `MAX_TOKENS`, empty candidates and prose instead of JSON all route to the manual-form fallback |
| sends the zod-derived JSON schema and minimal thinking | Request shape |

## Share URLs: `src/lib/__tests__/workload.test.ts`

| Test | Covers |
|---|---|
| round-trips a workload through the URL-safe encoding | Database-free share links, including Unicode labels |
| returns null for tampered or garbage input instead of throwing | Bad base64, truncated ids, an unknown model in a crafted URL |

**Total: 37 tests in 5 files.** Run a single file with `npx vitest run src/lib/intake`.
