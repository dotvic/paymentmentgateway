"use strict";
// The chargeback journey (companion), deepened. Own wording from public, general knowledge. All amounts, dates and fees are invented teaching examples.
module.exports = {
  id: "chargeback-journey",
  minutes: 65,
  summary: "Who acts at each step of a chargeback, how deadlines layer, how to match evidence to the claim, what a dispute really costs and when a quick refund is cheaper, with a worked case and invented numbers.",
  replace: {
    0: `A chargeback involves the **cardholder**, the **issuer** (the cardholder's bank), the **card scheme**, the **acquirer** (the merchant's bank or provider) and the **merchant**. It runs in three stages: the chargeback itself, the merchant's response (**representment**), and an escalation stage that few cases reach. The money moves back before the evidence is read, and returns only if the merchant wins.

![Five parties and three stages of a chargeback](/diagrams/chargeback-parties.svg "Cardholder, issuer, scheme, acquirer and merchant. Money moves back first, the merchant's evidence goes the other way, and few cases reach escalation.")

## A case to follow through the course (invented)

On 1 November a shopper buys a jacket for 80.00. It is delivered on 5 November. On 20 December the cardholder tells the issuer: "I never received it."

| Step | Who | What happens |
|---|---|---|
| 1 | Cardholder | Tells the issuer |
| 2 | Issuer | Opens a chargeback with a reason code and takes 80.00 back from the acquirer |
| 3 | Acquirer | Debits the merchant 80.00, adds a dispute fee, and passes the details on |
| 4 | Merchant | Reads the reason, gathers evidence, replies in time |
| 5 | Acquirer and scheme | Pass the evidence to the issuer |
| 6 | Issuer | Accepts and the money goes back, or keeps its position |
| 7 | Escalation | Rarely, a scheme decides |

## Who moves what

| Party | Moves |
|---|---|
| Issuer | Money back, the chargeback message |
| Acquirer | Debit to the merchant, evidence forwarded |
| Merchant | Evidence |
| Scheme | The rules, and rulings if escalated |

## Common mistakes

- **Thinking the merchant has already lost.** The first step is only a claim.
- **Waiting to see if the cardholder withdraws.**

## Check yourself

1. Who moves money first? *Answer: the issuer takes it back before the evidence is read.*
2. What is the second stage called? *Answer: representment.*
`,
    1: `The cardholder usually has around 120 days. The scheme gives the acquirer a few weeks, and the acquirer keeps part of that, so the merchant often has one to three weeks. Late evidence is usually not read. The sandbox **test clock** lets you move your own account forward and watch a dispute be lost for lack of a reply.

## The case timeline (invented dates)

| Date | Event |
|---|---|
| 1 Nov | Purchase |
| 5 Nov | Delivered, signed for |
| 20 Dec | Cardholder reports: not received (49 days after purchase) |
| 22 Dec | Chargeback reaches the acquirer |
| 23 Dec | Merchant is notified |
| 6 Jan | **Merchant's deadline** (14 days after notice, invented) |

If the merchant notices on 5 Jan, there is one day left. If the notification email went to an unread mailbox, the deadline passes with no reply and the merchant **loses by default**, even with perfect proof in a drawer.

## Counting layers

| Layer | Length | Notes |
|---|---|---|
| Cardholder | About 120 days | From the purchase or the expected delivery, by reason |
| Scheme to acquirer | A few weeks | Fixed by the rules |
| Acquirer to merchant | The part left | Often 1 to 3 weeks |

The merchant's time is what remains after the layers above have used theirs. Weekends and holidays count against you.

## Habits

- Send dispute notices to a **monitored** address.
- Put the deadline in a calendar the day it arrives.
- Keep proof in one place per order.
- Use the sandbox test clock to see what a missed deadline looks like.

## Common mistakes

- **Treating the cardholder's 120 days as the merchant's time.**
- **A notice sent to a former employee.**

## Check yourself

1. Who has about 120 days? *Answer: the cardholder.*
2. What happens if the merchant does not reply in time? *Answer: usually the dispute is lost by default.*
`,
    2: `Every chargeback carries a reason, and the reason decides which evidence counts. Delivery proof does not answer *I never made this purchase*. A completed 3-D Secure authentication can shift liability for fraud claims, and for some fraud-type claims a merchant can show earlier, undisputed purchases with matching device or network data.

## Reason families and the question each asks

| Family | The question |
|---|---|
| Fraud | Did the cardholder make or allow this payment? |
| Not received | Did the goods or service arrive? |
| Not as described, or defective | Did what arrived match what was sold? |
| Duplicate | Was the cardholder charged twice for one purchase? |
| Cancelled or recurring | Was a cancellation honoured, or a trial clearly explained? |
| Credit not processed | Was the promised refund paid? |

## Case: the jacket (invented)

The claim is "not received". Which evidence answers it?

| Item | Answers the claim? |
|---|---|
| Tracking showing delivery on 5 Nov to the billing address | **Yes** |
| A signed delivery receipt | **Yes**, strongest |
| The order confirmation email | Partly. Shows the order, not the arrival |
| The cardholder's earlier orders | Weak for this claim |
| A 3-D Secure result | Does not address delivery |

If the claim had been "I never made this purchase", the table flips. The delivery proof helps little, and a completed 3-D Secure authentication, or earlier undisputed purchases from the same device, answer the claim.

## Common mistakes

- **Sending everything.** A huge pile hides the proof that counts.
- **Answering a different question.**

## Check yourself

1. Which evidence best answers "not received"? *Answer: tracking or a signed delivery receipt.*
2. Which answers "I did not make this purchase"? *Answer: a completed authentication, or earlier undisputed purchases with matching data.*
`,
    3: `Fraud claims need proof of *who*: a completed authentication, earlier undisputed purchases with matching details, a login history. Non-delivery claims need proof of *arrival*: tracking, signed proof, access logs for digital goods. Quality claims need what you advertised and how you handled the complaint. Duplicate claims need proof of *two* purchases. The wrong evidence, however well presented, answers a question nobody asked. Practise in the evidence matcher, and use the prevention checklist to stop disputes before they start.

## Three more cases (invented)

### Case 1: digital download

A buyer paid 25.00 for software and says "not received". Evidence that answers: the download log (time, account and a download that completed) and the licence key that was activated from the buyer's account. Not enough: only the order email.

### Case 2: duplicate

A buyer was charged 30.00 twice and disputes one. The merchant's records show two separate orders, A100 and A101, with different items and two separate delivery notes. That proves **two purchases**. If the records had shown only one order and two charges, the merchant should have refunded the extra one on its own.

### Case 3: not as described

A buyer says a lamp is faulty. The merchant shows the listing text, the buyer's emails, an offer to replace within 7 days (invented) and that the buyer did not reply. This shows what was advertised and how the complaint was handled.

## A one-page evidence pack

| Section | Content |
|---|---|
| Summary | Two sentences answering the reason |
| Proof | Three to five items, in order of strength |
| Timeline | Dates of order, delivery, contact |
| Policy | The terms the buyer accepted |

## Prevention checklist

- A clear descriptor on the card statement, so buyers recognise the charge.
- Fast, visible support contact.
- Delivery with tracking, signatures for high value.
- 3-D Secure where it makes sense.
- Clear terms for trials and renewals, with reminders before charging.
- Refund obvious mistakes yourself.

## Common mistakes

- **No timeline.**
- **Long emails instead of a clear pack.**

## Check yourself

1. What proves a duplicate claim wrong? *Answer: records of two separate purchases.*
2. Why does a descriptor matter? *Answer: buyers who do not recognise a charge often dispute it.*
`,
    4: `The cost is the dispute fee, your handling time and the sales you lose when you do not win. Schemes and acquirers also watch the **chargeback ratio**: chargebacks divided by payments. A refund you give yourself usually avoids the fee and does not count toward the ratio, so a fast refund is often cheaper.

## The cost of one dispute (invented)

| Item | Amount |
|---|---|
| Order value, lost if the dispute is lost | 80.00 |
| Dispute fee | 15.00 |
| Handling: 20 minutes at 30.00 an hour | 10.00 |

### If you accept the loss

You lose 80.00 + 15.00 = **95.00**.

### If you contest

- If you **win**: you keep the 80.00 but have paid the fee and the handling: 15.00 + 10.00 = **25.00**.
- If you **lose**: 80.00 + 15.00 + 10.00 = **105.00**.

With a win chance of p, the expected cost is 25p + 105(1 - p) = 105 - 80p. It beats accepting (95.00) when 105 - 80p < 95, so when p > 10 / 80 = **12.5%**.

So contest whenever you think you have more than about a one in eight chance, and have real evidence. If the fee were refunded on a win, the maths would be even better for contesting.

## A refund instead

A refund of 80.00 costs 80.00, with no fee and no ratio effect. Compared with accepting a loss (95.00), it saves 15.00 and keeps your ratio clean.

## The ratio

A shop takes 800 payments in a month and gets 4 chargebacks: 4 / 800 = **0.5%**. If the shop's acquirer asks for a plan above 1% (invented), 0.5% is not alarming, but a rising trend is. If the same shop had refunded 3 of those cases before they became chargebacks, the ratio would be 1 / 800 = 0.125%.

## When to refund

| Situation | Choice |
|---|---|
| Clear mistake by you | Refund at once |
| Small amount, weak evidence | Refund |
| Strong evidence, high value | Contest |
| Friendly fraud pattern | Contest, and block repeat abusers |

## Common mistakes

- **Contesting everything.** Handling time adds up.
- **Ignoring the ratio until a warning arrives.**
- **Refunding after the chargeback started.** You may then pay twice, so talk to your provider first.

## Check yourself

1. What chance of winning makes contesting worthwhile in the example? *Answer: above 12.5%.*
2. What is the ratio for 4 chargebacks in 800 payments? *Answer: 0.5%.*
`,
  },
  append: [
    { title: "Putting a response together", md: `Take the jacket case from the first lesson and build the reply in six steps.

1. **Read the reason.** "Not received" asks for proof of arrival.
2. **Check the deadline.** 6 January. Put it in the calendar now.
3. **Gather** the tracking record (delivered 5 November to the billing address), the signed receipt and the order confirmation.
4. **Write the summary.** "Order placed 1 November and delivered 5 November to the billing address. Signed for. Tracking and receipt attached."
5. **Order the pack** with the strongest proof first.
6. **Send it early**, with a day to spare, and keep a copy.

## What to do afterwards

| Outcome | Next |
|---|---|
| Won | Money returns. Note what worked |
| Lost | Ask the reason. Fix the process if you can |
| Escalated | Decide if the amount justifies fees |

## One question every month

Which reason produced the most disputes, and what one change would reduce it? A clearer descriptor, a delivery signature or a better refund policy often does.

## Check yourself

1. Which item goes first in the pack? *Answer: the strongest proof.*
2. Why send early? *Answer: late evidence is usually not read.*
` },
    { title: "Ten questions to practise", md: `1. Who takes the money back first? *Answer: the issuer.*
2. What is the merchant's response called? *Answer: representment.*
3. How long does the cardholder usually have? *Answer: around 120 days.*
4. Which evidence answers "not received"? *Answer: tracking or a signed receipt.*
5. Which answers "I did not make this purchase"? *Answer: a completed authentication or earlier undisputed purchases with matching data.*
6. Does a refund you give count toward the chargeback ratio? *Answer: usually not.*
7. 6 chargebacks in 1,500 payments. Ratio? *Answer: 0.4%.*
8. Fee 15.00, order 80.00, handling 10.00. Break-even win chance? *Answer: 12.5%.*
9. What happens when the merchant misses the deadline? *Answer: usually the dispute is lost.*
10. Name two prevention steps. *Answer: a clear descriptor and fast support contact, among others.*

Use the evidence matcher and the cost lab to practise.
` },
  ],
  quiz: [
    ["Order 80.00, dispute fee 15.00, handling cost 10.00. What win chance makes contesting better than accepting the loss?", ["Above 12.5%", "Above 50%", "Above 90%", "Any chance at all"], 0, "Contest cost is 105 - 80p against 95 for accepting, so p must exceed 12.5%."],
    ["4 chargebacks in 800 payments. What is the ratio?", ["0.4%", "0.5%", "5%", "4%"], 1, "4 divided by 800 is 0.5%."],
    ["A buyer says 'not received'. Which evidence best answers it?", ["A 3-D Secure result", "A signed delivery receipt", "The buyer's earlier orders", "The invoice only"], 1, "Proof of arrival answers a non-delivery claim."],
    ["A merchant never saw the dispute email and the deadline passed. What usually follows?", ["The dispute is paused", "The dispute is lost by default", "The scheme extends it", "The cardholder withdraws"], 1, "Late or missing evidence is usually not read."],
    ["Why can a quick refund be cheaper than a chargeback?", ["It avoids the dispute fee and usually does not count toward the ratio", "It is always free", "It hides the sale", "It delays the issuer"], 0, "A refund you give yourself avoids the fee and the ratio effect."],
  ],
};
