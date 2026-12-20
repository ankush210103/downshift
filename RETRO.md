# Retro

<!--
  Drafted from what actually happened in the build; edit it into your own voice.
  Sections marked ✍️ need YOUR experience and judgment, and can't be drafted for you.
  Each answer should be 150–400 words.
-->

## 1. The hardest bug, and how I found it

CI failed on the first push even though `tsc --noEmit` passed on my machine. The error was `Cannot find name 'LayoutProps'` in `src/app/layout.tsx`. That file came straight from `create-next-app` and I hadn't changed its types.

**What I suspected first:** a TypeScript version mismatch between local and CI, since CI runs `npm ci` from the lockfile. That didn't hold up: the lockfile pins the same version, and other type errors would have shown up too.

**What I tried:** I read the failing log line by line with `gh run view --log-failed` and noticed that the only unresolved names were the Next.js route helpers (`LayoutProps`, and later `PageProps<"/r/[id]">`). Those are globals. Next 16 doesn't ship them in its package; it **generates** them into `.next/types` when you run `next dev` or `next build`. Locally I had already run a build, so the generated files existed and `tsc` was happy. On a clean CI checkout there is no `.next` folder, so the types don't exist.

**What worked:** `next typegen` generates exactly those types without doing a full build. The `typecheck` script is now `next typegen && tsc --noEmit`, so it behaves the same locally and in CI, and the next run went green.

The lesson I took: "works on my machine" for type-checking usually means generated files. Now, when a clean environment fails and mine doesn't, I list which files exist only on my side (`git status --ignored`) before suspecting versions.

A close second was Lighthouse reporting 60–66 for mobile performance with 1.6–2.5 s of blocking time. Cutting zod from the client bundle (about 120 KB) didn't move the score, which told me the bottleneck wasn't my code. Lighthouse's `benchmarkIndex` for this machine was 455, well below what its default 4× CPU slowdown assumes. With a calibrated slowdown the pages score 94 and 87. On the deployed Vercel URL, default mobile Lighthouse gives 98 / 100 / 100 (performance / accessibility / best practices) on both the home and report pages. The local server on a slow CPU was the problem, not the bundle.

## 2. A decision I reversed

**I started by assuming batch and caching discounts always stack, and reversed that when the pricing research came back.**

My first engine applied the batch discount as a flat multiplier on the post-caching cost. That's correct for Anthropic and OpenAI, whose batch pricing tables list cached-input prices too. Groq's docs, however, say the 50% batch discount and prompt caching **do not combine**. On a Groq line with a long prefix and 100% batchable traffic, my engine would have claimed something close to cache price × 50%, a saving that cannot exist.

The fix was to make it data, not a special case. Each model now carries `batchStacksWithCache`. When the two don't stack, batched requests pay `min(cached price, uncached price × batch discount)` and the rest keep cache pricing. A test asserts that with 100% batchable traffic you get the better of the two discounts, never their product.

What changed my mind was reading the provider pages properly instead of relying on a general rule. It's also why the lever order is documented in ARCHITECTURE.md: an engineer who manages an LLM budget will check exactly these interactions.

A smaller reversal: I started with Next's `cacheComponents` on (the scaffold default). Every page here is either fully static or fully per-request, so its static-shell split bought nothing and forced Suspense boundaries around the report. I turned it off and wrote down why in `next.config.ts`.

## 3. How the intake prompt evolved

✍️ **Needs a real run.** The prompt in PROMPTS.md has only been exercised through the validation layer and its unit tests: there was no API key in the build environment. Before submitting:

1. Set `ANTHROPIC_API_KEY` and run the five test inputs listed at the end of PROMPTS.md against `/api/intake`.
2. Record one input that broke, or was badly handled by, the first version, and what you changed. The most likely candidate is "40k chats a month": the prompt converts chats to calls (×4), and a user who meant 40k *messages* gets a 4× overestimate. That's exactly why `requestsPerMonth` must be marked inferred.
3. Show the before and after prompt lines here.

What did change before any live run, during design:

- Numeric ranges moved out of the structured-output schema (which doesn't enforce them) into `validateIntakeOutput`.
- "Leave unknown fields null" became "always give a number and mark it inferred", so the review form never has blanks.
- The model catalog and mapping rules ("GPT-4-class" → `gpt-6.3-astra`) were added, because users name models loosely and the engine can only price exact ids.

## 4. How I used AI coding tools

✍️ *Edit this into your own words. The facts below are what happened.*

- **Tool:** Claude Code (Claude Opus 5.5) in VS Code, for almost all code and the first drafts of the docs. Every commit carries a `Co-Authored-By: Claude` trailer, so the git history discloses it too.
- **What it was used for:**
  - scaffolding;
  - the cost engine and tests;
  - researching current prices and benchmarks (through sub-agents that fetched official pages);
  - the UI;
  - documentation drafts.
- **What I didn't trust it with:**
  - ✍️ *(Your answer: for example, final pricing numbers you spot-checked yourself, the GTM and unit-economics assumptions, the customer conversations.)*
  - Prices and benchmark numbers had to cite an official page fetched during the session, never model memory. That mattered: the model line-up had changed completely since the model's training data (GPT-6.x, Gemini 4), so memory would have been wrong.
- **Times it was wrong and got caught:**
  - The first lever chart put a keyboard-focusable element inside an `aria-hidden` region, which is an accessibility violation. It was caught on review before Lighthouse ran.
  - The first lead endpoint returned "Done! Check your inbox" even when no database or email was configured, so a visitor would have been told something false. It now returns a clear 503 message.
  - The PROMPTS.md draft described two design-time decisions as things that were "tried". They were reworded so the document doesn't overstate the testing.
  - ✍️ *Add one you caught yourself.*

## 5. Self-rating

✍️ *Rate yourself from 1 to 10, with one sentence each. These are yours to judge.*

- **Discipline:** _/10 —
- **Code quality:** _/10 —
- **Design sense:** _/10 —
- **Problem-solving:** _/10 —
- **Product thinking:** _/10 —
