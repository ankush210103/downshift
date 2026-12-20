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
| does not stack batch on cache pricing for providers where they don't combine | Groq-style non-stacking discounts |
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

## LLM output validation

Coming on Day 3, with the plain-English intake feature (at least 2 tests on schema validation).
