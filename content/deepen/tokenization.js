"use strict";
// Tokenization, deepened. Own wording. All numbers are invented for teaching.
module.exports = {
  id: "tokenization",
  minutes: 110,
  summary: "How tokens replace card numbers, how gateway and network tokens differ, how tokens are provisioned, restricted and used at payment time, and what they do for fraud, scope and approvals, with worked examples, migration stories and a design checklist.",
  replace: {
    0: `A card number (**PAN**) is valid anywhere. A merchant that stores it becomes a target, and a breach hands criminals numbers they can use at any shop. Holding card numbers also brings heavy security obligations (PCI DSS). Keeping the PAN out of your systems is the cheapest security you can buy.

## What is at stake

A card number has three properties that make it dangerous to keep:

1. **It is reusable.** The same number works again and again.
2. **It is portable.** It works at any merchant, in any country that accepts the card.
3. **It lasts.** It stays valid for years.

Compare it with a cinema ticket. A ticket is useful once, for one show, in one place. A card number is closer to a master key.

## Worked example (invented)

A shop stores 50,000 card numbers in its database so that repeat customers need not retype them. A breach exposes the database.

| If the shop stored | What the attacker gets | Harm |
|---|---|---|
| Card numbers | 50,000 usable numbers | Fraud at other shops, chargebacks, fines, news stories |
| Tokens that only work for this shop | 50,000 strings that are useless elsewhere | Little. The attacker still cannot make a payment without the shop's credentials |

The second shop is breached too, but the breach is much smaller.

## Scope

Systems that **store, process or send** card numbers fall into the scope of card security rules. The more systems touch the number, the larger the scope, the cost and the audit effort. Replacing the PAN with a token in as many places as possible shrinks the scope. The best place to tokenise is **at the edge**, as early as possible, so the rest of your systems never see the number.

## Common mistakes

- **"We encrypt the database, so storing numbers is fine."** The keys and the systems that use them still hold the risk.
- **Keeping numbers "just in case".** A number you do not need is a liability.
- **Thinking a token ends all obligations.** The systems that handle the number before tokenising stay in scope.

## Check yourself

1. Name two properties that make a card number dangerous to store. *Answer: for example reusable and portable.*
2. Where is the best place to tokenise? *Answer: at the edge, as early as possible.*
`,
    1: `A **gateway token** is issued by your payment provider for a card it vaults. It is useful, but only with that provider. A **network token** is issued through the card network and issuer, is tied to a **requestor** (a wallet or merchant) and works across the network within its **domain**. Digital wallets use network tokens so the real PAN never reaches the merchant.

![Gateway tokens and network tokens compared](/diagrams/token-types.svg "A gateway token works only with the provider that issued it. A network token is issued through the network and issuer, tied to a requestor, and works across the network within its domain.")

## Side by side

| | Gateway token | Network token |
|---|---|---|
| Issued by | Your payment provider | The card network, with the issuer |
| Looks like | A reference string | A card-number-shaped number |
| Works with | Only the issuing provider | The network, inside its domain |
| Moves with you | No. Switching provider means re-collecting cards | Can often be reused with another provider that supports it |
| Updated when the card is reissued | Only if the provider arranges it | By the issuer, automatically |
| Carries a one-time cryptogram | No | Yes |
| Typical use | Stored cards for repeat purchases | Wallets, stored credentials, in-store and online |

## Worked example (invented)

A merchant has used one provider for three years and holds 20,000 gateway tokens. It wants to move to a cheaper provider.

- With gateway tokens: the new provider cannot read them. The merchant must either ask the old provider to export the cards to the new one under strict security rules (a secure migration), or collect the cards again from customers. Many are lost.
- With network tokens: the tokens belong to the merchant as the requestor. A new provider that supports the same requestor arrangement can use them, often with less work.

Not every merchant can use network tokens, and providers differ, so check what your setup allows.

## Format-preserving and other tokens

A token can be shaped like a card number so that old systems accept it, with the same length and sometimes the same last four digits for display. Shape does not make it a card number. A system should never treat a token as a real card for checks such as the digit test.

## Common mistakes

- **Believing a gateway token is portable.**
- **Showing a token as if it were the card number** to the customer. Show the last four digits and the brand.
- **Using a token across the wrong environment**, such as a test token in live.

## Check yourself

1. Who can use a gateway token? *Answer: only the provider that issued it.*
2. Which token can be updated by the issuer when the card is reissued? *Answer: a network token.*
3. Why did the merchant above struggle to switch provider? *Answer: gateway tokens do not move between providers.*
`,
    2: `A token is **provisioned**, then **activated** after the issuer checks the cardholder (a code, an app approval). It can be **suspended** and **resumed** if the device is lost or fraud is suspected, and **deleted** when the customer removes it. None of this cancels the card. Provisioning is a favourite target for fraudsters, so identity checks at this step matter most.

## The states and moves

| State | Meaning | Can pay? | How it changes |
|---|---|---|---|
| Requested | A request has been sent to create the token | No | Issuer approves, asks for verification, or declines |
| Pending activation | Created, waiting for the cardholder to prove who they are | No | A correct code or an app approval activates it |
| Active | Ready for use | Yes | Suspend, delete, or expire |
| Suspended | Paused, for example lost phone | No | Resume or delete |
| Deleted | Ended for good | No | Nothing. A new token must be requested |

## Why fraudsters target provisioning

A stolen card number is only useful online until the owner notices. A stolen card put into a thief's wallet becomes a token the thief can use in shops. The fraud depends on the issuer's identity check at provisioning. If the issuer sends an activation code to a phone number the thief typed, the check is empty.

## Worked example (invented)

An issuer receives 1,000 requests to add cards to wallets in a day.

| Path | Share | What happens |
|---|---|---|
| Green: approve | 880 | Strong signals: known device, old account. Token created, no extra step |
| Yellow: verify first | 100 | Something unusual. The cardholder gets a code at a contact the issuer already holds |
| Red: decline | 20 | Very weak signals or a pattern of attack |

If the issuer is too lax, fraud in the yellow group goes through. If it is too strict, honest customers cannot add their cards, and complain.

## Events after activation

The token service tells the issuer and the wallet about changes: a code was sent, a token was suspended, resumed or deleted, too many wrong codes were entered. These events keep both sides in step and give the issuer data for its risk models.

## Common mistakes

- **Sending the activation code to a contact typed in the request.** Use a contact you already hold.
- **Treating a suspended token as a cancelled card.** The card is fine.
- **Forgetting to delete tokens when the account closes.**

## Check yourself

1. Does suspending a token cancel the card? *Answer: no.*
2. Where should the activation code go? *Answer: to a contact the issuer already holds for the cardholder.*
3. Which step of the lifecycle is the favourite fraud target? *Answer: provisioning.*
`,
    3: `A token's **domain** restricts where it works: one merchant, one channel (online or in-store), one device. Each payment also carries a **cryptogram** that is used once, so recording a payment and replaying it fails. Stolen tokens are therefore much less valuable than stolen card numbers.

## Domain controls

| Domain type | Example | A thief who steals it cannot |
|---|---|---|
| Merchant | Works only at one shop | Use it at another shop |
| Channel | Online only | Use it in a shop terminal |
| Device | Works only with one phone | Use it from another phone |
| Amount or frequency | Limits set by the issuer | Spend without limit |

## The cryptogram

For each payment the device or the merchant's token service produces a **cryptogram**: a code computed with a secret key over details such as the amount and a counter. The token service checks it before the payment goes on.

- It is **single-use**. Replaying it fails.
- It is **tied to the transaction details**, so changing the amount breaks it.
- It proves that the payment came from something that holds the key, not from someone who only copied the token.

## Worked example (invented)

A criminal records a wallet payment of 40.00 at a café, token and cryptogram included.

| Attempt | Result | Why |
|---|---|---|
| Replay the same message at the same café | Refused | The cryptogram was used once |
| Use the token at an online shop | Refused | The token's domain is in-store only |
| Use the token on another phone | Refused | The device domain does not match |
| Change the amount to 400.00 | Refused | The cryptogram does not match the new amount |

Compare with a stolen card number, which could be tried at any online shop with a made-up expiry and security code guess.

## Limits of the protections

Domain and cryptogram stop theft of the data. They do not stop **fraud at provisioning** (a thief adds a stolen card to their own phone) or **abuse of a real device** (a thief with the unlocked phone). That is why the identity checks and the device's own lock matter.

## Common mistakes

- **Reusing a cryptogram for a retry.** A retry needs a new one.
- **Ignoring the domain** when moving a token to a new channel.
- **Assuming a token makes stolen devices safe.**

## Check yourself

1. What does a one-time cryptogram prevent? *Answer: replaying a recorded payment.*
2. Which attempt in the example failed because of the domain? *Answer: using the token at an online shop, and using it on another phone.*
`,
    4: `Benefits: less fraud, smaller PCI scope, and automatic **card updates** when a card is reissued, which often lifts approval rates because stored credentials stay fresh. Limits: a token does not prove who the customer is, you now depend on the token service, and tokens must still be handled carefully.

## A benefit calculation (invented)

A merchant takes 100,000 stored-card payments a month at an average of 20.00.

| Measure | Before | After network tokens | Change |
|---|---|---|---|
| Approval rate | 90.0% | 92.0% | +2.0 points |
| Approved payments | 90,000 | 92,000 | +2,000 |
| Fraud rate (by value) | 0.12% | 0.08% | -0.04 points |

- Extra approved sales: 2,000 x 20.00 = **40,000.00** a month.
- Fraud saved: the value is 2,000,000.00, so 0.04% is **800.00**.

The numbers are invented. Real results depend on the merchant, the market and the starting point, so measure your own with a controlled test: send some payments with tokens and some without, over the same period.

## Costs and dependencies

- **Fees.** Some token services charge. Compare with the gains above.
- **Dependency.** If the token service is down, payments fail. Plan for it.
- **Integration work.** Tokens change the data your systems must store and send.
- **Coverage.** Not every issuer supports every token type yet. Where a network token is not available, fall back to the card number held safely by your provider.

## What a token does not do

A token proves that a payment came from a trusted holder of the credential. It does **not** prove that the person using it is the owner. A thief with a genuine token on an unlocked phone still passes. Authentication of the cardholder remains a separate job.

## Common mistakes

- **Counting only fraud savings and ignoring approvals.** Approvals are often the bigger gain.
- **Treating tokens as a replacement for authentication.**
- **No fallback** when a token fails.

## Check yourself

1. In the example, what is the value of the extra approvals? *Answer: 40,000.00 a month.*
2. Does a token prove who the customer is? *Answer: no.*
3. How can a merchant measure the real gain? *Answer: by a controlled test with and without tokens over the same period.*
`,
    5: `Three things differ between the **funding account number** (the real card number) and the **device account number** (the token): the token is device specific, works only for wallet payments, and matches the card's type and country. When someone adds a card to a wallet the issuer gets an **eligibility request** with the wallet's risk signals (device and account scores, location, how many tokens already exist) and what the customer typed (security code, address). It answers **approve** (green path), **approve but verify first** (yellow path) or **decline**. On yellow it chooses how the **activation code** reaches the cardholder, using a contact it already holds. Notifications then follow: code delivered, token events such as suspend, resume, deactivate or too many wrong codes, and completion.

## Decision signals (invented scoring)

An issuer may weigh the request like this.

| Signal | Reassuring | Worrying |
|---|---|---|
| Wallet account age | Several years | Created today |
| Device | Known, with a lock set | New, rooted or emulated |
| Location | Near the cardholder's usual area | Far away, or masked |
| Tokens already on this card | 0 to 2 | 8 in one day |
| What was typed | Correct code and address | Wrong code, guessed address |
| Cardholder's own history | Regular use, no fraud | Recent address change, then a request |

## Four decisions (invented)

1. Old account, known device, correct data, one token: **green**.
2. New wallet account, correct data: **yellow**. Send a code to the contact the issuer holds.
3. Strong scores, but eight tokens on the card in a day: **yellow, or red**, depending on other signals.
4. Emulated device, wrong security code, location in another country: **red**.

## After the decision

If yellow, the issuer picks a method it can trust: a code to the phone number on file, an approval in its own banking app, or a call to the cardholder. It does **not** use a contact typed in the request.

After activation, the issuer receives events about the token. Too many wrong codes should deactivate the token, because it signals guessing.

## Common mistakes

- **Approving on scores alone** when the pattern is unusual.
- **Rejecting too much**, which loses honest customers.
- **Not learning from the outcome.** Fraud found later should feed back into the decision rules.

## Check yourself

1. What does yellow mean? *Answer: approve only after the cardholder proves who they are.*
2. Which contact should the code go to? *Answer: one the issuer already holds.*
3. What should happen after too many wrong codes? *Answer: the token should be deactivated.*
`,
    6: `At payment the acquirer sends the token. The **token service** maps it back to the real number, checks the token's expiry and the transaction counter, and validates the cryptogram, so the issuer receives the real number plus flags that a token was used and the cryptogram was valid, but not the chip data. The issuer still checks the real card's expiry and standing and approves or declines. In clearing the issuer again sees the real number and a token marker; retrievals and chargebacks use the real number.

## The route, step by step

1. The wallet or merchant sends the token, its expiry and the cryptogram to the acquirer.
2. The acquirer sends it on through the network.
3. The **token service** looks up the real card number, checks the token is active, the domain fits, the counter is right and the cryptogram is valid.
4. The network passes the real number and flags to the issuer.
5. The issuer decides, using the flags as extra evidence.
6. The answer returns the same way. The merchant normally sees the token and last four digits, not the real number.

## What each party sees (invented example)

| Party | Sees |
|---|---|
| Customer | Card name and last four digits |
| Merchant | The token (or a reference) and last four digits |
| Acquirer | The token |
| Token service | Both the token and the real number |
| Issuer | The real number, a flag that a token was used, and that the cryptogram passed |

## Disputes and refunds

Later events use the real account. A chargeback is raised against the real card. A refund goes to the card behind the token. If the card was replaced since, the token follows the new card. A merchant should keep the **payment reference**, not only the token, to find the payment again.

## Failures

| Problem | Likely cause |
|---|---|
| Token not found | Deleted or never provisioned |
| Cryptogram invalid | Reused, wrong amount, or a clock or counter problem |
| Domain mismatch | Used on a channel or device it was not issued for |
| Token suspended | Lost device or suspected fraud |

Each has a different next step. A suspended token needs the customer to resume it. A domain mismatch is a bug or an attack.

## Common mistakes

- **Searching for a payment by the real number**, which the merchant does not hold.
- **Re-using a cryptogram on retry.**
- **Assuming the issuer cannot see that a token was used.** It can, and uses it.

## Check yourself

1. Who maps the token back to the real number? *Answer: the token service.*
2. Does the merchant see the real number? *Answer: normally no.*
3. Which cause fits "domain mismatch"? *Answer: the token was used on a channel or device it was not issued for.*
`,
  },
  append: [
    { title: "Migrating from stored card numbers", md: `Many merchants have an old database of card numbers. Here is how to move to tokens safely.

## The steps

1. **Find every place the number lives.** Databases, logs, backups, spreadsheets, emails, support tools. Most migrations discover surprises here.
2. **Stop collecting numbers.** Change forms to hosted fields or the provider's SDK so the number goes straight to the provider.
3. **Request a secure migration.** Ask the provider or the current vault holder to convert stored numbers into tokens, under their security rules, not by emailing files.
4. **Switch systems to tokens.** Update payment code, reports, support tools and customer screens.
5. **Remove the old numbers.** Delete from databases, backups where possible, and logs. Record that you did.
6. **Test.** Run payments, refunds, renewals and disputes with tokens.
7. **Review the scope.** Tell your assessor which systems no longer hold numbers.

## Worked example (invented)

A merchant has 80,000 stored numbers across four systems.

| System | Before | After |
|---|---|---|
| Web shop database | 80,000 numbers | 80,000 tokens |
| Customer service tool | Shows full numbers | Shows last four digits |
| Nightly export for finance | Contains numbers | Contains payment references |
| Old backup tape | 80,000 numbers | Held in a locked store until it expires, then destroyed |

The backup is the awkward one. Plan for how long old backups live.

## Risks during migration

- **Failed conversions.** Some cards cannot be converted (expired, closed). Keep a list and ask those customers.
- **Double systems.** For a while both numbers and tokens exist. Keep the old ones under the strictest control and shorten the overlap.
- **Broken integrations.** Systems that checked the number's format may reject tokens.

## Measures of success

- Number of systems that hold card numbers: target zero.
- Share of payments made with tokens.
- Approval rate before and after.
- Support tickets about missing cards.

## Check yourself

1. Which step comes first? *Answer: find every place the number lives.*
2. Why is the old backup awkward? *Answer: it still holds numbers until it expires or is destroyed.*
` },
    { title: "Choosing tokens: a checklist", md: `Use this checklist when you decide how to store and use cards in a new product.

## Questions

1. **Do we need to store the card at all?** If the customer pays once, do not.
2. **Where does the number first enter our system?** Can we make it never enter, using hosted fields?
3. **Which token type fits?** Gateway tokens are simple. Network tokens add updates, cryptograms and better approvals.
4. **Which provider arrangements matter?** Can the tokens move if we change provider? Who is the requestor?
5. **How do we get card updates?** Network token updates, an account updater, or customer prompts.
6. **How are tokens protected?** Access control, logging, and no use outside their domain.
7. **What happens if the token service is down?** Plan a fallback or a graceful message.
8. **How do we handle disputes and refunds?** Keep payment references.
9. **How do we measure value?** A test with and without tokens.
10. **How do we end it?** Delete tokens when the customer leaves, and when the agreement ends.

## Practice in the labs

1. Provision a token and activate it.
2. Pay with it.
3. Try it where its domain does not allow it.
4. Replay a cryptogram.
5. Suspend a token and see a payment refused, then reissue the card and watch the token follow.
6. Decide on wallet provisioning requests as the issuer. Write the reason for each decision.

## Worked decision (invented)

A small subscription business with 5,000 customers asks whether to use network tokens. Gateway tokens work today. Network tokens would cost 0.02 per token a month and might lift approvals by 1.5 points. At 9.99 a month and 5,000 customers, 1.5 points are 75 payments, worth 749.25 a month. The token cost is 100.00 a month. The gain is clear, so it goes ahead, with a test first to confirm the lift.

## Check yourself

1. Which question comes first? *Answer: whether we need to store the card at all.*
2. In the worked decision, what is the monthly token cost? *Answer: 100.00.*
` },
  ],
  quiz: [
    ["A thief records a wallet payment and replays it later. What stops it?", ["The PIN", "The single-use cryptogram", "The merchant's logo", "Nothing"], 1, "A cryptogram is used once, so a replay is refused."],
    ["A merchant wants to change payment provider. Which tokens are hardest to move?", ["Network tokens", "Gateway tokens", "Both equally", "Neither"], 1, "Gateway tokens only work with the provider that issued them."],
    ["Network tokens lift a merchant's approval rate by 2 points on 100,000 payments of 20.00 a month. What is the extra sales value?", ["4,000.00", "40,000.00", "400,000.00", "2,000.00"], 1, "2 points of 100,000 is 2,000 payments, and 2,000 x 20.00 = 40,000.00."],
    ["During wallet provisioning the issuer sees eight tokens on one card in a day with otherwise strong scores. What is a sensible response?", ["Approve silently", "Require verification first, or decline", "Ignore it", "Block the cardholder"], 1, "An unusual count is a warning sign, so verify first or decline."],
    ["Which is the first step in migrating from stored card numbers?", ["Delete the database", "Find every place the number lives", "Ask customers to retype", "Buy new servers"], 1, "You cannot remove what you have not found."],
  ],
};
