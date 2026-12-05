"use strict";
// Card account lifecycle, deepened. Own wording. All rates, fees and amounts are invented teaching examples.
module.exports = {
  id: "card-account-lifecycle",
  minutes: 110,
  summary: "What happens after a card is issued: credit limits, billing cycles, interest and grace, statements and minimum payments, fees, delinquency, payment order and open-to-buy, with worked months of interest, a payment-order comparison and a design checklist.",
  replace: {
    0: `So far we have looked at a payment from the merchant's side. The issuer's side starts once the card exists. The issuer lends the cardholder money, tracks every purchase, bills it once a month, collects payments, and decides what to do when payments stop.

The issuer's system holds an **account** with a **credit limit**, a rate of interest and a set of rules. A **billing cycle** is the repeating period, usually about a month, that ends with a **statement** that lists what the cardholder owes. The **payment due date** is the deadline to pay at least the **minimum payment**. Everything that follows is built from these few ideas.

## The account at a glance

| Item | Meaning | Example (invented) |
|---|---|---|
| Credit limit | The most the cardholder may owe | 1,000.00 |
| Annual rate (APR) | Yearly price of borrowing | 24% |
| Cycle | Repeating billing period | 1st to end of month |
| Statement date | When the bill is produced | Last day of the month |
| Due date | Deadline for the minimum | 21 days after the statement |
| Minimum payment | Smallest payment that keeps the account current | Calculated each cycle |

## A month in the life (invented)

| Day | Event | Balance |
|---|---|---|
| 1 | Cycle starts, previous balance 0.00 | 0.00 |
| 5 | Purchase, groceries 80.00 | 80.00 |
| 12 | Purchase, shoes 120.00 | 200.00 |
| 20 | Purchase, fuel 60.00 | 260.00 |
| 30 | Statement produced | 260.00 |
| 51 | Due date: customer pays 260.00 | 0.00 |

Because the customer paid in full by the due date, there is **no interest**. The next lesson shows what changes if they do not.

## Who does what

- **Authorisation:** decides each purchase, using the open-to-buy (lesson 5).
- **Posting:** moves approved purchases onto the account when the clearing file arrives.
- **Billing:** adds interest and fees and produces the statement.
- **Collections:** deals with accounts that stop paying.
- **Customer service:** answers questions and handles disputes.

## Common mistakes

- **Mixing up the statement date and the due date.**
- **Thinking the limit is a target.** It is a ceiling.
- **Believing purchases appear instantly on the account.** Posting takes days.

## Check yourself

1. What is a billing cycle? *Answer: the repeating period, usually about a month, that ends with a statement.*
2. In the example, why is there no interest? *Answer: the whole statement was paid by the due date.*
`,
    1: `Interest is the price of borrowed money. The usual daily method takes the balance, multiplies it by the annual rate and divides by the days in the year used by the product. Add that up each day of the cycle and bill it on the statement.

A **grace period** protects retail purchases. If the cardholder paid the previous statement in full by the due date, new purchases carry no interest. If they paid only part, they lose grace and interest runs on the whole balance. **Cash advances** are different: interest starts the day the cash is taken, with no grace, and a fee is added. A monthly method that always counts 30 days gives a slightly different answer from a daily one in a 31-day month, so the method is part of the product terms.

## Daily interest in numbers (invented)

Balance 1,000.00 for 30 days at 24% a year, with a 365-day year.

Daily rate = 24% / 365 = 0.06575%. Interest = 1,000.00 x 0.24 x 30 / 365 = **19.73**.

Compare a simple monthly method that charges one twelfth of the annual rate each month: 1,000.00 x 0.24 / 12 = **20.00**.

| Method | Interest for the month |
|---|---|
| Daily, 365-day year, 30 days | 19.73 |
| Monthly, rate divided by 12 | 20.00 |

The difference is small, but across millions of accounts it matters, and the terms must say which is used.

## What if the balance changes during the cycle?

Daily interest follows the balance each day. Suppose a customer has 1,000.00 for 10 days, then pays 600.00, leaving 400.00 for the next 20 days.

| Days | Balance | Interest (24%, 365) |
|---|---|---|
| 10 | 1,000.00 | 6.58 |
| 20 | 400.00 | 5.26 |
| Total | | **11.84** |

(1,000.00 x 0.24 x 10 / 365 = 6.575, and 400.00 x 0.24 x 20 / 365 = 5.260.)

## Losing grace

| Customer behaviour | Interest on new purchases |
|---|---|
| Paid last statement in full by the due date | None (grace) |
| Paid only the minimum | From the purchase date, on the whole balance |

A customer who pays 42.00 of a 1,428.00 statement loses grace. A fresh 100.00 purchase now starts to cost interest the day it is made.

## Cash advances (invented)

A customer takes 500.00 in cash. The fee is 3%, so 15.00. The cash rate is 29% a year with no grace.

- Fee: 15.00, charged at once.
- Interest for 10 days: 500.00 x 0.29 x 10 / 365 = **3.97**.

Cash advances are expensive because the issuer cannot recover the cost through the merchant fee that retail purchases bring, and the risk is higher.

## Common mistakes

- **Expecting grace on cash advances.**
- **Forgetting that partial payment loses grace on everything.**
- **Comparing methods without noting the days in the year.**

## Check yourself

1. What is the interest on 1,000.00 for 30 days at 24% (365-day year)? *Answer: 19.73.*
2. Does a cash advance have a grace period? *Answer: no, interest starts at once.*
3. What loses grace? *Answer: not paying the previous statement in full by the due date.*
`,
    2: `The statement shows the balance, interest, fees, the minimum due and the due date. A good minimum is not just a percentage. It should cover the interest and fees billed in the cycle, otherwise the balance grows even though the customer paid the minimum. Many products use the larger of a flat floor or a percentage of principal, plus interest and fees, plus anything past due, and never more than the full balance.

Paying only the minimum keeps the account current but loses grace, so every new purchase starts to cost interest. That is why customers who carry a balance pay so much more than those who pay in full.

## Reading a statement (invented)

| Line | Amount |
|---|---|
| Previous balance | 1,000.00 |
| Purchases | 400.00 |
| Payments | 0.00 |
| Interest charged | 28.00 |
| Fees | 0.00 |
| **New balance** | **1,428.00** |
| Minimum due | 42.00 |
| Due date | 21 days after the statement |

## How the minimum is calculated (a sample rule)

The larger of a floor of 25.00 or **1% of the principal plus interest plus fees**, never more than the balance.

- 1% of principal: principal is 1,400.00, so 14.00.
- Plus interest 28.00 and fees 0.00: 42.00.
- Compare with the floor 25.00: the larger is **42.00**.

## What paying only the minimum does (invented, 2% a month)

| Month | Start | Interest (2%) | Minimum paid | End |
|---|---|---|---|---|
| 1 (the statement above) | 1,428.00 | | 42.00 | 1,386.00 |
| 2 | 1,386.00 | 27.72 | 41.58 | 1,372.14 |
| 3 | 1,372.14 | 27.44 | 41.16 | 1,358.42 |

(Each month: balance plus interest, minus the minimum. The minimum is 1% of the starting balance plus the interest.)

After three months the customer paid 124.74 and the balance fell only from 1,428.00 to 1,358.42, a reduction of 69.58. Most of each payment goes on interest. At this pace it would take years to clear.

## Why the minimum should cover interest

Suppose the minimum were only 1% of the balance, 13.86, with interest 27.72. The balance would grow by 13.86 each month even though the customer pays "the minimum". Rules in many places forbid that, and responsible issuers avoid it.

## Warnings on the statement

Many places require a statement to show how long it would take to repay by paying only the minimum, and what a higher payment would save. These are good design as well as rules.

## Common mistakes

- **Treating the minimum as the right amount to pay.**
- **Computing interest on the wrong balance** (after payment instead of before).
- **A minimum less than interest and fees.**

## Check yourself

1. In the sample rule, what is the minimum? *Answer: 42.00.*
2. After three months of minimum payments, what is the balance? *Answer: 1,358.42.*
3. Why should the minimum cover interest and fees? *Answer: otherwise the balance grows even though the customer pays.*
`,
    3: `If the minimum is not paid by the due date, a **late fee** is charged and grace is lost for the cycle. The days since the first missed due date are counted. Typical stages are **late**, **delinquent** at 30 days, **seriously delinquent** at 60 and a final stage at 90 or more. The card is restricted, then blocked, then closed.

At the last stage many issuers stop charging interest and fees and move the account toward collections or **charge-off**, meaning the lender accepts it as a loss in its books while still pursuing the debt. Interest and fees can also push a balance **over the limit**, which brings its own fee and raises the next minimum.

## Stages in a table (invented policy)

| Days past due | Stage | Typical actions |
|---|---|---|
| 1 to 29 | Late | Late fee 25.00, reminder messages |
| 30 to 59 | Delinquent | Calls, card may be restricted, report to credit bureaus (where used) |
| 60 to 89 | Seriously delinquent | Card blocked, collections contact, payment plan offered |
| 90 and over | Final stage | Interest and fees stop, account moves to collections or charge-off |

## A worked sequence (invented)

A customer with a 1,428.00 balance and a 42.00 minimum due on 21 January pays nothing.

| Date | Event |
|---|---|
| 22 January | Late fee 25.00 charged. Grace lost. Balance 1,453.00 |
| 21 February | 30 days past due. Another minimum is due, now 42.00 + 42.00 past due + fees. The card is restricted |
| 21 March | 60 days. The card is blocked. The customer is offered a payment plan |
| 21 April | 90 days. Interest and fees stop. The account moves to collections |

If the customer pays everything past due at any point before the end, the account returns to current, and the stages reset.

## Over the limit

Limit 1,000.00. Balance 980.00. The statement adds interest 20.00 and a late fee 25.00, so the balance is 1,025.00. The account is over the limit by 25.00. Many issuers charge an over-limit fee, or decline further purchases, and raise the minimum to cover the excess.

## Recovery and fairness

Good practice aims to help customers recover where it can: clear messages, reasonable fees, payment plans and hardship options. Rules about fees, reporting and collections contact differ between countries and are strict. Check what applies.

## Common mistakes

- **Applying a late fee without telling the customer clearly.**
- **Letting interest and fees grow without limit** on accounts in collections.
- **Treating all delinquent customers the same.** A customer who missed once differs from one who has stopped paying.

## Check yourself

1. At which stage do interest and fees often stop? *Answer: the final stage, 90 days or more.*
2. In the example, what is the balance after the late fee? *Answer: 1,453.00.*
3. Can a delinquent account become current again? *Answer: yes, if all amounts past due are paid.*
`,
    4: `A customer may owe fees, interest, cash advances and purchases at once. The order in which a payment is applied matters. If the lender applies it to the cheap balance first, the expensive cash balance stays and interest keeps running at the higher rate. If the rule applies it to the highest-rate balance first, the customer pays less interest. Rules differ by product and by country, and some regulators set the order.

The lab lets you try four orders on the same balances and compare the next month's interest.

## Two balances (invented)

| Balance | Amount | Annual rate |
|---|---|---|
| Purchases | 800.00 | 18% |
| Cash advance | 200.00 | 29% |

The customer pays 300.00. Compare two orders.

**A. Cheapest-rate balance first.** 300.00 clears the 18% purchases down to 500.00. The cash stays at 200.00.

- Interest next month: purchases 500.00 x 0.18 / 12 = 7.50. Cash 200.00 x 0.29 / 12 = 4.83. Total **12.33**.

**B. Highest-rate balance first.** 200.00 clears the cash, and 100.00 goes to purchases, leaving 700.00.

- Interest next month: purchases 700.00 x 0.18 / 12 = 10.50. Cash 0. Total **10.50**.

| Order | Next month's interest |
|---|---|
| Cheapest first | 12.33 |
| Highest rate first | 10.50 |

B saves the customer **1.83** a month. On larger balances and longer periods it adds up.

## Other orders

| Order | Effect |
|---|---|
| Oldest balance first | Neutral. Depends on which is oldest |
| Fees and interest first, then principal | Common. Clears the billed charges |
| Pro rata | The payment is split across balances |

The minimum payment is usually applied in an order set by the issuer's terms. Payments **above** the minimum are, in some places, required by rule to go to the highest-rate balance first.

## Why issuers care

An order that favours the issuer earns more interest. A fair order protects customers and avoids complaints and fines. The order is therefore a **product and compliance decision**, not a technical detail.

## Common mistakes

- **Hard-coding the order** without checking the rules.
- **Not showing the customer how the payment was applied.**
- **Forgetting promotional balances** (such as a low-rate offer) in the order.

## Check yourself

1. In the example, which order costs the customer less? *Answer: highest rate first, by 1.83 a month.*
2. Who decides the order? *Answer: the issuer's terms and the local rules.*
`,
    5: `When a purchase is authorised the money is not yet on the statement, but it already uses credit. **Open-to-buy** is the limit minus the posted balance minus the holds. A hold stays until the sale posts or it expires. Hotels and car rentals ask for more through incremental authorisations, which raise the hold and extend how long it stays.

This is the issuer's view of the pre-authorisation you met in the Transaction types lab. A card can be declined because holds, not purchases, have used up the limit.

![Open-to-buy with invented numbers](/diagrams/open-to-buy.svg "A limit of 1,000.00 with a posted balance of 600.00 and holds of 250.00 leaves open-to-buy of 150.00, so a 200.00 purchase is declined.")

## The calculation

| Item | Amount |
|---|---|
| Credit limit | 1,000.00 |
| Posted balance | 600.00 |
| Holds | 250.00 |
| **Open-to-buy** | **150.00** |

A purchase of 200.00 asks for more than 150.00 and is declined for "insufficient funds" or "over limit", though the customer's statement balance looks low.

## A hotel stay (invented)

| Event | Posted | Holds | Open-to-buy (limit 1,000.00) |
|---|---|---|---|
| Start | 300.00 | 0.00 | 700.00 |
| Check-in hold | 300.00 | 200.00 | 500.00 |
| Spa, incremental hold | 300.00 | 350.00 | 350.00 |
| Check-out, final charge 310.00 posts | 610.00 | 0.00 | 390.00 |

Between the incremental hold and the final posting, the customer's available credit is 350.00, though their final bill is only 310.00. The hold of 40.00 is released at check-out.

## Holds that never post

A hold that is never completed stays until it expires, often several days. A customer who sees available funds locked will phone to complain. Releases should be sent promptly when a merchant voids.

## Payments and credits

A payment adds to open-to-buy only when it is **cleared**. A card payment by cheque or transfer may sit as a "pending credit" for days. Issuers differ on whether the credit is available at once.

## Common mistakes

- **Ignoring holds in the limit check.**
- **Treating incremental authorisations as new purchases.** They replace or add to a hold.
- **Releasing credit too early for payments that may bounce.**

## Check yourself

1. What is open-to-buy in the example? *Answer: 150.00.*
2. After the hotel's final charge posts, what is open-to-buy? *Answer: 390.00.*
3. Why can a card be declined when the statement balance is low? *Answer: holds use up the limit.*
`,
  },
  append: [
    { title: "A year in the life of one account", md: `Follow one invented account through twelve months, with three kinds of customer behaviour. All figures are invented, rate 24% a year (2% a month), minimum 1% of balance plus interest with a floor of 25.00.

## Three customers, same purchases

Each customer buys 300.00 a month on the card.

| Behaviour | Pays |
|---|---|
| A. Full payer | The whole statement each month |
| B. Minimum payer | The minimum each month |
| C. Mixed | Pays in full for six months, then stops |

## Customer A

Each month's statement is 300.00. They pay it in full. Interest every month: **0.00** (grace). Total interest after 12 months: **0.00**.

## Customer B (monthly rough method)

| Month | Start | Purchases | Interest (2% of start) | Minimum (1% of start + interest) | End |
|---|---|---|---|---|---|
| 1 | 0.00 | 300.00 | 0.00 | 25.00 floor, since 3.00 < 25.00 | 275.00 |
| 2 | 275.00 | 300.00 | 5.50 | 25.00 (2.75+5.50=8.25, floor 25.00) | 555.50 |
| 3 | 555.50 | 300.00 | 11.11 | 25.00 (5.56+11.11=16.67, floor 25.00) | 841.61 |

After three months the balance is 841.61 although the customer paid 75.00. The balance keeps climbing while the purchases (300.00 a month) exceed what the minimum clears. In practice the credit limit would stop the spending long before a year has passed.

(Month 1 first: 300.00 purchases, minimum 25.00, end 275.00. Month 2: 275.00 + 5.50 interest + 300.00 purchases - 25.00 = 555.50. Month 3: 555.50 + 11.11 + 300.00 - 25.00 = 841.61.)

## Customer C

Pays in full for six months, then pays nothing. The account is current for six months, then late in month 7, delinquent at 30 days, blocked at 60 and in the final stage by month 10. The issuer's loss is the unpaid balance of about 300.00 per month for the months they kept spending until the card was restricted.

## What the issuer learns

| Customer | Revenue for the issuer | Risk |
|---|---|---|
| A | Interchange from merchants only | Low |
| B | Interchange plus interest | Medium, rising |
| C | Interchange, then losses | High |

Most issuers need all three kinds. Pricing, limits and collections must reflect this mix.

## Check yourself

1. How much interest does customer A pay in a year? *Answer: none.*
2. In month 3, what is customer B's balance? *Answer: 841.61.*
` },
    { title: "Designing account rules: a checklist", md: `Use this checklist to review the rules of a card product.

## Product terms

1. **Limit.** How is it set, raised and lowered? What triggers a review?
2. **Interest.** Daily or monthly? Which year length? What is compounded?
3. **Grace.** Which balances have it, and what loses it?
4. **Cash advances.** Fee, rate, limit.
5. **Fees.** Late, over-limit, annual, foreign use. Capped by rule or policy?

## Billing

6. **Cycle and due date.** Fixed or variable? How many days to pay?
7. **Minimum.** Does it cover interest and fees? Is there a floor?
8. **Payment order.** What are the rules and who must approve them?
9. **Statements.** Are all lines clear? Are the required warnings shown?

## Authorisation

10. **Open-to-buy.** Does it include holds? How long do holds last?
11. **Incremental holds.** Are they replaced or added?
12. **Releases.** Are voids and reversals released quickly?

## Delinquency

13. **Stages.** What happens at each?
14. **Fees and interest.** When do they stop?
15. **Payment plans.** What help is offered?
16. **Reporting and collections.** What rules apply?

## Controls

17. **Tests.** Does the simulator reproduce the statement figures?
18. **Audit.** Can every interest charge be traced to a rule and a balance?
19. **Complaints.** What causes the most calls, and which rule would fix them?

## Practice in the lab

1. Run the simulator with the pay-in-full example.
2. See grace save retail interest.
3. Trigger a late fee.
4. Reach the 30-day delinquent stage.
5. Reach the 90-day frozen stage.
6. Fall behind and then recover.
7. Calculate a cash advance's interest.
8. Find a payment order that costs the customer more interest.
9. Get a decline caused by holds.

## Worked review (invented)

A new product has a minimum of 1% of balance only, no interest in the minimum, and counts holds only after 24 hours.

| Finding | Risk | Fix |
|---|---|---|
| Minimum below interest | Balance grows even when customers pay | Add interest and fees to the minimum |
| Holds counted late | Customers overspend, and the issuer faces credit loss | Count holds at once |
| No warning on the statement | Rule breach | Add the required text |

## Check yourself

1. Which finding is the most harmful to customers? *Answer: the minimum below interest.*
2. Why count holds at once? *Answer: otherwise customers can spend credit twice.*
` },
  ],
  quiz: [
    ["Balance 1,000.00 for 30 days at 24% a year, 365-day year. What is the interest?", ["19.73", "20.00", "24.00", "240.00"], 0, "1,000.00 x 0.24 x 30 / 365 = 19.73."],
    ["Principal 1,400.00, interest 28.00, floor 25.00, minimum = larger of floor or 1% of principal plus interest. What is the minimum?", ["25.00", "28.00", "42.00", "14.00"], 2, "1% of 1,400.00 is 14.00, plus 28.00 is 42.00, which is above the floor."],
    ["Purchases 800.00 at 18% and cash 200.00 at 29%. A payment of 300.00 goes to the highest rate first. What is next month's interest?", ["12.33", "10.50", "15.00", "7.50"], 1, "Cash is cleared, purchases are 700.00, and 700.00 x 0.18 / 12 = 10.50."],
    ["Limit 1,000.00, posted 600.00, holds 250.00. A 200.00 purchase is attempted. What happens?", ["Approved", "Declined, open-to-buy is 150.00", "Approved with a fee", "Held for review"], 1, "1,000.00 - 600.00 - 250.00 = 150.00."],
    ["After 90 days past due, which action is typical?", ["Interest rises", "Interest and fees stop and the account moves to collections", "The limit is raised", "The card is reissued"], 1, "The final stage often stops charges and starts recovery or charge-off."],
  ],
};
