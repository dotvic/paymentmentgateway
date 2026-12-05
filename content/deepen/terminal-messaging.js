"use strict";
// Terminal messaging, deepened. Own wording. All values are invented teaching examples.
module.exports = {
  id: "terminal-messaging",
  minutes: 130,
  summary: "How terminals and acquirer hosts talk: message types, data elements, lost answers and reversals, voids, tips and offline sales, closing the day, routing, netting and the acquirer's risk, with worked messages, a response-code guide and a troubleshooting lesson.",
  replace: {
    0: `A message type has four digits: version, **class** (authorisation, financial, reversal, reconciliation, network management), **function** (request, response, advice, notification) and **origin**. 0210 is a financial response, 0400 a reversal request. A **request** may be refused; an **advice** tells the host something already happened and can only be accepted.

A **bitmap** says which numbered **data elements** follow: processing code, amount, trace number, entry mode, condition code, terminal and merchant IDs, chip data, response code. A wrong value in one is the most common reason a test fails.

## Reading the four digits

| Digit | Meaning | Examples |
|---|---|---|
| 1st | Version of the standard | 0 for the older, widely used one |
| 2nd | Class | 1 authorisation, 2 financial, 4 reversal, 5 reconciliation, 8 network management |
| 3rd | Function | 0 request, 1 request response, 2 advice, 3 advice response |
| 4th | Origin | Who sent it: acquirer, issuer, or a repeat of an earlier message |

So **0200** is a financial request. **0210** is its response. **0400** is a reversal request, **0420** a reversal advice. **0800** is a network management request, such as a sign-on or an echo test to check the line is alive.

Different hosts use different subsets and sometimes their own meanings. Always read the host's specification.

## Data elements you meet most often

| Element | Content | Example (invented) |
|---|---|---|
| DE2 | Card number | 411111xxxxxx1111 (masked in logs) |
| DE3 | Processing code | 000000 for a purchase, 200000 for a refund |
| DE4 | Amount, minor units, twelve digits | 000000001250 for 12.50 |
| DE11 | System trace number | 000417 |
| DE22 | How the card was read | chip, tap, stripe, manual |
| DE25 | Condition code | normal, customer not present |
| DE37 | Retrieval reference | 612905000417 |
| DE39 | Response code | 00 approved, 51 insufficient funds |
| DE41 / DE42 | Terminal and merchant IDs | T0001, M000123 |
| DE55 | Chip data (a block of tag-length-value) | the cryptogram and flags |

The bitmap at the start says which of these are present. A bit for an absent element is zero.

## Worked example: a sale and its answer (invented)

Request 0200: DE3 = 000000, DE4 = 000000001250, DE11 = 000417, DE22 = chip, DE41 = T0001, DE42 = M000123, DE55 = chip data.

Response 0210: the same trace number 000417, DE39 = 00, DE38 an approval code such as 8K21Z.

The terminal matches the response to its request using the **trace number** and the terminal ID. A response with another trace number belongs to a different request and must be ignored.

## Common mistakes

- **Amount with a decimal point.** Use minor units, fixed length.
- **Reusing a trace number** while a request is still unanswered.
- **Reading a response code as a decision about the card only.** It can mean a host fault.

## Check yourself

1. What is 0420? *Answer: a reversal advice.*
2. How do you match a response to its request? *Answer: by the trace number and terminal identifier.*
3. How is 12.50 carried in DE4? *Answer: as 000000001250.*
`,
    1: `A sale goes out, the line drops. The host may have approved. The terminal must send a **reversal** carrying the original's trace number and amount, **repeat it until answered**, and send nothing else first, not even a batch close. A reversal is a technical undo, not a refund.

A **void** cancels a sale in the open batch and must repeat the original's amount, trace number, time and reference exactly. After the batch closes, refund instead.

## The three outcomes of a lost answer

| What happened | The host's state | What the customer might see |
|---|---|---|
| Request never reached the host | Nothing recorded | No hold |
| Host approved, answer lost | Approved, hold placed | A hold for goods not received |
| Host declined, answer lost | Declined | Nothing |

The terminal cannot tell the first two apart. It must act as if the second is true.

## The reversal rule

1. Store the reversal **before** sending it, so it survives a power cut.
2. Send it with the original's key fields: trace number, amount, time, reference.
3. Repeat it until the host answers. A reversal of something that never happened is harmless: the host replies that it found nothing to reverse.
4. Send **nothing else** until it is answered. A new sale before the reversal could be declined for lack of funds because the hold is still there.

### Worked example (invented)

| Time | Message | Result |
|---|---|---|
| 10:00:00 | 0200 sale 45.00, trace 000417 | No answer |
| 10:00:30 | 0400 reversal, trace 000417, 45.00 | No answer |
| 10:01:00 | 0400 repeat | 0410 answer: reversed |
| 10:01:10 | 0200 new sale attempt, trace 000418 | Allowed now |

## Void versus reversal

| | Void | Reversal |
|---|---|---|
| Who decides | The merchant | The terminal, automatically |
| When | The sale is complete and the batch is open | The outcome is unknown or failed |
| Needs | The original's amount, trace number, time and reference, all exact | The same key fields |
| After the batch closes | Not possible. Use a refund | Not applicable |

### Why a void returns "unable to locate"

The host looks up the original by its fields. If **any** field differs (amount typed again with a tip, a new trace number, a different time), it finds nothing. The fix is to send the stored original values, not to retype them.

## Common mistakes

- **Not storing the reversal first.**
- **Giving up after one attempt.**
- **Sending another sale while a reversal is outstanding.**
- **Retyping the amount on a void.**

## Check yourself

1. Why repeat a reversal? *Answer: because the first may be lost too, and a reversal of nothing is harmless.*
2. After the batch has closed, what replaces a void? *Answer: a refund.*
3. What is the likely cause of "unable to locate"? *Answer: a field differs from the original.*
`,
    2: `A tip is added after approval: the final amount is **base plus tip**, carried as separate values. A terminal may approve small sales **offline** up to the **floor limit** and must send an **advice** before closing. At close the terminal sends totals (count and amount of sales and refunds). If the host disagrees it answers with a mismatch; the terminal then **uploads** its transactions and closes again with a later-attempt code. Leaving a batch open for days leaves money unsettled.

![Closing the day on a terminal](/diagrams/close-the-day.svg "The terminal sends totals at close. If the host agrees the batch closes. If not, the terminal uploads its transactions and closes again with a later-attempt code.")

## Tips in numbers (invented)

A restaurant sale is approved for 50.00. The customer writes a 10.00 tip.

| Field | Value |
|---|---|
| Base amount | 50.00 |
| Tip | 10.00 |
| Final amount | 60.00 |

The terminal sends an adjustment with the original's reference. The host replaces 50.00 by 60.00 in the open batch. It must happen **before** the batch closes.

## Offline sales

A terminal that cannot reach the host, or that the rules allow to decide alone, approves a small sale **offline** up to the **floor limit**.

| Sale | Floor limit 50.00 | Action |
|---|---|---|
| 18.00 | Below | May be approved offline |
| 50.00 | At the limit | Rule-dependent, check the settings |
| 80.00 | Above | Must go online |

An offline approval is only a promise to send an **advice** later. The terminal must send all advices **before** it closes the batch, because the host needs them to add up.

## The batch close, in numbers (invented)

The terminal has taken the following sales since the last close.

| Item | Count | Amount |
|---|---|---|
| Sales | 42 | 1,930.50 |
| Refunds | 2 | 60.00 |

It sends these totals. The host has its own record.

- **Totals match:** the batch closes and the sales go to settlement.
- **Totals differ** (the host has 41 sales, 1,885.50): the host answers with a mismatch. The terminal **uploads** each transaction. The host compares, finds the missing 45.00 sale, and the terminal closes again with a **later-attempt** code.

## Why close daily

Money is only settled for closed batches. A batch left open for days means the merchant is not paid, and may exceed the time limit for some sales. Many terminals close automatically at a set hour.

## Common mistakes

- **Adding a tip after the batch has closed.**
- **Closing before sending offline advices.**
- **Ignoring a mismatch.**

## Check yourself

1. What are the base, tip and final amounts above? *Answer: 50.00, 10.00 and 60.00.*
2. What must the terminal send before closing? *Answer: any offline advices.*
3. What does the terminal do after a mismatch? *Answer: it uploads its transactions and closes again with a later-attempt code.*
`,
    3: `A payment is **on-us** when the same bank acquires and issues it: no network trip, both fees kept. Otherwise it is **off-us**: routed over a network, with network fees and interchange. **Dual message** splits authorisation and clearing, which leaves room for tips and adjustments; **single message** approves and moves the money in one step, as at an ATM. Many networks mix them, so check before you design.

## Routing

When the acquirer host receives a request it looks at the start of the card number (the **BIN**) and decides where to send it.

| BIN belongs to | Route |
|---|---|
| The acquirer's own bank | On-us: send to its own issuer system |
| Another bank on a network the acquirer uses | Off-us: through that network |
| A network the acquirer does not support | Decline: card not supported |

### Worked example: fees (invented)

A 100.00 sale. A merchant pays the acquirer a 1.20% fee.

| Case | Income and costs |
|---|---|
| Off-us | Merchant fee 1.20. Interchange to the issuer 0.50, network fees 0.08. Acquirer keeps 0.62 |
| On-us | Merchant fee 1.20. No interchange, no network fee. The bank keeps 1.20 minus its costs |

The numbers are invented. The idea is that on-us traffic keeps the money inside one bank, which is why banks offer cheaper rates to merchants who bring volume on-us.

## Dual versus single message

| | Dual message | Single message |
|---|---|---|
| Steps | Authorise now, clear later in a file | Authorise and move the money in one message |
| Tips and adjustments | Easy, before clearing | Hard. Decided at the time |
| Typical use | Card purchases | ATM withdrawals, debit networks |
| Reversal | Releases a hold | Reverses a posted entry |

## Design consequences

- With **dual message** you need a capture step and a clearing file, and holds can expire.
- With **single message** the amount must be final when you send it, so a tip needs a second transaction or a different design.

## Common mistakes

- **Assuming all networks are dual message.**
- **Ignoring on-us cases in testing.** They follow a different path.

## Check yourself

1. Which is cheaper for the acquirer: on-us or off-us? *Answer: on-us, because it avoids interchange and network fees.*
2. Why is a tip hard on a single-message network? *Answer: the amount is final when the message is sent.*
`,
    4: `Settlement: authorise, batch, submit, **net** (one position per member instead of millions of transfers), transfer, then fund the merchant. The acquirer underwrites merchants before the first sale, monitors them against network thresholds, handles disputes and, when a merchant fails, **absorbs the loss** on sales still open to dispute. That exposure is why risky sectors pay more and may face a reserve.

## Netting in numbers (invented)

Two banks, A and B, in one cycle.

| Flow | Amount |
|---|---|
| A's cardholders spent at B's merchants | 8,000,000.00 |
| B's cardholders spent at A's merchants | 7,200,000.00 |

Without netting there would be two large transfers. With netting there is **one**: A pays B 800,000.00. With many members, netting turns thousands of obligations into one position each.

## The acquirer's exposure

The acquirer pays the merchant before the dispute window ends. If the merchant then disappears, the acquirer still owes the issuer for chargebacks.

### Worked example (invented)

A travel merchant sells 500,000.00 of tickets for flights over the next six months, then fails in month 2. The airline cancels all flights.

- Customers claim refunds or chargebacks for the unflown tickets: perhaps 400,000.00.
- The merchant cannot pay. The acquirer absorbs it.

That is why the acquirer's risk team examines this kind of merchant carefully, sets a **reserve** or a delay on its payouts, and watches its volumes. See the acquiring operations course.

## What the acquirer watches

| Signal | Why |
|---|---|
| Sudden jump in volume | A sign of fraud or a business out of control |
| Rising chargeback rate | May breach network thresholds |
| Large average ticket change | A different business from the one underwritten |
| Delivery time long | Exposure grows |

## Common mistakes

- **Treating settlement as instant.** It has steps and cut-offs.
- **Forgetting the acquirer's loss exposure** when pricing.

## Check yourself

1. In the netting example, who pays whom and how much? *Answer: A pays B 800,000.00.*
2. Who bears the loss if the travel merchant fails? *Answer: the acquirer.*
`,
  },
  append: [
    { title: "Reading response codes", md: `The response code in DE39 tells the terminal what to do next. Always read it as an instruction, not a simple yes or no.

## A typical set (invented descriptions; each host publishes its own)

| Code | Usual meaning | Terminal action |
|---|---|---|
| 00 | Approved | Print the receipt |
| 05 | Do not honour | Decline. Ask for another method |
| 14 | Invalid card number | Decline. Re-check the card |
| 51 | Insufficient funds | Decline. Another method |
| 54 | Expired card | Decline. Check the date |
| 55 | Wrong PIN | Allow another try if the counter permits |
| 57 | Not permitted for this card | Decline |
| 91 | Issuer or switch unavailable | Possibly try again, or fall back by the rules |
| 96 | System malfunction | Do not assume declined. Consider a reversal |

## Hard and soft

Some codes mean "try again later" (a **soft** decline). Others mean "never" (**hard**). For terminals the practical difference is:

- On a soft decline, the customer can retry or choose another card.
- On a hard decline, retrying only costs time and may look like fraud.

## A reading rule

If the code is **not** a clear decision (96, 91, no answer), the outcome is **unknown**. Send a reversal. Do not tell the customer the payment failed until you know.

### Worked example (invented)

| Response | Terminal sees | What to do |
|---|---|---|
| 0210 with 00 | Approved | Complete the sale |
| 0210 with 51 | Declined, funds | Offer another card |
| 0210 with 96 | Host error | Send a reversal, then retry or offer another method |
| No 0210 within 30 seconds | Time-out | Send a reversal until answered |

## Showing messages to the customer

Show a plain message ("declined, please use another card") not the code or the reason, which can help fraudsters and confuse customers. Show the code on the merchant's receipt copy for support.

## Common mistakes

- **Treating 96 or 91 as a decline.**
- **Retrying hard declines.**
- **Showing detailed reasons on the customer screen.**

## Check yourself

1. What should happen after code 96? *Answer: treat the outcome as unknown and send a reversal.*
2. What can the customer try after code 51? *Answer: another card or method.*
` },
    { title: "Diagnosing a failed test or a live fault", md: `Use this guide when a message flow does not behave.

## Method

1. **Collect the pair.** The terminal's log and the host's log for the same trace number.
2. **Check the type.** Is the message type what the specification says for this step?
3. **Check the bitmap.** Are the required elements present, and absent ones absent?
4. **Check each value.** Amount, processing code, entry mode, currency, IDs.
5. **Check the order.** Reversal before anything else? Advices before close?
6. **Check the answer.** Response code, and whether the terminal acted on it.

## Symptoms and causes (invented patterns)

| Symptom | Likely cause |
|---|---|
| Host answers format error | A required element missing or the wrong length |
| Host declines every sale | Wrong merchant or terminal ID, or a profile not loaded |
| Amount on receipt is not the amount charged | A tip handled as a new sale, or minor units wrong |
| Void fails | A field differs from the original |
| Batch close fails repeatedly | Offline advices unsent, or totals disagree |
| Customer sees a hold but no sale | A reversal was never sent or never answered |
| Duplicates at the host | A trace number reused, or a retry without the original's reference |

## A worked case (invented)

A café reports that some customers are charged twice. The logs for one customer show:

- 10:02:00 sale, trace 000900, no answer.
- 10:02:05 the cashier presses Pay again, new sale, trace 000901, approved.
- The first sale was approved at the host too, but the answer was lost. No reversal was sent.

Causes: the terminal allowed a new sale while the first was unresolved, and no reversal was sent. Fix: store and send a reversal first, block new sales until it is answered. The customer is refunded for the duplicate.

## Checklist for a new terminal integration

1. Message types and bitmaps match the specification.
2. Amounts are in minor units with fixed length.
3. Trace numbers never repeat in a day.
4. Timeouts are set, with a stored reversal.
5. Voids use the original's stored values.
6. Offline advices are sent before close.
7. Batch totals match, and mismatch handling works.
8. Response codes are mapped to actions.

## The lab

1. Lose an answer and complete the reversal.
2. Void a sale in the open batch.
3. Add a tip to an approved sale.
4. Cause a batch mismatch and recover it.

## Check yourself

1. What do you collect first when diagnosing? *Answer: the terminal's and host's logs for the same trace number.*
2. What caused the double charge in the worked case? *Answer: a new sale was allowed while the first was unresolved, and no reversal was sent.*
` },
  ],
  quiz: [
    ["Message type 0420 is:", ["A financial request", "A reversal advice", "A network management request", "An authorisation response"], 1, "The class 4 is reversals and the function 2 is an advice."],
    ["The terminal's batch has 42 sales of 1,930.50 and the host has 41 of 1,885.50. Which sale is missing at the host?", ["A 45.00 sale", "A 55.00 sale", "A 1,885.50 sale", "No sale"], 0, "The difference is 1 sale and 45.00."],
    ["After response code 96 the terminal should:", ["Treat it as a decline and stop", "Treat the outcome as unknown and send a reversal", "Close the batch", "Print an approval"], 1, "A host fault does not tell you what happened to the sale."],
    ["Bank A's customers spent 8,000,000.00 at B's merchants and B's customers spent 7,200,000.00 at A's. After netting:", ["A pays B 800,000.00", "B pays A 800,000.00", "A pays B 15,200,000.00", "No payment"], 0, "A owes B the net difference of 800,000.00."],
    ["Which is the safest action while a reversal is unanswered?", ["Send a new sale", "Close the batch", "Repeat the reversal and send nothing else", "Void the sale"], 2, "Nothing should be sent until the reversal is acknowledged."],
  ],
};
