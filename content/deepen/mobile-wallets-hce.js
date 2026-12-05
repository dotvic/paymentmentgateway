"use strict";
// Mobile wallets and HCE, deepened. Own wording. All numbers and names are invented teaching examples.
module.exports = {
  id: "mobile-wallets-hce",
  minutes: 110,
  summary: "How phone wallets store card credentials, make one-time payment codes with limited-use keys, check devices and handle the token lifecycle, with worked key-batch and replay examples, a tap flow, wallet fraud defences and a launch plan, with a cloud payments simulator.",
  replace: {
    0: `A phone wallet pays in three places: a shop terminal by tap, inside another app, and on a web page. In each case the wallet must prove that the card is genuinely on this phone without exposing the card number.

There are two ways to keep the secrets. A **secure element** is a tamper-resistant chip inside the phone, or a card or SIM, that stores keys and runs the payment logic. **Host card emulation (HCE)** lets an ordinary phone app act as the card, so the secrets live in the phone's normal memory and must be protected by other means: a server holding the real keys and limits on what the phone holds. This course follows the second approach because it shows more of the moving parts.

## Side by side

| | Secure element | HCE (cloud-style) |
|---|---|---|
| Where secrets live | In a tamper-resistant chip | In the phone's normal memory, limited and short-lived |
| Who controls the chip | The chip's owner (phone maker, operator or card issuer) | Nobody. It is an ordinary app |
| Strength | Strong physical protection | Protected by server limits, device checks and short-lived keys |
| Business model | Needs agreements with the chip's owner | Easier for a new wallet provider to launch |
| What a thief who breaks the phone gets | Almost nothing | A few limited-use keys that expire |

## The idea behind HCE

If the phone cannot be fully trusted, make what is stored on it **worth little**. A copied key works for a few payments, only for this device, only for wallet payments, and then expires. The real keys and the real card number never reach the phone.

## Worked comparison (invented)

A thief takes a copy of the wallet's memory from a rooted phone.

| What the thief finds | Value |
|---|---|
| The card number | Not there. Only a token |
| The token | Works only with a valid cryptogram, only on that device and channel |
| Limited-use keys | 3 left, each good for 2 payments, which the server will refuse from another device |
| Long-term keys | Not on the phone |

So the thief's best case is a handful of small payments before the server notices.

## Common mistakes

- **Thinking "software-only" means "insecure".** The design shapes the risk, not just the storage.
- **Keeping long-term keys on the phone.**
- **Skipping device checks because the keys are short-lived.**

## Check yourself

1. Where do secrets live in HCE? *Answer: in the phone's normal memory, limited and short-lived.*
2. Why are real keys kept on the server? *Answer: so a compromised phone exposes little.*
`,
    1: `**Digitisation** is turning a card into something a phone can hold. The real card number (the funding account number) stays with the issuer. The phone receives a **token**, a stand-in number that works only for that device and for wallet payments, together with the keys it needs to make payment codes.

Two different things are both called tokens, and mixing them up causes confusion. A **payment token** replaces the card number inside a payment. An **authentication token** is a short-lived value that proves a session or a device to a server. A wallet uses both.

![Digitisation: a card becomes a token on a phone](/diagrams/wallet-digitisation.svg "The issuer keeps the real card number and the phone receives a token and keys. A payment token and an authentication token are different things.")

## Two tokens, two jobs

| | Payment token | Authentication token |
|---|---|---|
| Replaces | The card number | A password or login |
| Lives | Months or years, until the card or token changes | Minutes or hours |
| Used by | The payment network | The wallet's server |
| If stolen | Useless without a valid cryptogram | Gives access to the session until it expires |
| Example | 5xxx xxxx xxxx 9031 (invented token) | A session code such as \`a91f...\` |

## What the phone receives

1. A **token** that looks like a card number and a token expiry date.
2. **Keys** to make payment codes (limited-use keys, next lesson).
3. **Card art** and the last four digits of the real card, so the customer recognises it.
4. A **counter** and rules from the issuer (limits, channels allowed).

It does not receive the real card number, the PIN or the issuer's master keys.

## Worked example (invented)

Maya adds her card ending 4321.

| Item | Value |
|---|---|
| Real card number (stays with the issuer) | 4xxx xxxx xxxx 4321 |
| Token on the phone | 5xxx xxxx xxxx 9031 |
| Token works for | Wallet payments on this phone only |
| Shown in the wallet | "Card ending 4321" |

At a shop the terminal sees 9031. The network maps it to 4321 behind the scenes. The shop never learns the real number.

## Why a token that looks like a card number

Old systems accept card-number-shaped data. A token with the same shape passes through terminals, receipts and reports without redesign. But it is not a card number: the network accepts it only with the right cryptogram and in the right place.

## Common mistakes

- **Showing the token as if it were the card.** Show the last four digits of the real card.
- **Confusing the two kinds of token.**
- **Treating an authentication token as long-lived.**

## Check yourself

1. Which token lasts longer? *Answer: the payment token.*
2. What does the phone not receive? *Answer: the real card number, the PIN or the issuer's master keys.*
`,
    2: `**Provisioning** adds a card to a device. The wallet gathers signals (account age, device, location, how the card was entered) and the issuer decides: approve straight away, ask for **step-up** such as a code sent to a contact the issuer already holds, or refuse.

Fraudsters like provisioning because one stolen number can become many phone wallets. Try the Cloud payments lab: provision with a green result, then a yellow one that needs the code, then a red one that is refused. A code sent to details typed by the requester proves nothing, so use the issuer's own records.

## The three paths

| Path | Meaning | What happens |
|---|---|---|
| Green | Strong signals | The token is created and activated at once |
| Yellow | Mixed signals | Created, but the cardholder must prove who they are first |
| Red | Weak or risky | Refused. The card is not added |

## Signals (invented scoring)

| Signal | Score |
|---|---|
| Wallet account older than a year | +2 |
| Known device, with a screen lock | +2 |
| Card entered by camera or from the issuer's app (not typed) | +1 |
| Location near the cardholder's usual one | +1 |
| New wallet account (today) | -2 |
| Several tokens added to this card in the last day | -3 |
| Wrong security code typed first time | -1 |

Total of 4 or more: green. 0 to 3: yellow. Below 0: red.

### Three requests (invented)

| Request | Signals | Total | Path |
|---|---|---|---|
| Maya, old account, known phone, card from the bank's app | +2 +2 +1 +1 | 6 | Green |
| Tom, new phone, account 3 months old, card typed | 0 +0 +0 +1 | 1 | Yellow |
| Unknown, new account, eight tokens in a day, wrong code | -2 -3 -1 | -6 | Red |

(Maya's total: 2 + 2 + 1 + 1 = 6. Tom's: 1, from location only. The third: -6.)

## The yellow step

The issuer offers a method using a contact it already holds: a code by text to the number on file, an approval in its own banking app, or a call. It does **not** use a number typed in the request, because a thief would type their own.

After a correct code the token is activated. After three wrong codes it is deactivated, and a fraud flag is set.

## Why provisioning is the main fraud point

A stolen card number is limited by the issuer's online checks. A token on the thief's phone passes them, and works in shops by tap. The identity check at provisioning is therefore the main defence.

## Common mistakes

- **Approving on the card number alone.**
- **Sending the code to a contact from the request.**
- **No limit on tokens per card.**

## Check yourself

1. In the example, which path does Tom get? *Answer: yellow.*
2. Where must the activation code go? *Answer: to a contact the issuer already holds.*
3. Why is provisioning attractive to fraudsters? *Answer: one stolen number can become many working wallets.*
`,
    3: `A phone in HCE mode cannot hold a long-term key safely, so it holds a small batch of **limited-use keys**. Each key makes a few payment codes and then expires. Each payment also carries a counter and a one-time **cryptogram** built from the key, the counter, the amount and the merchant.

The server checks the code and the counter. Reusing a recorded code fails because the counter has moved on. In the lab, make a payment and press Replay, then use up all the keys and observe that the phone must go online to **replenish** a new batch. The trade-off: smaller batches are safer and need more network contact.

## How the code is built

1. The phone takes the next unused key and the next counter value.
2. It computes a cryptogram over the token, the amount, the currency, the merchant and the counter, using the key.
3. It sends the token, counter and cryptogram through the terminal.
4. The server (or network service) recomputes with the same key and compares.

### Worked example (invented)

| Payment | Key | Counter | Cryptogram (short, invented) | Result |
|---|---|---|---|---|
| 1 | K1 | 1 | 7A3C | Approved |
| 2 | K1 | 2 | 91E0 | Approved |
| Replay of payment 1 | K1 | 1 | 7A3C | **Refused**: counter 1 already used |
| 3 | K2 | 3 | 52B8 | Approved (K1 has made its two payments) |

The replay uses a perfectly valid cryptogram, but the counter has moved on, so the server refuses it.

## Batch size: a trade-off

| Batch (keys x payments each) | Payments before going online | If the phone is cloned | Network contact |
|---|---|---|---|
| 2 keys x 1 payment | 2 | At most 2 payments at risk | Very often. Fails in poor coverage |
| 5 keys x 2 payments | 10 | At most 10 payments | Every few days for a typical user |
| 20 keys x 5 payments | 100 | Up to 100 payments, though the server limits amounts | Rarely |

A customer who pays 4 times a week uses 10 payments in about two and a half weeks. The wallet tops up when it has few keys left, usually in the background.

## Offline limits

A phone with no keys left cannot pay until it connects. The wallet should warn the customer in good time, and top up when the phone has a network.

## Limits on the server

The server can also restrict each key: maximum amount per payment, total per day, channels. A cloned key cannot exceed them.

## Common mistakes

- **Reusing a key beyond its limit.**
- **Not topping up until the last key is gone.**
- **Large batches on risky devices.**

## Check yourself

1. Why does a replayed cryptogram fail? *Answer: its counter has already been used.*
2. What is the trade-off in batch size? *Answer: smaller batches are safer but need more network contact.*
3. When should the wallet top up? *Answer: in good time, when few keys remain and the phone is online.*
`,
    4: `A **device fingerprint** records which phone the keys were issued to. If a payment arrives from a different fingerprint, the server refuses it even when the code looks valid, which stops a cloned wallet. Large payments can demand that the phone is unlocked and the user verified on the device.

The token can be **suspended** if the phone is lost, **resumed** if it turns up, and **deleted** when the customer removes the card. None of these cancels the underlying card. Issuers also **refresh** the token when the card is reissued.

## What goes into a fingerprint

| Signal | Example |
|---|---|
| Hardware and software identifiers | Model, OS version, app version |
| Security state | Screen lock set, not rooted, app not tampered with |
| Installation | A secret created when the app was set up |
| Behaviour | Typical times and places |

The fingerprint is not perfect, but a clone running on another device will differ.

## A clone scenario (invented)

A thief copies the wallet data from Maya's phone to their own.

| Step | Result |
|---|---|
| Thief's phone sends a payment with a valid key and counter | The server sees a different fingerprint. **Refused** |
| Thief tries the same payment again | Refused, and the token is flagged |
| Maya's phone next connects | The server asks her to confirm. The token is suspended pending review |

## Lifecycle events

| Event | What happens |
|---|---|
| Phone lost | Customer suspends the token, from the app, the bank or the wallet |
| Phone found | The token is resumed after checks |
| Card replaced | The token follows the new card. The issuer refreshes it |
| Customer removes the card | Token deleted |
| Phone sold | The wallet should be removed first. The issuer can delete tokens remotely |

The token and the card are separate. A suspended token does not stop the plastic card.

## Verifying the person

Even on a valid device, a larger payment can require the phone to be **unlocked** and the person verified, for example by fingerprint or PIN on the phone. The wallet reports that to the issuer in the payment data.

## Common mistakes

- **Treating "suspend" as "cancel the card".**
- **Not checking the fingerprint when keys look valid.**
- **Allowing large payments from a locked phone.**

## Check yourself

1. Why is a cloned wallet refused? *Answer: its fingerprint differs from the one the keys were issued to.*
2. Does suspending a token cancel the card? *Answer: no.*
`,
    5: `A company that wants to run a wallet must connect to a **token service**, pass the network's security review, build or buy the app, and agree responsibilities with issuers (who decides what at provisioning, who handles disputes, who pays what). Review of the phone's operating system, the app's tamper checks and the server's key handling are typical.

In-app and QR payments reuse the same tokens and cryptograms through different channels. Go-to-market choices are practical: which banks to sign first, which devices and markets to support, how to price, and how to educate customers. A wallet is useful only if shops accept it and banks enable it.

## What is needed (a checklist)

| Area | Need |
|---|---|
| Token service | A connection to request, activate, suspend and delete tokens |
| Server | Key storage in HSMs, batch issuing, counter checks |
| App | Tamper checks, secure storage, device fingerprint |
| Issuer agreements | Decision rights at provisioning, dispute rules, fee sharing |
| Security review | Network and scheme requirements, penetration tests |
| Operations | Support, fraud monitoring, incident handling |
| Legal | Terms, privacy, consumer rules |

## Roles in a dispute (invented split)

| Question | Usual owner |
|---|---|
| Is the card allowed in this wallet? | The issuer |
| Was the device fingerprint checked? | The wallet provider |
| Was the cryptogram valid? | The token service and issuer |
| Did the customer authorise it? | Shared. Evidence from the wallet helps the issuer |

## A launch plan (invented)

| Phase | Weeks | Work |
|---|---|---|
| Build | 12 | App, server, token service connection |
| Certify | 6 | Network review, issuer tests |
| Pilot | 6 | Two issuers, 5,000 customers |
| Scale | 12 | More issuers and devices |

A pilot with 5,000 customers and 40% active users gives 2,000 active wallets. If the average user pays 6 times a month at 25.00, monthly volume is 2,000 x 6 x 25.00 = **300,000.00**. At a 0.15% share to the wallet (invented), that is 450.00 a month, far below the cost of running the service. A wallet needs scale or another source of value, such as lower fraud or a better customer relationship for banks.

## Where tokens are used

- **Tap** at a terminal.
- **In-app** payments, with the same tokens.
- **Web** payments, through the wallet's button.
- **QR** codes, as a channel, carrying a short-lived token.

## Common mistakes

- **Launching without issuer agreements.**
- **Underestimating operations and support.**
- **Counting only revenue.** Value may be in fraud and engagement.

## Check yourself

1. In the pilot example, what is the monthly volume? *Answer: 300,000.00.*
2. Who decides if a card may be added? *Answer: the issuer.*
`,
  },
  append: [
    { title: "A tap payment, step by step", md: `Follow one tap payment in the HCE model, with invented values.

## Setup

Maya's phone has token 5xxx xxxx xxxx 9031, keys K1 to K5, and the counter at 7. She pays 18.50 at a café.

## Steps

1. **Tap.** The phone wakes the wallet and the terminal selects the payment application.
2. **Amount.** The terminal sends 18.50, the currency, a random number and the merchant details.
3. **Device check.** If the amount is above the offline limit, the wallet asks Maya to unlock the phone.
4. **Code.** The wallet uses the next key (K3, say) and counter 8. It computes the cryptogram.
5. **Send.** The token, counter and cryptogram go to the terminal.
6. **Online.** The terminal sends them to the acquirer and network. The token service maps token to real card, checks the counter and fingerprint, validates the cryptogram.
7. **Issuer.** The issuer receives the real number, a flag that a token was used and the cryptogram result, and approves.
8. **Done.** The terminal shows approved. The phone vibrates.

## Time budget (invented)

| Step | Milliseconds |
|---|---|
| Tap and select | 150 |
| Amount and code | 200 |
| Terminal to network and back | 800 |
| Issuer decision | 300 |
| Total | about 1,450 |

A tap must feel instant, so each step is kept small.

## Where it can fail

| Failure | Result |
|---|---|
| No keys left | Wallet asks to go online. The payment waits |
| Locked phone, large amount | Wallet asks for unlock |
| Counter out of order | Server refuses |
| Fingerprint changed | Server refuses |
| Token suspended | Refused |
| Network down at the terminal | Terminal may decline, as a wallet cannot approve offline alone |

## Check yourself

1. Which counter does the next payment use? *Answer: 8.*
2. Why must a tap be fast? *Answer: customers expect it to feel instant at the till.*
` },
    { title: "Wallet fraud and a review checklist", md: `Wrap up with the attacks wallets face and a checklist.

## Common attacks

| Attack | How it works | Defence |
|---|---|---|
| Provisioning fraud | A stolen card is added to the thief's wallet | Strong identity checks, issuer-held contacts, limits on tokens per card |
| Social engineering | A caller tricks the customer into reading out an activation code | Messages that say never to share the code, and name the purpose |
| Cloned wallet | Wallet data is copied to another device | Device fingerprint, short-lived keys |
| Replay | A recorded payment is resent | Counters and one-time cryptograms |
| Malware on the phone | An app reads the screen or steals session tokens | App tamper checks, short sessions, device security state |
| Account takeover | The thief logs into the customer's wallet account | Strong login, alerts, delays for risky changes |
| SIM swap | The thief receives codes sent by text | Use app approvals or other contacts, risk checks on SIM change |

## Worked case (invented)

A fraud ring has 400 stolen card numbers. They try to add each to wallets on rented phones.

| Defence | Cards added |
|---|---|
| No checks beyond card number | 400 |
| Issuer-held contact for step-up on all yellow cases | 60 (those who also controlled the contact) |
| Plus a limit of 2 tokens per card per day and a device check | 15 |

The ring's yield falls from 400 to 15, and the issuer sees the pattern.

## Monitoring

- Rate of provisioning by device, location and card.
- Share of yellow paths that pass and later turn out to be fraud.
- Failed code attempts.
- Fraud per token, by age of token.
- Time from fraud to suspension.

## A review checklist

1. **Where are the real keys?** Not on the phone.
2. **What does a copied phone give?** A few limited keys, tied to a device.
3. **Provisioning.** Are signals, paths and step-up defined? Is the code sent to a contact the issuer holds?
4. **Counters.** Are replays refused?
5. **Fingerprint.** Is the device checked on every payment?
6. **Lifecycle.** Are suspend, resume and delete working and fast?
7. **Limits.** Per payment, per day, per channel?
8. **Monitoring.** Alerts on unusual provisioning?
9. **Customers.** Clear messages, easy reporting?
10. **Agreements.** Who decides what, who pays, who handles disputes?

## Practice in the lab

1. Provision a device with a green identity check.
2. Provision with a yellow check and complete the code step.
3. Make a payment with the phone.
4. See a replayed payment refused.
5. See a cloned phone refused.
6. Run out of keys, then refill them.
7. Suspend the token and see a payment refused.

## Check yourself

1. Which defence stops a cloned wallet? *Answer: a device fingerprint check.*
2. In the worked case, what brought the added cards down to 15? *Answer: step-up through issuer-held contacts plus token limits and device checks.*
` },
  ],
  quiz: [
    ["A wallet has 5 keys, each good for 2 payments. A user pays 4 times a week. About how long until all keys are used?", ["1 week", "About 2.5 weeks", "10 weeks", "1 day"], 1, "10 payments at 4 a week is 2.5 weeks."],
    ["A request scores: account older than a year (+2), known device (+2), card typed (0), location near usual (+1). The rule says 4 or more is green. What path?", ["Green", "Yellow", "Red", "No decision"], 0, "2 + 2 + 0 + 1 = 5, which is 4 or more."],
    ["A recorded payment is replayed with the same counter. What does the server do?", ["Approves it", "Refuses it, since the counter was used", "Asks the merchant", "Doubles the amount"], 1, "The counter has already been consumed."],
    ["A phone is lost. What should the customer do first?", ["Cancel the card", "Suspend the token", "Wait", "Reinstall the app"], 1, "Suspending the token stops the wallet without cancelling the card."],
    ["Which defence reduces provisioning fraud most when a thief holds only the card number?", ["A code sent to a contact the issuer already holds", "A code sent to a number typed in the request", "No code", "A longer token"], 0, "The thief does not control the contact on file."],
  ],
};
