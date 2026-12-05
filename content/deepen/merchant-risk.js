"use strict";
// Merchant risk (companion course), deepened lightly. Own wording. All data and numbers are invented.
module.exports = {
  id: "merchant-risk",
  minutes: 80,
  summary: "Score merchants at onboarding, apply policy, monitor them day by day, tune thresholds with precision and recall, and catch model drift, using invented data. A companion to Acquiring operations, which covers the full acquiring risk framework.",
  replace: {
    0: `A payment company is liable for what its merchants do after approval: refunds, disputes, regulatory breaches and sometimes disappearing with customers' money. **Merchant risk** is the practice of estimating that exposure and acting on it.

Unlike a single payment's fraud score, a merchant score describes a business over time. The lab uses invented weights and invented merchants, so the point is the method, not the numbers.

*This is a companion course. The Acquiring operations course covers the whole acquiring risk framework, including underwriting, monitoring programmes and reserves. This course concentrates on scoring and thresholds.*

## What the exposure is

| Exposure | Example (invented) |
|---|---|
| Chargebacks | A merchant sells 100,000.00 and 4% is charged back: 4,000.00 |
| Refunds | A merchant that has stopped trading cannot fund refunds |
| Fines and fees | Scheme penalties for high dispute or fraud rates |
| Delivery risk | A travel firm that sells tickets months ahead and then fails |
| Compliance | Illegal goods or sanctions breaches |

## Why a score

A score turns a long list of facts into one number that a policy can act on. It does not replace judgement. It makes sure the same facts always lead to the same first answer, and it tells an analyst where to look.

## Common mistakes

- **Treating a score as a verdict.**
- **Using one score for all kinds of risk.** Fraud, credit and compliance differ.

## Check yourself

1. Name two exposures a payment company has to its merchants. *Answer: for example chargebacks and refunds.*
2. What does a score give a policy? *Answer: a consistent first answer from the same facts.*
`,
    1: `At onboarding the signals are mostly declared: who the owners are, how old the company is, the type of business, expected volume and basket size, the country and whether the website matches the business. Each adds points; the total falls into a band.

A **policy** then maps bands to actions and each client sets its own appetite. Run the Merchant risk lab's first panel with a clean retailer, then a young gaming operator with a flagged director, under all three appetites. Add the extra rule to reject gaming above 60 and see it override the policy.

## A simple scorecard (invented)

| Signal | Points |
|---|---|
| Company older than 3 years | 0 |
| Company younger than 1 year | +15 |
| Low-risk sector (for example a grocer) | 0 |
| Higher-risk sector (for example gaming, travel) | +25 |
| Owner flagged in screening | +30 |
| Website does not match the declared business | +20 |
| Expected volume more than 10 times typical for the sector | +15 |

Two merchants:

| Merchant | Signals | Score |
|---|---|---|
| Old Mill Grocer | Older than 3 years, low-risk sector, website matches | 0 |
| Fast Spin Gaming | Young company (+15), gaming (+25), flagged director (+30) | 70 |

## Bands and policy

| Score | Band | Cautious client | Balanced client | Open client |
|---|---|---|---|---|
| 0 to 19 | Low | Approve | Approve | Approve |
| 20 to 49 | Medium | Analyst review | Approve with a reserve | Approve |
| 50 and over | High | Reject | Analyst review | Approve with a reserve and a low limit |

Fast Spin Gaming scores 70. A cautious client rejects. A balanced client sends it to an analyst. An open client approves with a reserve and a low limit.

An **extra rule** such as "reject gaming above 60" overrides any appetite: Fast Spin is rejected for all three.

## Why appetite differs

Each client of a payment company (a bank, a platform) has its own capital and risk tolerance. The same merchant may suit one and not another.

## Common mistakes

- **Taking declared information on trust.** Check it.
- **Letting a rule override a policy without a record.**

## Check yourself

1. What is Fast Spin Gaming's score in the example? *Answer: 70.*
2. What does the extra rule do? *Answer: it rejects gaming above 60 whatever the appetite.*
`,
    2: `Chargebacks arrive weeks after sales, so a merchant that looks safe on day one can balloon, change its payout account and vanish before the first dispute. Monitoring rescoring is triggered by events: a volume spike, a jump in basket size, a surge in declines, new countries, a changed payout account, or rising chargebacks.

In the lab's second panel, run the bust-out scenario twice in your head: approving once and walking away, then continuous monitoring. Note the day each first flags the merchant and how much loss the platform absorbs.

## A bust-out, in numbers (invented)

A merchant sells 50,000.00 a day for 20 days (1,000,000.00 in total), then disappears. About 30% of the sales are later charged back or refunded.

| Approach | Day flagged | Sales paid out before stopping | Loss (30% of sales) |
|---|---|---|---|
| Approve once and walk away | Never, until chargebacks arrive | 1,000,000.00 | 300,000.00 |
| Continuous monitoring flags a volume spike on day 6 | 6 | 300,000.00 | 90,000.00 |

Monitoring saves **210,000.00** in this story.

## Event triggers

| Trigger | Why it matters |
|---|---|
| Volume far above the declared figure | Possible bust-out, or a different business |
| Average ticket jumps | Possible card testing, or fraud |
| Many declines | Card testing |
| New countries | New risks |
| Payout account changed | Possible takeover or exit |
| Chargeback ratio rising | Poor goods, fraud |

## Actions

A trigger leads to a rescore and an action:

1. Hold payouts for review.
2. Raise or add a reserve.
3. Lower limits.
4. Ask the merchant for information.
5. Suspend, if the evidence is strong.

## Common mistakes

- **Waiting for chargebacks.** They arrive too late.
- **Holding payouts with no message to the merchant.**

## Check yourself

1. How much does monitoring save in the example? *Answer: 210,000.00.*
2. Name two triggers. *Answer: for example a volume spike and a changed payout account.*
`,
    3: `Every threshold trades two errors. Reject too little and bad merchants slip through; reject too much and good merchants are turned away. An analyst band in between spends time instead of customers.

In the third panel, move the reject and review lines on an invented portfolio of 60 merchants and watch precision, recall and false positives change.

![Every threshold trades two errors](/diagrams/risk-thresholds.svg "A score bar with approve, analyst review and reject zones, showing the cost of setting the lines too lenient or too strict.")

## Precision and recall

- **Precision:** of the merchants you reject, how many really were bad.
- **Recall:** of all the bad merchants, how many you rejected.

### Worked example (invented portfolio: 60 merchants, 10 of them bad)

| Reject line | Rejected | Bad among them | Precision | Recall | Good merchants lost |
|---|---|---|---|---|---|
| Lenient (reject 6) | 6 | 5 | 5/6 = 83% | 5/10 = 50% | 1 |
| Middle (reject 12) | 12 | 8 | 8/12 = 67% | 8/10 = 80% | 4 |
| Strict (reject 20) | 20 | 10 | 10/20 = 50% | 10/10 = 100% | 10 |

Moving the line from lenient to strict catches five more bad merchants but turns away nine more good ones. Which is right depends on costs: a bad merchant may cost 100,000.00, a good merchant lost may cost 3,000.00 of margin.

| Line | Bad merchants missed | Cost of misses (100,000.00 each) | Good merchants lost | Cost (3,000.00 each) | Total |
|---|---|---|---|---|---|
| Lenient | 5 | 500,000.00 | 1 | 3,000.00 | 503,000.00 |
| Middle | 2 | 200,000.00 | 4 | 12,000.00 | 212,000.00 |
| Strict | 0 | 0.00 | 10 | 30,000.00 | 30,000.00 |

With these costs, the strict line is cheapest. With cheaper bad merchants (say 5,000.00 each), the answer changes. **The threshold is a business decision based on costs**, not a mathematical one.

## The analyst band

A middle zone sends borderline cases to people. It costs analyst time but protects customers. The band should be as narrow as the team can handle.

## Common mistakes

- **Choosing a threshold by feel.**
- **Counting only the cost of misses.**

## Check yourself

1. What is the precision at the middle line? *Answer: 8 out of 12, about 67%.*
2. What decides the right threshold? *Answer: the costs of missing a bad merchant and of losing a good one.*
`,
    4: `Each decision needs reasons (top drivers, reason codes) and a record (inputs, score, decision, model version, time). Models also go stale: compare today's data with the training data using a stability index. Below 0.1 is stable, 0.1 to 0.25 means watch, above 0.25 means retrain.

Try all three drift features at each shift level in the fourth panel.

## A drift calculation (invented)

A feature (monthly volume band) had this mix in training, and now:

| Band | Training share | Now (small shift) | Now (large shift) |
|---|---|---|---|
| Low | 50% | 40% | 25% |
| Medium | 30% | 30% | 30% |
| High | 20% | 30% | 45% |

The **population stability index** sums, over the bands, (now - training) x ln(now / training).

| Shift | Index | Reading |
|---|---|---|
| Small | 0.063 | Stable, below 0.1 |
| Large | 0.376 | Retrain, above 0.25 |

(Small: (0.40-0.50) x ln(0.8) = 0.022, plus 0, plus (0.30-0.20) x ln(1.5) = 0.041. Total about 0.063.)

## What to do on a high index

1. Check the data pipeline for a fault first.
2. If real, review the model's results on recent merchants.
3. Retrain and validate, then compare with the old model.
4. Record the change and the model version.

## The audit record

| Field | Example |
|---|---|
| Merchant | M-1042 |
| Time | 2026-12-05 10:14 UTC |
| Inputs | The signals and their values |
| Score and band | 70, High |
| Top reasons | Gaming (+25), flagged director (+30) |
| Policy and decision | Balanced client: analyst review |
| Model version | 3.2 |

Months later, the record answers: why was this merchant treated this way?

## Common mistakes

- **No reasons stored.**
- **Ignoring drift until results get bad.**

## Check yourself

1. Which drift index calls for retraining? *Answer: above 0.25.*
2. Why store the model version? *Answer: to explain a past decision using the model that was in force.*
`,
  },
  append: [
    { title: "Case: the new travel merchant", md: `Apply the course to one invented merchant.

## The merchant

Sky Lantern Travel sells flight packages. It has been trading for 8 months. It declares expected sales of 200,000.00 a month. The director passes screening. The website matches. Packages are paid in full up to 6 months before travel.

## Step 1: score

| Signal | Points |
|---|---|
| Company younger than 1 year | +15 |
| Higher-risk sector (travel) | +25 |
| Director clean, website matches | 0 |
| Delivery lag of months | +10 |
| **Total** | **50** |

Band: High, on a scale where 50 and over is high.

## Step 2: policy

| Client appetite | Action |
|---|---|
| Cautious | Reject |
| Balanced | Analyst review |
| Open | Approve with a reserve and a low limit |

The balanced client's analyst asks for audited accounts and the flight supply contracts, and sets terms: a 10% rolling reserve for 180 days.

## Step 3: exposure

If the merchant fails after taking 1,200,000.00 of bookings (6 months), the platform may have to refund all of it if flights are cancelled.

| Item | Amount |
|---|---|
| Bookings for future travel | 1,200,000.00 |
| Rolling reserve held (10% of sales over 180 days) | about 120,000.00 |
| Uncovered exposure | about 1,080,000.00 |

The reserve covers only a tenth. This is why risk teams treat travel with caution, and why this merchant might be limited to a lower volume.

## Step 4: monitoring

Triggers for this merchant: sales much above 200,000.00, a payout account change, rising refunds, supplier complaints, new countries. A rescore on any of them.

## Step 5: decision record

Store the score, the signals, the analyst's reasons, the reserve and limit, the model version and the date.

## Compare with the flagship

The Acquiring operations course goes further: underwriting documents, exposure limits, monitoring programmes, reserves and exit.

## Check yourself

1. What is the uncovered exposure in the example? *Answer: about 1,080,000.00.*
2. Why is travel treated with caution? *Answer: customers pay long before the service is delivered, so a failure creates large refunds.*
` },
  ],
  quiz: [
    ["Precision is:", ["Rejected merchants that really were bad, as a share of all rejected", "Bad merchants caught, as a share of all bad merchants", "Good merchants approved", "The score"], 0, "Precision looks at the rejected group."],
    ["Reject 12 merchants, 8 of them bad, 10 bad in all. What is recall?", ["67%", "80%", "100%", "50%"], 1, "8 of the 10 bad merchants were rejected."],
    ["A drift index of 0.376 suggests:", ["Stable", "Watch", "Retrain", "Nothing"], 2, "Above 0.25 means retrain."],
    ["A merchant sells 50,000.00 a day for 20 days then vanishes, with 30% charged back. Monitoring stops payouts on day 6. What is the loss?", ["300,000.00", "90,000.00", "1,000,000.00", "0"], 1, "6 days is 300,000.00 of sales, and 30% of that is 90,000.00."],
    ["What is the right way to set a reject threshold?", ["By feel", "Using the costs of missing a bad merchant and rejecting a good one", "At the median", "At 50"], 1, "The cost of each error decides."],
  ],
};
