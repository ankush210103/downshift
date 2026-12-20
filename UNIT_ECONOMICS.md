# Unit economics

## What a converted customer is worth to Meterline

Meterline resells committed capacity at **20% off list** (the brief's assumption).

**Assumptions**

- **Contract size:** the target customer (see GTM.md) spends $5K–$50K/month at list. After applying Downshift's own recommendations, the median customer routes **$10K/month of list-price usage** through Meterline. They pay **$8K/month** (20% off).
- **Gross margin:** Meterline buys committed capacity from providers at roughly 35% off list. On $10K of list usage, it pays $6.5K and bills $8K, so gross profit is **$1.5K/month**, or **18.75% of revenue**. (This is a guess at wholesale discounts; it's the most sensitive number on this page.)
- **Lifetime:** 12-month commitments, 80% renew. Expected lifetime ≈ 1 / (1 − 0.8) = 5 years. I cap it at **3 years** to stay conservative.

| | Per customer |
|---|---|
| Revenue | $8K/month = **$96K ARR** |
| Gross profit | $1.5K/month = $18K/year |
| Lifetime gross profit (LTV) over 3 years | **$54K** |

## Customer acquisition cost per channel

There's no paid budget, so CAC is people's time, priced at **$100/hour** for founder or marketing time and **$150/hour** for sales. Every closed customer also needs about **10 hours of sales and solutions time**: a discovery call, a usage audit and contract work. That's **$1,500 per customer**.

| Channel (GTM.md) | Time per month | Paying customers/month (assumed) | Marketing cost per customer | CAC incl. sales |
|---|---|---|---|---|
| Data posts on Reddit/Discord | 15 h = $1,500 | 0.5 | $3,000 | **$4,500** |
| Show HN / Product Hunt (one-off, amortised over 6 months) | 30 h / 6 = $500 | 0.3 | $1,670 | **$3,170** |
| Personalised-report outreach | 40 h = $4,000 | 1.0 | $4,000 | **$5,500** |
| Price-change posts | 8 h = $800 | 0.4 | $2,000 | **$3,500** |
| Meterline gateway-trial reports (Meterline-only) | 5 h = $500 | 1.0 | $500 | **$2,000** |

Blended CAC: about **$4,000**. LTV:CAC ≈ 54 / 4 ≈ **13:1**, and CAC payback ≈ $4,000 / $1,500 ≈ **2.7 months** of gross profit. Even if margin or lifetime is half what I assumed, the ratio stays above 3:1.

## Conversion rates needed

A funnel that just pays for itself, per 1,000 reports:

- About 20% are high-savings (over $1K/month), so **200 qualified reports**.
- Report → call booked: **x%** of qualified reports.
- Call → paying customer: **y%**.

The cost of producing 1,000 reports is about **60 hours** of channel time, which is **$6,000**. To break even on the first year's gross profit ($18K per customer), I need ≥ 0.33 customers per 1,000 reports. Including sales cost ($1.5K per close), the break-even is about **0.4 customers per 1,000 reports**.

| Report → call (of qualified) | Call → paid needed to break even | Realistic? |
|---|---|---|
| 1% (2 calls) | 20% | Yes, a typical B2B demo close rate |
| 2% (4 calls) | 10% | Comfortable |
| 0.5% (1 call) | 40% | Too high; fix the CTA first |

**Targets:** 2% of qualified reports book a call, and 20% of calls close. That's **0.8 customers per 1,000 reports**, about 2× break-even.

## What has to be true for $1M ARR in 18 months

At $96K ARR per customer, **$1M ARR ≈ 11 customers**. Let ramp-up and churn add a margin, so plan for **13 closes**.

- 13 closes ÷ 20% call → paid = **65 calls**
- 65 calls ÷ 2% of qualified reports = **3,250 qualified reports**
- 3,250 ÷ 20% qualified = **16,250 reports**, about **900 reports a month** over 18 months
- At 25% visit → report, that's **3,600 visitors a month**, about 120 a day

Achievable if:

1. The share loop works: ≥8% of reports shared, ≥0.3 new reports per share.
2. The gateway-trial channel, the cheapest and highest-intent, carries about 40% of closes.
3. Gross margin really is near 18.75%; otherwise ARR still arrives but LTV and the CAC budget shrink.
4. Price cuts keep coming, so price-drop alerts bring people back.

**The biggest risk** is the 20% "qualified" share. If most visitors are hobbyists spending $200/month, every number above shifts by 5×. That's why METRICS.md watches it from week 1.
