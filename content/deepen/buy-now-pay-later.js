"use strict";
// Buy now, pay later, deepened. Own wording. All fees, rates and amounts are invented teaching examples.
module.exports = {
  id: "buy-now-pay-later",
  minutes: 100,
  summary: "How instalment plans work: pay in four and monthly plans, who pays the provider, interest and amortisation, late fees, returns, affordability and stacking, with worked plans, a return calculation and a risk lesson.",
  replace: {
    0: `Buy now, pay later (BNPL) splits a purchase into instalments. The buyer receives the goods now, the merchant is paid up front, and the **provider** carries the risk of the buyer not finishing the payments.

There are two common shapes. **Pay in four** takes a quarter at checkout and the rest in three instalments about two weeks apart, usually with no interest. **Monthly plans** spread a larger purchase over three to twelve months and normally charge interest.

## The parties

| Party | Role |
|---|---|
| Buyer | Chooses the plan and repays |
| Merchant | Sells the goods and is paid by the provider |
| Provider | Pays the merchant, collects from the buyer, carries the risk |
| Funding source | The bank or investors who supply the provider's money |
| Regulator | Sets rules on disclosure, fees, affordability and reporting |

## Comparing with a card (invented 120.00 purchase)

| | Credit card | Pay in four |
|---|---|---|
| Who lends | The card issuer | The BNPL provider |
| Buyer's cost | Interest if balance carried | None if all paid on time |
| Merchant's cost | Card fee, say 1.5% to 3% | Provider fee, often higher, say 4% plus 0.30 |
| When the merchant is paid | Days after the sale | At once, or next day |
| Who carries the repayment risk | The issuer | The provider |
| Dispute right | Chargeback | Provider's own process, and rules where they apply |

## Why merchants accept the higher fee

- Some buyers buy more or buy at all when they can split the cost.
- The merchant is paid in full (less fee) with no repayment risk.
- The provider's brand may bring traffic.

## Where the plan sits in the checkout

1. The buyer chooses BNPL.
2. The provider runs a quick check.
3. The buyer sees the plan: amounts and dates.
4. The buyer accepts, pays the first instalment, and the order is placed.
5. The provider pays the merchant.

## Common mistakes

- **Treating pay in four as free.** The cost moves to the merchant, and late fees hit the buyer.
- **Thinking one provider sees the buyer's whole picture.**
- **Not telling the buyer the dates and amounts.**

## Check yourself

1. Who carries the risk if the buyer does not repay? *Answer: the provider.*
2. Why do merchants accept a higher fee? *Answer: they may sell more, are paid up front and carry no repayment risk.*
`,
    1: `On pay in four, the buyer pays no interest. The provider earns a **merchant discount fee**, a percentage of the order that the merchant pays, which is why merchants offer it: it can lift conversion and basket size. The merchant receives the order value less the fee, immediately.

On monthly plans the provider earns from interest as well, calculated on the balance. Interest on an instalment loan is easy to compute: each payment is the same, and early payments are mostly interest.

![Who pays whom in pay in four](/diagrams/bnpl-flow.svg "The provider pays the merchant the order less a fee at once, and the shopper repays the provider in four instalments without interest. Numbers are invented.")

## Pay in four, in numbers (invented)

An order of 120.00. Fee 4.00% plus 0.30.

| Item | Amount |
|---|---|
| Order | 120.00 |
| Fee (4.80 + 0.30) | 5.10 |
| Merchant receives | 114.90 |
| Buyer pays | 4 x 30.00 = 120.00 |

The provider's cash: it pays out 114.90 now and receives 30.00 now and 90.00 later. Its margin is 5.10 if everyone pays and nothing else costs. After funding costs, losses and operations, the margin is lower, and if more than a few buyers fail to pay, it is negative.

## A monthly plan (invented)

600.00 over 6 months at 12% a year (1% a month).

The payment is about 103.53. Schedule:

| Month | Interest | Principal | Payment | Balance after |
|---|---|---|---|---|
| 1 | 6.00 | 97.53 | 103.53 | 502.47 |
| 2 | 5.02 | 98.51 | 103.53 | 403.96 |
| 3 | 4.04 | 99.49 | 103.53 | 304.47 |
| 4 | 3.04 | 100.49 | 103.53 | 203.98 |
| 5 | 2.04 | 101.49 | 103.53 | 102.49 |
| 6 | 1.02 | 102.49 | 103.51 | 0.00 |

Total interest: **21.16**. Total paid: 621.16. Early payments are mostly interest, later ones mostly principal. The last payment is 2 cents lower because of rounding.

## Cost comparison for the buyer (same 600.00)

| Option | Buyer pays in total |
|---|---|
| 6-month plan at 12% | 621.16 |
| Credit card at 24%, paying 103.53 a month | More, because the rate is higher and the term is longer |
| Pay in full | 600.00 |

The comparison depends on the rates. The buyer should be shown the **total cost**, not just the instalment.

## What the merchant pays on a monthly plan

Often a smaller fee, or sometimes a subsidy, because the provider also earns interest. Terms differ widely.

## Common mistakes

- **Showing only the instalment amount.**
- **Rounding each payment differently and ending with a leftover cent.**
- **Calling interest "a fee" to hide it.** Rules often forbid that.

## Check yourself

1. What does the merchant receive in the pay-in-four example? *Answer: 114.90.*
2. What is the total interest on the 6-month plan? *Answer: 21.16.*
3. Why are early payments mostly interest? *Answer: interest is charged on the balance, which is largest at the start.*
`,
    2: `If an instalment is missed, the provider usually charges a **late fee**, often capped by law or policy at a share of the order. It may pause further plans for that customer and may report the miss. Because the provider carries the risk until the last instalment, a missed payment is a cost to it and a loss on the customer's record.

## A missed payment, step by step (invented)

A 120.00 pay-in-four plan. Late fee 5.00, capped at 25% of the instalment (7.50 here, so 5.00 is within it).

| Day | Event | Buyer still owes |
|---|---|---|
| 0 | First instalment of 30.00 paid | 90.00 |
| 14 | Second instalment fails (no funds). Late fee 5.00 added | 95.00 |
| 15 | Retry fails | 95.00 |
| 17 | Reminder message, new retry date set | 95.00 |
| 21 | Buyer pays 35.00 (the instalment plus the fee) | 60.00 |
| 28 | Third instalment of 30.00 paid on time | 30.00 |
| 42 | Final instalment of 30.00 paid | 0.00 |

The buyer ends up paying 125.00 in total: the 120.00 order plus the 5.00 late fee. The provider's reminders and the retry on another day recovered the plan.

## What the provider does

- **Retries** the payment, often on a different day, since pay days vary.
- **Messages** the buyer clearly, before and after.
- **Pauses** new plans until the buyer catches up.
- **Escalates** only after reasonable attempts, with rules on collections contact.
- **Reports** to credit bureaus where the rules and the product say so.

## Fees and fairness

| Control | Why |
|---|---|
| Cap on late fees | Prevents spiralling costs. Often a share of the order or a fixed amount |
| One fee per missed instalment | No repeated fees for the same miss |
| Clear terms at checkout | The buyer knows before agreeing |
| Hardship options | Reduce harm and recover more |

## The provider's loss

If the buyer never pays, the provider loses what it has not collected.

| Plan | Paid so far | Loss to the provider (before collections) |
|---|---|---|
| 120.00, buyer missed the 2nd instalment and never pays | 30.00 | 90.00 less the fee margin it earned (5.10), so about 84.90 |

Providers measure **loss rates** as a share of volume. If the loss rate exceeds the fee margin, the business loses money.

## Common mistakes

- **Retrying on the same day every time.**
- **Charging a fee for a bank error.**
- **Not telling the buyer what happens to their other plans.**

## Check yourself

1. What does the provider do after a failed instalment? *Answer: retries on another day and messages the buyer.*
2. What is the provider's loss in the last example? *Answer: about 84.90 after the fee margin.*
`,
    3: `A return reduces what is still owed first. If the customer has already paid more than the new total, the excess goes back to their card. Unpaid instalments shrink in proportion. A full return cancels the rest and refunds everything paid.

Merchants and providers must agree who handles the money and when, because the merchant was paid up front.

## Worked returns (invented)

A 120.00 pay-in-four plan. The buyer has paid two instalments (60.00). Two instalments of 30.00 remain.

| Return | New order total | Already paid | Result |
|---|---|---|---|
| Full return, 120.00 | 0.00 | 60.00 | Refund 60.00, cancel the rest |
| Partial return, 80.00 | 40.00 | 60.00 | Refund 20.00. Nothing more to pay |
| Partial return, 50.00 | 70.00 | 60.00 | Remaining 10.00, so the last two instalments become 5.00 each |
| Partial return, 20.00 | 100.00 | 60.00 | Remaining 40.00, so the last two become 20.00 each |

Check the third row: 70.00 - 60.00 = 10.00 left, split into two. Fourth: 100.00 - 60.00 = 40.00, split into two of 20.00.

## The merchant's side

The merchant was paid 114.90. A full return means it must give the money back.

| Item | Amount |
|---|---|
| Paid to the merchant earlier | 114.90 |
| Returned by the merchant to the provider | 114.90, or the order less the fee, depending on terms |
| Fee | Often not returned. Agreements differ |

A **partial return** means the merchant returns the matching share. The terms say whether the fee is refunded in proportion.

## Timing

A return is not instant. The merchant receives the goods, checks them, and then sends the return to the provider. In between, the buyer's next instalment may fall due. Providers usually **pause** the next instalment when a return is registered.

## Disputes

If the goods never arrive or are faulty, the buyer may dispute. The provider's process, and the rules that apply to credit, decide the buyer's rights. The merchant should provide proof of delivery. See the disputes courses for the ideas.

## Common mistakes

- **Cancelling the plan on a return without checking what was paid.**
- **Refunding more than was paid.**
- **Not telling the buyer the new schedule.**

## Check yourself

1. In the third row, what is the new instalment? *Answer: 5.00 each.*
2. A 80.00 return when 60.00 is paid on a 120.00 order: what does the buyer receive? *Answer: a refund of 20.00.*
`,
    4: `A provider checks whether the customer can afford a plan, using income, existing commitments and credit data. **Stacking** is the risk when a customer takes several plans at once, perhaps with several providers, so that no single provider sees the whole picture.

Simple controls: limit the number of open plans, test the ratio of payments to income, offer a smaller plan, and decline when the picture is clearly too stretched.

## An affordability test (invented)

| Item | Amount a month |
|---|---|
| Income after tax | 2,000.00 |
| Rent and bills | 1,100.00 |
| Existing loan and plan payments | 250.00 |
| Left to spend | 650.00 |
| New plan: 120.00 over 6 weeks, about 80.00 a month | 80.00 |

Payments to income: (250.00 + 80.00) / 2,000.00 = 16.5%. A rule might allow up to 30%.

Another buyer:

| Item | Amount a month |
|---|---|
| Income after tax | 1,200.00 |
| Existing payments | 420.00 |
| New plan | 80.00 |

(420.00 + 80.00) / 1,200.00 = 41.7%. Above the limit: offer a smaller plan or decline.

## Stacking

A buyer takes five plans in a week at five providers, each for 120.00. No one sees the others.

| Provider | Plans seen | Looks like |
|---|---|---|
| A | 1 | A normal buyer |
| B | 1 | A normal buyer |
| ... | | |
| Total | 5 plans, 600.00 | Very stretched |

Credit data sharing where available helps. Otherwise providers look for signs: many new accounts in a short time, new device or email, a high share of plans from the same buyer.

## Controls

| Control | Effect |
|---|---|
| Limit on open plans | Caps exposure |
| Payments-to-income ratio | Stops over-stretching |
| Starting small | A new buyer begins with lower limits, which grow with good behaviour |
| Data sharing | Reveals other plans |
| Declines with a clear reason | Fair, and helps the buyer |

## Fairness

Affordability rules protect buyers from harm, and rules in many places require reasonable checks. A model that declines a group unfairly is a risk. Keep records of decisions and test for bias.

## Common mistakes

- **Using income alone.** Commitments matter.
- **Letting limits rise too quickly.**
- **No explanation for a decline.**

## Check yourself

1. What is the ratio for the second buyer? *Answer: about 41.7%.*
2. What is stacking? *Answer: taking many plans at once, so no provider sees the full picture.*
`,
  },
  append: [
    { title: "Provider economics", md: `Look at a BNPL business from the provider's side. All numbers are invented.

## One month of a small provider

| Item | Amount |
|---|---|
| Orders financed | 1,000,000.00 |
| Merchant fees (4.5% on average) | 45,000.00 |
| Interest from monthly plans | 5,000.00 |
| **Revenue** | **50,000.00** |

| Cost | Amount |
|---|---|
| Cost of funds (4% a year on money out for about 2 months on average: 1,000,000 x 0.04 x 2/12) | 6,667 |
| Credit losses (2.0% of orders) | 20,000.00 |
| Processing and card costs (collecting instalments) | 8,000.00 |
| Operations, support and fraud | 8,000.00 |
| **Costs** | **42,667.00** |

**Margin: 7,333.00**, 0.7% of orders. A change of 1 point in the loss rate (10,000.00) wipes it out. That is why providers work so hard on affordability and collections.

## Sensitivity

| Loss rate | Margin on orders |
|---|---|
| 1.0% | 1.7% |
| 2.0% | 0.7% |
| 3.0% | -0.3% |

(Each extra point of losses costs 1.0% of orders, since revenue and other costs stay the same.)

## Levers

| Lever | Effect |
|---|---|
| Raise merchant fees | More revenue, but merchants may leave |
| Tighten approvals | Lower losses, fewer sales |
| Improve collections | Lower net losses |
| Cut funding costs | Better margin |
| Shorter plans | Less money tied up, lower risk |

## Regulation

BNPL is regulated differently in different places, and the rules have been changing. Typical themes: clear information, affordability checks, fee caps, and credit reporting. Check the current rules where you operate.

## Check yourself

1. In the example, what is the margin as a share of orders? *Answer: about 0.7%.*
2. What loss rate makes the margin negative? *Answer: above about 2.7%, so 3% in the table.*
` },
    { title: "Designing a BNPL product: a checklist", md: `Use this to review a BNPL product or integration.

## Product

1. **Plans.** Pay in four, monthly, or both? Amount ranges and terms?
2. **Fees to buyers.** Interest, late fees, caps.
3. **Fees to merchants.** Percentage, fixed part, differences by plan.
4. **Disclosure.** Are amounts, dates and total costs shown before acceptance?

## Risk

5. **Affordability.** Which data and which ratio?
6. **Stacking.** Limits on open plans and use of shared data.
7. **Fraud.** Identity checks, device signals, first-order limits.
8. **Collections.** Reminders, retries, hardship, escalation.
9. **Losses.** Target loss rate, monitoring, and trigger levels.

## Operations

10. **Returns.** Who tells whom, and how are schedules changed?
11. **Disputes.** Process, deadlines, evidence from merchants.
12. **Settlement.** When is the merchant paid, and how are fees and returns netted?
13. **Reporting.** To buyers, merchants and regulators.

## Practice in the lab

1. Build a pay in 4 plan.
2. Build a monthly plan with interest.
3. Miss an instalment and see the late fee.
4. See the effect of a return.
5. Get an affordability decline.
6. Pass the scenario quiz.

## Worked review (invented)

A new provider shows only the instalment amount at checkout, has no cap on late fees and counts a return as a new order. Findings:

| Finding | Problem | Fix |
|---|---|---|
| Only the instalment shown | Buyers cannot see the total cost | Show total, interest and dates |
| No cap on late fees | Harm and rule risk | Add a cap and one fee per miss |
| Return as a new order | Wrong schedule and refunds | Reduce the amount owed first, then refund any excess |

## Check yourself

1. Which finding is most likely to break rules? *Answer: the missing disclosure and the uncapped fees.*
2. How should a return be handled? *Answer: reduce what is still owed first, then refund any excess.*
` },
  ],
  quiz: [
    ["Pay in four on 120.00 with a fee of 4.00% plus 0.30. What does the merchant receive?", ["114.90", "115.20", "119.70", "120.00"], 0, "4.00% of 120.00 is 4.80, plus 0.30 is 5.10, so 114.90."],
    ["A 120.00 plan has had 60.00 paid. The buyer returns goods worth 80.00. What happens?", ["Refund 20.00, nothing more to pay", "Refund 60.00", "Pay 40.00 more", "Nothing"], 0, "The new total is 40.00, so 20.00 of what was paid is refunded."],
    ["A 120.00 plan has had 60.00 paid. The buyer returns goods worth 50.00. What is each of the two remaining instalments?", ["5.00", "10.00", "15.00", "30.00"], 0, "The new total is 70.00, 10.00 remains, split into two."],
    ["A buyer's payments to income would be 41.7% against a limit of 30%. What fits?", ["Approve", "Offer a smaller plan or decline", "Raise the limit", "Ignore"], 1, "The ratio is above the limit."],
    ["On a 6-month 600.00 plan at 12% a year, the total interest is about:", ["21.16", "72.00", "6.00", "0"], 0, "The sum of monthly interest is 21.16."],
  ],
};
