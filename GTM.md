# Go-to-market

## Exact target user

**The first engineering hire, or head of engineering, at a Series A–B B2B SaaS company (20–150 people) that shipped an LLM feature 3–12 months ago and now spends $5K–$50K a month on LLM APIs.**

They picked a frontier model at launch as the safe choice, usage grew, and nobody revisited it. They own the bill but have no time for an evaluation project. Below $5K/month a migration isn't worth it; above $50K/month someone usually already owns inference cost.

## The moment they need this

The trigger is a **number they didn't expect**. Typical cases:

- the monthly OpenAI or Anthropic invoice is up 40% month on month;
- the CFO forwards it with "is this normal?";
- a board deck shows gross margin falling because of "AI COGS";
- a big customer is about to triple the feature's usage.

What they search for that week:

- "reduce OpenAI API costs"
- "cheaper alternative to GPT [current model]"
- "LLM pricing comparison 2026"
- "[current model] vs [cheaper model] for classification"

The tool must answer these in 60 seconds with numbers they can forward to the CFO, hence the share link.

## Where they spend time online

- **Hacker News** (Show HN, and any thread about an LLM price cut)
- **Communities:**
  - r/LocalLLaMA, r/LLMDevs, r/ExperiencedDevs
  - the Latent Space Discord, the MLOps Community Slack, the AI Engineer Discord
  - the Rands Leadership Slack (#ai channel)
- **Newsletters:** Latent Space, TLDR AI, Ben's Bites, The Pragmatic Engineer, Simon Willison's blog and newsletter.
- **X:** "AI engineering" lists built around practitioners who post pricing and benchmark comparisons. Every provider price cut causes a burst of "what does this mean for my bill" posts.

## First 100 users in 30 days, no paid budget

| Week | Action | Target |
|---|---|---|
| 1 | **Seed, the data post.** Publish "We priced 19 models across 6 providers. Here's what the same workload costs on each", built from the engine's own output. Post to r/LLMDevs and r/LocalLLaMA (data first, link at the bottom) and to the Latent Space Discord #share. Send personal links to the people interviewed for CUSTOMER_CONVERSATIONS.md, asking them to run their real numbers. | 30 users |
| 2 | **Show HN:** "Show HN: Downshift – see if a cheaper LLM can do your job (open methodology)". Lead with the honest parts: AI only for intake, deterministic math, "already efficient" is a real result. Answer every comment within an hour. | 50 users |
| 3 | **Personal outreach.** Find 60 Series A–B companies that announced an AI feature in the last 6 months (changelogs, Product Hunt, YC launch posts). Pre-fill a plausible workload, generate the report, and DM the CTO the link: "I estimated your support bot's bill from your public numbers. Am I close?" A personalised report gets far more replies than a cold pitch. | 15 users |
| 4 | **Ride a price change.** Providers cut prices several times a year. Within 24 hours of the next one, post "Here's what [provider]'s price cut does to a typical support-bot bill", with a link pre-filled to that model. Also launch on Product Hunt this week, using the share links collected so far as social proof. | 20+ users |

## A channel only Meterline can use

**Meterline's own gateway and billing relationship.** Meterline already sees request volumes for teams on its gateway trial, so it can send each trial user a **pre-filled Downshift report generated from their real traffic**: "here's what you'd save on committed capacity and routing". No competitor without a gateway has that data.

Its provider contracts also allow a "check your bill before you commit" link in provider-partner newsletters, which no standalone calculator could get.

## What good week-1 numbers look like

| Metric | Good week 1 | Why |
|---|---|---|
| Unique visitors | 1,500 | One Reddit post plus shares |
| Visitors who generate a report | 25% (≈375) | Intake removes the token-count barrier |
| Reports with savings over $1K/month | 20% of reports (≈75) | Lower means the wrong audience |
| Reports saved with an email | 12% (≈45) | Asked after value is shown |
| Calls requested | 5 | From the high-savings group |
| Reports shared (copy link or social) | 8% | The growth loop starting |
| AI intake failure rate | under 10% | Else fix the prompt |
