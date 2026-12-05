"use strict";
// Capstone, deepened. Own wording. All amounts, rates and fees are invented for teaching.
module.exports = {
  id: "payments-capstone",
  minutes: 120,
  replace: {
    0: `A buyer spends **120.00** at an online shop. In the next few minutes at least five parties act: the merchant's checkout, a 3-D Secure server, the **issuer** that holds the buyer's account, the **acquirer** that serves the merchant, and the platform that pays the merchant out later. Weeks later the same purchase may appear on a statement with interest, be returned, or be disputed.

This capstone follows that one purchase through the labs in order. Each lesson says which lab to use, what to look for and what to write down. The tasks check that you did the work, not just read it.

![One purchase, end to end](/diagrams/capstone-purchase.svg "A 120.00 purchase passes checkout, 3-D Secure, the issuer, the acquirer and the platform within minutes, and weeks later may become a statement line, a refund or a dispute.")

## The cast

| Party | What it does for this purchase |
|---|---|
| Buyer | Chooses the goods, enters card details, may be asked to prove who they are |
| Merchant | Shows the price, sends the payment request, ships the goods |
| Acquirer | Serves the merchant, passes the request on, receives the money, pays the merchant |
| Card scheme | Carries messages and sets the rules between acquirer and issuer |
| Issuer | Holds the buyer's account, decides to approve or decline, bills the buyer |
| Platform | Pays out to the merchant on a schedule (see the payouts lab) |

## The timeline (invented timings)

- **Second 0:** the buyer clicks Pay.
- **Seconds 1-5:** authentication, if needed, and the issuer's yes or no.
- **Same day:** the merchant captures the sale and the amount enters a batch.
- **Day 1-2:** clearing and settlement move the money between banks.
- **Day 3-7:** the platform pays the merchant, less fees.
- **Day 30 onwards:** the buyer's statement shows 120.00, interest may follow, a refund or dispute may arrive.

## Four numbers to track all the way through

Keep a notebook with four lines and update them after each lesson:

1. What the buyer can still spend.
2. What the issuer is holding.
3. What the merchant is owed.
4. What the merchant has been paid.

## Common mistakes

- **Treating "approved" as "paid".** Approval is a promise. Payment comes days later.
- **Thinking one party does everything.** At least five do, each with its own rules and records.
- **Skipping the notebook.** The tasks are easier if you write the numbers down.

## Check yourself

1. Which party decides to approve or decline? *Answer: the issuer.*
2. Is the merchant paid when the buyer clicks Pay? *Answer: no. It is paid days later through settlement and payout.*
`,
    1: `Before money moves, the issuer decides whether the buyer must prove who they are. Open the **3DS Assurance** lab and look at three things: a **frictionless** flow (the issuer is satisfied from data alone), a **challenge** flow (the buyer must act, for example by approving in a banking app), and what happens when a challenge **times out**.

## The decision, in plain terms

The shop sends data about the buyer and the device. The issuer weighs it. Three outcomes are common:

- **Frictionless approval:** the data looks normal, so the buyer is not asked anything.
- **Challenge:** something looks unusual or the amount is high, so the buyer must confirm.
- **Decline:** the risk looks too high, even before a challenge.

## Worked example (invented)

An issuer sees 1,000 online payments in an hour.

| Group | Count | Outcome | Fraud found later |
|---|---|---|---|
| Familiar device, small amount | 700 | Frictionless | 1 |
| Unusual device or location | 250 | Challenge | 12 |
| Very high risk | 50 | Decline | 20 (prevented) |

Of the 250 challenged, suppose 40 buyers give up and leave. The shop lost 40 orders, but stopped real fraud. If the issuer challenged everyone, it would lose far more orders. If it challenged no one, the 12 frauds in the middle group would go through.

## The trade-off

Every challenge adds friction and lost orders. Every silent approval adds fraud risk. The best systems use **better data** to move more payments into the frictionless group *safely*: a stable device, a known address, a consistent history. The merchant's job is to send complete and accurate data, because poor data pushes honest buyers into challenges.

## The decision desk

Open the issuer's decision desk in the lab and review the cases. Write down, for each, the signal that decided your answer. Watch for the trap: approving something just because the amount is small.

## Common mistakes

- **Challenging everything "to be safe".** It costs sales.
- **Approving everything to avoid friction.** It costs fraud losses and chargebacks.
- **Ignoring time-outs.** A timed-out challenge is usually a failed payment, not a pending one.

## Check yourself

1. Which flow needs no action from the buyer? *Answer: frictionless.*
2. What does better data usually do? *Answer: it moves more honest payments into the frictionless group, so fewer buyers are challenged.*
3. A challenge times out. Was the buyer authenticated? *Answer: no.*
`,
    2: `The same purchase can be a one-step **sale**, an **authorisation** followed by a **capture**, or a hotel-style **hold** with a later **completion**. Open the **Transaction types** lab and run a sequence. Note which steps change the buyer's available funds, which change the ledger, and when a void stops being possible and a refund takes over.

## One rule

Before settlement you can **cancel** (a void). After settlement you give money **back** (a refund). A **dispute** is a third path, started by the buyer's bank.

## Worked example (invented)

The shop authorises 120.00 on Monday. Compare three endings:

| Ending | What happens | Cost to the shop |
|---|---|---|
| Void on Monday | Hold released, nothing settles | None |
| Capture, then refund on Thursday | Money moved, then goes back | Fee usually not returned |
| Buyer disputes on day 20 | Issuer takes 120.00 back | Amount plus a dispute fee, plus time |

The first is cheapest, the third most expensive. That is why shops and platforms try to resolve problems early, before settlement and before a dispute.

## Tracking the four numbers

Run an authorisation then a capture in the lab, and fill in your notebook:

| Step | Buyer can spend | Held | Owed to merchant |
|---|---|---|---|
| Start | 500.00 | 0 | 0 |
| Authorise 120.00 | 380.00 | 120.00 | 0 |
| Capture | 380.00 | 0 | 120.00 |

After a void instead of a capture, the first line returns to 500.00.

## Common mistakes

- **Refunding when a void would do.**
- **Capturing before shipping.** Some rules limit this.
- **Forgetting that an authorisation expires.**

## Check yourself

1. Which action is possible before settlement only? *Answer: void.*
2. Who starts a dispute? *Answer: the buyer, through the issuer.*
`,
    3: `If the buyer paid on a **credit card**, the 120.00 now lives on a statement. Open the **Card account lifecycle** lab. A retail purchase usually has a **grace period** when the previous balance was paid in full; a cash advance usually does not. Run a simulation where the buyer pays only the minimum and see how interest builds, then change the payment order and see the effect.

## How a statement works (invented numbers)

A statement closes on the 1st. The buyer's bill shows 120.00 for this purchase and a minimum payment of 25.00. The due date is 21 days later.

- **Pays in full:** no interest on the purchase, because of the grace period.
- **Pays only the minimum, 25.00:** interest starts. Assume a monthly rate of 1.5%, invented. The remaining 95.00 attracts roughly 1.43 interest the next month.

## A multi-month example (invented)

Suppose the buyer has only this one balance and pays only the minimum each month, assuming a minimum of 25.00 for the first month, then 25.00 or the balance, whichever is lower:

| Month | Start | Interest 1.5% | Payment | End |
|---|---|---|---|---|
| 1 | 120.00 | 0 | 25.00 | 95.00 |
| 2 | 95.00 | 1.43 | 25.00 | 71.43 |
| 3 | 71.43 | 1.07 | 25.00 | 47.50 |
| 4 | 47.50 | 0.71 | 25.00 | 23.21 |
| 5 | 23.21 | 0.35 | 23.56 | 0 |

Total interest is about 3.56. Small here, but large balances behave differently, and cash advances begin charging interest on day one.

## Payment order

If the buyer has several balances at different rates, the way payments are applied matters. Rules in many places require payments above the minimum to go to the highest-rate balance first. In the lab, change the order and see the difference.

## The issuer's side

The merchant has already been paid (or soon will be). The buyer's account carries the cost over time. That is how the issuer earns: interest, fees, and a share of the merchant's fee called interchange.

## Common mistakes

- **Assuming interest applies to every purchase.** A grace period may remove it.
- **Treating the minimum payment as the amount to pay.**
- **Ignoring that cash advances start interest on day one.**

## Check yourself

1. In the example, why is there no interest in month 1? *Answer: it is the first statement and the balance was not carried yet.*
2. What starts interest on day one? *Answer: a cash advance, usually.*
`,
    4: `The merchant is not paid at the moment of purchase. The platform pays out on a **schedule**, after a **delay**, minus **fees**, and may hold a **reserve** against chargebacks. Open the **Payouts** lab and run a weekly schedule with a delay, then a scenario where a chargeback arrives after the money has gone and the balance goes negative.

## How a payout is built (invented)

The merchant sells 1,000.00 in a week through the platform.

| Line | Amount |
|---|---|
| Sales | 1,000.00 |
| Fees (2% plus a fixed part, invented) | -25.00 |
| Refunds | -60.00 |
| Reserve held (5% of sales) | -50.00 |
| **Payout** | **865.00** |

The reserve is not lost. It is released later if no problems arrive.

## The delay

Suppose the schedule is weekly with a two-day delay. A sale on Monday is paid the following Wednesday or later, not on Monday. A new merchant may have a longer delay at first, because the platform does not yet know its risk.

## The negative balance

A chargeback of 120.00 arrives after the payout. The platform has already paid out the money. The merchant's balance goes to **-120.00**. The platform may recover it from the next payout, from the reserve, or from the merchant's bank account if the agreement allows it. If the merchant has stopped trading, the platform bears the loss.

## Why controls exist

A payout is a **forecast** of what the merchant will receive, not a certainty. Risk controls such as reserves, delays and verification holds exist because the **platform**, not the merchant, is exposed first. The platform has already paid the shop and still owes the card scheme and the issuer if something goes wrong.

## Common mistakes

- **Planning cash flow around the sale date.** Plan around payout dates.
- **Ignoring the reserve.** It is part of the merchant's money, just not yet available.
- **Ignoring negative balances.** They affect the next payouts.

## Check yourself

1. In the example, why is the payout lower than sales less fees? *Answer: refunds and the reserve are also deducted.*
2. Who is exposed first if a chargeback arrives after payout? *Answer: the platform, until it recovers the money.*
`,
    5: `Finally, imagine the buyer chose **buy now, pay later** (BNPL) instead of a card payment. Open the **Buy now, pay later** lab and build a **pay in four** plan for the same 120.00. The merchant receives the order less a fee up front; the provider takes the risk of the instalments. Try a missed payment and a return, then run an affordability check.

## The plan (invented numbers)

Pay in four splits 120.00 into four payments of 30.00: one now, then every two weeks.

| Payment | When | Amount |
|---|---|---|
| 1 | At checkout | 30.00 |
| 2 | Day 14 | 30.00 |
| 3 | Day 28 | 30.00 |
| 4 | Day 42 | 30.00 |

The provider pays the merchant 120.00 less a fee. Assume the fee is 4.00% plus 0.30, so 5.10, and the merchant receives 114.90. The buyer pays no interest if all four payments are made on time.

## Where the risk sits

If the buyer misses payment 3, the provider carries the loss on the unpaid amount (and may charge a late fee, subject to local rules). The merchant has already been paid. This is the reverse of a card payment, where the issuer lends and the merchant carries chargeback risk.

## Returns

If the buyer returns the goods after two payments, the merchant refunds. The provider refunds the buyer what was paid and cancels the rest. The merchant normally does not get the fee back, though terms differ.

## Affordability checks

Before approving, the provider checks whether the buyer can pay. The more the provider knows, the more it can approve safely. A weak check approves too many people who cannot pay.

## Compare with Step 3

| | Credit card | Pay in four |
|---|---|---|
| Who bears the cost | The buyer, as interest | The merchant, as a fee |
| Who carries credit risk | The issuer | The provider |
| Who is paid first | The merchant, through the acquirer | The merchant, by the provider |
| Typical buyer experience | Statement, minimum payment | Four small payments |

## Common mistakes

- **Saying BNPL is "free".** The cost moves to the merchant.
- **Forgetting the late fee and regulation.** Rules differ by place.
- **Ignoring returns.** They need a plan between merchant and provider.

## Check yourself

1. In the example, what does the merchant receive? *Answer: 114.90.*
2. Who loses if the buyer misses payment 3? *Answer: the provider.*
`,
  },
  append: [
    { title: "Reading the whole journey", md: `Now put the five steps together. Using your notebook, answer the questions below. All figures are invented.

## The full ledger of one purchase

| Step | Buyer can spend | Held | Owed to merchant | Paid to merchant |
|---|---|---|---|---|
| Start | 500.00 | 0 | 0 | 0 |
| Authorise 120.00 | 380.00 | 120.00 | 0 | 0 |
| Capture | 380.00 | 0 | 120.00 | 0 |
| Payout (fee 2.50) | 380.00 | 0 | 0 | 117.50 |
| Refund 40.00 | 420.00 | 0 | -40.00 | 117.50 |
| Next payout deducts | 420.00 | 0 | 0 | 77.50 |

## Seven questions

1. At which step does the buyer's bank balance change if it is a debit card? *At capture and settlement. The hold only reduces the available balance.*
2. When can the shop no longer void? *After the sale settles.*
3. Why might the payout be late? *A delay, a reserve or a verification hold.*
4. Who pays for a dispute raised after payout? *The merchant, through the platform. The platform is exposed first.*
5. Which step could be skipped by the buyer entirely? *Authentication, if the issuer approves silently.*
6. What happens with BNPL? *The provider pays the merchant, and the buyer pays the provider.*
7. If the shop's data is poor, which step suffers? *Authentication. More buyers are challenged.*

## Take it further

- Change the amount and re-run the labs.
- Add a failure: a declined authorisation, a timed-out challenge, a chargeback.
- Compare card and BNPL for a 600.00 purchase.

## Where to go next

The flagship courses go deeper: card payments, bank payments, acquiring, disputes, and settlement. Choose the one nearest to your work.
` },
  ],
  quiz: [
    ["The buyer's challenge times out. What is the most likely result?", ["The payment is approved", "The payment fails", "The payment is refunded", "The payment settles"], 1, "A timed-out challenge means the buyer was not authenticated, so the payment normally fails."],
    ["In the example, a payout line shows sales 1,000.00, fees 25.00, refunds 60.00 and reserve 50.00. What is the payout?", ["865.00", "915.00", "940.00", "975.00"], 0, "1,000.00 - 25.00 - 60.00 - 50.00 = 865.00."],
    ["Pay in four on 120.00 with a fee of 4.00% plus 0.30. What does the merchant receive?", ["120.00", "114.90", "115.20", "119.70"], 1, "4.00% of 120.00 is 4.80, plus 0.30 is 5.10, so 114.90."],
    ["A refund after payout makes the merchant's owed amount:", ["Positive", "Zero", "Negative", "Unchanged"], 2, "The merchant owes the money back, which shows as a negative amount that the platform recovers from the next payout."],
    ["Which party carries credit risk on a credit card purchase?", ["The merchant", "The issuer", "The acquirer", "The card scheme"], 1, "The issuer lends the money and carries the risk that the buyer does not repay."],
  ],
};
