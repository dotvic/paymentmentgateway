"use strict";
// API security for payments, deepened. Own wording. All values are invented for teaching.
module.exports = {
  id: "api-security",
  minutes: 120,
  summary: "Securing a payments API: authentication and scoped keys, safe retries with idempotency keys, transaction controls, signed webhooks and replay defence, rate limits and error design, audit logs, input validation and a review checklist, with worked examples.",
  replace: {
    0: `A bug in a normal API shows a wrong page. A bug in a payments API moves the wrong money, and attackers go where the money is. Payments APIs need **authentication**, **authorisation** (which key may do what), encryption in transit, input validation, rate limits, logging and careful error messages, from the first day.

## What is different about money

| Normal API | Payments API |
|---|---|
| A wrong answer can be fixed by a reload | A wrong action may be impossible to undo |
| Repeating a request is harmless | Repeating a request may charge twice |
| Logs help debugging | Logs can become a data breach |
| Errors can be chatty | Error text can help an attacker |
| Slow means annoying | Slow means unknown outcome |

The rest of this course is a set of answers to those five rows.

## Three questions for every endpoint

1. **Who is calling?** (authentication)
2. **Are they allowed to do this, on this object, now?** (authorisation)
3. **What happens if the same call arrives twice, late, or in a strange shape?** (safety)

## Worked example (invented)

An endpoint refunds a payment: it takes a payment id and an amount.

- *Who?* A key that identifies the merchant. Not the customer, and not an anonymous caller.
- *Allowed?* The payment must belong to **this** merchant. A common bug is checking only that the id exists. An attacker then guesses ids and refunds other merchants' payments.
- *Twice?* Refunding 20.00 twice must not give 40.00 back. The total refunded can never exceed the amount paid.

An endpoint that fails any of these is not ready, even if it works in the demo.

## Common mistakes

- **Checking who the caller is, but not whether the object is theirs.** This is the most common serious API bug.
- **Treating the API as private because the app hides it.** Attackers read the traffic.
- **Adding security later.** It is much harder to retrofit.

## Check yourself

1. Which question catches the guessed-id bug? *Answer: "Are they allowed to do this, on this object?"*
2. Why is repeating a payments call different from repeating a page load? *Answer: a repeat may move money twice.*
`,
    1: `Networks fail after the server has acted but before you hear back. A **timeout means unknown**. An **idempotency key** makes a retry safe: the same key with the same request returns the first result and does nothing twice. The same key with a different request is refused. Generate one key per intent, reuse it on retries, and expire keys after a set time.

![Why idempotency keys make retries safe](/diagrams/idempotency-retry.svg "A charge with key K1 times out, the retry with the same key returns the first result, and a different request with the same key is refused.")

## The problem in a table (invented)

A client sends a charge of 20.00. Three things can happen.

| What happened | What the client sees | What is true |
|---|---|---|
| Request lost on the way | Timeout | Nothing was charged |
| Request processed, answer lost | Timeout | **20.00 was charged** |
| Request processed, answer received | Success | 20.00 was charged |

The first two look identical to the client. Without a key, "try again" is a gamble: it fixes the first and double-charges the second.

## How the server handles a key

1. A request arrives with a key and a body.
2. The server looks up the key.
3. **New key:** process the request, store the key, a fingerprint of the request and the result.
4. **Known key, same fingerprint:** return the stored result. Do nothing.
5. **Known key, different fingerprint:** refuse. This is a client bug.
6. **Known key, still in progress:** return a "try again shortly" response, so two copies do not run at once.

## Worked example

| Call | Key | Body | Result |
|---|---|---|---|
| 1 | K1 | charge 20.00 | Processed, answer lost (timeout) |
| 2 | K1 | charge 20.00 | The stored result of call 1 is returned. One charge. |
| 3 | K1 | charge 25.00 | Refused: same key, different request |
| 4 | K2 | charge 20.00 | A new intent. A second charge is correct. |

Call 4 is why keys are **per intent**: a customer who really wants a second 20.00 purchase needs a new key.

## Good practice

- Generate keys from random values, not from the amount and time, which can collide.
- Keep the key for the whole life of one intent, including all retries and restarts.
- Expire keys after a period (for example a day or longer), long enough to cover retries.
- Store the result, not only the key, so a repeat returns the same answer.
- Operations that are **naturally idempotent**, such as setting a card to frozen, are safe to repeat anyway. Operations that **add** something, such as a charge or a transfer, need a key.

## Common mistakes

- **A new key on every retry.** It defeats the purpose.
- **The same key for different purchases.** The second is refused or returns the first.
- **Treating a timeout as a failure.** It is unknown. Look up the payment or retry with the same key.

## Check yourself

1. What should the server do with a known key and a different body? *Answer: refuse the request.*
2. Which is naturally idempotent: charge 20.00, or set state to frozen? *Answer: set state to frozen.*
3. When is a new key correct? *Answer: when the customer starts a new intent, such as a second purchase.*
`,
    2: `**Transaction controls** let a cardholder or issuer restrict a card: switch channels off, block merchant categories, stop foreign use, or cap daily spend. They are evaluated at authorisation and every refusal returns a **reason code**, so apps can explain it. Limits protect against mistakes and abuse alike.

## Kinds of control

| Control | Example | Protects against |
|---|---|---|
| Channel | Online off, cash withdrawals off | Use in channels the holder never uses |
| Category | Block gambling | Unwanted spending |
| Place | No foreign use | Stolen card used abroad |
| Amount | 200.00 per payment | Large single losses |
| Total | 500.00 per day | Slow draining |
| Time | Off at night | Unusual-hour use |

## Worked example (invented)

A card has a daily limit of 500.00 and foreign use switched off.

| Attempt | Amount | Result | Reason code (invented) |
|---|---|---|---|
| Local shop | 120.00 | Approved | none |
| Local shop | 300.00 | Approved (total 420.00) | none |
| Local shop | 100.00 | **Declined** (total would be 520.00) | DAILY_LIMIT |
| Foreign website | 10.00 | **Declined** | FOREIGN_OFF |

Each decline names the **control** that fired. The app can then say "daily limit reached" or "foreign use is off", with a button to change it.

## Securing the controls themselves

Controls are an attractive target: an attacker who can switch off the protection can then use a stolen card.

- **Who may change a control?** The cardholder, through a strongly authenticated session. Not any key with read access.
- **Tightening is easy, loosening is guarded.** Lowering a limit may need a normal login. Raising it, or switching off a block, deserves a stronger check.
- **Cooling-off.** Some designs delay a big increase, which gives the real owner time to notice.
- **Every change is logged** with who, when and from where.

## Reason codes without leaking

Return codes that help the **holder** and the **developer**, but do not hand attackers a map. For a stranger probing for valid card numbers, "declined" is enough. For the verified owner in the app, "foreign use is off" is the right detail.

## Common mistakes

- **One permission for reading and changing controls.**
- **Letting a limit be raised silently.**
- **Declines that say nothing**, so support cannot help.

## Check yourself

1. In the example, why is the third attempt declined? *Answer: 420.00 plus 100.00 would be 520.00, above the daily limit of 500.00.*
2. Which change deserves a stronger check: lowering or raising a limit? *Answer: raising it.*
3. Who should see the detailed reason? *Answer: the verified owner.*
`,
    3: `Webhooks arrive from the internet, so verify the **signature** before trusting one, check the timestamp to refuse old copies, and store the IDs of events you handled so that a delivered-twice event is processed once. Always answer quickly and do the heavy work afterwards.

## Why webhooks are risky

A webhook is a message from the platform to your server, telling you a payment succeeded. Your server's address is public, so *anyone* can send a message that claims to be a webhook. If you ship goods because of an unsigned message, an attacker only has to type the right words.

## How signing works

1. The platform and you share a **secret**.
2. For each event, the platform computes a **signature**: a keyed hash (for example HMAC with SHA-256) of the timestamp and the exact body.
3. It sends the signature in a header.
4. You compute the same value from what you received and compare.

If they match, the message came from someone who knows the secret and the body was not changed. If not, reject it.

A sketch in plain words:

\`\`\`
expected = HMAC(secret, timestamp + "." + raw_body)
if not equal_in_constant_time(expected, header_signature): reject
if abs(now - timestamp) > a few minutes: reject
if event_id already stored: return OK, do nothing
store event_id, queue the work, return OK
\`\`\`

## Details that matter

- **Use the raw body.** If you parse and re-print it, spaces and key order change and the signature fails.
- **Compare in constant time.** A normal string comparison can leak, by timing, how many characters matched.
- **Check the timestamp.** Without it, an attacker who captured one genuine message can replay it later. This is a **replay** attack.
- **Remember event ids.** The platform may send the same event twice, by design.
- **Answer fast.** Return a success status within a few seconds and do slow work from a queue, or the platform will retry and you will get duplicates.
- **Rotate secrets** and keep them out of code and logs.

## Worked example (invented)

A "payment succeeded" event with id EV7 arrives twice, because your first answer was slow.

| Arrival | Signature | Timestamp | Seen before? | Action |
|---|---|---|---|---|
| 1 | Valid | Fresh | No | Store EV7, queue work, answer OK |
| 2 | Valid | Fresh | **Yes** | Answer OK, do nothing |
| 3 (a copy captured by an attacker, sent next day) | Valid | **Old** | n/a | Reject |
| 4 (typed by an attacker) | **Invalid** | n/a | n/a | Reject |

Rows 3 and 4 show why both checks are needed.

## Common mistakes

- **Trusting the event without verifying.** Or only checking the sender's IP.
- **Fulfilling goods from the browser redirect instead of the signed webhook.**
- **Doing slow work before answering.**
- **Assuming events arrive in order.** Design so a late older event does not undo a newer state.

## Check yourself

1. Why use the raw body? *Answer: re-printing changes the bytes, so the signature no longer matches.*
2. What does the timestamp check defend against? *Answer: replay of a captured genuine message.*
3. A valid event arrives twice. What do you do the second time? *Answer: answer OK and do nothing, because its id is already stored.*
`,
    4: `**Rate limits** protect the service. When you get a 429, wait and retry with backoff. Return errors that help the developer and never leak secrets or card data. Keep an **audit log** of sensitive actions (who froze a card, who changed a limit) so questions can be answered later. Never log full card numbers or keys.

## Rate limits

Limits stop a faulty script, an overloaded client or an attacker guessing card numbers from overwhelming the service.

- **Per key**, so one client cannot starve the others.
- **Tighter on sensitive endpoints**, such as card checks, logins and anything that confirms whether a card exists.
- **Clear answers**: the 429 status, and a header or field that says when to try again.

### Backoff, in numbers (invented)

A client is limited and told to wait. A good client waits 1 second, then 2, then 4, then 8, with a little random variation ("jitter") so many clients do not all return at the same moment. It stops after a few tries and reports the problem. A bad client retries instantly in a loop and makes the problem worse.

## Error design

| Audience | What to say | What not to say |
|---|---|---|
| Developer | A code, a short message, a request id | A stack trace, internal host names |
| End customer | A plain action: "try another card" | Why the fraud model refused |
| Attacker | As little as possible | Whether a card number exists |

Always include a **request id** in every response. Support can then find the exact request in the logs without asking for sensitive data.

## Audit logs

An audit log answers *who did what, to what, when and from where*. Examples: a card was frozen, a limit was raised, an API key was created, a webhook secret was rotated, a refund was issued.

- Write entries when the action happens, not later.
- Make them append-only, so no one can quietly edit history.
- Record the **actor** (a person or a key), the **object**, the **change** (old and new value) and the **result**.
- Never put card numbers, secrets or personal data you do not need into the entries.

### Example entry (invented)

| Field | Value |
|---|---|
| Time | 2026-11-02 14:03:11 UTC |
| Actor | key ending 4f2a, from the support tool |
| Action | limit changed |
| Object | card c_1042 |
| Change | daily limit 500.00 to 2,000.00 |
| Result | allowed |
| Request id | req_9c1 |

## Common mistakes

- **Logging whole requests.** They contain card data and secrets.
- **Retrying without delay on a 429.**
- **Error messages that say "no such card" versus "wrong code".** They let attackers test numbers.

## Check yourself

1. What should every response carry so support can find the request? *Answer: a request id.*
2. Why add jitter to backoff? *Answer: so many clients do not retry at the same moment.*
3. Name one thing an audit entry must not contain. *Answer: a full card number or a secret.*
`,
  },
  append: [
    { title: "Keys, scopes and secrets", md: `Authentication proves who is calling. Authorisation decides what they may do. Most real breaches come from badly handled keys, so this lesson is about handling them well.

## Kinds of credential

| Credential | Lives where | Can do |
|---|---|---|
| Publishable key | In the browser or app | Only start safe things, such as collecting card details into a secure field |
| Secret key | Only on your server | Create charges, refunds, read data |
| Restricted key | Your server or a partner | A named, small set of actions |
| Webhook secret | Your server | Verify incoming events |

If a secret key ends up in a mobile app or a public code repository, treat it as stolen. Anyone can use it.

## Least privilege

Give each key the **smallest** set of permissions that does its job.

| Use | Permissions needed |
|---|---|
| Reporting dashboard | Read payments only |
| Refund tool for support | Create refunds, read payments |
| Checkout server | Create payments |

If the reporting key leaks, an attacker can read but cannot move money. One broad key for everything turns every leak into a disaster.

## Handling secrets

- Keep them in a secrets manager or the platform's secret store, not in source code.
- Never send them in a URL, since URLs end up in logs and browser history.
- Use a different key for each environment. A test key must not work in live.
- **Rotate** keys on a schedule and immediately after any suspected leak. Design so two keys work at the same time for a short overlap, which makes rotation safe.
- Remove keys of people who leave.
- Set up alerts for unusual use, such as a burst of refunds.

## Worked example (invented)

A support tool needs to refund small amounts. The team creates a restricted key with the permissions *read payment* and *create refund up to 100.00*. A month later the tool's server is breached. The attacker can issue refunds up to 100.00 each, but cannot create charges, change bank details or read other data. Rate limits and alerts on refunds limit the total. The team rotates the key, reviews the audit log and lists every refund made. The damage is small and known.

## Common mistakes

- **One master key everywhere.**
- **Secrets in code, chat messages or tickets.**
- **No rotation plan until the day of a leak.**

## Check yourself

1. Which key may be in a mobile app? *Answer: only a publishable key.*
2. Why make two keys valid during rotation? *Answer: so you can switch clients over without downtime.*
3. What does least privilege limit? *Answer: the damage when a key leaks.*
` },
    { title: "Validating input and money", md: `Everything that arrives from outside is untrusted. In a payments API the most important fields are amounts, currencies and identifiers.

## Validate on the server

A browser or app can check input for the user's comfort, but an attacker can skip it. The **server** must check everything again.

## Money rules

- Represent amounts as **integers in the smallest unit** (cents, pence), with a currency code. 12.50 EUR is 1250 and EUR. Binary floating point numbers cannot hold 0.10 exactly and drift over many additions.
- Check the **currency's exponent**: yen has none, euro has two, some currencies have three.
- Reject negative amounts on endpoints that take positive amounts. A negative "charge" is a refund in disguise.
- Reject zero where zero makes no sense.
- Set a **maximum** per request, so a typing mistake of an extra zero is caught.
- Make sure refunds total no more than the original payment, **across all requests**, even when they run at the same moment.

## Worked example (invented)

A refund endpoint accepts amount and payment id. A payment of 100.00 has had 70.00 refunded. Two refund requests of 20.00 arrive at the same instant.

| Approach | Result |
|---|---|
| Check "refunded so far + 20 is at most 100", then write, with no lock | Both read 70.00, both pass, both write: **140.00 refunded** |
| Do check and write as one atomic step (a lock or a transaction) | First passes (90.00). Second is refused (110.00 is above 100.00) |

The first is a **race condition**. It is the way attackers turn a small flaw into stolen money, by sending many requests at once.

## Identifiers

- Use long, random identifiers, not counting numbers, so ids cannot be guessed.
- Still check ownership on every request, because secret ids are not authorisation.
- Validate formats: length, characters, checksum for card numbers.

## Other injection

- Use parameterised database queries so input is never pasted into a query.
- Reject or escape unexpected fields. Do not copy whole request bodies into your database objects, or an attacker may set fields such as "approved" or "role".
- Limit request size and nesting depth.

## Card data

Never log or store full card numbers, security codes or PINs on your own servers unless you are certified for it. Use the provider's hosted fields or tokens, so your servers never see the card. The security code must never be stored after authorisation.

## Common mistakes

- **Floating point amounts.**
- **Check-then-act without a lock.**
- **Trusting hidden form fields, such as the price.** Take the price from the server's record, not the client.

## Check yourself

1. How is 12.50 EUR sent? *Answer: as 1250 with the currency EUR.*
2. Why is a negative amount dangerous? *Answer: it can act as a refund or reverse a limit check.*
3. What fixes the double-refund race? *Answer: doing the check and the write as one atomic step.*
` },
    { title: "Threats and a review checklist", md: `Close the course by thinking like an attacker, then reviewing your own API with a checklist.

## Common attacks on payments APIs

| Attack | What the attacker does | Main defence |
|---|---|---|
| Card testing | Tries many small payments with guessed card numbers | Rate limits, bot checks, fraud rules, minimal error detail |
| Object guessing | Changes an id in a request to reach someone else's data | Ownership check on every request |
| Replay | Resends a captured genuine message | Idempotency keys, timestamps, event ids |
| Forged webhook | Sends a fake "paid" event | Signature check |
| Key theft | Finds a key in code or a log | Secrets manager, least privilege, rotation, alerts |
| Race condition | Sends many requests at once to beat a check | Atomic updates, locks |
| Data exposure | Reads card data from logs or errors | Never log it, tokenise, careful errors |
| Account takeover | Logs in as the owner and changes controls | Strong authentication, guarded loosening, audit |

## Worked example: card testing (invented)

An attacker has a list of 10,000 card numbers and wants to know which are live. They send 10,000 payments of 1.00 against a small merchant's checkout.

- Without defences, 300 succeed, which tells them 300 cards are valid. The merchant faces fees, chargebacks and a bad reputation with its provider.
- With a per-key rate limit, a velocity rule (many small failures from one source), a bot check on the form and identical, uninformative declines, the attack stalls after a few dozen attempts.

## A review checklist

Use this for any endpoint, and write the answers down.

1. **Authentication.** How does it know who is calling?
2. **Authorisation.** Does it check the caller owns the object? What permission does the key need?
3. **Safety on repeat.** Is a retry safe? Where is the idempotency key?
4. **Input.** Are amount, currency and ids validated on the server?
5. **Concurrency.** What happens with two identical requests at the same instant?
6. **Limits.** What is the rate limit and the maximum amount?
7. **Errors.** What does a failure reveal? Is there a request id?
8. **Logging.** What is recorded? Is any card data or secret in there?
9. **Audit.** Would we know who changed a sensitive setting?
10. **Webhooks.** Are signature, timestamp and duplicates handled?
11. **Secrets.** Where do keys live, and how are they rotated?
12. **Tests.** Is there a test for each of the above?

## Practice in the labs

Use the labs in the order the course teaches them:

1. Create a test card.
2. Turn on a control that blocks an authorisation, and read the reason code.
3. Repeat a request with the same key and see the first result returned.
4. Reuse a key with a different request and see it refused.
5. Recover from a simulated timeout without charging twice.

## Check yourself

1. Which defence stops object guessing? *Answer: checking ownership on every request.*
2. Why return identical declines during card testing? *Answer: so the attacker cannot tell which guesses were close.*
3. Which check does a race condition defeat? *Answer: a check done separately from the write.*
` },
  ],
  quiz: [
    ["A client sends the same Idempotency-Key and the same body twice. What should the server return the second time?", ["An error", "The stored first result", "A second charge", "Nothing"], 1, "The second request returns the stored result and does nothing again."],
    ["Which is the best defence against replay of a captured genuine webhook?", ["Checking the IP address only", "Checking a fresh timestamp inside the signature", "Using a shorter URL", "Ignoring duplicates"], 1, "A signed timestamp lets the receiver refuse old copies of genuine messages."],
    ["How should 12.50 EUR be carried in an API request?", ["12.5", "\"12,50\"", "1250 with the currency EUR", "12.50 as a floating point number"], 2, "Use integers in the smallest unit and a separate currency code to avoid rounding errors."],
    ["A support tool only needs to issue small refunds. What key should it use?", ["The master secret key", "A publishable key", "A restricted key allowing only refunds and reads", "No key"], 2, "Least privilege limits what a leaked key can do."],
    ["Two refund requests of 20.00 arrive at the same instant on a payment with 30.00 left to refund. Which design is safe?", ["Check then write separately", "Check and write as one atomic step", "Trust the client", "Retry both"], 1, "An atomic step lets the first succeed and refuses the second."],
    ["Which belongs in an audit log entry?", ["The full card number", "The actor, object, change and result", "The webhook secret", "The security code"], 1, "Audit entries record who did what to which object, never secrets or card data."],
  ],
};
