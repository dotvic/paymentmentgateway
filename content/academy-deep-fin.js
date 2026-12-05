"use strict";
// Flagship course 5: settlement, reconciliation and finance operations. Own wording from general knowledge and public sources. Invented figures are labelled. Regulatory facts last checked 5 December 2026.
const T = (id, text, hint, check) => ({ id, text, hint, check });
const Q = (q, options, answer, why) => ({ q, options, answer, why });
const LESSONS = [];
const add = (title, md) => LESSONS.push({ title, md });

add("Money and records", `A payments business handles two things at once: **money** and **records of money**. Most finance problems come from the two disagreeing. This lesson sets up the language of records, including a little accounting, so the rest of the course has something to stand on.

## A dashboard is not a bank statement

- A **dashboard** or an order system shows what your software believes happened: sales created, refunds issued, balances owed.
- A **bank statement** shows what actually moved in and out of an account at a bank.
- A **processor report** shows what your payment provider says it processed and owes you.

They describe the same business from three angles, and they rarely agree on any single day. **Reconciliation**, the subject of this course, is the work of explaining every difference between them.

## The ledger and double entry

A **ledger** is an organised set of **accounts**. Each account holds a balance. In **double-entry bookkeeping** every event is recorded as a **journal entry** with at least two lines, and the total of the **debits** always equals the total of the **credits**. That rule is a built-in error check: if the entry does not balance, something is missing.

### The five kinds of account

| Type | What it is | Increases with | Example in payments |
|---|---|---|---|
| **Asset** | Something you own or are owed | Debit | Cash at the bank, money owed by the processor |
| **Liability** | Something you owe | Credit | Money owed to merchants or customers |
| **Equity** | The owners' stake | Credit | Share capital, retained profit |
| **Income** | What you earn | Credit | Commission, fees charged |
| **Expense** | What you spend | Debit | Processing costs, chargeback losses |

The basic equation is **assets = liabilities + equity**. Income and expenses flow into equity at the end of each period.

"Debit" and "credit" do not mean "good" and "bad". They only mean left side and right side. What matters is which account types each one increases.

## Worked example: one sale in the books (invented numbers)

A platform collects 100.00 from a customer's card on behalf of a seller, then the processor pays the platform later, keeping a 2.90 fee.

**Step 1: the sale is captured.** The platform is now owed 100.00 by the processor and owes 100.00 to the seller.

| Account | Debit | Credit |
|---|---|---|
| Receivable from processor (asset) | 100.00 | |
| Seller payable (liability) | | 100.00 |

**Step 2: the processor settles to the bank.** It pays 97.10 and keeps 2.90.

| Account | Debit | Credit |
|---|---|---|
| Bank (asset) | 97.10 | |
| Processing fees (expense) | 2.90 | |
| Receivable from processor (asset) | | 100.00 |

Check: debits 97.10 + 2.90 = 100.00, credits 100.00. The receivable is cleared. The bank has the cash. The 2.90 shows up as a cost.

## Subledgers and the control account

A busy payments business may have thousands of sellers. Instead of one account per seller in the main ledger, it keeps a **subledger** of per-seller balances and a single **control account** in the main ledger that holds the total. The rule: the subledger total must always equal the control account. That check is your first reconciliation and it is cheap to run every day.

## Why records need an audit trail

Every entry should say **who** made it, **when**, **why**, and **what it relates to** (an order, a settlement file, a refund). Entries should never be edited or deleted. A mistake is fixed by a new, reversing entry. That way the history can be trusted, and an auditor can follow any balance back to its events.

## Common mistakes

- **Treating the dashboard as the books.** The books are the ledger, supported by statements.
- **Skipping the control account check.** Small differences grow.
- **Editing old entries.** Reverse and re-post instead.
- **Mixing customer money with company money** in the same account. This course returns to that in lesson 8.

## Check yourself

1. In the worked example, why does step 2 have two debit lines? *Answer: the cash received (97.10) and the fee expense (2.90) together equal the 100.00 receivable cleared.*
2. Which kind of account increases with a credit: asset or liability? *Answer: liability.*
3. What must the sum of the seller subledger equal? *Answer: the control account in the main ledger.*
`);

add("The settlement cycle", `Settlement is when money actually moves. Before you can reconcile, you need to know **when** each step happens and what can delay it.

## The steps from sale to bank

1. **Authorisation.** The issuer approves and holds the amount. No money has moved.
2. **Capture.** The merchant says "take this payment". The sale enters the day's batch.
3. **Clearing.** The acquirer and the schemes exchange the transaction details and work out who owes whom.
4. **Settlement.** The money moves between banks. This is the schemes' and banks' settlement.
5. **Funding or payout.** The processor or acquirer pays the merchant's bank account, net of fees, on its own schedule.

Steps 4 and 5 are often confused. A processor may settle with the schemes on one day and **fund** the merchant two days later, or fund earlier from its own money and recover later.

## Cut-offs and business days

Each provider has a **cut-off time**. A sale captured before the cut-off joins today's batch. A sale after it, or on a weekend or holiday, joins the next business day's batch. Funding then follows after a set number of business days, often written **T+1** or **T+2**, where T is the batch day.

### Worked example: a weekend (invented rules)

Rules: cut-off 17:00, funding T+2 business days. Monday is a normal business day.

| Sale captured | Batch day | Funds arrive |
|---|---|---|
| Friday 16:50 | Friday | Tuesday |
| Friday 18:30 | Monday | Wednesday |
| Saturday 11:00 | Monday | Wednesday |
| Sunday 23:55 | Monday | Wednesday |

Count: Friday batch, then T+1 is Monday, T+2 is Tuesday. A Monday batch gives Tuesday, then Wednesday.

Add a public holiday on Monday and the Monday batches move to Tuesday, with funding on Thursday.

![A settlement calendar with a weekend](/diagrams/settlement-calendar.svg "A calendar from Friday to Thursday. A sale before the cut-off on Friday is funded on Tuesday. A sale after the cut-off on Friday, or at the weekend, joins the Monday batch and is funded on Wednesday. A Monday holiday pushes both a day later.")

## Reserves and holds

Providers can keep part of the money back to cover risk.

- **Rolling reserve:** a percentage of each day's sales is held for a fixed period, then released.
- **Fixed reserve:** a set amount held against the account.
- **Holds:** a payout paused while a review is done.

### Worked example: a rolling reserve (invented)

Daily sales are 10,000.00. The reserve is 10% held for 90 days.

- Each day 1,000.00 is held and 9,000.00 is paid out (before fees).
- After the first 90 days, the reserve balance is 90 x 1,000.00 = **90,000.00**.
- From day 91, each day releases the amount held on day 1 and holds a new 1,000.00. The balance stays at 90,000.00, but cash flow is permanently lower by that amount.

For the finance team the reserve is an **asset**, money owed back to you, and it needs its own account. It must not sit in "cash".

## Why the cycle matters for the books

- **Timing differences** between your sale date and the bank date are normal. They are not errors, but they have to be explained every day.
- **Cash forecasts** need the real funding calendar, including weekends and holidays.
- **Currency and fees** may be applied at the settlement step, so the final amount is known only then.

## Common mistakes

- **Using the sale date for cash.** Cash arrives on the funding date.
- **Forgetting holidays in other countries.** The bank's calendar is not yours.
- **Hiding reserves in cash.** They are receivables.
- **Assuming T+2 means two calendar days.** It means business days.

## Check yourself

1. With a 17:00 cut-off and T+2 funding, when does a Friday 18:30 sale arrive? *Answer: Wednesday.*
2. In the rolling reserve example, what is the balance after 90 days? *Answer: 90,000.00.*
3. Is a reserve cash or a receivable? *Answer: a receivable, money owed back to you.*
`);

add("Following one sale into the books", `This lesson follows a single sale through its whole life: capture, fees, refund and dispute. At every step you will see the money and the journal entries.

## Gross, fees and net

A merchant sells for **100.00**. Its fee is **1.5% plus 0.10 per transaction**: 1.50 + 0.10 = **1.60**. The merchant receives **98.40**.

![The money trail of one sale](/diagrams/money-trail.svg "A waterfall: the customer pays 100.00, the processing fee of 1.60 is taken, and the merchant receives 98.40 at the bank.")

For the merchant's books, the usual choice is to record the sale at the **gross** amount and the fee as a separate **expense**, so the revenue figure is the real price and the cost is visible.

### Merchant entries (invented numbers)

**On sale:** the merchant is owed the full amount by the processor.

| Account | Debit | Credit |
|---|---|---|
| Receivable from processor | 100.00 | |
| Sales revenue | | 100.00 |

**On settlement:** the bank receives 98.40.

| Account | Debit | Credit |
|---|---|---|
| Bank | 98.40 | |
| Processing fees | 1.60 | |
| Receivable from processor | | 100.00 |

## A partial refund

Later the customer returns goods worth **40.00**. The merchant refunds 40.00. Suppose the processor does **not** give back the fee on refunds (practice varies, so check your contract).

**On refund:** revenue is reduced by the refund. This is often recorded in a **contra-revenue** account called "Sales returns and refunds", which keeps the original sales visible.

| Account | Debit | Credit |
|---|---|---|
| Sales returns and refunds (contra-revenue) | 40.00 | |
| Payable to processor (the refund is deducted from the next settlement) | | 40.00 |

**At the next settlement,** the 40.00 is deducted from what the processor pays.

Net effect on the merchant: sold 100.00, refunded 40.00, paid 1.60 in fees. It kept 100.00 - 40.00 - 1.60 = **58.40**. The 1.60 fee was not returned, so the merchant paid it on a sale it only partly kept.

## A chargeback

A different customer disputes a **30.00** sale and the merchant loses. The chargeback fee is **15.00** (invented).

| Account | Debit | Credit |
|---|---|---|
| Chargeback losses (expense) | 30.00 | |
| Chargeback fees (expense) | 15.00 | |
| Payable to processor (deducted from settlement) | | 45.00 |

Notice the sale of 30.00 stays in revenue as a sale. The chargeback is a **loss**, not a refund, because the merchant did not choose to give the money back. Keeping them apart lets you track dispute cost separately.

## Fees and tax

Fees may carry a sales tax or VAT in some countries, and whether that tax can be recovered varies. Record the tax on fees in its own account so the finance team can handle it. Ask an accountant for the rule in your country. This course does not give tax advice.

## What the platform records

A platform that collects money for sellers has more lines: the amount owed to the seller, its own commission and the processing fee. Lesson 8 covers that.

## Common mistakes

- **Netting fees into revenue.** Revenue then differs from the price customers saw.
- **Recording a chargeback as a refund.** The causes and controls are different.
- **Forgetting that refunds reduce the next settlement,** not the bank balance today.
- **Not tracking tax on fees.**

## Check yourself

1. With 1.5% plus 0.10, what does a 100.00 sale cost in fees? *Answer: 1.60, so the merchant receives 98.40.*
2. Why is a chargeback not recorded as a refund? *Answer: it is a loss the merchant did not choose, and it is tracked separately.*
3. What is a contra-revenue account? *Answer: an account that reduces revenue, such as refunds, while keeping sales visible.*
`);

add("Three-way reconciliation", `**Reconciliation** is proving that two or more sets of records agree, and explaining every difference. In payments the key version is the **three-way reconciliation**.

## The three sources

1. **Your records:** orders, payments created, refunds issued, from your own system or ledger.
2. **The processor's report:** the transactions it handled, fees and settlement totals.
3. **The bank statement:** the lump sums that really arrived.

![Three-way reconciliation](/diagrams/three-way-recon.svg "Three boxes: your records, the processor report and the bank statement. Transactions are matched between your records and the processor report. The settlement total from the processor report is matched to the deposit on the bank statement.")

## Two levels of matching

**Level 1: transaction level.** Match each of your orders to a line in the processor report, using a **matching key**: a unique reference that both sides carry, such as the payment ID or your order number. Compare the amount and the status.

**Level 2: settlement level.** Add up the processor report's net amount for a settlement batch and match it to one deposit on the bank statement. This is a **one-to-many** match: one deposit, many transactions.

Never match on amount and date alone if you can avoid it. Amounts repeat, and dates differ because of timing. Use IDs, and use amount and date as a fallback only.

## Worked example (invented numbers)

One day. Your records show five sales.

| Order | Amount | Captured |
|---|---|---|
| A | 100.00 | 10:05 |
| B | 50.00 | 11:30 |
| C | 75.50 | 13:00 |
| D | 20.00 | 17:40 (after cut-off) |
| E | 120.00 | 15:15 |

Total in your records: 100 + 50 + 75.50 + 20 + 120 = **365.50**.

The processor's report for the day lists A, B, C and E: 100 + 50 + 75.50 + 120 = **345.50**. Order D is not there because it was captured after the cut-off and will be in tomorrow's report. The processor's fees are 7.10, so the net is 345.50 - 7.10 = **338.40**.

The bank statement shows a deposit of **338.40**.

| Check | Result |
|---|---|
| Your records vs processor, transactions | 4 matched, 1 difference: D (20.00) |
| D explained as | Timing: after cut-off, expected tomorrow |
| Processor net vs bank deposit | 338.40 = 338.40, matched |
| Fees | 7.10 recorded as processing fees expense |

Everything is explained. The unmatched item D is an **open item** with a known cause and an expected date. If it does not appear tomorrow, it becomes a break.

## Tolerances

Some tiny differences are not worth chasing, such as one cent of rounding. Set a **tolerance**, for example 0.01 per item, write it down, and have it approved. Differences within tolerance are written off to a rounding account. Anything above is investigated.

## Many-to-one and one-to-many

- **One deposit, many transactions:** the normal settlement case.
- **One transaction, several parts:** a sale refunded in two instalments.
- **Netting:** refunds and chargebacks reduce a deposit, so the deposit equals sales minus refunds minus fees. You must reproduce that formula.

## Frequency

Reconcile **daily** if volume is high or the money belongs to customers. A daily reconciliation keeps breaks small and recent, which is when they are easiest to explain.

## Common mistakes

- **Matching by amount only.** You will pair the wrong items.
- **Reconciling totals only.** Two errors can cancel out. Match transactions too.
- **Leaving open items without owner or date.**
- **Having no written tolerance.**

## Check yourself

1. In the example, which order is unmatched and why? *Answer: order D, captured after the cut-off, so it is in tomorrow's report.*
2. What is the net amount the bank should show? *Answer: 338.40 (345.50 - 7.10).*
3. Why match transactions as well as totals? *Answer: two errors can cancel out in a total.*
`);

add("Breaks and how to clear them", `A **break** is a difference between sources that is not yet explained. Most breaks have one of a small number of causes. If you learn to recognise those, most breaks clear in minutes.

## The usual causes

| Cause | What you see | How to confirm |
|---|---|---|
| **Timing** | An item is in one source today and the other tomorrow | It appears in the next report with the same ID and amount |
| **Fee difference** | The deposit is short by an amount that looks like a fee | Recompute fees from the fee schedule and volume |
| **Currency** | A difference proportional to the amount, on foreign payments | Compare the rate used with the rate you expected |
| **Duplicate** | The same reference appears twice on one side | Search by ID and amount |
| **Partial refund or adjustment** | The amount is lower than the original sale by a round figure | Look for a refund or adjustment against the same ID |
| **Chargeback or dispute netting** | The deposit is lower than sales minus fees | Look for dispute items deducted from the batch |
| **Missing item** | Present in one source, never appears in the other | Ask the provider for a trace |
| **Data error** | A wrong key or amount typed or mapped incorrectly | Compare raw files |

## A triage method

Work through the questions in order. Stop when one answers yes.

![Break triage](/diagrams/break-triage.svg "A decision tree for a break. Does the item appear in another day's report? Then it is timing. Is the difference a fee amount? Then it is a fee difference. Is the item in another currency? Then check the rate. Is the reference duplicated? Then it is a duplicate. Otherwise it is missing or a data error and goes to the provider.")

1. **Does the item appear on another day?** If yes, it is timing. Record the expected date and move on.
2. **Is the difference equal to a fee?** Recompute the fee. If it matches, it is a fee difference, and you only need to book it correctly.
3. **Is the item in a foreign currency?** Compare the rate. It may be rounding or margin.
4. **Is a reference duplicated?** Remove or reverse the duplicate.
5. **Otherwise,** treat it as missing or a data error and send it to the provider with the evidence.

## Worked example (invented)

The bank deposit is **12.40 less** than your own calculation of sales minus expected fees. Candidates:

- A fee difference? The fee schedule says 1.5% plus 0.10. Recomputing on the batch gives the same fees as the report. No.
- Timing? The shortfall is not the amount of any order. No.
- Chargeback netting? The report lists a dispute fee line of **12.40** deducted from the batch. Yes.

The break is explained, but notice what happened: the dispute fee was already in the processor report but missing from your own fee records. The fix is to **book** the dispute fee as an expense, and the break clears.

## Ageing

An **ageing report** groups open items by how long they have been open.

| Bucket | Open for | Typical action |
|---|---|---|
| Current | 0 to 2 days | Normal timing, wait |
| Watch | 3 to 7 days | Check the cause |
| Overdue | 8 to 30 days | Escalate to the provider |
| Critical | Over 30 days | Senior review, consider a provision |

Example (invented): 18 open items, 14 current, 3 in watch, 1 overdue worth 1,250.00. The overdue item gets an owner, a provider ticket and a date.

## Provisions for old breaks

If an item stays unexplained for a long time, accounting may require a **provision**: an estimated loss recorded now, even though you hope to recover the money. The rule for when depends on your policies and your accountant. The principle is that you do not carry old, unexplained debits as if they were certain assets.

## Writing a good break note

A useful note says what the item is, its amount and date, what you checked, the likely cause, who owns it and when it will be reviewed. Anyone should be able to pick it up without asking you.

## Common mistakes

- **Netting breaks against each other.** A +50 and a -50 may be unrelated and both are real.
- **Writing off to "miscellaneous".** Unexplained write-offs hide fraud and error.
- **Chasing every cent.** Use the tolerance.
- **Forgetting to feed the cause back.** A repeat break means a missing rule.

## Check yourself

1. A deposit is short by an amount equal to a dispute fee shown in the report. What kind of break is it? *Answer: dispute or chargeback netting, and the fee needs booking.*
2. Why must a break note have an owner and a date? *Answer: otherwise nobody acts and the item ages.*
3. What does the ageing report show? *Answer: how long open items have been open.*
`);

add("Currencies and rounding", `Money in more than one currency makes every record twice as hard: each amount has a currency, a rate and a date. This lesson teaches the vocabulary, the accounting and the rounding traps.

## Presentment currency and settlement currency

- **Presentment currency:** the currency the customer sees and is charged in.
- **Settlement currency:** the currency the merchant receives.

If they differ, a **conversion** happens somewhere. Who converts and at what rate varies:

- The **card scheme** or the **acquirer** converts at a rate it sets, often with a **margin** on top of a market rate.
- A **dynamic currency conversion** offer lets the cardholder choose to pay in their own currency at a rate set by the merchant side. The rules for disclosure are strict.
- A **multi-currency account** lets the merchant keep funds in several currencies and convert later by choice.

Always find out three facts: **which rate** applies, **on which date**, and **whose margin** is in it.

## Worked example: one foreign sale (invented rates)

A customer pays **100.00 USD**. The merchant's books are in EUR.

- Market rate that day: **0.9200** EUR per USD, so 100.00 USD is 92.00 EUR.
- The processor settles with a **1% margin**: it uses 0.9200 x 0.99 = **0.9108**, so the merchant receives **91.08 EUR**.

| Step | Amount |
|---|---|
| Sale booked at the market rate on the sale date | 92.00 EUR |
| Cash received after the processor's rate | 91.08 EUR |
| Difference | **0.92 EUR** |

That 0.92 is a **realised foreign exchange difference**, here caused by the conversion margin. In the books it is usually recorded in its own account (for example "FX loss" or "currency conversion costs") so that you can see what conversion costs.

## Revaluation at period end

If a sale is booked but cash has not yet arrived at the month-end, the receivable is still in USD. Accounting standards generally require monetary items in foreign currency to be **revalued** at the closing rate.

Example: a receivable of 100.00 USD booked at 0.9200 (92.00 EUR). At month-end the rate is 0.9150, so the receivable is worth 91.50 EUR. The 0.50 difference is an **unrealised** loss for the month. When cash arrives, the unrealised amount reverses and the final **realised** difference is recorded.

Unrealised and realised differences are kept separate because one is an estimate and the other is real money.

## Rounding traps

Every currency has a number of **minor units**: two for most, none for some and three for a few. Amounts must be stored in minor units as integers, not as decimal fractions, to avoid errors.

When you convert, **where you round** matters.

### Worked example (invented)

Three sales of **33.33 USD** each at a rate of 0.9200.

![Rounding at different points](/diagrams/fx-rounding.svg "Three sales of 33.33 USD at 0.9200. Rounding each sale gives 30.66 EUR three times, which is 91.98 EUR. Converting the total of 99.99 USD gives 91.99 EUR. The difference of 0.01 EUR is a rounding break.")

- Round each sale: 33.33 x 0.9200 = 30.6636 → **30.66**. Three sales give 3 x 30.66 = **91.98**.
- Convert the total: 99.99 x 0.9200 = 91.9908 → **91.99**.

The two methods differ by **0.01**. Neither is wrong, but the processor uses one method and your records the other. Find out which one is used, copy it, and set a tolerance for the remainder.

## Settlement in a different currency from the sale

You may sell in several currencies and receive a single currency. Your reconciliation key stays the same, but you now have two amounts per line: **the original amount and currency**, and **the settled amount and currency**. Keep both.

## Common mistakes

- **Storing money as floating point numbers.** Use integers in minor units.
- **Not knowing whose rate and date apply.**
- **Mixing realised and unrealised differences.**
- **Rounding too early,** then summing rounded values and expecting them to match a total.
- **Forgetting that a few currencies have no minor unit.**

## Check yourself

1. With a market rate of 0.9200 and a 1% margin, what rate is used? *Answer: 0.9108.*
2. What is the difference between realised and unrealised FX? *Answer: realised happens when cash is converted, unrealised comes from revaluing open items at period end.*
3. Why can the sum of rounded conversions differ from the converted total? *Answer: rounding happens at different points.*
`);

add("Fees, invoices and statements", `Fees are the largest cost of accepting payments, and they are easy to get wrong in both directions. This lesson shows how to read a bill and check it.

## What is on an invoice

| Line | What it is |
|---|---|
| **Interchange** | Paid to the card issuer. Depends on card type, region and how the card was used. |
| **Scheme fees** | Charged by the card networks for using their network. |
| **Processor or acquirer markup** | What your provider adds for its service. |
| **Per-transaction fees** | A fixed amount for each authorisation or settled item. |
| **Monthly and other fees** | Platform fees, minimums, reporting, PCI compliance programme fees. |
| **Dispute fees** | A charge for each chargeback. |
| **Currency conversion** | Margin on foreign currency settlements. |
| **Tax on fees** | Where applicable. |

## Two pricing models

- **Blended** (also called flat or bundled): one rate for everything, for example 1.5% plus 0.10. Simple to understand and to forecast.
- **Interchange-plus** (or cost-plus): interchange and scheme fees are passed through at cost, and the provider adds a stated markup. More transparent, and usually cheaper for businesses with mostly low-cost cards.

### Worked example (invented rates)

A merchant sells **200,000.00** a month in **2,000** transactions.

| | Interchange-plus | Blended |
|---|---|---|
| Interchange, average 0.80% | 1,600.00 | included |
| Scheme fees, 0.13% | 260.00 | included |
| Provider markup, 0.25% | 500.00 | included |
| Per transaction, 0.08 x 2,000 | 160.00 | |
| Blended rate, 1.50% | | 3,000.00 |
| Blended per transaction, 0.10 x 2,000 | | 200.00 |
| **Total** | **2,520.00** | **3,200.00** |
| **Effective rate** | **1.26%** | **1.60%** |

The **effective rate** is total fees divided by total sales. It is the one number that compares any two bills. Here interchange-plus saves 680.00 a month. If the merchant's card mix changes to more premium cards, interchange may rise, and the saving shrinks. Always test both with your own mix.

## Checking an invoice

Rebuild what you expected from your own volumes and the contract, then compare.

### Worked example (invented)

The merchant above receives an interchange-plus invoice for **2,880.00**.

- Expected: 2,520.00.
- Difference: 360.00.
- Look for a rate error: 360.00 / 2,000 transactions = **0.18** per transaction. The invoice charged 0.26 per transaction instead of 0.08.

The invoice has a rate error worth 360.00 a month, and the provider owes a credit for each month it was charged. Without an expected-cost model, this would have gone unnoticed.

## Fees in the reconciliation

Fees should be reconciled at the line level, not only as a total. Check:

- the **fee rate** on each transaction type against the contract
- the **count** of transactions against yours
- **one-off fees,** such as dispute fees, against the disputes you know about
- **credits,** such as refunded fees, against your refunds

## Statements and reports

Providers offer several reports. Learn which one answers which question.

- A **transaction report** lists every payment and its status.
- A **settlement report** groups transactions by payout and shows the net amount, fees and adjustments.
- A **fee or billing statement** shows the fees by type and the monthly invoice.
- A **dispute report** lists chargebacks and their deadlines.

Download them automatically if possible, store the raw files unchanged, and keep them as long as your retention rules require.

## Common mistakes

- **Comparing headline rates.** Compare the effective rate on your own mix.
- **Never rebuilding the invoice.**
- **Treating a fee refund as income.** It reduces the fee expense.
- **Ignoring small per-transaction errors.** They scale with volume.

## Check yourself

1. In the example, what is the effective rate of blended pricing? *Answer: 3,200 / 200,000 = 1.60%.*
2. If an invoice is 360.00 too high on 2,000 transactions, what per-transaction error does that suggest? *Answer: 0.18 per transaction.*
3. Which report shows the net amount of one payout? *Answer: the settlement report.*
`);

add("Platforms, customer money and revenue", `A platform or marketplace does not only accept payments for itself. It receives money **on behalf of** sellers, then pays it out. That brings extra accounts, extra rules and an important accounting question.

## Whose money is it?

When a customer pays 100.00 for a seller's goods and the platform receives it, the platform holds money that is not its own. Three consequences follow.

- It must be **recorded as a liability**: "owed to the seller". It is not revenue.
- It should be **kept apart** from the company's own money, in a separate account.
- It must **always be enough** to pay what is owed, at every moment.

## Safeguarding and segregation

Many countries require payment and e-money firms to protect customer money so that it can be returned if the firm fails. Rules differ, so this is a general picture and not advice.

In the UK, for example, the regulator confirmed new safeguarding rules that took effect on **7 May 2026**: firms check daily that the right amount is safeguarded, report monthly, have annual audits by qualified auditors (with an exemption for firms holding less than 100,000 of customer funds) and plan for failure so customers can get their money back sooner. The regulator's published review of past failures found average shortfalls of 65% of customer funds. Facts checked on 5 December 2026 against the regulator's press release. Other countries have their own rules. **Always check the rules for your country and licence.**

The practical lesson for finance teams is the same everywhere: a **safeguarding reconciliation**. Every day, compare the total owed to customers and sellers with the balance in the protected accounts, and fix any shortfall at once.

### Worked example (invented)

| Item | Amount |
|---|---|
| Owed to sellers (seller payable) | 480,000.00 |
| Owed to customers as wallet balances | 120,000.00 |
| **Total owed** | **600,000.00** |
| Balance in the protected account | 598,500.00 |
| **Shortfall** | **1,500.00** |

The protected account is 1,500.00 short. Common causes: fees taken from the wrong account, a payout sent early from the protected account, or a timing gap before settlement arrives. The team tops up the account from its own funds the same day and investigates.

## Principal or agent?

An accounting question: **is the platform the seller or an agent for the seller?** The answer decides how revenue appears.

- If the platform is an **agent** (it arranges the sale and the seller is responsible for the goods), it reports only its **commission** as revenue.
- If it is a **principal** (it controls the goods or service before they go to the customer and is responsible for delivery), it reports the **full price** as revenue and the seller's share as a cost.

International accounting standards, such as IFRS 15 and the US ASC 606, set out the tests: who is primarily responsible, who carries inventory risk, who sets the price. The answer depends on the facts and on the contracts. It affects headline revenue and margins but not the cash. **Your accountant and auditor decide.**

### Worked example (invented)

A customer pays **100.00**. The seller receives **90.00**. The platform's commission is **10.00**. The processor charges **1.60**.

| | Agent view | Principal view |
|---|---|---|
| Revenue | 10.00 (commission) | 100.00 (full price) |
| Cost of sales | 0 | 90.00 (seller's share) |
| Processing fee | 1.60 | 1.60 |
| Gross profit | 8.40 | 8.40 |

Profit is the same. Revenue is ten times larger in the principal view. That is why a platform's reported revenue can be hard to compare with another's.

### Journal entries on the sale (agent view)

| Account | Debit | Credit |
|---|---|---|
| Receivable from processor | 100.00 | |
| Seller payable | | 90.00 |
| Commission revenue | | 10.00 |

At settlement: bank receives 98.40, fee expense 1.60, receivable cleared. At payout: debit seller payable 90.00, credit bank 90.00.

## Negative balances

A seller can end up with a **negative balance**: refunds or chargebacks exceed what it has earned, perhaps after a payout was already made. Now the seller **owes the platform**.

- Record it as a **receivable from the seller**, with an estimate of how much may never be recovered.
- Recover it from future sales, from a **reserve** held back, or by invoicing.
- Watch for **exit risk**: a seller that stops trading leaves the platform to carry the loss.

The risk side, such as reserves and delayed payouts, is covered in the payouts lab.

## Common mistakes

- **Treating customer money as company cash.** It is a liability.
- **Using the same account for company and customer funds.**
- **Choosing principal or agent by what looks better.** It is a judgement about the facts.
- **Ignoring negative balances until they are large.**

## Check yourself

1. In the safeguarding example, what is the shortfall? *Answer: 1,500.00 (600,000.00 owed less 598,500.00 held).*
2. Under the agent view, what is revenue on the 100.00 sale with a 10.00 commission? *Answer: 10.00.*
3. What is a negative seller balance? *Answer: the seller owes the platform after refunds or chargebacks exceed its earnings.*
`);

add("Controls, accruals and the close", `Reconciliation tells you what happened. **Controls** make sure it is done properly and nobody can hide a problem. The **close** is the routine that turns thousands of events into trusted monthly figures.

## Controls that matter in payments

- **Segregation of duties.** The person who can create or approve a payout should not be the person who reconciles the account or books adjustments. One person must not control a whole money path from start to finish.
- **Approval limits.** Large manual journals, write-offs and payout changes need a second approver.
- **Access control.** Who may change bank details, fee tables or tolerance settings is logged and reviewed.
- **Exception queues.** Every break, failed payout and rejected item goes to a queue with an owner and a due date. Nothing is held in someone's inbox.
- **Audit trail.** Every entry and change shows who, when and why. Records are not edited, only reversed.
- **Independent review.** Someone checks a sample of reconciliations each month.
- **Reconciliation of the reconciliation.** Totals in the matching tool agree with the ledger and the bank.

## Daily and monthly rhythm

**Each day:** import bank and processor files, run matching, review new breaks, check the safeguarding balance if you hold customer money, update the cash forecast.

**Each month:** the **close**.

![A monthly close checklist](/diagrams/month-close.svg "Six steps of a monthly close in order: cut off the period, reconcile bank and processor, clear or explain breaks, post accruals, review and approve, then lock the period.")

1. **Cut off.** Fix the period end. Sales and fees belong to the month in which they happened, not when cash arrived.
2. **Reconcile** every bank account and every processor account to the period end.
3. **Clear or explain breaks.** Anything open has an owner and a note.
4. **Post accruals** for known costs and revenue not yet settled.
5. **Review and approve.** Compare with last month and with budget, and explain large changes.
6. **Lock the period.** Later changes need approval and go into the next period.

## Accruals

An **accrual** records something that has happened in the period but is not yet settled or invoiced. Payments businesses need several.

### Refunds not yet processed

Sales in the last five days of the month were **500,000.00**. Experience says that **3%** of sales are eventually refunded, and **1%** of those sales have already been refunded by month-end. So **2%** is expected to be refunded later: 500,000.00 x 2% = **10,000.00**.

| Account | Debit | Credit |
|---|---|---|
| Sales returns and refunds (contra-revenue) | 10,000.00 | |
| Refund provision (liability) | | 10,000.00 |

When the refunds are paid, they are charged against the provision, not against revenue a second time.

### Chargebacks that have not arrived yet

Disputes arrive weeks or months after the sale. Suppose a month's sales are **500,000.00** and history says that **0.5%** of sales end as disputes: an eventual 2,500.00. By the month-end only **20%** of the eventual disputes have arrived (500.00).

| Month after the sale | Share of eventual disputes arriving |
|---|---|
| Same month | 20% |
| Month 1 | 50% |
| Month 2 | 25% |
| Month 3 | 5% |

Eventual disputes: 500,000.00 x 0.5% = 2,500.00. Arrived: 20% = 500.00. **Accrue the remaining 80%: 2,000.00.** Add dispute fees at the same share.

An accrual is an **estimate**. Write down the method, use history, review it each month and keep a record of how accurate it was.

### Fees invoiced next month

Provider invoices for this month's activity often arrive after the close. Estimate them from the expected-cost model of lesson 7, accrue them, then true up when the invoice comes.

## Evidence for auditors

Auditors ask for the same things every year: bank reconciliations signed and dated, breaks with notes and ageing, the accrual method and its backtest, access lists, and the process for locking periods. If you keep these as you go, audit is a matter of exporting them.

## Common mistakes

- **Closing on cash.** Close on the period the event belongs to.
- **Accruing once and forgetting.** Review the estimate every month.
- **Letting one person do everything,** especially on small teams. Use review and logging as a substitute when you cannot separate duties.
- **Changing closed periods quietly.**

## Check yourself

1. In the refund example, how much is accrued? *Answer: 10,000.00.*
2. In the chargeback example, how much is accrued at month-end? *Answer: 2,000.00 (80% of 2,500.00).*
3. Why should the person approving payouts not reconcile the bank? *Answer: segregation of duties, so errors and fraud cannot be hidden.*
`);

add("Capstone: a month of messy data", `This capstone uses one month of figures for a small online shop. Work through it before you read the answer. All numbers are invented.

## The business

**Harbor Books** sells books online, in EUR. It has one bank account, one processor and a simple ledger. The processor charges **1.6% plus 0.10 per transaction**. Funding is T+2.

## The month's figures

**Your records (orders and refunds for the month)**

| Item | Amount |
|---|---|
| Orders captured | 1,284 |
| Gross sales | 118,400.00 |
| Refunds issued | 3,900.00 |

**Processor monthly report**

| Item | Amount |
|---|---|
| Transactions captured | 1,282 |
| Gross sales | 118,250.00 |
| Refunds | 3,900.00 |
| Chargebacks | 600.00 |
| Chargeback fees | 30.00 |
| Transaction fees (1.6% plus 0.10 each) | 2,020.20 |
| **Net due for the month** | **111,699.80** |

**Bank statement, deposits from the processor during the month**

| Item | Amount |
|---|---|
| Total deposits | 111,237.30 |

**Further facts**

- The previous month's last settlement of **2,650.00** arrived in this month.
- This month's last settlement of **3,100.00** will arrive next month.
- The processor's invoice for the month shows an extra **12.50** line called "gateway monthly fee".
- Your fee records have no such fee.

## Questions

1. **Gross sales.** Your records show 118,400.00 and the processor 118,250.00. What is the difference, and what explains it? Two orders are mentioned in the order log: both 75.00, captured at 23:50 on the 31st.
2. **Net due against deposits.** The processor says 111,699.80 is due and the bank received 111,237.30. Explain the difference of 462.50 using the further facts.
3. **Check the fees.** Recompute the transaction fees from the contract (1.6% of gross plus 0.10 per transaction). Does the report match?
4. **Chargebacks.** The processor deducted 600.00 and 30.00. How would you book them? What would you accrue for chargebacks that have not arrived?
5. **Write the journal entries** for the month, in summary: sales, refunds, chargebacks, fees and cash.
6. **Close memo.** In a short memo, say what you reconciled, what is open, what you accrued and what you recommend.

## Worked answer

**1.** 118,400.00 - 118,250.00 = **150.00**, which is exactly the two 75.00 orders. They were captured after the cut-off on the 31st and will be in next month's processor report. A **timing difference** with a known date.

**2.** Start from net due: 111,699.80. The deposits received this month include the previous month's 2,650.00 and exclude this month's last 3,100.00:
111,699.80 + 2,650.00 - 3,100.00 = 111,249.80.
The bank shows 111,237.30. The remaining difference is 111,249.80 - 111,237.30 = **12.50**, which matches the gateway monthly fee. So the processor **netted** the 12.50 monthly fee from a settlement.

**3.** 1.6% of 118,250.00 = 1,892.00. Per-transaction fees: 0.10 x 1,282 = 128.20. Total 1,892.00 + 128.20 = **2,020.20**. The report matches the contract. The 12.50 fee is not in the contract-based model, so ask the provider where it comes from. If the contract does not include it, request a credit. If it does, add it to your fee table.

**4.** Chargeback loss 600.00 and chargeback fee 30.00 are expenses, kept apart from refunds. For disputes still to come, use your history and lag curve as in lesson 9, accrue the estimate and record the method.

**5.** Summary of the month's entries on the processor's figures (the two late orders of 150.00 belong to next month):

| Entry | Debit | Credit |
|---|---|---|
| Sales: receivable from processor / sales revenue | 118,250.00 | 118,250.00 |
| Refunds: sales returns and refunds / receivable | 3,900.00 | 3,900.00 |
| Chargebacks: chargeback losses 600.00 and fees 30.00 / receivable | 630.00 | 630.00 |
| Transaction fees: processing fees / receivable | 2,020.20 | 2,020.20 |
| Gateway fee: gateway monthly fee / receivable | 12.50 | 12.50 |
| Cash: bank / receivable | 111,237.30 | 111,237.30 |

The receivable moves by 118,250.00 - 3,900.00 - 630.00 - 2,020.20 - 12.50 - 111,237.30 = **450.00**. It started the month at 2,650.00, so it ends at **3,100.00**. That equals the last settlement still to arrive, which proves the books agree with the processor.

**6.** A good memo has five parts: what was reconciled and to which dates, the open items with owners and dates (the 150.00 timing item and the 12.50 query), the accruals and their basis, the checks done on fees, and your recommendation (ask for the 12.50 credit if not contractual, add the fee to the model, and review the chargeback accrual next month).

## A close checklist you can reuse

- Cut-off applied and documented
- Bank and processor reconciled to the period end
- Every break has a cause, owner and date
- Fees rebuilt from the contract and compared with the invoice
- Accruals for refunds, chargebacks and fees posted, with the method written down
- Customer money checked against protected balances, where relevant
- Review done by a second person
- Period locked

## Where to go next

- Practise in the labs: reconciliation, fees and payouts.
- Read the acquiring operations course for the acquirer's view of settlement and statements.
- Work through the case of the week and the interview preparation cards.
`);

const QUIZ = [
  ["In double-entry bookkeeping, every journal entry must:", ["Have exactly two lines", "Have total debits equal to total credits", "Be edited when a mistake is found", "Use only asset accounts"], 1, "Debits always equal credits. That is the built-in check."],
  ["A seller subledger of 480,000.00 has a control account of 479,200.00. What does this mean?", ["Nothing, small differences are normal", "The subledger and control account disagree by 800.00 and need investigating", "The seller owes the platform 800.00", "The control account is right by definition"], 1, "The subledger total must equal the control account, so the 800.00 is a break."],
  ["Cut-off 17:00, funding T+2 business days. When is a Friday 18:30 sale funded?", ["Monday", "Tuesday", "Wednesday", "Friday"], 2, "It joins Monday's batch and is funded two business days later, on Wednesday."],
  ["A rolling reserve holds 10% of daily sales of 10,000.00 for 90 days. What is the reserve balance once it is steady?", ["10,000.00", "90,000.00", "900,000.00", "1,000.00"], 1, "90 days x 1,000.00 = 90,000.00."],
  ["A merchant sells 100.00 with fees of 1.5% plus 0.10. What does it receive?", ["98.40", "98.50", "98.90", "99.90"], 0, "Fees are 1.50 + 0.10 = 1.60, so 98.40."],
  ["Why match transactions and not only totals in a reconciliation?", ["Totals are never available", "Two errors can cancel out in a total", "Banks require it", "Transactions are easier to match"], 1, "A +50 and a -50 error leave a matching total but two real problems."],
  ["A deposit is short by an amount equal to a dispute fee shown on the processor report. This is:", ["Timing", "A currency difference", "Chargeback or dispute netting that needs booking", "A duplicate"], 2, "The fee was deducted from the batch and has to be booked as an expense."],
  ["A market rate of 0.9200 with a 1% conversion margin gives which rate?", ["0.9108", "0.9292", "0.9100", "0.9190"], 0, "0.9200 x 0.99 = 0.9108."],
  ["Three sales of 33.33 USD at 0.9200, rounded one by one, total:", ["91.98", "91.99", "92.00", "30.66"], 0, "Each is 30.66, so 3 x 30.66 = 91.98. Converting the 99.99 total gives 91.99."],
  ["Under interchange-plus pricing a merchant pays 2,520.00 on 200,000.00 of sales. The effective rate is:", ["1.00%", "1.26%", "1.60%", "2.52%"], 1, "2,520 / 200,000 = 1.26%."],
  ["A platform's total owed to sellers and customers is 600,000.00 and the protected account holds 598,500.00. What should happen?", ["Nothing until month-end", "Top up the 1,500.00 shortfall promptly and investigate", "Reduce what is owed to sellers", "Move money out of the protected account"], 1, "Customer money must always be covered, so the shortfall is fixed at once."],
  ["Sales in the last days of the month are 500,000.00. Experts expect 2% to be refunded later. What refund provision is booked?", ["1,000.00", "5,000.00", "10,000.00", "100,000.00"], 2, "500,000.00 x 2% = 10,000.00."],
];

module.exports = [
  { id: "settlement-reconciliation-finance", title: "Settlement, reconciliation and finance operations", level: "Intermediate", minutes: 180, summary: "Ledgers and double entry, the settlement calendar with cut-offs and reserves, following one sale into the books, three-way reconciliation, clearing breaks, multi-currency and rounding, reading fee invoices, customer money and revenue for platforms, controls, accruals and the monthly close, and a capstone month of messy data.",
    lessons: LESSONS,
    quiz: QUIZ.map((x) => Q(x[0], x[1], x[2], x[3])),
    tasks: [
      T("recon", "Reconcile a settlement day and find the rejected sales.", "Open the clearing lab, reconcile the day and find the breaks.", (a) => !!(a.clr && a.clr.did && a.clr.did.reconciled && a.clr.did.break_found)),
      T("compare", "Compare blended with interchange-plus pricing.", "Open /labs/fees and run the comparison.", (a) => !!(a.fees && a.fees.did && a.fees.did.compare)),
      T("late", "Cost a late settlement.", "Use the late settlement tool in the fees lab.", (a) => !!(a.fees && a.fees.did && a.fees.did.late)),
      T("reserve", "Cover a chargeback with a reserve.", "Use the payout simulator and turn on a reserve.", (a) => !!(a.payouts && a.payouts.did && a.payouts.did.sim_reserve)),
    ] },
];
