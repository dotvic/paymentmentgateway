"use strict";
// Card-present, deepened. Own wording. All numbers and data are invented for teaching.
module.exports = {
  id: "card-present",
  minutes: 120,
  summary: "How chip cards sign transactions, why stripes are weak, how PINs and cryptograms are checked, how the terminal and chip decide between offline approval, going online and decline, with worked examples, contactless notes and a troubleshooting lesson.",
  replace: {
    0: `The stripe holds static data. Anyone who reads it can copy it onto another card, which is why counterfeiting was easy.

A three-digit **service code** on the stripe tells the terminal whether the card has a chip (first digit 2 or 6) and whether it needs a PIN. A chip card swiped on a stripe reader is refused.

## What is on the stripe

The stripe holds three tracks of data. In payment cards, the data used is mainly the card number, expiry date, the service code and some discretionary data the issuer chose. All of it is **fixed**. Every swipe of the same card produces the same data.

## Why that is weak (invented story)

A criminal fits a hidden reader to a petrol pump. Over a week it records the stripe data of 500 cards. The criminal writes the data onto blank cards and uses them in shops. The shop terminals read the same data the real cards would give, and the issuer cannot tell the difference. This is **skimming** and counterfeiting.

## The service code

The three digits tell the terminal what to do.

| Position | Meaning (summary) |
|---|---|
| First digit | 2 or 6: the card has a chip and should be used with it. 1 or 5: no chip. (1 and 2 allow international use, 5 and 6 are national only) |
| Second digit | How the issuer wants authorisation handled |
| Third digit | Where the card may be used and whether a PIN is needed |

A terminal that reads a stripe whose service code says "has a chip" asks the customer to insert the card instead. Criminals who write copied data onto a plain stripe card may alter the service code to hide this, so issuers also watch for stripe use of cards that have chips, and decline it when the risk looks high.

## Why stripes still exist

Some cards and terminals in some countries still use them. A **fallback** to the stripe is allowed when the chip cannot be read, but issuers treat it with suspicion and many refuse.

## Common mistakes

- **Thinking a stripe has any secret.** It does not.
- **Assuming a chip card can never be swiped.** Fallback exists, but it is risky.
- **Believing counterfeits died out.** They moved to places that still accept stripes.

## Check yourself

1. Why is the stripe easy to copy? *Answer: its data is static, so anyone who reads it can write it onto another card.*
2. What does a service code starting with 2 or 6 say? *Answer: the card has a chip.*
`,
    1: `A chip card computes a **cryptogram** (ARQC) over the transaction data: amount, currency, date, a random number from the terminal and its own transaction counter. The key is unique to the card and to that counter.

The issuer recomputes it. If anything differs, the transaction is declined. A copied card number is no use without the chip.

![How the chip's cryptogram works](/diagrams/chip-cryptogram.svg "Amount, currency, date, a terminal random number and the card's counter feed the chip, which computes a cryptogram. The issuer recomputes it and declines on any difference.")

## The idea in plain words

The chip holds a secret key that never leaves it. For every payment, the terminal sends the chip the details of the sale. The chip mixes those details with its secret key and its counter, and returns a short code: the **cryptogram**. The issuer holds a matching key, repeats the mixing and compares. If the two codes are equal, the issuer knows that a genuine chip signed *these exact details*.

## Worked example (invented)

| Input | Value |
|---|---|
| Amount | 45.00 |
| Currency | EUR |
| Date | 5 December 2026 |
| Terminal's random number | 7F3A19C2 |
| Card's counter | 0042 |

The chip returns a cryptogram, say 9A 17 C3 55 20 4D 81 0E (invented). The issuer recomputes with the same inputs and gets the same result. Approved.

Now change one input:

| Attacker changes | Effect |
|---|---|
| Amount to 450.00 | The issuer's result differs. Declined |
| The counter to 0041 | Differs. Declined |
| The random number | Differs. Declined |

A copied number without the chip cannot produce any cryptogram at all.

## Three kinds of cryptogram

| Name | Meaning | When |
|---|---|---|
| **TC** (transaction certificate) | Approved offline | Chip and terminal agree, no call to the issuer |
| **ARQC** (authorisation request cryptogram) | Please ask the issuer | Online authorisation |
| **AAC** (application authentication cryptogram) | Declined | Chip or terminal refuses |

## Common mistakes

- **Thinking the chip stores a secret you can read.** It cannot be read out.
- **Believing the cryptogram proves the cardholder.** It proves the card. The PIN proves the person.
- **Ignoring the random number.** It stops a recorded cryptogram being reused.

## Check yourself

1. What is the cryptogram signed over? *Answer: the amount, currency, date, terminal random number and the card's counter.*
2. What happens if the amount is changed after signing? *Answer: the issuer's result differs, so the payment is declined.*
3. Which cryptogram means approved offline? *Answer: the TC.*
`,
    2: `Each transaction has a higher **application transaction counter (ATC)**. A recorded cryptogram replayed later carries an old counter and is caught. The terminal's random number and the amount are also signed, so they cannot be changed afterwards.

## Three layers of replay defence

| Defence | What it stops |
|---|---|
| Counter that only goes up | Replaying an old cryptogram |
| Terminal random number | Using a cryptogram recorded at another terminal or time |
| Signed amount and date | Changing the details after signing |

## Worked example (invented)

The issuer has seen counters up to 0042 for a card.

| Message | Counter | Result |
|---|---|---|
| Real payment 1 | 0042 | Approved |
| Criminal replays the same message | 0042 | Declined: counter not higher than the last |
| Real payment 2 | 0043 | Approved |
| A message with counter 0040 | 0040 | Declined or flagged: lower than known |

Counters can skip: the card may be used offline, or a transaction may fail before reaching the issuer. Issuers allow for small gaps, but a big jump or a step backward is a warning sign.

## Offline use and the counter

When a chip approves a small payment offline, the issuer learns about it later. The counter keeps rising during these payments. When the card next goes online, the issuer sees the jump and can check the pattern against its own limits. It can also tell the chip to **stop offline use** until it has been online.

## Common mistakes

- **Assuming counters never skip.** Allow for gaps.
- **Treating a lower counter as harmless.** It indicates a replay or a cloned key.
- **Forgetting that a chip stores its own limits** for how many offline payments it will approve in a row.

## Check yourself

1. Why does a replayed message fail? *Answer: its counter is not higher than the last one the issuer saw.*
2. Can counters skip legitimately? *Answer: yes, for example after offline payments or failed attempts.*
`,
    3: `The PIN is entered on an encrypted PIN pad and travels as an **encrypted PIN block**, mixed with the card number so the same PIN looks different on every card. The issuer checks a **PIN verification value**; it never stores the PIN. Three wrong tries block the card for PIN use.

## Two places where the PIN can be checked

| Method | Who checks | When used |
|---|---|---|
| **Offline PIN** | The chip, which holds the reference | Terminal and chip, no call to the issuer |
| **Online PIN** | The issuer, in a secure device | The PIN block goes with the authorisation |

Many cards support both, and the card's list of methods says which are allowed, in what order.

## Why the PIN is encrypted from the keypad

The PIN is entered on a **secure PIN pad** that encrypts the PIN inside tamper-resistant hardware. The terminal's other parts never see it. This stops a compromised till or a network sniffer reading PINs.

## The PIN block

The PIN is combined with part of the card number before encryption (in the common format), so two cards with the same PIN produce different blocks. A thief who learns one block cannot find everyone with the same PIN.

### Worked example (invented)

Two customers have the PIN 1234, on different cards.

| Card | Block before encryption (invented) | Encrypted block |
|---|---|---|
| Card A | 041234FEDCBA9876 | 8B 2F 91 ... |
| Card B | 041234FEDCBA1111 | 3C 77 05 ... |

Even though the PIN is the same, the encrypted blocks differ.

## What the issuer checks

The issuer does not keep a list of PINs. It keeps a way to **verify** one: it takes the received PIN block, decrypts it in a secure module, and computes a value from the PIN, card data and a secret key, and compares it with the stored **PIN verification value**. A match means the PIN is right.

## Wrong PINs

Each wrong try is counted. After the limit (commonly three) the card is blocked for PIN use until reset. The count is held by the issuer, and for offline PIN also by the chip.

## Common mistakes

- **Thinking the PIN is stored somewhere readable.** It is not.
- **Printing or logging PIN blocks.** They must never appear in logs.
- **Confusing offline and online PIN.** Different keys, different checks.

## Check yourself

1. Why do two cards with the same PIN give different blocks? *Answer: the PIN is combined with part of the card number before encryption.*
2. What does the issuer keep to check a PIN? *Answer: a PIN verification value or method, not the PIN.*
3. Who checks an offline PIN? *Answer: the chip.*
`,
    4: `POS: sale, pre-authorisation, completion, incremental authorisation, void, reversal, refund, cashback, cash advance, quasi-cash, OCT and AFT. ATM: withdrawal, balance, mini statement, PIN change.

A **reversal** undoes a transaction the terminal could not complete, so the customer is not charged for a failed read.

## The POS types in plain words

| Type | Purpose |
|---|---|
| Sale | Authorise and capture in one step |
| Pre-authorisation | Reserve an amount when the final total is not known |
| Completion | Collect the final amount of a pre-authorisation |
| Incremental authorisation | Raise a hold |
| Void | Cancel before settlement |
| Reversal | Undo a transaction whose result is unknown or failed |
| Refund | Return money after settlement |
| Cashback | Cash with a purchase |
| Cash advance | Cash against a credit card |
| Quasi-cash | Items as good as cash |
| OCT (original credit transaction) | A payout to a card |
| AFT (account funding transaction) | A pull of funds from a card to fund another account |

The transaction types course covers the money movements in detail.

## ATM types

| Type | Notes |
|---|---|
| Withdrawal | Cash out, with PIN. Daily limits apply |
| Balance enquiry | May carry a fee |
| Mini statement | Last few transactions |
| PIN change | Needs a strong check of the card and old PIN |

## Worked example: a failed read (invented)

A terminal sends a sale of 18.00. The issuer approves. Before the terminal receives the answer, the network drops. The shop's terminal shows an error and the customer takes the card back.

- The issuer thinks it approved. The customer's available balance falls by 18.00.
- The terminal sends a **reversal** automatically, so the hold is released.
- Without the reversal, the customer sees 18.00 held for goods they never got.

Good terminals store the reversal and keep trying until it is acknowledged.

## Common mistakes

- **Treating a timeout as a decline.** It is unknown. Send a reversal.
- **Using a void after the batch closed.** It will not work.
- **Ignoring ATM limits** in test scenarios.

## Check yourself

1. What does a reversal do? *Answer: it undoes a transaction that could not complete, so the customer is not charged.*
2. Which POS type is used when the final total is unknown? *Answer: a pre-authorisation, then a completion.*
`,
    5: `The terminal powers the chip, selects an **application** by its identifier, sends the data the chip asks for (the **processing options data object list**) and receives the card's capabilities and the list of records to read. It then checks version, expiry and allowed use, authenticates the card offline, verifies the cardholder with the first method on the card's list that it supports, and runs its own risk checks. Each check sets a flag in the **terminal verification results**. A flag is not a decline by itself.

Data travels as **tag-length-value**: a tag, a length, then the value. An amount of 123.45 is the twelve digits 000000012345, not 000001234500.

## The sequence

1. **Power up and reset.** The chip answers with basic information.
2. **Select the application.** A card may hold several (debit, credit). The terminal picks one it supports, often with the customer's choice.
3. **Initiate.** The terminal sends transaction details the chip asked for. The chip answers with its capabilities and what to read.
4. **Read records.** The terminal reads the card's data: number, expiry, issuer settings.
5. **Offline data authentication.** The terminal checks the card's data is genuine. The method depends on the card and terminal.
6. **Processing restrictions.** Version, expiry, effective date, and whether this use (for example abroad, cash) is allowed.
7. **Cardholder verification.** The first method in the card's list that the terminal supports: online PIN, offline PIN, signature or none.
8. **Terminal risk management.** Floor limits, random selection for online and velocity checks.
9. **Action analysis.** Decide approve offline, go online, or decline (next lesson).
10. **Complete.** Online authorisation if needed, then finish.

## Flags

Each check that fails sets a bit in the **terminal verification results**, a five-byte field. For example one bit says "card data missing", another "expired", another "PIN try limit exceeded". Flags are evidence. They are compared with action codes later and are also sent to the issuer in online messages.

## Worked example (invented)

A terminal reads a card with expiry 11/26 on 5 December 2026.

| Check | Result | Flag? |
|---|---|---|
| Expiry | After the date | Application expired: **set** |
| Floor limit | Amount 18.00 below 50.00 | not set |
| Cardholder verification | PIN entered, accepted | not set |

The expiry flag alone does not decline the sale. What the terminal does with it depends on the action codes, and the issuer's code usually says "decline" for an expired card.

## Amounts in data

An amount of 123.45 in a twelve-digit numeric field is 000000012345. Check the digits and the currency exponent when debugging. A common bug shifts the decimal point.

## Common mistakes

- **Treating a flag as an immediate decline.** It is evidence for the next step.
- **Mixing up the order.** Read and check before deciding.
- **Wrong amount digits.** Check the field length.

## Check yourself

1. What does the terminal do after reading the records? *Answer: it checks the data is genuine, checks restrictions and verifies the cardholder.*
2. What is 123.45 as twelve digits? *Answer: 000000012345.*
3. Is a flag a decline? *Answer: no. It is evidence for the action codes.*
`,
    6: `The terminal compares its flags with **action codes** from the terminal and from the card's issuer, combined with OR. **Denial** first: a match means decline. Then **online**: a match means go online. If nothing matched, approve offline. A terminal that cannot reach the network uses the **default** code instead of the online code.

The terminal then asks the chip for a cryptogram: offline approval (transaction certificate), online (authorisation request cryptogram) or decline (application authentication cryptogram).

## The three questions in order

1. **Does any flag match the denial codes?** If yes: **decline**.
2. **Does any flag match the online codes?** If yes: **go online**.
3. Neither matched: **approve offline**.

If the terminal cannot go online, the **default** codes replace question 2. A match then means decline instead of going online.

## Worked example (invented)

Each code is a set of flags the party cares about. The terminal's flags are: *card expired* and *floor limit exceeded*.

| Code | Contains | Matches a flag? |
|---|---|---|
| Terminal denial | none | No |
| Issuer denial | card expired | **Yes** |
| Terminal online | floor limit exceeded | Yes |
| Issuer online | new card, random selection | n/a |

The first question already matches (issuer denial): **decline**. The terminal asks the chip for an AAC. Going online does not even begin.

### Variation

Same flags, but the issuer's denial code is empty (an issuer that wants to see the transaction). Question 1 does not match. Question 2 matches the terminal's online code for floor limit. The terminal asks for an ARQC and goes online. The issuer then sees the *expired* flag in the message and may decline.

### Offline

Terminal flags: none. Neither question matches. The terminal asks for a TC: **approved offline**.

### Network down

Flags: *floor limit exceeded*. The terminal cannot go online. It uses the default code. If the default code contains this flag, decline; if not, approve offline. Merchants often accept small risk for small amounts when the network fails.

## Why combine terminal and issuer codes?

Each party sets rules in its own interest: the acquirer and merchant for their risk, the issuer for its risk. OR means the strictest wish of either party applies.

## Common mistakes

- **Reading the order wrong.** Denial is checked first.
- **Forgetting the default code** when offline.
- **Assuming "approve offline" means no risk.** It is a decision under limits.

## Check yourself

1. Which code is checked first? *Answer: the denial code.*
2. With no match anywhere and the network up, what happens? *Answer: approve offline.*
3. Which cryptogram is asked for on decline? *Answer: the AAC.*
`,
    7: `Rank the answers: approve offline, go online, decline. The chip may keep the terminal's request or move toward decline. It can never approve more than the terminal asked for. After going online, a second cryptogram request tells the chip the issuer's answer, and the chip can still decline, for example if the issuer's response cryptogram does not verify. In contactless and quick-chip flows the card leaves early, so the response cryptogram and issuer scripts are skipped.

## A ladder of strictness

| Rank | Answer | Strictness |
|---|---|---|
| 1 (loosest) | Approve offline (TC) | Least checking |
| 2 | Go online (ARQC) | More checking |
| 3 (strictest) | Decline (AAC) | Stops |

The terminal asks for an answer. The chip's own risk rules look at the same request. The result is the **stricter of the two**.

## Worked example (invented)

| Terminal asks for | Chip's own rules say | Result |
|---|---|---|
| TC (offline) | Offline limit reached, go online | ARQC (online) |
| TC | Fine | TC |
| ARQC | I would approve offline | ARQC (the chip cannot loosen) |
| ARQC | Too many PIN tries, decline | AAC |
| AAC | anything | AAC |

A rogue terminal cannot force an offline approval from a card that wants to go online.

## After going online

The issuer's answer returns. The terminal tells the chip. The chip may check the issuer's cryptogram and apply scripts the issuer sent, such as updating a PIN try counter or blocking the application.

- Normal: the chip agrees with the issuer's approval and returns a TC.
- If the issuer's response cryptogram does not verify, the chip may decline, even though the issuer approved. The terminal then reverses the transaction.

## Contactless and quick chip

In a tap, speed matters. The card leaves the field early, so there is no time for issuer-to-chip steps. The issuer's response cryptogram is not checked and issuer scripts cannot run in that transaction. Different rules apply to limits, so tap payments above a limit usually ask for a PIN or a device unlock.

## Common mistakes

- **Expecting the chip to approve when the terminal wants to decline.** It cannot.
- **Forgetting that issuer scripts do not run in a tap.**
- **Not reversing after the chip declines a transaction the issuer approved.**

## Check yourself

1. Can a chip loosen the terminal's request? *Answer: no. It may only keep it or move toward decline.*
2. The terminal asks for ARQC and the chip has too many PIN tries. What is the result? *Answer: AAC, a decline.*
3. Why are issuer scripts skipped in a tap? *Answer: the card leaves the field before the second step.*
`,
  },
  append: [
    { title: "Three worked transactions", md: `Follow three invented transactions from card insert to result.

## Transaction 1: a small sale, all good

A 12.00 coffee. Chip inserted, no PIN needed under the limit, no flags set.

1. Select the application. Read records.
2. Authenticate the card data. Restrictions pass.
3. No cardholder check needed for this amount.
4. Terminal risk: below floor limit, not randomly selected.
5. Action codes: nothing matches. Offline approval is possible, but many terminals are set to go online for all sales, so assume it goes online.
6. ARQC is sent, the issuer approves, the chip gives a TC.

Result: approved, receipt printed.

## Transaction 2: a bigger sale with a PIN

An 85.00 meal. The card's first method is online PIN.

1. Records, authentication and restrictions pass.
2. The customer enters the PIN on the encrypted pad. The block goes with the authorisation.
3. The flags show *online PIN entered*. Terminal risk: above the floor limit, so go online.
4. The issuer checks the PIN block and the cryptogram. Approved.

If the PIN is wrong, the issuer returns a decline with a "wrong PIN" reason. The terminal lets the customer try again. After the third wrong try the card is blocked for PIN use.

## Transaction 3: the card with the problem

A card expired last month. The customer inserts it for a 30.00 sale.

1. Records are read. Restrictions: expired, flag set.
2. Action codes: the issuer's denial code includes *expired*. Decline.
3. The terminal asks for an AAC. No online call is made.
4. The receipt shows "declined" and the customer is told to use another card.

## Comparing

| | Sale 1 | Sale 2 | Sale 3 |
|---|---|---|---|
| Flags | none | PIN entered, above limit | expired |
| Decision | online | online | decline |
| Cryptogram | ARQC then TC | ARQC then TC | AAC |

## Check yourself

1. Which sale goes online because it is above the floor limit? *Answer: Sale 2.*
2. Which does not call the issuer? *Answer: Sale 3.*
` },
    { title: "When a payment fails: a troubleshooting guide", md: `Card-present failures have recognisable patterns. Use the table to find the cause.

## Symptoms and likely causes

| Symptom | Likely cause | First check |
|---|---|---|
| Chip cannot be read | Dirty or damaged chip, bad reader | Try another terminal, clean the chip |
| "Use chip" message on swipe | The service code says the card has a chip | Insert the card |
| Declined with "expired" | The card is out of date | Check the date and the terminal clock |
| Declined only at one shop | Terminal clock wrong, a flag set wrongly, or wrong settings | Compare with another terminal |
| PIN rejected | Wrong PIN or too many tries | Count the tries. Ask the bank |
| Approved, but receipt shows an error | The answer was lost, or a reversal was sent | Look the payment up |
| Works online, fails offline | Offline limits or default code | Check the action code settings |
| Tap declined, insert works | Tap limit, device lock, or contactless disabled | Check the limits |
| Amount wrong on the issuer side | Amount digits or currency exponent | Check the twelve-digit amount |

## Worked case (invented)

A merchant reports that every card from one bank is declined on one terminal but works on another.

- Same cards, different terminals: the cause is the terminal, not the cards.
- The failing terminal's clock is 14 months behind. Every card is "not yet valid" on that date.
- Fix: set the clock. Re-test. Record the cause.

## What to ask a customer or merchant

1. Which terminal? Which card? Which time?
2. Insert, tap or swipe?
3. What did the screen say, exactly?
4. Does the same card work elsewhere?
5. Does another card work on the same terminal?

## What to look at in the data

- The terminal verification results flags.
- The action codes in use.
- The cryptogram type returned (TC, ARQC, AAC).
- The response code from the issuer, if the transaction went online.

## Using the labs

1. Approve a chip sale.
2. See a tampered cryptogram declined.
3. Withdraw cash at an ATM with a PIN.
4. Run the action-code decision and see the terminal go online.

## Check yourself

1. Same card works on one terminal and fails on another. Where is the cause likely to be? *Answer: in the failing terminal, such as its clock or settings.*
2. What does AAC tell you? *Answer: the transaction was declined by the chip or terminal.*
` },
  ],
  quiz: [
    ["A terminal's flags match the issuer's denial code. What does it do?", ["Goes online", "Approves offline", "Declines and asks the chip for an AAC", "Asks for a signature"], 2, "Denial codes are checked first, and a match means decline."],
    ["The terminal asks for an ARQC. The chip's own rules would approve offline. What comes back?", ["TC", "ARQC", "AAC", "Nothing"], 1, "The chip cannot be looser than the terminal's request."],
    ["Two customers have the same PIN. Why are their encrypted PIN blocks different?", ["The PIN pad is random", "The PIN is combined with part of the card number first", "The issuer changes the PIN", "They are the same"], 1, "Mixing in the card number makes each block unique."],
    ["Which defence stops a recorded cryptogram from being used again?", ["The service code", "A counter that only rises and a terminal random number", "The card colour", "The receipt"], 1, "The issuer sees an old counter and the random number does not match."],
    ["Every card fails on one terminal but works on another. Where do you look first?", ["The cards", "The terminal's settings and clock", "The customers", "The network cable of the other terminal"], 1, "The problem follows the terminal, not the cards."],
    ["The terminal can't reach the network. No denial bit matched. Which code decides?", ["Online code", "Default code", "Both", "Neither"], 1, "When the terminal is offline, the default code replaces the online code."],
  ],
};
