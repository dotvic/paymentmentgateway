"use strict";
// 3DS Assurance (companion), deepened. Own wording from public, general knowledge. All numbers are invented teaching examples.
module.exports = {
  id: "3ds-assurance",
  minutes: 80,
  summary: "How 3-D Secure works end to end with message-level cases, how data decides frictionless or challenge, what goes wrong on phones, how exemptions and liability work, and how to measure and tune your own authentication, with invented numbers.",
  replace: {
    0: `Online card payments have no chip and no PIN, so a stolen card number is enough to buy things. **3-D Secure** adds a step before authorisation: the issuer is asked whether the person paying is really the cardholder.

The merchant, the card network and the issuer each have a part. The merchant sends data. The network routes it. The issuer decides. The answer is then passed on when the payment is authorised, and it decides who pays if the payment later turns out to be fraud.

In Europe, the PSD2 rules require **strong customer authentication** for most online payments: two of knowledge, possession and inherence. EMV 3DS is the usual way to meet that rule.

## Two payments, side by side (invented)

| | Payment A | Payment B |
|---|---|---|
| Amount | 29.00 | 640.00 |
| Buyer | Returning, same phone as always | New account, new address |
| Without 3DS | Approved or declined by the issuer on its own signals | Same, with less proof |
| With 3DS | Issuer sees the data and may let it through | Issuer likely asks the buyer to prove who they are |

3DS lets the issuer use more information and, when it needs more, ask the person.

## Where it sits in the flow

1. Buyer presses pay.
2. The merchant starts authentication, and the buyer may be challenged.
3. If the result is good enough, the merchant sends the authorisation to its acquirer, **with the authentication result attached**.
4. Later, if the buyer claims fraud, that result helps decide who pays.

## The three-way trade

| Goal | What helps |
|---|---|
| Fewer frauds | More challenges |
| Fewer abandoned baskets | Fewer challenges |
| Both | Better data, so issuers challenge only when they need to |

## Common mistakes

- **Treating 3DS as only a fraud tool.** It is also a conversion tool.
- **Assuming it is the same everywhere.** Rules differ by region.

## Check yourself

1. Which party decides? *Answer: the issuer.*
2. What is attached to the authorisation? *Answer: the authentication result.*
`,
    1: `Four roles matter. The **3DS Requestor** is the merchant's site or app. The **3DS Server** talks the protocol for the merchant. The **Directory Server** is the network switch that finds the right bank. The **ACS** (access control server) is the issuer's decision maker.

Messages come in pairs. **AReq and ARes** ask and answer: can this payment go ahead? **CReq and CRes** carry the challenge between the buyer's screen and the ACS. **RReq and RRes** deliver the final result from the ACS to the merchant side. Trust the result that reaches your server, never only what the browser says.

Three device channels exist: **browser**, **app**, and **3RI** (merchant-initiated, with nobody at a screen).

![The cast and the messages in 3-D Secure](/diagrams/3ds-roles.svg "The 3DS Requestor, 3DS Server, Directory Server and ACS exchange AReq and ARes, the challenge messages CReq and CRes between the buyer's screen and the ACS, and the final result messages RReq and RRes.")

## A frictionless run, message by message (invented)

| Step | From | To | Message | Content |
|---|---|---|---|---|
| 1 | Merchant site | 3DS Server | Start | Order, amount 29.00, buyer data |
| 2 | 3DS Server | Directory Server | AReq | Same data in protocol form |
| 3 | Directory Server | ACS | AReq | Routed by card number range |
| 4 | ACS | Directory Server | ARes | Status **Y**, authentication value |
| 5 | Directory Server | 3DS Server | ARes | Passed back |
| 6 | 3DS Server | Merchant | Result | Y, plus the value to send to the acquirer |

No challenge happened, so no CReq or CRes.

## A challenge run (invented)

Same steps 1 to 3, then the ARes has status **C**. The merchant displays the issuer's challenge page (or app screen). The buyer enters a code. The browser sends the CReq to the ACS, and the ACS answers with the CRes. The ACS then sends the RReq with the final result (for example **Y**), which the merchant side acknowledges with an RRes.

## Where to look when it fails

| Symptom | Likely place |
|---|---|
| No ARes | Directory Server or ACS unreachable |
| ARes says card not enrolled | The card or issuer does not support it, handle by policy |
| Challenge page never shows | Merchant page failed to open the challenge window |
| Result Y but no RReq | The final message was lost. Look up the result |

## Common mistakes

- **Trusting the browser.** Only the server-to-server result counts.
- **Confusing ARes with RReq.** One starts, one ends.

## Check yourself

1. Which message pair carries the challenge? *Answer: CReq and CRes.*
2. Which role decides? *Answer: the ACS.*
`,
    2: `Every request carries data: device details, the amount, the buyer's email, phone and addresses, and history such as how long the account has existed. The issuer weighs it. Low risk means **frictionless**: status Y, and the buyer sees nothing. Higher risk means a **challenge**: status C, and the buyer proves who they are with a code or an app approval.

More and better data means fewer challenges. Missing fields, placeholders and guessed values push issuers to ask more. Newer protocol versions carry more useful data, including token information and richer recurring-payment fields.

## Five cases (invented)

| Case | Data | Likely result | Why |
|---|---|---|---|
| 1 | Returning buyer, known device, 29.00, matching addresses | Y | Familiar and small |
| 2 | New buyer, new device, 640.00 | C | Unfamiliar and large |
| 3 | Returning buyer, but email field is "test@test.com" and phone is blank | C | Placeholders look suspicious |
| 4 | Returning buyer, full data, 2,500.00 | C or Y | Large amounts attract questions |
| 5 | Same as case 1 but billing and shipping countries differ | C | A risk signal |

## Data checklist

| Field | Why it helps |
|---|---|
| Email, phone | Contact for the buyer, history |
| Billing and shipping address | Address match is a signal |
| Account age, number of past orders | Familiarity |
| Device data | Recognising the device |
| Recurring flags and token data | Marks the payment as part of an agreed series |

Send **real values**. A guessed value that is wrong is worse than a missing one.

## Measuring the effect (invented)

Out of 10,000 attempts:

| | Before | After better data |
|---|---|---|
| Frictionless (Y) | 7,000 | 8,000 |
| Challenged (C) | 3,000 | 2,000 |
| Challenge completed | 2,400 (80%) | 1,600 (80%) |
| Challenge abandoned | 600 | 400 |
| Authenticated | 9,400 (94%) | 9,600 (96%) |

2 points more of the payments get through and 200 fewer buyers leave at the challenge. The lever was data, not rules.

## Common mistakes

- **Sending placeholders to fill a mandatory field.**
- **Treating a high challenge rate as normal.**

## Check yourself

1. What does frictionless mean? *Answer: authenticated without the buyer doing anything.*
2. What did better data do in the example? *Answer: it reduced challenges from 30% to 20% and raised the authenticated share to 96%.*
`,
    3: `In an **out-of-band** challenge the buyer approves in their banking app. The weak point is a phone: the buyer leaves the browser, approves, then must return and press a button. If they forget, or the browser paused the page, the payment times out even though the buyer did everything right.

The better design is for the issuer to send the result straight to the merchant, so the order finishes without the return trip. A countdown timer and an open-your-app prompt help too.

**Decoupled authentication** is a separate path for cases where the normal challenge cannot run: no screen, an unreachable ACS, or a buyer who is not present. The issuer reaches the buyer another way and reports back later, within a wait time the merchant sets. It is the only way to challenge a merchant-initiated payment.

## Step by step on a phone (invented)

| Step | Buyer sees | Hidden |
|---|---|---|
| 1 | "Approve in your banking app" | A timer starts, say 5 minutes |
| 2 | Opens the banking app, approves | The ACS has the answer |
| 3 | Returns to the browser | The browser tab may have been paused |
| 4 | Presses "Continue" | The merchant asks for the result |
| 5 | Success, or a timeout | |

If step 3 loses the page, the payment shows a timeout although the ACS has a success. A merchant can **look up the result** and finish the order.

## Measuring the weak spot (invented)

Of 1,000 out-of-band challenges on phones, 760 approved in the app, but only 640 returned and completed. 120 payments (12%) were lost on the return trip. The same flow on a desktop lost 20 of 1,000 (2%).

| Fix | Effect |
|---|---|
| Merchant looks up the result when the buyer returns late | Recovers many of the 120 |
| Clear "return to this page" message | Fewer buyers lost |
| Result pushed server to server | Order finishes without the return |

## Decoupled: where it fits

A subscription renews and the issuer insists on authenticating. The buyer is not at a screen. With decoupled authentication the issuer reaches the buyer by app notification and the merchant waits for up to the wait time (invented 24 hours), then continues on the result. If the buyer ignores it, the renewal fails and the merchant follows its normal failed-payment steps.

## Common mistakes

- **Treating a timeout as a failed authentication.**
- **No lookup path for late results.**

## Check yourself

1. Why do phone out-of-band flows fail more? *Answer: the buyer must switch apps and return, and the page may be lost.*
2. What do you do if the buyer approved but the page timed out? *Answer: look up the result and finish the order.*
`,
    4: `Some payments can skip a challenge under the rules: small amounts, trusted beneficiaries, recurring payments after a first authenticated one, and secure corporate payments. Exemptions cut friction, but the **liability shift** does not apply to exempted payments, so fraud on them is the merchant's problem. Use them where your fraud rate allows and watch the rate.

Statuses need a decision each: **Y** continue, **A** attempted (proof of attempt), **N** stop, **U** unavailable (decide your policy), **R** rejected (do not retry the card), **C** wait for the challenge, **D** decoupled in progress. The **ECI** and the authentication value must be passed to your acquirer, or you lose the protection you earned.

## Decision table you can use

| Status | Meaning | Typical action |
|---|---|---|
| Y | Authenticated | Authorise, pass the value and ECI |
| A | Attempt recorded | Authorise by policy, pass the proof |
| N | Failed | Do not authorise. Offer another method |
| U | Could not be done | Policy: stop, retry, or authorise at your own risk |
| R | Issuer rejected | Do not retry this card |
| C | Challenge needed | Show it and wait |
| D | Decoupled running | Wait for the result |

## Who pays for fraud (invented, simplified)

Fraud of 100.00 is reported later.

| How the payment went | Typical result |
|---|---|
| Authenticated (Y) with the value sent | The fraud is usually the issuer's cost |
| Exempted, no challenge | The merchant bears the fraud |
| Authenticated but the value was not sent to the acquirer | Protection lost, the merchant bears it |
| Status N, but the merchant authorised anyway | The merchant bears it, and it was against the answer |

The last two rows are common bugs. The fix is plumbing, not policy.

## Weighing an exemption (invented)

A shop sells 20,000 small payments a month. Exempting low-value payments avoids the challenge on all of them. If the fraud on them is 0.04% of the value, with an average of 20.00, that is 20,000 x 20.00 x 0.0004 = **160.00** a month in fraud the merchant owns. Compare that with the sales saved by not challenging. If fewer challenges lift completed sales by 3% on 400,000.00, that is 12,000.00. The exemption looks worthwhile, **as long as the fraud rate stays low**, so you track it.

Exact limits and conditions depend on the region and change over time, so check the current rules before you rely on them.

## Common mistakes

- **Assuming an exemption keeps the liability shift.**
- **Dropping the ECI or value before the acquirer.**
- **No policy for U.**

## Check yourself

1. Who bears fraud on an exempted payment? *Answer: typically the merchant.*
2. What happens if you do not send the authentication value to the acquirer? *Answer: you lose the protection you earned.*
`,
    5: `Newer protocol versions let a buyer choose to have a device remembered, so later purchases authenticate quickly, and let browser-based credentials such as passkeys take part in the flow. A passkey proves possession and inherence in one gesture and cannot be phished the way a code can.

The lesson for operators: treat authentication as a system you measure. Track challenge rate, completion rate and abandonment by issuer, change one thing at a time, and use the lab to see how each lever moves approval and fraud.

## A dashboard to build

| Measure | Formula | Why |
|---|---|---|
| Frictionless rate | Y / all attempts | Data quality |
| Challenge rate | C / all attempts | Friction |
| Challenge completion | Completed / C | How well the challenge works |
| Abandonment | Left / C | Lost sales |
| Authentication rate | (Y + completed) / attempts | The overall result |
| Failure rate | N, R / attempts | Fraud and issuer policy |

Slice each by issuer, device (browser, phone app), country and amount band. A bad average often hides one bad slice.

## An example slice (invented)

| Issuer | Attempts | Challenge rate | Completion |
|---|---|---|---|
| Bank X | 2,000 | 12% | 88% |
| Bank Y | 2,000 | 45% | 61% |

Bank Y challenges almost half the payments, and 39% of those buyers leave. Possible actions: send richer data, check whether the challenge works on phones, and contact the issuer through the acquirer. **Change one thing at a time**, so you know what worked.

## Passkeys in one paragraph

A passkey is a key pair on the buyer's device. The private key never leaves it, and the buyer unlocks it with a fingerprint, face or device PIN. Because the proof is bound to the real site, a fake site cannot collect it. Support depends on the issuer and device, so keep a fallback.

## Common mistakes

- **Looking only at the average.**
- **Changing several things at once.**
- **Assuming every buyer's device supports newer methods.**

## Check yourself

1. Which measure shows lost sales at the challenge? *Answer: abandonment.*
2. Why slice by issuer? *Answer: an average can hide one issuer that behaves badly.*
`,
  },
  append: [
    { title: "A tuning plan", md: `Put the pieces together as a four-week plan for an invented shop.

## Starting point

| Measure | Value |
|---|---|
| Attempts a month | 20,000 |
| Challenge rate | 35% |
| Challenge completion | 70% |
| Frictionless | 65% |

Authenticated = 65% + 35% x 70% = 65% + 24.5% = **89.5%**.

## Week by week

| Week | Change | Expected effect |
|---|---|---|
| 1 | Fix placeholder data (email, phone, addresses) | Fewer challenges |
| 2 | Add a lookup for late out-of-band results | Fewer lost phone payments |
| 3 | Send the authentication value and ECI on every authorised payment | Protection kept |
| 4 | Review exemptions for low-value payments | Fewer challenges, tracked fraud |

## What success looks like

If week 1 cuts the challenge rate to 25% and completion stays at 70%: frictionless 75%, challenged 25% x 70% = 17.5%, authenticated **92.5%**. That is 3 points more, or 600 more completed payments out of 20,000.

## What to keep watching

- Fraud rate on exempted payments.
- Issuer slices.
- The share of status U.

## Check yourself

1. In the starting point, what is the authenticated share? *Answer: 89.5%.*
2. Why change one thing a week? *Answer: so you can see which change helped.*
` },
    { title: "Ten questions to practise", md: `1. Which role decides? *Answer: the ACS, for the issuer.*
2. Which messages carry the challenge? *Answer: CReq and CRes.*
3. What does status Y mean? *Answer: authenticated, continue.*
4. What does C mean? *Answer: a challenge is needed.*
5. What do you do on R? *Answer: do not retry the card.*
6. Who bears fraud on an exempted payment? *Answer: typically the merchant.*
7. What must you pass to your acquirer? *Answer: the authentication value and the ECI.*
8. Why do phone out-of-band payments time out? *Answer: the buyer leaves the browser and may not return.*
9. What improves frictionless rates? *Answer: accurate, complete data.*
10. 10,000 attempts, 8,000 frictionless, 2,000 challenged and 1,600 completed. What is the authenticated share? *Answer: (8,000 + 1,600) / 10,000 = 96%.*

Use the flow explorer and the decision desk to practise.
` },
  ],
  quiz: [
    ["Out of 10,000 attempts, 8,000 are frictionless and 1,600 of 2,000 challenges complete. What share is authenticated?", ["80%", "96%", "88%", "100%"], 1, "(8,000 + 1,600) / 10,000 = 96%."],
    ["Who bears fraud on an exempted payment, typically?", ["The issuer", "The merchant", "The scheme", "The buyer"], 1, "Exemptions do not carry the liability shift."],
    ["An approval was authenticated, but the merchant did not send the authentication value to the acquirer. What follows?", ["Nothing", "The protection is lost", "The payment is reversed", "The buyer is charged twice"], 1, "The value must reach the acquirer."],
    ["A phone buyer approves in the bank app, but the page times out. What is the best response?", ["Decline the order", "Look up the result and finish the order", "Charge again", "Ask for a new card"], 1, "The result exists. Look it up."],
    ["Which data practice leads to more challenges?", ["Real, complete fields", "Placeholders such as test@test.com", "Sending the account age", "Sending the device data"], 1, "Placeholders look suspicious to issuers."],
  ],
};
