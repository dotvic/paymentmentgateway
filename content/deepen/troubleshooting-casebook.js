"use strict";
// Troubleshooting casebook, deepened. Own wording. All cases, ids, amounts and logs are invented teaching examples.
module.exports = {
  id: "troubleshooting-casebook",
  minutes: 110,
  summary: "A repeatable order for finding what went wrong in a payment: read the outcome, check timing, match ids, check data shape, keys and state, then act and record, with ten worked cases, evidence tables and a one-page method.",
  replace: {
    0: `When a payment misbehaves, the urge is to guess. Resist it. Write down the symptom in one line (customer charged twice, sale declined with no network, payout lower than expected) and collect the trace: the messages, their order and their times. Most problems are explained by one line in the trace that does not match what you assumed.

![A repeatable order for troubleshooting](/diagrams/triage-order.svg "Six steps: symptom, outcome and timing, ids and order, data shape, keys and state, then the smallest safe action written down.")

## Why a method

Under pressure, people jump to the first theory ("it must be the network") and change things. Changes without evidence make the fault harder to find, and sometimes make it worse. A method gives you the same calm order every time.

## The six steps in one table

| Step | Question | What to collect |
|---|---|---|
| 1 Symptom | What exactly is wrong, for whom, since when? | One line, an example payment |
| 2 Outcome and timing | What was the result code, and how long did each step take? | Response codes, timestamps |
| 3 Ids and order | Do both sides quote the same identifiers, in the right order? | Trace numbers, request ids, event ids |
| 4 Data shape | Is the message well formed and correctly interpreted? | The raw message, lengths, character set, amount, time zone |
| 5 Keys, proof and state | Do keys and counters match? Is the payment in a state that allows this action? | Key versions, authentication results, payment state |
| 6 Act and record | What is the smallest safe fix? | The change, the cause, how to spot it sooner |

## A good symptom line

| Weak | Strong |
|---|---|
| "Payments are broken" | "Since 09:10 UTC, sales at terminal T0042 return error 96 about one time in three. Other terminals are fine" |
| "A customer is angry" | "Customer C77 was charged 45.00 twice on 3 December. Payment ids P1 and P2" |

The strong line already tells you where to look: one terminal, one customer, one time.

## Evidence before theory

Write what you **know** (facts from logs), what you **assume** (things you believe but have not seen), and what you **need** to find out. Treat assumptions as the places a fault hides.

## Common mistakes

- **Changing settings before reading the trace.**
- **A symptom so vague nobody can test it.**
- **Fixing the first thing that looks odd.** It may be harmless.

## Check yourself

1. What is the first thing to write down? *Answer: the symptom in one line.*
2. Why separate facts from assumptions? *Answer: assumptions are where the fault often hides.*
`,
    1: `Read the result code first. Is it final (a decline that will not change), retryable, or unknown? A timeout is **unknown**, not failed: money may have moved. Answers that arrive after your timeout are still real, so never drop them; reverse or reconcile them.

When you retry after a timeout, reuse the same request id so the other side can recognise a repeat.

## Three kinds of outcome

| Kind | Examples | What it means | Action |
|---|---|---|---|
| Final | Stolen card, closed account, expired card | Will not change | Do not retry. Ask for another method |
| Retryable | Insufficient funds, temporary issuer problem | May succeed later | Retry later within limits |
| Unknown | Timeout, no answer, host error | Money may have moved | Look up, reverse, or retry with the same id |

## Timing tells a story (invented trace)

| Time | Event |
|---|---|
| 10:00:00.000 | Terminal sends sale, trace 000417 |
| 10:00:00.120 | Acquirer host receives it |
| 10:00:00.450 | Host sends to the issuer |
| 10:00:08.500 | Issuer answers: approved |
| 10:00:08.700 | Host sends the answer to the terminal |
| 10:00:05.000 | Terminal gives up (timeout 5 seconds) |

The issuer was slow (8 seconds), and the terminal's limit was 5 seconds. The sale **was approved** but the terminal thought it failed. The terminal must reverse, and the time limit should be reviewed.

## Late answers

An answer after the timeout is still real. If the terminal has already shown "declined" to the customer and sent a reversal, the late approval must be matched with the reversal and cancelled. Never drop it: a dropped late approval leaves a hold or a charge with no sale.

## Checks

- Which step took the time? Compare timestamps at each hop.
- Is the clock the same on both sides? A clock that is minutes off makes timelines misleading.
- Was the outcome recorded anywhere (a log, a database, a webhook)?

## Common mistakes

- **Treating a timeout as a decline.**
- **Retrying with a new request id.**
- **Setting timeouts shorter than the normal slowest response.**

## Check yourself

1. In the trace, why did the terminal think the sale failed? *Answer: its 5 second timeout expired before the 8.5 second answer.*
2. What should happen to the late approval? *Answer: it is matched with the reversal and cancelled, not dropped.*
`,
    2: `Many faults are two sides quoting different identifiers: a reversal that names the wrong original trace number, a request id reused for a different cart, a counter that does not go up. Compare the identifiers on both sides. Also assume events can arrive out of order, and decide by the event's own time or state, not by arrival.

## Which ids matter

| Id | Who sets it | Used for |
|---|---|---|
| Request id | The client | Recognising a repeat |
| Trace number | The terminal | Matching a response to a request |
| Retrieval reference | The acquirer | Finding the transaction later |
| Payment id | The platform | Everything else about the payment |
| Event id | The sender of a webhook | Handling each event once |
| Counter | The card or device | Replay protection |

## Case: the reversal with no match (invented)

| Message | Trace | Amount |
|---|---|---|
| Sale | 000417 | 45.00 |
| Reversal | 000471 | 45.00 |

The reversal quotes trace 000471, not 000417. Two digits are swapped. The host cannot find an original and answers "no matching transaction". The sale stays approved.

**Fix:** the terminal must store and reuse the original's values, not rebuild them.

## Case: out of order events (invented)

| Arrival | Event | Event time |
|---|---|---|
| 1 | "refunded" | 10:05 |
| 2 | "paid" | 10:00 |

A handler that applies events in arrival order sets the final state to "paid", although the refund happened later. A better handler compares event times or checks the current state from the source before applying.

## Case: the reused request id (invented)

A shop reuses request id R9 for a second basket of 80.00 after the first basket of 30.00 was abandoned. The platform sees R9 again with a different amount and **refuses** it as a mismatch. The customer sees an error. The fix is a new id for each new intent.

## Checks

1. Put both sides' logs next to each other. Highlight each id.
2. Do they match exactly, character by character?
3. Is any id reused for something different?
4. Are events applied in the right order?

## Common mistakes

- **Comparing ids by eye.** Use search.
- **Trusting arrival order.**

## Check yourself

1. In the reversal case, what is wrong? *Answer: the reversal quotes the wrong trace number.*
2. Why compare event times rather than arrival order? *Answer: events can arrive out of order.*
`,
    3: `A message can be correct in meaning and still unreadable: a length prefix that counts the wrong bytes, a bitmap that announces a field that is not there, a fixed length field that is too short, ASCII read as EBCDIC, an amount shown with the wrong number of decimals, or a date in another time zone. The first parse error is often far from the real cause, so look backwards for the first byte that is off.

## Shape faults and what they look like

| Fault | Symptom |
|---|---|
| Wrong length prefix | Later fields are misread, an odd letter appears in a numeric field |
| Bitmap and fields disagree | A required field is missing, or text is read as the wrong field |
| Fixed field too short | Everything after is shifted |
| Wrong character set | Digits show as odd symbols |
| Wrong decimal places | The amount is ten or a hundred times too big or small |
| Time zone | A cut-off missed, a payment on the wrong day |

## Case: the amount that is 100 times too big (invented)

A host log shows an amount of 4500.00 for a coffee. The terminal receipt says 45.00.

- The terminal sent \`000000004500\` (45.00 in minor units).
- The host's parser assumed the currency has no decimals (as for yen) and read it as 4,500.
- Currency in the message: 978 (euro, two decimals). The host's table was wrong for this terminal's profile.

**Cause:** the currency exponent lookup. **Fix:** correct the table and reprocess affected payments.

## Case: the shifted message (invented)

Looking at a broken request, you find the card number field prefix says 17 digits but the card has 16. Everything afterwards is shifted by one character. The visible symptom is a letter in the trace number field, three fields later.

**Method:** do not fix the visible symptom. Walk the message from the start, field by field, and stop at the first field that does not fit.

## Case: the day that moved (invented)

A merchant's batch closes at 23:50 local time. The processor's cut-off is midnight UTC, which is 01:00 local. Sales between 23:00 and 01:00 local land in different settlement days than the merchant expected, and the daily report does not match the bank.

**Cause:** time zone. **Fix:** agree one time zone for cut-offs and reports and show it on the report.

## Checks

- Look at the **raw bytes**, not just the parsed view.
- Check lengths and the first anomaly.
- Compare the amount and currency with the receipt.
- Check the character set at each interface.
- Check which time zone each timestamp uses.

## Common mistakes

- **Trusting the parsed view.** A parser may hide the error.
- **Fixing the last symptom.**

## Check yourself

1. In the first case, what caused the amount to be 100 times too big? *Answer: the host used the wrong currency exponent.*
2. Where do you start with a shifted message? *Answer: at the first field that does not fit.*
`,
    4: `Check key versions and counters when cryptographic checks fail across a group of cards. Check authentication results before blaming a dispute outcome: approval is not proof. Finally check state: a settled payment cannot be voided, a held amount is not paid out yet, and a dispute deadline is strict.

## Keys and counters

| Symptom | Likely cause |
|---|---|
| Every PIN fails after a key change | Key version mismatch between parties |
| Cryptogram checks fail for one batch of cards | A key for that batch was loaded wrongly |
| Cryptogram fails for one card only | Counter out of step, or a damaged card |
| MAC errors on every message from one terminal | Wrong MAC key or wrong byte range |

Look for **groups**: one terminal, one issuer, one batch. A group points to a shared key or setting.

## Proof

A dispute outcome depends on proof. **Approval is not proof** of who made the payment. Check:

| Question | Where to look |
|---|---|
| Was the cardholder authenticated? | 3-D Secure result, PIN verified flag |
| Who took the liability? | The authentication result and the dispute rules |
| Do we have the evidence? | Delivery proof, login records, earlier undisputed payments |

### Case: the lost dispute (invented)

A merchant loses a fraud chargeback of 120.00. The merchant says: "It was approved!" The record shows no 3-D Secure, no matching delivery address and a guest checkout. Approval only meant the issuer had enough balance and no rule blocked it.

**Lesson:** the authorisation says the issuer accepted the payment, not that the cardholder made it.

## State

Every payment has a state, and each action needs a state that allows it.

| Action | Allowed when | Otherwise |
|---|---|---|
| Void | Before settlement | Refund instead |
| Capture | Authorised and not expired | Re-authorise |
| Refund | Settled and not fully refunded | Void, or reject |
| Payout | Funds available | Wait |
| Respond to a dispute | Before the deadline | Lost by default |

### Case: the void that failed (invented)

A cashier tries to void yesterday's sale. The terminal says "unable to locate". The batch closed overnight, so the sale is no longer open. The right action is a refund.

### Case: the payout lower than expected (invented)

A merchant expects 10,000.00 and receives 8,350.00.

| Item | Amount |
|---|---|
| Sales settled | 10,000.00 |
| Fees | -180.00 |
| Refunds | -250.00 |
| Chargeback and fee | -135.00 |
| Reserve held | -1,085.00 |
| **Paid** | **8,350.00** |

Check: 10,000 - 180 - 250 - 135 - 1,085 = 8,350 ✔. Each line has an explanation. A "missing" 1,650.00 is fully accounted for.

## Common mistakes

- **Blaming the issuer for a lost dispute.**
- **Not checking the state before an action.**
- **Ignoring groups in key faults.**

## Check yourself

1. Why does "approved" not win a fraud dispute? *Answer: approval does not prove who made the payment.*
2. In the payout case, what is the biggest deduction? *Answer: the reserve held, 1,085.00.*
`,
    5: `Choose the smallest safe action: retry with the same id, reverse, refund or stop. Then record cause, fix and how you would spot it sooner next time. The casebook flowchart puts the eight steps on one page; download it and keep it near your desk.

## The smallest safe action

| Situation | Smallest safe action |
|---|---|
| Unknown outcome | Look it up. If not found, retry with the same id |
| Duplicate charge | Void or refund the duplicate |
| Hold with no sale | Reverse |
| Wrong amount | Reverse or void, then redo correctly |
| Terminal misconfigured | Fix the configuration. Do not change messages by hand |
| Key mismatch | Check versions. Do not "try keys" at random |

"Smallest" means the change that fixes the problem with the least risk of new harm. Doing nothing is sometimes the right action, with monitoring.

## Writing it down

A short record helps the next person.

| Field | Example (invented) |
|---|---|
| Symptom | Duplicate charges at one shop on 3 December |
| Cause | A new sale was allowed while a reversal was unanswered |
| Evidence | Trace 000900 and 000901, logs attached |
| Fix | Block new sales until the reversal is answered |
| Affected | 14 payments of 31.50 each. All refunded |
| Spot sooner | Alert on two payments of the same amount to one card within two minutes |

## Preventing the next one

For each case, ask: could a test, an alert or a rule have caught this earlier? Add it.

## Common mistakes

- **Fixing and forgetting.**
- **Not telling the people affected.**
- **Several changes at once.**

## Check yourself

1. What is the smallest safe action for a hold with no sale? *Answer: reverse it.*
2. What goes in a record? *Answer: symptom, cause, evidence, fix, who was affected and how to spot it sooner.*
`,
  },
  append: [
    { title: "Four more worked cases", md: `Use the six-step order on each case. Cover the answer and try first.

## Case A: declined with no network (invented)

**Symptom:** a shop reports that every card sale at one terminal is declined with "network error", although other terminals work.

1. **Outcome and timing:** the terminal's logs show no outgoing messages at all.
2. **Ids:** none sent.
3. **Data shape:** n/a.
4. **Keys and state:** the terminal's profile has been reset, and the host address is blank.

*Answer: the terminal lost its configuration (power cut or update). Reload the profile and test with a small sale. Record it and add a check that profiles are saved.*

## Case B: charged twice (invented)

**Symptom:** customer C77 charged 45.00 twice.

1. **Outcome and timing:** first request timed out at 5 seconds. A second request was sent 2 seconds later.
2. **Ids:** the second request had a new request id.
3. Both were approved.

*Answer: the client retried with a new id. Refund one payment. Fix: retry with the same request id. Add a test that checks a timeout followed by a retry creates one payment.*

## Case C: payout lower than expected (invented)

**Symptom:** the merchant expected 5,000.00 and was paid 4,200.00.

1. Add the lines: fees 90.00, refunds 300.00, a chargeback 100.00 plus a fee 20.00, reserve 290.00.
2. 5,000 - 90 - 300 - 100 - 20 - 290 = 4,200.

*Answer: no fault. Every line is explained. Send the merchant the breakdown, and explain the reserve.*

## Case D: webhooks stop (invented)

**Symptom:** since 14:00 the shop has not received "paid" events, so orders stay pending.

1. **Outcome:** payments succeed on the platform.
2. **Timing:** the platform shows deliveries failing with a 500 error from the shop's endpoint since 14:00.
3. **Data shape:** the shop deployed a new version at 13:55. Its handler now fails to parse the event.
4. **Fix:** roll back, then replay the missed events.

*Answer: a deployment broke the handler. Roll back, replay the events (they are idempotent by event id), and add a test that sends a sample event to every new version.*

## A table of what each case needed

| Case | First useful fact | Fix |
|---|---|---|
| A | No outgoing messages | Reload profile |
| B | A new request id on retry | Same id on retry |
| C | A line-by-line payout breakdown | No fault, explain |
| D | A deployment at 13:55 and 500 errors | Roll back and replay |

## Check yourself

1. In case B, what should have been reused? *Answer: the same request id.*
2. In case C, is there a fault? *Answer: no, every line is explained.*
` },
    { title: "Your one-page method", md: `Finish with a method you can keep at your desk.

## The one-page method

1. **Write the symptom** in one line: what, who, since when, one example id.
2. **Collect the trace:** messages, order, times, both sides.
3. **Read the outcome:** final, retryable or unknown?
4. **Check timing:** which hop was slow? Did answers arrive late?
5. **Match ids:** request id, trace number, payment id, event id. Both sides, character by character.
6. **Check order:** are events applied in the right order?
7. **Check data shape:** raw bytes, lengths, character set, amount and exponent, time zone. Find the first anomaly.
8. **Check keys and counters:** versions, groups, replay.
9. **Check proof and state:** was the cardholder authenticated? Is the payment in a state that allows the action?
10. **Act:** the smallest safe action, with the same id where a retry is needed.
11. **Record:** cause, fix, who was affected, how to spot it sooner.

## Habits that help

- **Ask for the raw data**, not a description.
- **Change one thing at a time.**
- **Say what you know and what you assume.**
- **Keep a log of what you tried.**
- **Tell customers early** if they are affected.
- **Look for groups:** one terminal, one issuer, one version, one time.

## Ten quick questions

Answer from the lessons.

1. A request times out. What is the outcome? *Answer: unknown.*
2. What id do you use when you retry? *Answer: the same one.*
3. An approval arrives after the timeout. What do you do? *Answer: match it with the reversal and cancel it. Do not drop it.*
4. A reversal is rejected for no match. What do you check first? *Answer: the trace number it quotes.*
5. Digits appear as symbols. What do you suspect? *Answer: a character set mismatch.*
6. An amount is 100 times too large. What do you check? *Answer: the currency exponent.*
7. Every PIN fails after a key change. What do you suspect? *Answer: a key version mismatch.*
8. A fraud dispute is lost although the payment was approved. Why? *Answer: approval does not prove who made the payment.*
9. A void fails the next day. Why? *Answer: the batch closed, so the sale has settled. Use a refund.*
10. A payout is lower than expected. What do you do? *Answer: add the lines: sales, fees, refunds, chargebacks and reserve, and see if every difference is explained.*

## The casebook

Open the casebook decks, pass any deck, pass all six, and get a perfect deck. Use the one-page method on each case.

## Check yourself

1. Which two habits matter most under pressure? *Answer: change one thing at a time, and write down what you know and assume.*
2. What do you record at the end? *Answer: cause, fix, who was affected and how to spot it sooner.*
` },
  ],
  quiz: [
    ["A terminal gives up after 5 seconds but the issuer answers approved at 8.5 seconds. What should the terminal do?", ["Ignore the answer", "Reverse, because the sale was approved but it already told the customer it failed", "Charge again", "Close the batch"], 1, "The late approval is real, so it must be reversed."],
    ["A payout of 10,000.00 sales has fees 180.00, refunds 250.00, a chargeback and fee 135.00 and a reserve 1,085.00. What is paid?", ["8,350.00", "9,000.00", "8,000.00", "10,000.00"], 0, "10,000 - 180 - 250 - 135 - 1,085 = 8,350."],
    ["The event 'refunded' (time 10:05) arrives before the event 'paid' (time 10:00). What is the right final state?", ["Paid", "Refunded", "Pending", "Failed"], 1, "The later event time is the refund, so the final state is refunded, whatever the arrival order."],
    ["A host log shows 4500.00 for a 45.00 sale. What is the most likely cause?", ["The card expired", "A wrong currency exponent in the host", "A timeout", "A wrong PIN"], 1, "A hundredfold error points to decimal places."],
    ["Which action is wrong for an unknown outcome?", ["Look the payment up", "Retry with the same request id", "Retry with a new request id", "Send a reversal"], 2, "A new id can create a second payment."],
  ],
};
