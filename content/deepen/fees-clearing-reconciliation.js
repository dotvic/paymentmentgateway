"use strict";
// Fees, clearing and reconciliation (companion), deepened. Own wording. All rates, amounts and files are invented teaching examples.
module.exports = {
  id: "fees-clearing-reconciliation",
  minutes: 80,
  summary: "How a fee is built, what a merchant really pays under interchange-plus and blended pricing, how a clearing file is accepted or rejected, how to reconcile a settlement advice line by line, and what the dispute ladder costs, with worked invented numbers.",
  replace: {
    0: `The acquirer pays **interchange** to the issuer on each payment. The rate depends on where the merchant and issuer are (**domestic**, **intraregional**, **interregional**), the kind of card, and how the card was used. Lower rates reward chip, contactless and strongly authenticated online payments.

Fees come in four shapes: **flat**, **percentage**, **combined** (flat plus percentage) and **percentage with a minimum and maximum**. On a purchase the acquirer is credited the amount **minus** interchange. On a cash withdrawal it is credited the amount **plus** the fee.

![Which way a fee runs](/diagrams/fee-direction.svg "With invented numbers, an acquirer is credited the amount minus interchange on a purchase, and the amount plus the fee on a cash withdrawal.")

## Four shapes, one example each (invented rates)

| Shape | Rule | On a 40.00 payment |
|---|---|---|
| Flat | 0.20 each | 0.20 |
| Percentage | 1.0% | 0.40 |
| Combined | 0.10 + 0.5% | 0.10 + 0.20 = 0.30 |
| Percentage with min and max | 1.0%, at least 0.25, at most 2.00 | 0.40 |

The same rule on a 5.00 payment: 1.0% is 0.05, below the minimum, so the fee is **0.25**. On a 500.00 payment: 1.0% is 5.00, above the maximum, so the fee is **2.00**. Minimums hit small payments hard. Maximums protect large ones.

## Which way the money runs

Purchase of 200.00, interchange 1.5% (invented): fee 3.00, the acquirer is credited 197.00. Cash withdrawal of 200.00 with a fee of 3.00: the issuer pays out cash on the acquirer's behalf, so the acquirer is credited 200.00 **plus** 3.00 = 203.00. In a withdrawal the issuer's customer took the cash, so the acquirer is repaid and earns a fee.

## Common mistakes

- **Subtracting on a withdrawal.**
- **Forgetting the minimum on small payments.**
- **Comparing percentages without the flat part.**

## Check yourself

1. A 1.0% fee with minimum 0.25 on a 12.00 payment. What is the fee? *Answer: 1.0% is 0.12, below the minimum, so 0.25.*
2. Which direction does a withdrawal fee run for the acquirer? *Answer: the acquirer is credited the amount plus the fee.*
`,
    1: `The merchant pays interchange, a **scheme fee** and the acquirer's **markup**. **Interchange-plus** pricing shows all three. **Blended** pricing hides them in one rate, which overcharges cheap payments and undercharges dear ones. Which is better depends on the merchant's mix of cards and countries, so compare both on real sales.

A participant that fails to fund a net debit by the **value date** also pays: interest, cost recovery and a daily assessment, often worked out only after the debt is cleared.

## A worked comparison (all rates invented)

A shop takes two kinds of payment.

| Card type | Interchange | Scheme fee | Markup | Per payment on average |
|---|---|---|---|---|
| Domestic debit, 30.00 | 0.20% | 0.05% | 0.20% + 0.10 | 0.060 + 0.015 + 0.060 + 0.10 = **0.235** |
| International credit, 50.00 | 1.50% | 0.15% | 0.20% + 0.10 | 0.750 + 0.075 + 0.100 + 0.10 = **1.025** |

The same shop is offered a blended price of 1.00% + 0.10 on everything:

| Card type | Blended fee |
|---|---|
| Domestic debit, 30.00 | 0.30 + 0.10 = **0.40** |
| International credit, 50.00 | 0.50 + 0.10 = **0.60** |

Domestic debit pays 0.165 more than its real cost under blended, and international credit pays 0.425 less.

### Whole month, 700 domestic and 300 international payments

- Interchange-plus: 700 x 0.235 = 164.50, plus 300 x 1.025 = 307.50, total **472.00**.
- Blended: 700 x 0.40 = 280.00, plus 300 x 0.60 = 180.00, total **460.00**.

Blended is cheaper by 12.00 on this mix. If the shop sold only domestic debit (1,000 payments of 30.00): interchange-plus is 235.00 and blended is 400.00, so blended costs **165.00** more. The best choice flips with the mix. That is why you compare on real sales and review again when the mix changes.

## Late funding costs

A participant that does not fund its net debit by the value date pays interest for each day, plus extra fees. Invented example: net debit 100,000.00, funded 2 days late at 0.02% a day: 100,000 x 0.0002 x 2 = **40.00** interest, plus cost recovery and an assessment. The lesson: treat the value date as a hard deadline.

## Common mistakes

- **Choosing blended because it is simple.**
- **Comparing prices on a different mix to the real one.**
- **Ignoring the flat part on small payments.**

## Check yourself

1. In the example, which card type is overcharged by blended pricing? *Answer: domestic debit.*
2. Why compare on real sales? *Answer: the better price depends on the merchant's mix of cards.*
`,
    2: `**Clearing** has three steps. The acquirer **submits** a file of first presentments. The clearing system **acknowledges** the groups it accepted. The issuer is **notified** of the accepted messages, and the acquirer of any chargebacks.

A sale must be presented within its **window** (shorter for electronic capture than for manual). Files go out in **cycles**; one sent after the last **cut-off** settles a day later.

## A file in pictures (invented)

| Part | Content |
|---|---|
| Header | File id F-0412, date, sender |
| Group 1 | 3 sales |
| Group 2 | 2 sales |
| Trailer | Count: 5 messages, total 410.00 |

The system checks that the header and trailer are valid, the file id is new, and the trailer count matches the messages.

## Timing example

Cut-off is 18:00 (invented). A file sent at 17:50 is in today's cycle, so it settles in the normal time. The same file sent at 18:10 waits for tomorrow's cycle and settles a day later. A merchant who sends everything at 18:10 every day is paid one day late every day.

## Windows

If electronic capture has a window of 7 days (invented) and a sale was made on Monday, it must be presented by the following Monday. Sent on Tuesday, it is rejected as expired and **cannot be collected through clearing**.

## What each side sees

| Step | Acquirer sees | Issuer sees |
|---|---|---|
| Submit | File sent | Nothing yet |
| Acknowledge | Which groups were accepted | Nothing yet |
| Notify | Chargebacks, if any | The accepted messages |

## Common mistakes

- **Sending after the cut-off and expecting same-day settlement.**
- **Assuming "sent" means "accepted".**

## Check yourself

1. A file is sent after the last cut-off. When does it settle? *Answer: a day later.*
2. What does the clearing system do after the file arrives? *Answer: it acknowledges the groups it accepted.*
`,
    3: `A file is rejected whole for a repeated file id, a bad header or trailer, or a trailer count that does not match. A message is rejected for a duplicate, an expired sale or a bad field. If every message is rejected, so is the file.

Rejected items are **never paid**. Fix them and send them again in a **new** file, inside the window. An expired sale cannot be collected through clearing at all, which is why rejection reports are read every day.

## Worked examples (invented)

| Situation | Result | What to do |
|---|---|---|
| File F-0412 sent twice | Second one rejected whole: repeated file id | Do nothing, the first is already in. Check it was accepted |
| Trailer says 6 messages, file has 5 | File rejected whole | Correct the count and send as a **new** file with a **new** id |
| One sale has a bad currency | That message rejected, 4 others accepted | Fix and resend that sale in a new file |
| One sale presented after its window | That message rejected as expired | Cannot be collected. Consider the loss |
| All 5 messages are duplicates | Every message rejected, so the file is rejected | Check why you sent duplicates |

## The cost of not reading the report

A merchant's file of 5 sales (410.00 total) is partly rejected: 1 sale of 120.00 for a bad field. Nobody reads the rejection report. The 120.00 is never paid. Seven days later the sale is also expired, and cannot be collected at all. A simple daily check would have recovered it.

## A daily routine

1. Fetch the acknowledgement and rejection report for each file sent.
2. Count: accepted + rejected = sent?
3. Fix each rejected message and put it in the next file.
4. Record each fix.
5. Escalate anything near its window.

## Common mistakes

- **Resending a rejected file with the same id.**
- **Not reading the rejection report.**
- **Fixing the message but missing the window.**

## Check yourself

1. A trailer count does not match. What is rejected? *Answer: the whole file.*
2. Where do you send a corrected sale? *Answer: in a new file, with a new file id, inside the window.*
`,
    4: `At the settlement cut-off the system adds every credit and debit into one **net position** and sends a **settlement advice** with the **value date**. Funds move on bank days only, so weekends and holidays push the date.

The advice is one number. To reconcile, add the cycle summaries yourself, then explain every gap between your own total and the advice: **rejected** sales, **fees**, **chargebacks**, timing and currency. A gap you cannot explain is a break to investigate.

## A worked reconciliation (invented)

| Line | Amount |
|---|---|
| Cycle 1 summary | 4,200.00 |
| Cycle 2 summary | 3,850.00 |
| Cycle 3 summary | 5,100.00 |
| **Your total of the cycles** | **13,150.00** |
| Rejected sale (expired) | -120.00 |
| Fees | -91.00 |
| Chargeback | -75.00 |
| **Expected net** | **12,864.00** |
| Settlement advice | 12,864.00 |
| **Gap** | **0.00** |

Check: 13,150 - 120 = 13,030; 13,030 - 91 = 12,939; 12,939 - 75 = 12,864 ✔.

### Now a break

Same day, but the advice says 12,834.00. The gap is **30.00**.

| Step | Finding |
|---|---|
| Is it a known item? | No fee, chargeback or rejection of 30.00 |
| Timing? | No, all cycles are in this day |
| Currency? | All sales are in one currency |
| Look for a 30.00 item | A sale of 30.00 is missing from cycle 2's detail |
| Result | The sale was in the cycle summary but not in the advice. Raise a query |

You cannot close a break by guessing. Find the item or raise a query with the provider.

## Weekends

A net position cut on Friday evening has a value date of Monday if the bank is closed at weekends. A shop owner who looks for the money on Saturday has not been underpaid.

## Common mistakes

- **Accepting the advice without adding the cycles.**
- **Netting two errors that cancel out.** A +30 and a -30 hide two problems.
- **Ignoring small breaks.** Small breaks grow.

## Check yourself

1. Which items explain gaps? *Answer: rejected sales, fees, chargebacks, timing and currency.*
2. What do you do with a gap you cannot explain? *Answer: treat it as a break and investigate, raising a query if needed.*
`,
    5: `Disputes move money at each step. **First presentment** credits the acquirer; the **first chargeback** credits the issuer; the **second presentment** credits the acquirer again; an **arbitration chargeback** credits the issuer again. Then either side may file an **arbitration case**: the scheme rules, and the loser pays filing and administrative fees. Anyone who broke the dispute rules also pays a **technical violation** fee each time.

If there is no chargeback reason but another participant's rule breach caused a loss, a **compliance case** is the route.

## The ladder with invented numbers

A sale of 200.00. For simplicity, interchange is 3.00, so the acquirer is credited 197.00.

| Step | Credits | Acquirer's running position |
|---|---|---|
| First presentment | Acquirer +197.00 | +197.00 |
| First chargeback | Issuer | 0.00 |
| Second presentment | Acquirer +197.00 | +197.00 |
| Arbitration chargeback | Issuer | 0.00 |
| Arbitration case | The scheme rules | Winner is paid, loser pays fees |

If arbitration filing and administrative fees are 500.00 (invented), then arguing over a 200.00 sale is a poor use of money for either side, unless a principle or a pattern is at stake. Most cases stop at a lower rung.

## Technical violation

An acquirer sends a second presentment with a late date. The issuer points to the rule. The acquirer pays a technical violation fee (invented 50.00) for that breach, **every time** it happens, whatever the result. Breaking the rules costs money even when the case is good.

## Compliance case

A participant's rule breach caused a loss, but there is no chargeback reason, for example a wrongly formatted record that the other side could not process. A compliance case asks the scheme to decide who bears the loss.

## Common mistakes

- **Escalating small cases.**
- **Missing a rung's deadline.**
- **Mixing up whose position moves at each step.**

## Check yourself

1. Who is credited by the arbitration chargeback? *Answer: the issuer.*
2. Why stop short of arbitration on a 200.00 sale? *Answer: the fees are likely to be higher than the sale.*
`,
  },
  append: [
    { title: "A month of statements", md: `Pull the lessons together on one invented month for a small shop.

## The month in numbers (all invented)

| Item | Count | Amount |
|---|---|---|
| Sales | 1,000 | 36,000.00 |
| Refunds | 20 | 600.00 |
| Chargebacks | 3 | 270.00 |
| Fees (interchange-plus) | | 472.00 |
| Chargeback fee | 3 x 15.00 | 45.00 |

## Expected payout

36,000 - 600 - 270 - 472 - 45 = 34,613.00.

Check: 36,000 - 600 = 35,400; 35,400 - 270 = 35,130; 35,130 - 472 = 34,658; 34,658 - 45 = **34,613.00**.

## What to compare

1. **Statement vs your own system.** Sales count and total.
2. **Fee check.** Recompute fees on a sample of 20 payments.
3. **Refunds and chargebacks.** Each one is on both sides.
4. **Payout vs bank.** The amount, the date and the reference.
5. **Open items.** Anything missing or late.

## A monthly checklist

- All files acknowledged, no unread rejections.
- Fees match the contract on a sample.
- Chargebacks have evidence submitted or a reason not to.
- Value dates match bank credits.
- Breaks are listed with an owner and a date.

## Check yourself

1. In the month above, what is the payout? *Answer: 34,613.00.*
2. Why recompute fees on a sample? *Answer: errors in the rate or the card type are found only by checking.*
` },
    { title: "Ten questions to practise", md: `Answer from the lessons. Use the labs for the practice.

1. A 1.0% fee with a minimum of 0.25 on 8.00. Fee? *Answer: 0.25, because 0.08 is below the minimum.*
2. Purchase 200.00, interchange 3.00. What is the acquirer credited? *Answer: 197.00.*
3. Cash withdrawal 100.00, fee 2.00. What is the acquirer credited? *Answer: 102.00.*
4. Which pricing hides the three parts of the fee? *Answer: blended.*
5. Who gains from blended pricing on international credit? *Answer: the merchant, who pays less than the real cost.*
6. A file's trailer count is wrong. Result? *Answer: the whole file is rejected.*
7. Can an expired sale be collected through clearing? *Answer: no.*
8. Cycles total 10,000.00, fees 50.00, chargeback 25.00, no other items. Expected advice? *Answer: 9,925.00.*
9. The advice is 9,900.00. What is the gap and what do you do? *Answer: 25.00 unexplained, so a break to investigate.*
10. Who pays in arbitration? *Answer: the loser pays filing and administrative fees.*

## Use the labs

Open the fee lab to compare shapes, the clearing lab to walk the ladder and the reconciliation task to find the break.
` },
  ],
  quiz: [
    ["A fee is 1.0% with a minimum of 0.25. What is the fee on a 12.00 payment?", ["0.12", "0.25", "1.20", "2.50"], 1, "1.0% of 12.00 is 0.12, below the minimum, so the minimum applies."],
    ["Purchase of 200.00 with interchange of 3.00. What is the acquirer credited?", ["203.00", "197.00", "200.00", "3.00"], 1, "On a purchase the fee is subtracted."],
    ["Cycles total 10,000.00. Fees are 50.00 and a chargeback is 25.00. What advice do you expect?", ["10,075.00", "9,925.00", "9,950.00", "10,000.00"], 1, "10,000 - 50 - 25 = 9,925."],
    ["A file's trailer count does not match its messages. What happens?", ["Only the last message is rejected", "The whole file is rejected", "It is paid anyway", "It waits for the next cycle"], 1, "A bad trailer count rejects the file whole."],
    ["Why can blended pricing cost more on cheap payments?", ["Because it adds a hidden fee", "Because one rate is spread over all payments, so cheap ones pay more than their real cost", "Because it ignores chargebacks", "Because it is paid later"], 1, "A single rate overcharges cheap payments and undercharges dear ones."],
  ],
};
