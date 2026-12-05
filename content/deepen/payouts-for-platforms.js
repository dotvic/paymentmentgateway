"use strict";
// Payouts for platforms, deepened. Own wording. All amounts, rates and delays are invented.
module.exports = {
  id: "payouts-for-platforms",
  minutes: 100,
  summary: "How a marketplace or platform pays its sellers: pending, available and reserved balances, commission, settlement delays, schedules, verification holds, refunds, chargebacks, negative balances and reserves, with worked numbers, four seller stories and a design checklist.",
  replace: {
    0: `A marketplace takes the buyer's money and owes most of it to a seller. It does not hand it over at once, because the buyer can still ask for a refund or a chargeback. The platform keeps a **balance** for each seller and pays that balance out on a schedule.

## Why not pay at once?

Think about what the platform knows at the moment of a sale: the card was approved, and nothing else. It does not yet know whether the money will settle, whether the goods will arrive, whether the buyer will complain, or whether the seller is who they claim to be. If it pays at once and any of these go wrong, the platform has already lost the money. Paying later gives time for problems to appear while the money is still in hand.

## The stages of a seller's money

- **Pending:** sales that have not yet cleared. The money is promised but not here.
- **Available:** money the seller may be paid. It has cleared and the delay has passed.
- **Reserved:** money held back as protection against later problems.
- **Paid out:** money sent to the seller's bank account. It is gone from the balance.

![Where a seller's money waits](/diagrams/payout-balance.svg "A sale is pending, then available after a settlement delay, then paid out on a schedule, while some funds are reserved.")

## Worked example (invented)

A seller makes one sale of 50.00 on Monday. The platform takes a 10% commission plus a fixed 0.30.

| Line | Amount |
|---|---|
| Buyer pays | 50.00 |
| Platform commission (5.00 + 0.30) | 5.30 |
| Seller's share | 44.70 |

On Monday the 44.70 is **pending**. After a two-day settlement delay it becomes **available** on Wednesday. If the seller's schedule pays out on Fridays, it is paid out on Friday. The seller waits four days for money earned on Monday. That is normal, and it is the trade the platform makes for safety.

## Who holds the money?

Often the platform holds it in a bank account set aside for sellers' funds. Rules about this differ by country. In some places a platform that holds seller money for others needs a licence, or must work with a licensed partner. This course describes the general design. Always check the rules where you operate.

## Common mistakes

- **Calling pending money "the seller's balance".** The seller cannot spend it yet.
- **Mixing up the buyer's payment and the seller's payout.** They are separate movements with separate dates.
- **Forgetting that the platform is exposed first.** It has the buyer's refund and chargeback risk until the payout is final.

## Check yourself

1. In the example, how much of the 50.00 does the seller keep? *Answer: 44.70.*
2. Which stage can be paid out? *Answer: available.*
3. Why does the platform wait? *Answer: refunds, chargebacks and fraud may still appear.*
`,
    1: `The platform's income is a **commission** on each sale, often a percentage plus a fixed fee. Money becomes available after a **settlement delay**, a few days that give time for the card networks to settle and for early problems to show up.

## Commission, in numbers (invented)

A seller has five sales in a week. The commission is 10% plus 0.30 per sale.

| Day | Sale | Commission | Seller's share |
|---|---|---|---|
| Mon | 50.00 | 5.30 | 44.70 |
| Tue | 80.00 | 8.30 | 71.70 |
| Wed | 20.00 | 2.30 | 17.70 |
| Thu | 100.00 | 10.30 | 89.70 |
| Fri | 50.00 | 5.30 | 44.70 |
| **Total** | **300.00** | **31.50** | **268.50** |

Notice the small sale: the fixed 0.30 is 1.5% of 20.00 but only 0.6% of 50.00. Fixed fees weigh most on small sales.

## The delay, in numbers

Assume a two-day settlement delay. When does each share become available?

| Sale | Available on |
|---|---|
| Mon | Wed |
| Tue | Thu |
| Wed | Fri |
| Thu | Sat (next business day: Mon) |
| Fri | Sun (next business day: Tue) |

On Friday evening, three shares are available (44.70 + 71.70 + 17.70 = **134.10**) and two are pending (89.70 + 44.70 = **134.40**). Together: 268.50.

## Choosing the delay

A shorter delay is better for the seller and helps the platform win sellers. A longer one is safer, because less money has left before a refund or dispute appears. Many platforms use a short delay for trusted sellers and a longer one for new or risky ones. The delay should be long enough that most refunds and early disputes have shown up.

## What the platform's fee covers

The platform's commission usually has to cover its own costs: card fees, fraud losses, support, and the cost of money held. If the card fee is 2.0% plus 0.10 on a 50.00 sale, that is 1.10. A commission of 5.30 leaves 4.20 for everything else. Check this arithmetic for your own business, and test small sales especially.

## Common mistakes

- **Fixed fees that eat small sales.** Test with the smallest typical order.
- **Counting weekends as business days.** The delay usually counts business days.
- **Using one delay for everyone.** Risk differs between sellers.

## Check yourself

1. What is the commission on a 100.00 sale at 10% plus 0.30? *Answer: 10.30.*
2. On Friday, how much is available in the example? *Answer: 134.10.*
3. Who prefers a shorter delay, the seller or the platform's risk team? *Answer: the seller. Risk teams prefer a longer one.*
`,
    2: `Payouts can run daily, weekly, monthly or on request. A **minimum payout** keeps tiny transfers from costing more than they are worth, and balances below it carry forward.

## Schedules

| Schedule | Good for | Watch out for |
|---|---|---|
| Daily | Sellers who need cash flow | More transfers and fees |
| Weekly | Most small sellers | A seller can wait up to a week after the delay |
| Monthly | Larger sellers with accounting cycles | Long exposure for the seller's cash |
| On request | Sellers who want control | Abuse by risky sellers draining the balance before a dispute |

## Worked example (invented)

A weekly schedule pays on Friday. The minimum payout is 20.00. On Friday a seller has 134.10 available. The payout runs and the seller receives 134.10 (less any reserve, see later). If a seller had only 12.00 available, nothing is paid and the 12.00 carries to the next Friday.

## Seller verification

Before paying a seller, the platform must know who they are. **Seller verification** (know your customer) checks identity and bank account. Until it is done, many platforms hold the money. This protects them against fraud and fake sellers but delays honest ones.

A good flow:

1. Collect only what is needed, as early as possible.
2. Let the seller sell before verification is complete, but hold the payout.
3. Tell the seller exactly what is missing and why money is waiting.
4. Release the held money promptly when checks pass.

## Bank details

Wrong bank details are a common cause of failed payouts. Good practice is to check the account holder's name against the seller's name, send a small test payment or use a confirmation service where available, and delay payouts for a few days after a bank detail change, because account takeover often starts by changing the destination account.

## Common mistakes

- **Letting sellers wait without explanation.** A held payout with no message becomes a support ticket.
- **Allowing bank detail changes without a delay.** It is a favourite fraud move.
- **Setting a minimum so high that small sellers never get paid.**

## Check yourself

1. A seller has 12.00 available and the minimum is 20.00. What happens? *Answer: nothing is paid and 12.00 carries forward.*
2. Why delay a payout after a bank detail change? *Answer: account takeover often begins by changing the destination account.*
3. What does verification check? *Answer: who the seller is and that the bank account belongs to them.*
`,
    3: `When a sale is refunded or disputed, the amount is taken back from the seller's balance, first from **available**, then **reserve**, then **pending**. If the money has already been paid out, the balance goes **negative**: the seller owes the platform. The platform may recover it from future sales, ask for repayment, or lose it.

## Refunds, in numbers (invented)

A buyer returns a 50.00 sale. The platform's terms matter:

| Policy | Seller's balance reduced by | Platform bears |
|---|---|---|
| Platform returns its commission | 44.70 | 5.30 |
| Platform keeps its commission | 50.00 | 0 |

Many platforms keep at least the fixed part. The policy must be written in the seller terms so no one is surprised.

## A negative balance, step by step (invented)

On Friday the seller was paid 134.10 and the available balance is now 0.

- Two weeks later a buyer disputes a 100.00 sale. The issuer takes 100.00 back from the platform. The platform also pays a dispute fee of 15.00.
- The seller's balance becomes **-115.00**.
- Next week the seller makes sales with shares of 60.00. The platform uses them to reduce the debt: **-55.00** remains.
- If the seller does not sell again, the platform must ask for repayment, take the amount from a reserve if there is one, or accept the loss.

## Chargebacks and the dispute rate

A **chargeback** usually carries a dispute fee, and sellers with high dispute rates are a risk to the platform, because card networks monitor the platform's total dispute and fraud levels. A few bad sellers can push the whole platform into a monitoring programme. Platforms therefore track the dispute rate **per seller** and act early: higher reserves, a longer delay, a warning, or removal.

## Who fights the dispute?

Usually the platform responds to the issuer, but the evidence (proof of delivery, messages with the buyer) sits with the seller. A good platform asks the seller for evidence quickly, with a deadline well inside the card scheme's deadline. If the seller is silent, the platform may lose the case by default.

## Common mistakes

- **Not writing the fee-return policy.** It causes arguments.
- **Letting negative balances grow unseen.** Review them daily.
- **Waiting for the seller's evidence until the last day.**

## Check yourself

1. In the example, what is the balance after the dispute and its fee? *Answer: -115.00.*
2. After 60.00 of new sales share is applied, what remains negative? *Answer: -55.00.*
3. Who carries the loss if the seller disappears? *Answer: the platform, unless a reserve or guarantee covers it.*
`,
    4: `A **rolling reserve** holds back a share of each sale for a fixed period before it is released. It builds a cushion so a later chargeback is covered without a negative balance. Platforms use higher reserves for new, risky or high-dispute sellers.

## A reserve, in numbers (invented)

A seller's available shares on Friday total 134.10. The platform holds a 10% rolling reserve for 90 days.

| Line | Amount |
|---|---|
| Available | 134.10 |
| Reserve held (10%) | 13.41 |
| Payout | 120.69 |

The 13.41 is released 90 days after each sale, if no problems appear. Over time the reserve forms a stable pool. A seller with steady weekly shares of about 134.00 would hold roughly 13 weeks of reserves: about 13 x 13.41 = 174.33.

## Why a rolling reserve and not a lump sum?

A fixed reserve protects against a loss that is already known. A rolling reserve scales with the seller's sales, so it protects more when the seller grows. A **fixed** reserve can be right for a new seller of unknown quality: a one-off amount held until trust is built.

## Other controls

- **Holds for review** when behaviour changes sharply, for example sales jumping tenfold overnight.
- **Limits on first payouts**, rising as the seller proves reliable.
- **Delay after a bank-detail change.**
- **Instant payouts** for trusted sellers, for a fee.
- **Caps** on single sales or daily totals for new sellers.

## Failed payouts

Treat failures in two groups.

- **Temporary** (a bank's system is down): retry later with the **same reference**, so a payout is never sent twice.
- **Permanent** (account closed, wrong details): do not retry. Ask for new bank details and keep the funds available.

## Common mistakes

- **Uniform reserves for all.** Honest sellers feel punished, risky ones are under-protected.
- **Retrying without a reference.** It may pay twice.
- **Releasing reserves too early.** Chargebacks can arrive months later.

## Check yourself

1. In the example, what is the payout? *Answer: 120.69.*
2. Which kind of failure should not be retried? *Answer: a permanent one, such as a closed account.*
3. Why use the same reference on a retry? *Answer: so the payout cannot be sent twice.*
`,
  },
  append: [
    { title: "Four seller stories", md: `Decide what the platform should do in each case. All amounts are invented.

## Story 1: the new seller who sells a lot, fast

A seller registers on Monday and by Wednesday has 4,000.00 in sales, ten times the usual for a new seller. They request an instant payout.

- What to do: **hold the payout for review**. A sudden jump is a classic pattern of fraud (stolen cards used to buy from an accomplice).
- Ask for verification and evidence of stock or delivery before releasing.

## Story 2: the long-standing seller with a dispute

A seller of three years with a low dispute rate gets one 80.00 chargeback. The seller's balance is 600.00.

- What to do: take 80.00 plus the fee from the balance, ask for evidence, and carry on. No change of terms is needed for one case.

## Story 3: the seller who changes bank details

A seller's account is changed on a Thursday night, and a payout of 900.00 is due Friday.

- What to do: **delay the payout** for a few days and confirm by a second channel (a message to the old contact details). If the change is genuine, the delay is a small cost. If it is account takeover, it saves 900.00.

## Story 4: the seller who leaves

A seller closes their shop owing 140.00 after refunds. They have no balance left.

- What to do: ask for repayment, then escalate according to terms. If a reserve was held, use it.
- Learn: this is exactly why platforms keep reserves for risky categories.

## Reading the stories

| Story | Control that mattered |
|---|---|
| New seller | Review hold and limits on first payouts |
| Long-standing seller | Proportionate response, no overreaction |
| Bank change | Delay after change, second-channel check |
| Seller leaves | Reserve or contract terms |

## Check yourself

1. Why hold the instant payout in Story 1? *Answer: a sudden tenfold jump from a new seller is a common fraud pattern.*
2. What helps most in Story 4? *Answer: a reserve held earlier.*
` },
    { title: "Designing payout rules", md: `Use this lesson to turn the course into a rule set. A rule set is a short document the whole team can read.

## The questions

1. **When does money become available?** Delay in business days, by seller risk level.
2. **When is it paid?** Schedule and minimum.
3. **What is held back?** Reserve type, percentage, period.
4. **What stops a payout?** Verification missing, review hold, bank change delay, negative balance.
5. **What happens when something is taken back?** Order of balances, fee policy on refunds, chargeback fee.
6. **What happens when a payout fails?** Retry rules, notice to the seller, who contacts whom.
7. **What does the seller see?** A statement with every line: sales, commission, refunds, fees, reserve, payout.

## An example rule set (invented)

| Seller level | Delay | Schedule | Reserve | First payout limit |
|---|---|---|---|---|
| New | 7 business days | Weekly | 15% for 90 days | 500.00 |
| Established | 3 business days | Weekly or daily | 5% for 60 days | None |
| Trusted | 2 business days | Daily, instant on request for a fee | None | None |

A seller moves up after, say, 90 days with a dispute rate under an internal threshold, and can move down after a spike.

## A statement the seller can trust

Show each line so a seller can add it up. For one week:

| Line | Amount |
|---|---|
| Sales | 300.00 |
| Commission | -31.50 |
| Refunds (seller share) | -44.70 |
| Reserve held | -22.38 |
| Payout | 201.42 |

Check: 300.00 - 31.50 = 268.50; minus 44.70 = 223.80; reserve 10% of 223.80 = 22.38; payout 223.80 - 22.38 = **201.42**. A statement that adds up is the best protection against support tickets.

## Test your rules with the lab

Open the payouts lab and try three cases: a normal week, a week with a large refund, and a chargeback after payout. Write down the balance after each. If you cannot explain a number, the rule is unclear.

## Check yourself

1. Why show every line on a statement? *Answer: so the seller can verify it, which reduces disputes and support work.*
2. What should move a seller up a level? *Answer: time and a good record, such as a low dispute rate.*
` },
  ],
  quiz: [
    ["A seller has five sales in a week with shares of 44.70, 71.70, 17.70, 89.70 and 44.70. What is the total share?", ["268.50", "300.00", "31.50", "134.10"], 0, "The shares add to 268.50. The 31.50 is the commission and 300.00 is the gross."],
    ["Available funds are 134.10 and a 10% reserve applies. What is the payout?", ["120.69", "134.10", "13.41", "147.51"], 0, "10% of 134.10 is 13.41 and 134.10 - 13.41 = 120.69."],
    ["A seller was paid out in full. A 100.00 chargeback and a 15.00 dispute fee follow. What is the balance?", ["-100.00", "-115.00", "-15.00", "0"], 1, "The seller owes 100.00 plus the 15.00 fee: -115.00."],
    ["A seller changes bank details late on Thursday and a large payout is due Friday. What is the best control?", ["Pay on time", "Delay and confirm by another channel", "Cancel the account", "Double the payout"], 1, "Account takeover often begins with a bank-detail change, so delay and confirm by a second channel."],
    ["A payout fails because the bank's system was down for an hour. What should the platform do?", ["Ask for new bank details", "Retry later with the same reference", "Pay twice", "Cancel the seller"], 1, "A temporary failure is retried with the same reference so the payout is not duplicated."],
  ],
};
