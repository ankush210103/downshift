# Architecture

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    F[Workload form<br/>localStorage persisted]
    T[Plain-English box]
  end

  subgraph Next.js on Vercel
    I["/api/intake"]
    RP["/api/reports"]
    L["/api/leads"]
    P["/r/[id] page<br/>server-rendered"]
    OG["/r/[id]/opengraph-image<br/>next/og"]
    E[["Cost engine<br/>src/lib/engine<br/>pure + deterministic"]]
    LIM[["Limits<br/>rate limit + spend cap"]]
  end

  subgraph External
    A[(Gemini API or Anthropic API<br/>Flash-Lite / Haiku 5.5)]
    DB[(Supabase Postgres<br/>reports · leads · rate_limits · llm_spend)]
    R[(Resend email)]
  end

  T -- description --> I --> LIM --> A
  A -- JSON --> I -- validated lines + inferred flags --> F
  F -- lines --> RP --> DB
  RP -- id --> P
  P --> E
  OG --> E
  P -. loads inputs .-> DB
  L --> LIM
  L --> DB
  L --> R
```

## Data flow: plain English to report

1. **Describe.** The visitor types up to 1,500 characters. `POST /api/intake` checks the length, then the per-IP limits (5/min, 25/day), then reserves the call's worst-case cost against the daily cap.
2. **Extract.** One LLM call (Gemini if configured, otherwise Claude) with structured output returns workload lines plus an `inferred` list per line. `validateIntakeOutput` re-checks every value in code: shape, ranges, known model ids. On any failure the API returns a message and the browser keeps showing the manual form.
3. **Review.** The extracted values fill the form. Guessed values carry an **AI guess** badge until the user edits them. Nothing is calculated yet. The form autosaves to `localStorage`.
4. **Save.** "Show my savings" posts the lines to `/api/reports`. The server validates them with the shared zod schema and stores **inputs only** (no email, no prompts). It returns a short id, or a self-contained `x.<base64>` id if no database is configured or the insert fails.
5. **Calculate.** `/r/[id]` loads the inputs and runs `buildReport(MODELS, lines)` on the server. The page, `generateMetadata` and the OG image all call the same deterministic engine, so the headline, the share card and the breakdown can never disagree.
6. **Capture.** The email form posts to `/api/leads`. This is rate limited, has a honeypot field, and is validated. It stores the lead with the savings figure and sends a Resend email with the link. Email and company live only in `leads`, so the public page can't show them.

### Lever order in the engine

`downgrade → routing → caching → batch`, then Meterline's 20% on the optimised spend, shown separately.

- The model is chosen first, because caching and batch prices depend on it. Caching savings on a model we've just recommended replacing aren't real savings.
- Routing comes next because it changes which models serve the traffic.
- Caching is applied to whatever serves each request.
- Batch is applied last, to the already-cached cost.

Each lever is measured against the previous step, so the four numbers add up exactly to `current − optimised`. A test proves this.

The recommended plan is the cheapest **fully-levered** option among the models that meet the tier, not the cheapest list price. A model with good cache pricing can beat a cheaper one without it.

## Why this stack

| Choice | Why |
|---|---|
| **Next.js 16 (App Router) + TypeScript** | It needs server-rendered pages with per-report metadata and dynamically generated OG images. Those are the growth loop, and Next has both built in (`generateMetadata`, `next/og`). API routes keep the LLM key on the server. One deploy target, no separate backend. |
| **Engine as plain TS modules** | No React, no I/O. Fully unit-testable, and it runs anywhere: server today, browser or a worker tomorrow. |
| **Tailwind, no component library** | The UI is a form and a report. A component library would cost more bundle size (Lighthouse ≥ 85 on mobile) than it saves in time. |
| **Supabase Postgres over raw `fetch`** | It's a real database with atomic SQL functions for the rate limiter and spend ledger. Four calls didn't justify `supabase-js` in the bundle. |
| **Resend** | One HTTP call, free tier, good deliverability. |
| **Gemini 3.1 Flash-Lite or Claude Haiku 5.5 for intake** | Both are small models built for extraction with structured JSON output. Gemini has a free tier, so the demo costs nothing; Haiku is the paid fallback. The provider sits behind one function, and the same zod schema validates either reply. |
| **No zod in the browser** | Zod added about 120 KB to the client bundle. The browser uses a tiny hand-written validator for UX, and the server re-validates everything with zod. |

## Keeping LLM cost and latency bounded

- **Cost per call is capped by construction.** The input is at most 1,500 characters plus a ~1K-token cached system prompt, and `max_tokens` is 4,000. The worst case is about $0.007 per call at Flash-Lite's paid prices ($0 on the free tier) and $0.002 at Haiku's.
- **A hard daily cap ($4, below the brief's $5 limit).** Before each call we atomically reserve the worst-case cost in Postgres (`reserve_llm_spend`). After the call we refund the unused part, based on the real `usage`. Concurrent requests therefore can't overshoot. If the ledger is unreachable we **fail closed**: no call is made.
- **When the cap is hit:** the API returns "Today's AI budget is used up". The UI shows it above the manual form, which keeps working. The cap resets at 00:00 UTC.
- **Per-IP limits:** 5/min and 25/day on intake, 30 reports/hour, 5 leads/hour. IPs are stored only as salted SHA-256 hashes.
- **Latency:**
  - effort `low`;
  - the system prompt is prompt-cached, which cuts time to first token and cost;
  - 20 s client timeout with 1 retry, and the browser gives up at 30 s.
  - Typical extraction is a few hundred output tokens.
- **No AI on the hot path.** Reports, OG images and share pages never call an LLM. They're pure computation.

## What I'd change for 10,000 reports a day

10K reports/day is about 0.12/s on average, maybe 5/s at peak. The engine is microseconds of CPU, so compute isn't the problem. The pressure points are these:

1. **LLM budget.** If ~40% of reports use intake, that's 4K calls/day, about $8/day at Haiku prices. That's over today's $4 cap, so raise the cap deliberately, and cache extraction results by a normalised-description hash (people paste the same examples). Move the ledger to Redis (Upstash) for lower-latency atomic counters.
2. **Rate limiting** moves from a Postgres upsert per request to Redis or Vercel's edge middleware, so abuse is rejected before reaching a function.
3. **Report pages and OG images get cached.** A stored report is immutable (inputs never change), so cache `/r/[id]` and its image at the CDN with a long TTL, keyed on report id plus a `PRICES_VERSION`. Bump the version when prices change.
4. **Prices become data, not code.** Move `models.ts` into a `prices` table with a `valid_from` column. A daily job diffs the providers' pricing pages and opens a PR or alert. This also unlocks the price-change alert emails: re-run saved reports when `PRICES_VERSION` changes.
5. **Analytics and leads pipeline.** Send funnel events (see METRICS.md) to a warehouse. Push high-savings leads to the CRM via a webhook instead of polling the `leads` table.
6. **Email** moves to a queue (Resend batch or a background job), so a slow mail provider never holds a request open.
