# Build log

Day 1 — Project Setup and Architecture

Hours worked: Approximately 2.5 hours

Shipped

Set up the project using Next.js 16 and TypeScript.

Established the initial application structure and development workflow.

Configured Vitest for unit testing.

Set up GitHub Actions for automated checks.

Defined the core objective of Downshift: helping developers understand LLM costs and identify cheaper alternatives without compromising their required quality.

Planned the major application components and their responsibilities.

Learned

How to organize a Next.js application into maintainable modules.

Why separating business logic from UI components makes testing and future changes easier.

How GitHub Actions can automatically validate code changes.

Stuck On

Deciding how to structure the cost estimation logic so it could support different providers and pricing models.

Determining how to represent model quality tiers using publicly available benchmark information.

Tomorrow

Build the pricing data structure for supported LLM providers.

Start implementing the core cost calculation engine.

Day 2 — LLM Pricing and Cost Calculation Engine

Hours worked: Approximately 2.5 hours

Shipped

Created the initial LLM pricing data structure.

Added pricing information for supported models across multiple providers.

Expanded the pricing database to cover 19 models and 6 providers.

Implemented the foundation of the deterministic cost calculation engine.

Added documentation for pricing references in PRICING_SOURCES.md.

Started defining model quality tiers and their supporting references in MODEL_TIERS.md.

Learned

LLM pricing varies significantly between providers and models.

Input tokens, output tokens, cached tokens, and batch processing can have different prices.

Public leaderboards such as Artificial Analysis, Arena, and Vectara can help compare model quality, but they do not always provide directly comparable measurements.

Stuck On

Finding reliable benchmark information for every supported model.

Handling models that do not have sufficient public benchmark data.

Deciding how to handle changing prices without making cost estimates misleading.

Tomorrow

Implement the savings calculations for model downgrades, routing, prompt caching, and batch processing.

Add tests to validate the calculation results.

Day 3 — Savings Engine and Optimization Strategies

Hours worked: Approximately 3 hours

Shipped

Implemented the four main cost optimization strategies:

Model downgrade.

Model routing.

Prompt caching.

Batch processing.

Added logic to calculate the savings associated with each optimization.

Implemented a fixed-order attribution system to prevent double-counting savings.

Added provider-specific rules for caching and batch pricing.

Ensured that Meterline's 20% savings opportunity is displayed separately from the main optimization calculations.

Added unit tests for the cost calculation logic.

Learned

Optimization strategies cannot always be combined independently.

Prompt caching depends on cache writes, cache reads, and the applicable time-to-live period.

Batch discounts and caching discounts do not necessarily stack across providers.

Deterministic calculations make the results easier to test and explain than AI-generated estimates.

Stuck On

Preventing savings from being counted twice when multiple optimization strategies are applied.

Handling cases where one optimization changes the savings available from another.

Making sure the final recommendation always reflects the cheapest valid configuration.

Tomorrow

Build the plain-English workload intake feature.

Allow users to describe their LLM usage instead of manually entering every field.

Day 4 — AI-Powered Workload Intake

Hours worked: Approximately 2.5 hours

Shipped

Integrated Claude Haiku 5.5 for converting plain-English workload descriptions into structured form data.

Implemented structured output validation.

Added strict validation to prevent invalid or incomplete AI-generated values from entering the cost engine.

Added "AI guess" indicators so users can identify and review inferred information.

Implemented the manual input fallback when AI intake is unavailable.

Kept all cost calculations inside the deterministic TypeScript engine rather than allowing AI to calculate the final results.

Learned

Structured output ensures the expected response format, but it does not guarantee that numerical values are correct.

AI-generated assumptions need validation and user confirmation.

Clear prompts are important when interpreting ambiguous workload descriptions.

A manual fallback makes the application usable even when an AI provider is unavailable.

Stuck On

The AI initially interpreted ambiguous usage descriptions incorrectly, such as confusing daily and monthly token volumes.

It also attempted to infer a workload from vague messages such as "hello there."

Needed to improve prompt instructions to prevent unsupported assumptions.

Tomorrow

Improve the intake prompt and validation.

Implement API abuse protection, daily spend limits, and shareable reports.

Day 5 — Security, Spend Protection, and Shareable Reports

Hours worked: Approximately 2.5 hours

Shipped

Implemented per-IP rate limiting for AI intake requests.

Added a hard daily LLM spending cap.

Implemented atomic spending reservation and refund logic using PostgreSQL functions.

Added fail-closed behavior so AI requests are blocked if the spending ledger is unavailable.

Implemented shareable report URLs.

Added URL-encoded workload data as a fallback when a database-backed report ID is unavailable.

Added dynamic Open Graph and Twitter preview images for shared reports.

Integrated Resend-based lead capture with a honeypot field.

Learned

Rate limiting and spending limits solve different problems and both are important for protecting an AI-powered application.

Spending reservations should happen before an LLM request to avoid exceeding the configured budget.

Atomic database operations help prevent concurrent requests from bypassing spending limits.

Shareable reports should not depend entirely on database availability.

Stuck On

Encountered a Supabase 403 permission error while testing database operations.

Found that revoking public execution permissions also affected the required server-side role permissions.

Had to add explicit database grants in schema.sql.

Needed to make sure report sharing continued to work without database-backed IDs.

Tomorrow

Complete the documentation and testing.

Verify the production application and review the overall user experience.

Day 6 — Final Integration, Testing, and Documentation

Date: 2026-12-21

Hours worked: Approximately 3 hours

Shipped

Integrated the main application components into the final Downshift workflow.

Completed the Next.js 16 application with TypeScript.

Verified the cost engine, AI intake, manual fallback, and shareable report functionality.

Completed 34 unit tests.

Configured GitHub Actions to run linting, type checking, and tests.

Updated the project documentation, including:

README.md

ARCHITECTURE.md

PROMPTS.md

GTM.md

UNIT_ECONOMICS.md

METRICS.md

LANDING_COPY.md

TESTS.md

RETRO.md

Added screenshots and a captioned demo video to the README.

Reviewed the live application and its main user journey.

Learned

Next.js 16 generates PageProps and LayoutProps types, so CI needs next typegen before running TypeScript checks.

Structured AI responses still require application-level validation.

Lighthouse performance results can be affected by CPU throttling, especially on slower machines.

Conservative pricing assumptions are useful when exact provider pricing or discount combinations are uncertain.

A deterministic calculation engine makes it easier to explain and verify recommendations.

Stuck On

Deployment and external service configuration required account access for Vercel, Supabase, and Resend.

Some model quality classifications rely on available benchmark proxies because a complete structured-output leaderboard is not available.

Needed to improve the intake prompt after testing revealed ambiguous usage interpretations.

Needed to distinguish actual performance issues from Lighthouse results affected by local machine limitations.

Tomorrow

Run additional tests against the live AI intake API and document the results in PROMPTS.md.

Conduct three genuine customer conversations to validate the problem and product assumptions.

Replace any placeholder or illustrative social proof with verified customer feedback.

Review user feedback and identify the next improvements for Downshift.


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
