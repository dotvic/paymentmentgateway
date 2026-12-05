"use strict";
// Recurring payments, deepened. Own wording. All numbers are invented for teaching.
module.exports = {
  id: "recurring",
  minutes: 90,
  summary: "Storing a card, customer- versus merchant-initiated payments, network transaction IDs, agreement types, authentication rules, retries and card updates, with worked subscription stories and a design checklist.",
  replace: {
    0: `A **customer-initiated transaction (CIT)** is one the customer starts and takes part in. A **merchant-initiated transaction (MIT)** is started later by the merchant under an agreement, such as a monthly renewal.

The first payment is a CIT with the customer's consent to store the card. Every later charge is an MIT that points back to it.

## Why the difference matters

An issuer judging a payment asks: *did the cardholder take part in this?* For a CIT, the answer is yes, and the cardholder can be asked to prove who they are. For an MIT the cardholder is not there, so nobody can be challenged. The issuer needs another way to know the payment is expected. The agreement and the reference to the first payment give it that.

| | CIT | MIT |
|---|---|---|
| Who starts it | The customer | The merchant |
| Customer present? | Yes | No |
| Can be challenged to authenticate? | Yes | No |
| Needs consent first? | Consent given in the payment | Consent given earlier, on the first payment |
| Typical examples | Checkout, saving a card, a top-up the customer presses | Monthly renewal, fixed instalments, automatic top-up |

## Worked example (invented)

Sana signs up for a streaming service at 9.99 a month.

1. **Day 1 (CIT).** She enters her card, agrees to monthly billing and authenticates if her bank asks. 9.99 is charged. The service stores a reference, not her card number.
2. **Day 31 (MIT).** The service charges 9.99 itself. Sana is not there. The request says it is a merchant-initiated, recurring payment and points to day 1.
3. **Day 61 (MIT).** The same again.

If Sana presses "update my card" on day 70, that is a new CIT and starts a new chain.

## A note on rules

Rules about authentication differ by region. In places with strong customer authentication rules, such as the EU and the UK, the first payment normally needs it, and later merchant-initiated ones fall outside it provided the agreement was set up correctly. Check the current rules where you operate.

## Common mistakes

- **Sending every renewal as a normal customer payment.** The issuer may challenge a customer who is not there and decline.
- **Storing the card number to avoid the work.** Store a token or a provider reference.
- **No clear consent.** Without it, disputes are easy for the customer to win.

## Check yourself

1. Which payment can the issuer challenge the customer on? *Answer: a customer-initiated one.*
2. A customer taps "update my card". CIT or MIT? *Answer: a CIT, because the customer takes part.*
3. What links an MIT to the first payment? *Answer: a reference to the first payment, such as the network transaction ID.*
`,
    1: `The scheme returns a **network transaction ID** for the first payment. Later MITs quote it so the issuer knows they belong to an agreement the customer approved.

Without it, issuers are more likely to decline, and customers are more likely to dispute.

![A first payment starts a chain of later payments](/diagrams/recurring-chain.svg "The customer starts the first payment, the scheme returns a network transaction ID, the merchant stores it, and each later monthly charge quotes it.")

## What the merchant stores

| Item | Why |
|---|---|
| A token or provider reference for the card | To charge later without holding the card number |
| The network transaction ID of the first payment | To prove the link on every later MIT |
| The agreement: amount or rule, frequency, start date | To show what the customer agreed to |
| The consent record: when, what text, from which page | Evidence in a dispute |
| The customer's contact details | To send notices |

## The flags on each payment

Each stored-card payment carries indicators saying whether it is the **first** use or a **later** one, and who started it (customer or merchant). The exact fields differ between schemes and providers. Your provider's documentation tells you which to send, and it is worth testing each type in the lab.

## Worked example (invented)

| Payment | Initiated by | Flags | Reference sent |
|---|---|---|---|
| 1 Jan, 9.99 | Customer | First use, stored credential | none, returns ID T100 |
| 1 Feb, 9.99 | Merchant | Later use, recurring | T100 |
| 1 Mar, 9.99 | Merchant | Later use, recurring | T100 |
| 15 Mar, card changed by customer | Customer | First use of the new card | none, returns ID T200 |
| 1 Apr, 9.99 | Merchant | Later use, recurring | T200 |

After the card change the chain restarts with T200. Sending T100 on April would point to a card the customer no longer uses.

## Changing the amount

A fixed subscription has a clear amount. If the price changes or the amount varies (a usage bill), the agreement must allow it and the customer must be told in advance. A surprise amount is the most common reason a customer disputes an MIT.

## Common mistakes

- **Losing the first reference.** Store it with the agreement, not in a log.
- **Using one chain for two products.** Keep a separate agreement for each.
- **Sending an old reference after a card change.**

## Check yourself

1. What does the merchant quote on each later MIT? *Answer: the network transaction ID of the first payment.*
2. The customer changes card. What happens to the chain? *Answer: a new first payment starts a new chain with a new ID.*
3. What is the most common reason for disputing an MIT? *Answer: an amount the customer did not expect.*
`,
    2: `**Recurring** (a subscription with no fixed end), **instalment** (a fixed number of payments) and **unscheduled** (when the customer's usage triggers a charge, for example a top-up).

Store only what you need, tell the customer, and make cancelling easy.

## The three types side by side

| Type | Amount | Timing | Ends | Example |
|---|---|---|---|---|
| Recurring | Usually fixed | Regular | When the customer cancels | Music subscription |
| Instalment | Fixed total split into parts | Regular | After the last part | A 300.00 course paid in 3 parts |
| Unscheduled | Varies | When the customer's use triggers it | Ongoing agreement | Wallet top-up when balance falls below 10.00 |

## Worked example: instalments (invented)

A 300.00 course is sold in three monthly instalments of 100.00.

- Month 1: customer pays 100.00 (CIT), agreeing to two more.
- Month 2 and 3: the merchant charges 100.00 each (MIT).
- After month 3 the agreement ends. A fourth charge would be wrong, and a system that does not stop will cause disputes.

## Worked example: unscheduled (invented)

A ride service charges the rider's card when the trip ends. The amount is not known in advance. The customer agreed to be charged for trips. Each charge is an MIT of the unscheduled type, and the receipt must show what was charged and why.

## Consent and clear terms

A good agreement tells the customer:

1. **What** they will be charged (amount or how it is worked out).
2. **When** (frequency, first date).
3. **How long** (end date or until cancelled).
4. **How to cancel**, and that it is easy.
5. **Notice** before changes or after a free trial ends.

## Free trials

A trial that turns into a paid subscription needs particular care. Tell the customer the date and amount of the first charge, remind them before it happens, and let them cancel without a call to a help desk. Hidden trials are a top source of disputes and complaints.

## Common mistakes

- **Treating a trial as free of obligations.** The conversion to paid needs clear consent.
- **Continuing after the last instalment.**
- **Making cancelling harder than signing up.**

## Check yourself

1. Which type has a fixed number of payments? *Answer: instalment.*
2. A top-up when the balance falls below 10.00 is which type? *Answer: unscheduled.*
3. What must a free trial tell the customer? *Answer: the date and amount of the first charge, and how to cancel.*
`,
    3: `Follow the scheme's advice: never retry a hard decline; retry later for insufficient funds, within the scheme's limits; ask for new details when a card has expired. Notify the customer before their account is cancelled.

## Reading the decline

The response tells you what kind of failure it was. Group them.

| Kind | Examples | What to do |
|---|---|---|
| Hard | Stolen card, closed account, do not honour with a permanent reason | Never retry. Ask for another payment method |
| Soft | Insufficient funds, temporary issuer problem | Retry later, within limits |
| Fixable | Expired card, wrong details | Get new details or an update, then retry once |
| Needs the customer | Authentication required | Bring the customer back to complete it |

Some responses carry advice for the merchant, such as "try again later" or "do not try again". Follow it.

## A retry plan (invented)

For a monthly 9.99 renewal that fails with insufficient funds:

| Day | Action |
|---|---|
| 0 | Renewal fails. Email: "We could not take your payment" |
| 3 | Retry once. Pay day often changes the balance |
| 7 | Retry once more and email |
| 10 | Final retry, with a warning that access will pause |
| 14 | Pause the service, keep the account, keep the agreement open |

The numbers are invented. Schemes publish their own limits on how many retries are allowed, and too many can bring fines or higher fees. Read the current rules and make your plan stay well inside them.

## Do not hammer the issuer

Ten retries in an hour will not make the money appear. They add cost, irritate the issuer, and can look like fraud. A few well-timed retries work better.

## Keep the customer informed

A short email or message before and after a failure recovers a lot of revenue. A good message says what failed, what to do, and a single link to fix it. Do not include the card number.

## Common mistakes

- **Retrying hard declines.**
- **Silent cancellations.** The customer finds out when the service stops.
- **The same time for every retry**, which may miss pay days.

## Check yourself

1. Which decline should never be retried? *Answer: a hard decline, such as a stolen or closed card.*
2. Why not retry ten times in an hour? *Answer: it will not help, adds cost and can look like fraud.*
3. What should you do about an expired card? *Answer: ask for new details or use a card update service, then retry once.*
`,
  },
  append: [
    { title: "Card updates and expiry", md: `Cards change: they expire, are lost, stolen or replaced with a new number. A stored card that is out of date fails at the worst moment, at renewal.

## How cards change

| Event | What changes | Effect on stored credentials |
|---|---|---|
| Normal expiry | New expiry date, same number | Renewal fails after the old date |
| Lost or stolen | New number and expiry | Stored number is dead |
| Account closed | The account ends | No update possible |
| Product change | New number, same customer | Stored number may stop working |

## Ways to stay current

- **Network tokens.** The issuer updates the token behind the scenes when the card is reissued, so the merchant changes nothing. See the tokenization course.
- **Account updater services.** The merchant sends stored cards in a batch or request. The issuers that take part return the new number or expiry, or say the account is closed.
- **Asking the customer.** A prompt before expiry: "your card ends next month, update it here".

## Worked example (invented)

A merchant has 10,000 stored cards. In a month, 300 are due to expire.

| Method | Result |
|---|---|
| Do nothing | 300 renewals fail, perhaps 120 customers are lost |
| Account updater | 210 cards updated automatically, 90 left |
| Plus reminder emails | 40 of the remaining 90 update their cards |

Final: 50 fail, 70% fewer than without it. The numbers are invented, but the shape is typical: automation takes most, reminders take some, and a few are lost.

## Privacy and consent

An update service touches the customer's data. Tell customers that you use it, use it only for cards with an active agreement, and stop when the agreement ends.

## Common mistakes

- **Waiting for failures.** Update before the renewal date.
- **Updating cards of cancelled customers.**
- **Forgetting that updates do not cover closed accounts.**

## Check yourself

1. Which method needs no action from the merchant? *Answer: network tokens updated by the issuer.*
2. Does an update service help with a closed account? *Answer: no. It can only report it.*
` },
    { title: "Four subscription stories", md: `Read each story and decide what the merchant should do. All numbers are invented.

## Story 1: the first renewal declines

A customer's renewal of 9.99 is declined as insufficient funds.

- Kind: soft decline.
- Action: retry on day 3 and day 7, email the customer, pause at day 14.

## Story 2: the customer disputes the renewal

A customer disputes day 61's 9.99 as "unauthorised". The merchant has the agreement, the consent record from day 1, the network transaction ID, two previous payments the customer did not dispute, and login records showing use of the service.

- Action: respond with that evidence. The link to the first approved payment and the consent text are the core. See the disputes course.

## Story 3: the price rise

The merchant raises the price from 9.99 to 12.99.

- Action: give notice well before the first higher charge, say the new amount and date, and let customers cancel. A price rise with no notice produces disputes and complaints.

## Story 4: the card number changes

A customer's bank reissues the card after a loss. The old card fails on renewal with a "closed account" type response.

- Action: do not retry. Ask for the new card, using a message with a single link. If the merchant used network tokens, the update may already have arrived and the payment succeeds.

## Reading the stories

| Story | Key control |
|---|---|
| Declined renewal | Retry plan by decline type |
| Dispute | Consent and agreement records |
| Price rise | Notice and easy cancelling |
| New card | Network tokens or an update service |

## Check yourself

1. In Story 2, which two items matter most as evidence? *Answer: the consent record and the link to the first approved payment.*
2. In Story 3, what should the merchant avoid? *Answer: charging the higher amount without notice.*
` },
    { title: "Designing a subscription flow", md: `Finish by turning the course into a checklist for a subscription flow.

## The checklist

1. **First payment.** Is it a CIT with authentication where required, and does it store the card as a token?
2. **Consent.** Is the agreement text clear, shown at the right moment, and saved with a date?
3. **Reference.** Is the network transaction ID saved with the agreement?
4. **Flags.** Does each later payment say it is merchant-initiated and which type?
5. **Amounts.** Is the amount agreed, and are changes announced?
6. **Retries.** Are there rules by decline type, inside the scheme's limits?
7. **Updates.** Do you use network tokens or an updater, and remind customers before expiry?
8. **Notices.** Do customers get a receipt, a failure notice and a pre-charge reminder for trials and price rises?
9. **Cancelling.** Is it as easy as signing up, and does it stop all later payments at once?
10. **Evidence.** Could you answer a dispute within the deadline?

## Worked example (invented)

A merchant review finds three gaps: it sends every renewal as a customer payment, it has no retry rules for soft declines, and it does not remind customers before a free trial ends. The fixes in order of value:

1. Send renewals as merchant-initiated with the first reference. This lifts approvals.
2. Add a three-step retry plan for soft declines.
3. Add a reminder email three days before the trial ends.

The merchant sets a measure for each: approval rate of renewals, recovery rate of failed renewals, and disputes per thousand renewals.

## Use the labs

1. Store a card for later payments.
2. Charge a merchant-initiated payment against the agreement.
3. Try it without the reference and compare.

## Check yourself

1. Which fix lifts approval rates most in the example? *Answer: sending renewals as merchant-initiated with the first reference.*
2. Name a measure for retries. *Answer: the recovery rate of failed renewals.*
` },
  ],
  quiz: [
    ["A customer's card is replaced after being stolen. The old stored card fails on renewal. What is best?", ["Retry daily", "Ask for the new card, or use a network token update", "Refund the customer", "Cancel without telling them"], 1, "The old number is dead, so retrying is useless. Update it or ask the customer."],
    ["The merchant raises a subscription price. What must it do?", ["Charge the new amount silently", "Give notice in advance and allow cancelling", "Create a new first payment each month", "Nothing"], 1, "Unexpected amounts are the main reason customers dispute merchant-initiated payments."],
    ["An instalment plan of three payments has been paid three times. What should the merchant do?", ["Charge a fourth time", "Stop and end the agreement", "Restart the plan", "Send a refund"], 1, "A fixed number of instalments ends with the last one."],
    ["Which retry is sensible for insufficient funds?", ["Ten retries in an hour", "A few retries over days, inside scheme limits", "Never retry", "Retry with a new card number"], 1, "Funds may arrive later, but too many retries cost money and look like fraud."],
    ["The customer taps 'update my card'. How is the new payment sent?", ["As an MIT using the old ID", "As a CIT that starts a new chain", "As a refund", "As an authorisation only"], 1, "The customer takes part, so it is a customer-initiated payment and a new agreement reference follows."],
  ],
};
