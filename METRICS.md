# Metrics

Most people use Downshift a few times a year (a bill jumps, a contract is due, a price changes), so active-user counts reward the wrong thing. What matters is finding real money for teams Meterline can serve, and those teams raising their hand.

## North Star: qualified reports per week

**A qualified report is a report showing over $1,000/month in savings, saved with a work email.**

Why this metric:

- **It joins user value and business value.** The report must find real savings, and the user must trust it enough to leave an email.
- **It measures the right audience.** Hobbyists saving $12/month don't move it.
- **It moves weekly, unlike revenue.** Calls and contracts are too few to steer by early on; each qualified report is a lead sales can follow up.
- **Gaming it backfires.** Inflated savings destroy trust, so the engine's honesty rules protect the metric.

## Three input metrics

1. **Qualified-traffic share:** the share of generated reports with over $1K/month current spend. This tests whether GTM is reaching the target user (GTM.md). Target: ≥ 20%.
2. **Report completion rate:** visitors who reach a report. This captures friction in the form and intake. The AI intake failure rate sits underneath it. Target: ≥ 25%, with intake failures under 10%.
3. **Share rate × shared-link conversion:** reports shared, times new reports per shared link. This is the growth loop the OG card exists for. Target: 8% shared, and ≥ 0.3 new reports per share.

Qualified reports per week ≈ visitors × completion × qualified share × email-save rate.

## What I'd instrument first

These are server-side events (no cookie banner needed), keyed by report id:

1. `report_created`: spend band, savings band, verdict, intake used, referrer.
2. `intake_result`: ok / invalid / timeout / budget / rate-limited.
3. `lead_submitted`, by kind.
4. `shared_link_visit`: a `/r/[id]` view by someone other than its creator, and whether they then create a report. This measures the loop.
5. `share_click`, by channel.

`leads.monthly_savings_usd` is already stored, so the North Star is one SQL query from day one.

## What would make me change direction

- **Qualified share under 10% after 500 reports.** Wrong audience. Shift all effort to personalised outreach and the gateway-trial channel; if that fails, Downshift is a fine tool but a poor lead source.
- **Under 1% of qualified reports book a call after 300 of them.** Trust or the CTA is broken; interview 5 of those users before changing anything.
- **Intake failure over 20%.** Make the manual form the default and present AI as optional help.
- **Under 0.1 new reports per shared link.** The loop isn't working; rework the share card before spending more on content.
