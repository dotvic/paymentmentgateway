"use strict";
// Transaction types, deepened. Own wording. All amounts and fees are invented for teaching.
module.exports = {
  id: "transaction-types",
  minutes: 150,
  summary: "Every card transaction type on a debit side and a credit side: purchase, pre-authorisation, completion, refund, void, reversal, chargeback and more, how the money moves for each, four worked stories and a checklist for choosing the right type.",
  replace: {
    0: `The words **debit** and **credit** mean two different things in card payments, and mixing them up causes more confusion than almost anything else in the subject. Fix this first and the rest of the course gets easier.

## Two ideas, one pair of words

- A **debit card** and a **credit card** are kinds of card. A debit card spends money that is already in the holder's account. A credit card spends money lent by the issuer, to be paid back later.
- A **debit transaction** and a **credit transaction** are *directions of movement*. A debit transaction takes money from the cardholder. A credit transaction gives money back to the cardholder, or cancels an earlier debit.

Both kinds of transaction can happen on both kinds of card. A **refund** is a credit transaction, even when the card is a debit card. A **purchase** is a debit transaction, even when the card is a credit card.

| | Debit transaction (money leaves the holder) | Credit transaction (money goes back to the holder) |
|---|---|---|
| **On a debit card** | Purchase from the holder's account | Refund into the holder's account |
| **On a credit card** | Purchase added to the holder's balance | Refund that reduces the holder's balance |

## Worked example (invented amounts)

Maya has a debit card and a credit card.

1. She buys shoes for 80.00 with her debit card. This is a **debit transaction on a debit card**. Her bank account goes down by 80.00.
2. She returns them. The shop sends a refund of 80.00. This is a **credit transaction on a debit card**. Her account goes up by 80.00.
3. She buys a jacket for 120.00 with her credit card. This is a **debit transaction on a credit card**. Her credit balance owed goes up by 120.00.
4. She returns it. This is a **credit transaction on a credit card**. The balance she owes goes down by 120.00.

In every case the transaction type describes the *direction*, not the card.

## Where the word shows up

You will meet the same words in other places:

- **Bank accounts and bookkeeping.** In accounting, debit and credit mean left and right side of a ledger entry, not "money out" and "money in". The settlement and finance course explains this.
- **Credit transfers.** A *credit transfer* in bank payments is one where the payer pushes money. It has nothing to do with credit cards.
- **Message fields.** Card messages carry a code for the transaction type, so a system knows whether to take or return money. Different systems use different code values, so always read the specification you work with.

## Common mistakes

- **"Credit" means credit card.** Not always. Ask whether the speaker means a card, a direction or a bank transfer.
- **Calling a refund a "reverse debit".** A refund is a new credit transaction. A reversal is a different thing, covered in lesson 3.
- **Assuming a debit card cannot receive money.** It can receive refunds and some payouts.

## Check yourself

1. Is a refund to a debit card a debit or a credit transaction? *Answer: a credit transaction.*
2. Maya buys with a credit card. Which direction is that? *Answer: a debit transaction, on a credit card.*
3. In bank payments, what is a credit transfer? *Answer: a payment where the payer pushes money to the payee.*
`,
    1: `Most things people do with a card are **debits**: they take money from the cardholder. The differences between them matter because each one has different rules about amounts, timing and who may start it.

## The debit family

| Type | What it does | Who starts it | Money moves? |
|---|---|---|---|
| **Purchase** | Authorises and captures in one step | Cardholder at the merchant | Yes, at settlement |
| **Pre-authorisation** | Reserves an amount when the final price is unknown | Merchant | No, a hold only |
| **Incremental authorisation** | Raises an existing hold | Merchant | No, a bigger hold |
| **Completion** | Collects what was really spent and releases the rest | Merchant | Yes, at settlement |
| **Tip adjustment** | Raises the amount of an open sale | Merchant | Yes, at settlement |
| **Cash advance** | Hands out cash against a credit card | Cardholder at a bank or ATM | Yes, with a fee and immediate interest |
| **Cashback** | Adds cash at the till to a purchase | Cardholder at the merchant | Yes |
| **Quasi-cash** | Buys something as good as cash, such as casino chips | Cardholder | Yes, often at a higher cost |
| **Recurring** | A repeat payment started by the merchant under stored consent | Merchant | Yes |
| **Account verification** | A zero-amount check that the card is valid | Merchant | No |

## Worked example: a hotel stay (invented amounts)

A guest checks in for two nights.

1. **Pre-authorisation of 200.00** at check-in. The guest's available balance drops by 200.00, but no money has moved. The hotel does not know the final bill.
2. On the second day, the guest adds a spa treatment and the hotel needs a bigger hold. An **incremental authorisation of 150.00** takes the hold to 350.00.
3. At check-out the final bill is **310.00**. The hotel sends a **completion for 310.00**. This is allowed, because it is not more than the hold of 350.00.
4. The remaining **40.00** of the hold is **released**. The guest sees 310.00 charged and 40.00 free again.
5. At settlement, 310.00 (less fees) moves to the hotel.

A completion can collect **less** than the hold, never more. If the bill had been 400.00, the hotel would have needed another incremental authorisation first.

## Worked example: cashback (invented)

A shopper buys groceries for 30.00 and asks for 20.00 cash back. The terminal authorises **50.00**. The merchant keeps 30.00 as a sale and hands over 20.00 in cash. Cashback is usually only offered with a purchase, not alone, and sometimes the merchant must stay within limits set by its acquirer.

## Tips

A restaurant sale of 50.00 is authorised first. The customer adds a 10.00 tip on the slip. The merchant sends a **tip adjustment** so the final amount is **60.00**. A tip can only be added while the sale is still open, before it is settled. Many acquirers set limits on how large a tip adjustment may be.

## Why the differences matter

- **Different rules:** each type has its own limits on amount and time.
- **Different cost:** cash advances and quasi-cash cost more.
- **Different risk:** pre-authorisations that are never completed leave holds that annoy customers.
- **Different evidence in a dispute:** an authorisation alone is not proof of a sale.

## Common mistakes

- **Using a purchase when the final price is unknown.** Use a pre-authorisation and a completion.
- **Collecting more than the hold.** The issuer will decline it.
- **Forgetting to release unused holds.** The customer sees money tied up for days.
- **Treating account verification as a payment.** It moves nothing.

## Check yourself

1. A hotel has a 350.00 hold and the final bill is 310.00. How much is released? *Answer: 40.00.*
2. Which types move no money at all? *Answer: pre-authorisation, incremental authorisation and account verification.*
3. A shopper buys 30.00 of goods with 20.00 cashback. What amount is authorised? *Answer: 50.00.*
`,
    2: `The **credit family** returns money or undoes a debit. They look similar from the shopper's side, but they behave very differently for the merchant, the acquirer and the books.

## The credit and undo family

| Type | What it does | Needs an earlier sale? | Moves money? |
|---|---|---|---|
| **Refund** | Sends money back after a sale has cleared | Yes, linked to it | Yes |
| **Original credit** | Sends money to a card with no earlier sale | No | Yes |
| **Chargeback** | The issuer takes money back after a dispute | Yes | Yes, from the merchant |
| **Representment** | The merchant's evidence against a chargeback | Yes | Yes if the merchant wins |
| **Void** | Cancels a transaction before it clears | Yes | No |
| **Reversal** | Technical undo of a transaction that did not complete cleanly | Yes | No |

## Refund and original credit

A **refund** is tied to a sale. It normally goes back to the **same card**, usually has a limit of the original amount, and many acquirers refuse a refund that does not match a real sale.

An **original credit** is different. It is a payout to a card with no sale behind it: a marketplace paying a seller, a prize, a payout from an insurer. It needs permission from the acquirer and is subject to rules and checks of its own, because without a sale it is a way to move money onto a card.

### Worked example (invented)

A shop sells for **100.00**. Later:

- The customer returns goods worth 40.00. The shop sends a **refund of 40.00**. A second partial refund of 60.00 is allowed. A third of 10.00 would be refused because the total would exceed the sale.
- A marketplace pays a seller **150.00**. There is no sale. That is an **original credit**.

## Chargeback and representment

A **chargeback** begins with the cardholder's bank, not the merchant. The issuer takes the money back and sends a reason. The merchant may answer with a **representment**, giving evidence. The full process is in the disputes courses. For this course, remember three facts:

1. The merchant never starts a chargeback.
2. Chargebacks only exist after settlement.
3. They cost more than a refund: the amount, a fee and time.

## Void versus reversal

Both cancel without sending money, so both are cheap and clean. They differ in purpose.

- A **void** is a choice: the merchant decides to cancel a sale that has not yet cleared. The cashier makes a mistake, the shopper changes their mind, the order is cancelled a moment later.
- A **reversal** is a repair: something failed and the system is not sure what state the transaction is in. A terminal times out, a message is lost, the merchant did not receive an answer. A reversal says "undo whatever might have happened".

### Worked example: the time-out

A terminal sends a sale for 60.00 and the connection drops before the answer arrives. The terminal does not know whether the issuer approved. If it does nothing, the issuer may hold 60.00 while the merchant thinks no sale happened. The terminal sends a **reversal**, and the issuer releases any hold. The shopper can try again.

Without that reversal, the shopper might see a hold and no goods, and the merchant has no sale. That is a classic cause of complaints.

## Common mistakes

- **Using a refund when a void would do.** A refund costs the fee and effort.
- **Refunding to a different card.** Most systems forbid it.
- **Using an original credit as a refund.** Without a sale it bypasses checks and may be blocked.
- **Ignoring time-outs.** A time-out is not a decline. Send a reversal.

## Check yourself

1. Which type pays a seller with no earlier sale? *Answer: an original credit.*
2. A sale was 100.00 and 40.00 has been refunded. What is the most that can still be refunded? *Answer: 60.00.*
3. A terminal times out. What should it send? *Answer: a reversal.*
`,
    3: `The most useful question in this course is also the shortest: **has the transaction settled yet?** The answer decides what you can do, what it costs and what the customer sees.

## The settlement line

Before settlement, a transaction is only a **hold** or an **open sale**. The money has not moved between banks. You can cancel it with a **void**: it costs nothing and the shopper sees the hold drop. A tip can still be added.

After settlement, the money has moved. The only route back is a **refund**, which costs the merchant effort and often the original fee, and takes days to reach the cardholder. A chargeback is now possible too.

![Void or refund: the settlement line](/diagrams/void-or-refund.svg "Before settlement a void costs nothing. After settlement the only route back is a refund, and chargebacks only exist at that stage.")

## Why it matters in money

### Worked example (invented amounts and fees)

A shop sells for 100.00 on Monday at 15:00. The fee is 1.5% plus 0.10, which is 1.60. The cashier realises the wrong item was rung up.

| | Void on Monday 15:30 | Refund on Wednesday |
|---|---|---|
| Money moved? | No | Yes, 100.00 out |
| Fee paid | 0 | 1.60 usually not returned |
| Staff effort | One step | Refund, reconciliation, a call from the shopper |
| What the shopper sees | The hold released | A credit some days later |
| Chargeback risk | None | A shopper who sees nothing may dispute |

A void is cheaper by at least 1.60, and much safer.

## When does settlement happen?

You do not decide, the system does. A sale joins a batch when it is captured. The batch closes at the processor's cut-off time, usually once a day. Some merchants close the batch by hand, and some terminals close it automatically. Once a batch closes, the sales in it are in the settlement process and can no longer be voided.

Check your own setup: **when does the batch close?** If you do not know, you cannot say whether a void is still possible.

## Hold release is not always instant

When a sale is voided or reversed, the merchant side releases the hold at once, but the **issuer** decides when the shopper sees the money again. Some release immediately and others take days. That is why shoppers sometimes complain even when the merchant did everything right. A helpful merchant tells the shopper this can take a few days, and shows the void receipt.

## Tips and other time-limited actions

Tips follow the same rule: you can add one only while the sale is open. Incremental authorisations and completions also have time limits, because an authorisation is only valid for a limited period. The exact periods differ by card type and region.

## The decision at the till

1. Is the sale still open (not yet in a closed batch)? **Void.**
2. Has it settled? **Refund.**
3. Did something fail and you do not know the state? **Reversal.**
4. Does the customer say they did not make the purchase? **Do not refund blindly.** Check for fraud first.

## Common mistakes

- **Refunding a sale that could still be voided.**
- **Voiding after the batch has closed.** It will be refused or ignored.
- **Not telling the customer how long the hold takes to disappear.**
- **Not knowing when the batch closes.**

## Check yourself

1. In the example, what is the cheapest way to cancel the sale and why? *Answer: a void, because no money has moved and no fee is paid.*
2. Who decides when the shopper sees the hold released? *Answer: the issuer.*
3. After a batch closes, can a sale in it still be voided? *Answer: no.*
`,
    4: `A lot of confusion disappears when you stop thinking about transaction names and follow **four numbers** instead.

## The four numbers

1. **What the cardholder can spend** (available balance).
2. **What is held** by the issuer for pending authorisations.
3. **What the merchant is owed** but has not been paid.
4. **What the merchant has actually been paid.**

Every transaction type moves the amount through those four, in a particular pattern.

## Worked example: a purchase (invented numbers)

A card has **500.00** available. The shopper buys goods for **100.00**. The fee is 1.60.

| Event | Cardholder can spend | Held | Owed to merchant | Paid to merchant |
|---|---|---|---|---|
| Start | 500.00 | 0 | 0 | 0 |
| Authorise 100.00 | 400.00 | 100.00 | 0 | 0 |
| Capture and clear | 400.00 | 0 | 100.00 | 0 |
| Settle and pay out | 400.00 | 0 | 0 | 98.40 |

The hold becomes a posted charge when the sale clears. The 1.60 fee is taken at payout.

## The same sale, voided

| Event | Cardholder can spend | Held | Owed to merchant | Paid to merchant |
|---|---|---|---|---|
| Authorise 100.00 | 400.00 | 100.00 | 0 | 0 |
| Void | 500.00 | 0 | 0 | 0 |

Nothing reached the merchant, so there is nothing to pay back.

## The same sale, refunded 40.00 after payout

| Event | Cardholder can spend | Held | Owed to merchant | Paid to merchant |
|---|---|---|---|---|
| After the purchase above | 400.00 | 0 | 0 | 98.40 |
| Refund 40.00 | 440.00 | 0 | -40.00 | 98.40 |
| Next payout deducts the refund | 440.00 | 0 | 0 | 58.40 |

"Owed to merchant" goes **negative**: the merchant owes 40.00 back, and the processor takes it from the next payout.

## The hotel, in four numbers

Authorise 200.00, increase to 350.00, complete 310.00:

- After the hold: cardholder can spend 150.00 less than before (a 350.00 hold in total).
- After the completion: 310.00 is owed to the merchant, and the remaining 40.00 returns to the cardholder as spendable.
- After settlement: the merchant is paid 310.00 less fees.

## Why the exercise is useful

When a customer says "I was charged and I do not see it", the four numbers tell you where the amount sits. A hold the merchant never completed sits in column 2. A refund waiting for the next payout sits in column 3. A settled payout is in column 4.

## The lab

The Transaction types lab shows a ledger like this for each type. The sequence runner lets you test your understanding by breaking the rules on purpose: void after settlement, complete for more than the hold, refund before settlement. Watch the four numbers.

## Common mistakes

- **Confusing a hold with a charge.** A hold is not a posted amount.
- **Forgetting the negative owed amount** after a refund.
- **Assuming the merchant's bank balance changes at authorisation.** It does not.

## Check yourself

1. After a purchase is authorised but not cleared, where does the amount sit? *Answer: held by the issuer.*
2. After a 40.00 refund following payout, what does the merchant owe? *Answer: 40.00, taken from the next payout.*
3. Which action returns everything to the start with nothing paid? *Answer: a void.*
`,
  },
  append: [
    { title: "Four worked stories", md: `Read each story, decide which transaction types are needed in order, then check your answer. All amounts are invented.

## Story 1: the restaurant

A table orders food costing **48.00**. The server swipes the card and the sale is authorised for 48.00. The customer writes a **7.00** tip on the slip.

- Which type adds the tip? A **tip adjustment**, making the final amount **55.00**.
- When must it be sent? Before the sale settles.
- What if the server realises at 22:00 that the wrong table was charged? **Void** if the batch is still open. **Refund** if it has closed.

## Story 2: the online shop with a split shipment

A shopper orders two items worth **120.00** in total. The shop **authorises 120.00**. Item one (70.00) ships today. Item two (50.00) ships in five days.

- Many shops **capture 70.00** when item one ships. The rest of the hold is typically released or kept depending on rules.
- When item two ships, the original authorisation may have expired. The shop sends a **new authorisation for 50.00**, then captures it.
- If item two is cancelled, the shop releases the remaining hold or never captures it. No refund is needed because it never settled.

The lesson: an authorisation is a promise that lasts only a while. Plan shipping with that in mind.

## Story 3: the hotel no-show

A guest books and the hotel takes a **pre-authorisation of 200.00** for a no-show policy. The guest does not arrive.

- If the hotel's terms allow it, it may **complete** for the no-show fee of 150.00 and release the rest.
- The shopper may dispute it. The merchant needs the booking terms, the date the guest accepted them and proof of the no-show. This is where the evidence ideas of the disputes courses apply.

## Story 4: the marketplace payout

A marketplace pays a seller **150.00** to the seller's debit card. There is no sale on that card. This is an **original credit**. Later the marketplace learns that one of the underlying sales was refunded, so it needs 30.00 back. It cannot "refund" the original credit. It deducts 30.00 from the seller's next payout or invoices the seller, in line with the marketplace's agreement.

## Reading the stories

| Story | Types used in order |
|---|---|
| Restaurant | Authorisation, tip adjustment, settlement, maybe void or refund |
| Split shipment | Authorisation, capture, new authorisation, capture |
| Hotel no-show | Pre-authorisation, completion, possibly a dispute |
| Marketplace | Original credit, then an internal adjustment |

## Common mistakes

- **Capturing the full amount at the time of order.** Then the second shipment may be delayed.
- **Letting authorisations expire.** Plan the second shipment.
- **Trying to claw back an original credit with a refund.**

## Check yourself

1. In Story 1, what is the final amount after the tip? *Answer: 55.00.*
2. In Story 2, what happens if item two is cancelled before capture? *Answer: nothing settles, so the hold is released and no refund is needed.*
3. In Story 4, can the marketplace refund an original credit? *Answer: no. It adjusts through payouts or invoicing.*
` },
    { title: "Choosing the right type: a checklist", md: `This final lesson turns everything into a short checklist and a set of exercises.

## The checklist

Ask these questions in order.

1. **Do I know the final amount?** If not, use a pre-authorisation, then a completion.
2. **Is this a payment, a payout or a return?** A payment is a purchase. A return is a refund. A payout with no sale is an original credit.
3. **Has it settled?** If not, void. If yes, refund.
4. **Did anything fail or time out?** Send a reversal.
5. **Who starts it?** If the cardholder is not present, you need stored consent. See the recurring payments course.
6. **What does it cost and what can go wrong?** Cash advance and quasi-cash cost more. Unsettled holds annoy customers. Refunds may not return fees.

## Ten situations

Choose the right type. Answers follow.

1. A café rings up the wrong drink and notices within a minute.
2. A subscription renews on the 1st of the month.
3. A traveller books a rental car whose final price depends on fuel and damage.
4. A shop wants to check a new card is valid before saving it.
5. A customer returns a faulty phone a week after buying it.
6. A terminal loses its connection after sending a sale.
7. A shopper says they never made a purchase and the bank has taken the money back.
8. A marketplace pays out a seller's earnings to their card.
9. A customer asks for 50.00 cash at the till with a 20.00 purchase.
10. A restaurant guest adds a tip after the card was swiped.

## Answers

1. **Void.** The sale is still open.
2. **Recurring** (merchant-initiated, under stored consent).
3. **Pre-authorisation**, then **incremental authorisation** if needed, then **completion**.
4. **Account verification.** It moves no money.
5. **Refund.** It has settled.
6. **Reversal.** The state is unknown.
7. A **chargeback** was started by the issuer. The merchant may answer with **representment**.
8. **Original credit.**
9. **Cashback** with a purchase: authorise 70.00 (20.00 plus 50.00). Note that some merchants or regions limit cashback.
10. **Tip adjustment.**

## A scoring habit

For each operation you design, write one line: *"The type is X, because the amount is [known/unknown], it is [before/after] settlement, and it is [started by whom]."* If you cannot write that line, you do not yet understand the case.

## Where the money sits after each type

Return to the four numbers: available balance, held, owed to the merchant, paid. For each of the ten situations, sketch how the four numbers change. This is the quickest check that you have chosen the right type.

## Where to go next

- Practise in the Transaction types lab and run the sequences.
- Read the card payment deep dive for authorisation messages and settlement.
- Read the disputes, fraud and risk course for chargebacks and prevention.
- Read the settlement and finance course for how each type is booked.
` },
  ],
  quiz: [
    ["A hotel holds 350.00 and the final bill is 310.00. How much of the hold is released?", ["0", "40.00", "310.00", "350.00"], 1, "A completion collects 310.00. The remaining 40.00 is released."],
    ["A shopper buys goods for 30.00 and takes 20.00 cashback. What amount is authorised?", ["20.00", "30.00", "50.00", "10.00"], 2, "The terminal authorises the purchase and the cash together: 50.00."],
    ["A sale of 100.00 has had 40.00 refunded. What is the most that may still be refunded?", ["40.00", "60.00", "100.00", "Nothing"], 1, "Total refunds cannot exceed the original sale: 100.00 - 40.00 = 60.00."],
    ["A marketplace pays a seller's earnings to a card with no earlier sale. Which type is this?", ["Refund", "Cash advance", "Original credit", "Reversal"], 2, "A payout with no sale behind it is an original credit."],
    ["After a batch has closed, a cashier wants to cancel a sale. Which is the right action?", ["Void", "Refund", "Reversal", "Incremental authorisation"], 1, "Once the sale is in a closed batch it has settled or will settle, so the route back is a refund."],
    ["A sale of 100.00 has been paid out. A refund of 40.00 is then sent. What does the merchant's owed amount show right after the refund?", ["+40.00", "0", "-40.00", "+100.00"], 2, "The merchant owes 40.00 back, shown as a negative owed amount that is taken from the next payout."],
  ],
};
