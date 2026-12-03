"use strict";
// Knowledge Centre pages: hand-written guides plus reference pages generated from the code and the README.
const fs = require("fs"), path = require("path");
const SCH = require("../schemes"), GLOSS = require("../glossary"), TERMS = require("./glossary-terms");

const readme = (() => { try { return fs.readFileSync(path.join(__dirname, "..", "README.md"), "utf8"); } catch { return ""; } })();
function section(title) {
  const re = new RegExp("^## " + title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ".*$", "m"), m = re.exec(readme);
  if (!m) return null;
  const rest = readme.slice(m.index + m[0].length), n = rest.search(/^## /m);
  return (n < 0 ? rest : rest.slice(0, n)).trim().replace(/^### /gm, "### ");
}
const host = "https://zanboxx.com";
const fromReadme = (slug, title, category, summary, heading) => { const b = section(heading); return b ? { slug, title, category, summary, markdown: b.replace(/\$HOST/g, host) } : null; };

const pages = [
  { slug: "getting-started", title: "Getting started", category: "Start here", summary: "Make your first test payment in five minutes.", markdown: `Zanboxx is a sandbox: payments here use **test cards** and fictional money. Nothing you do here moves real money.

## 1. Get a key

Open [Payment Labs](/labs) and press the button to create an account. You get an API key that starts with \`sk_test_\`. It is shown once, so store it. Confirming an email address later lets you sign in again and starts a 14-day trial of Pro features.

## 2. Create a payment

\`\`\`bash
curl -X POST ${host}/v1/payments \\
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \\
  -d '{"request_id":"order-1001","method":"card","transaction_type":"purchase","amount":49.90,"currency":"EUR","card_number":"4111111111111111"}'
\`\`\`

The card number decides the outcome. \`4111111111111111\` is approved, \`4000000000000002\` is declined. See [Test cards](/knowledge/test-cards) for the full list.

## 3. Follow up

Refund, capture or void it with the same endpoint and a \`parent_transaction_id\`. Register a webhook with \`PUT /v1/webhook\` to receive signed events.

## Where next

- Try the [labs](/labs) in a browser, or read the [Payment lifecycle](/knowledge/payment-lifecycle).
- Take the [Card payments fundamentals](/academy/card-payments) course.
- Connect an AI assistant with the [MCP server](/knowledge/mcp-server).` },
  { slug: "payment-lifecycle", title: "The payment lifecycle", category: "Concepts", summary: "Authorise, capture, clear, settle: what happens to a card payment, and who gets what.", markdown: `A card payment looks instant, but it is several steps between four parties: the **cardholder**, the **merchant**, the merchant's bank (the **acquirer**) and the cardholder's bank (the **issuer**), connected by a **card scheme**.

## The steps

1. **Authorisation.** The merchant asks if the payment is allowed. The issuer checks the card, the balance and fraud signals, then approves or declines. If it approves, the amount is held.
2. **Capture.** The merchant asks to collect the held money. A shop that ships goods later authorises first and captures when it ships. A *purchase* does both at once.
3. **Clearing.** The acquirer sends the day's captured transactions to the scheme, which passes them to the issuers.
4. **Settlement.** The banks net out what they owe each other and money moves. The acquirer then pays the merchant, usually less fees.
5. **Afterwards.** A merchant can **void** a payment before it clears, or **refund** it after. A cardholder can **dispute** it with their bank, which starts a chargeback.

## Who gets what

On a 100.00 payment the merchant does not receive 100.00. The issuer takes **interchange**, the scheme takes a **scheme fee**, and the acquirer keeps a **markup**. The Zanboxx [interchange report](/knowledge/clearing-settlement-and-payouts) shows the split for your own test payments.

## Why it matters when you build

- Treat *authorised* and *captured* as different states.
- Send an idempotency key (\`request_id\`) so a retry cannot charge twice.
- Do not assume a timeout means failure: ask for the status, or wait for the webhook.
- Reconcile your records with the settlement report, because the two will disagree sometimes.` },
  { slug: "authentication-and-limits", title: "Authentication, plans and limits", category: "Reference", summary: "How to send your key, rate limits, monthly quotas and error format.", markdown: `## Authentication

Send your key as \`Authorization: Bearer sk_test_...\`. Keys belong to one account. Rotating a key makes the old one stop working at once. Never put a key in browser code, a public repository or a screenshot.

## Plans and limits

| | Free | Pro and trial |
| --- | --- | --- |
| Payments per month | 200 | 20,000 |
| Requests per minute | 30 | 300 |
| Failure scripting, webhook replay | no | yes |
| Tutor questions per day | 10 | 100 |

Past a limit you get \`429\` with a message that says which one. Limits reset every minute and every month.

## Errors

Every error has the same shape:

\`\`\`json
{ "error": { "code": "invalid_request", "message": "amount must be greater than 0" } }
\`\`\`

\`code\` is stable and for programs. \`message\` is for people. Payment outcomes use \`SBX-xxxx\` status codes, listed in [Status codes](/knowledge/status-codes).

## Test data only

Zanboxx refuses card numbers that look real. Use the [test cards](/knowledge/test-cards).` },
  fromReadme("scenarios", "Scenarios and the auto outcome", "Reference", "How the card number picks the outcome.", "Test cards (scenario `auto`)"),
  fromReadme("clearing-settlement-and-payouts", "Clearing, settlement and payouts", "Guides", "Close the day, read the files, reconcile, and see where the fees go.", "Clearing, settlement and payouts"),
  fromReadme("card-on-file", "Card on file and merchant-initiated payments", "Guides", "Store a card once and charge it later the way subscriptions do.", "Card on file and merchant-initiated payments (MIT)"),
  fromReadme("disputes", "Disputes (chargebacks)", "Guides", "Raise a dispute, send evidence, win or lose.", "Disputes (chargebacks)"),
  fromReadme("card-present", "POS and ATM labs (EMV, stripe)", "Guides", "Chip, contactless and stripe transactions, POS and ATM types.", "POS and ATM labs (EMV chip, contactless, magnetic stripe)"),
  fromReadme("mcp-server", "MCP server", "Guides", "Drive the sandbox from an AI assistant.", "MCP server (use Zanboxx from an AI assistant)"),
  { slug: "ai-tutor", title: "AI tutor", category: "Guides", summary: "Ask questions about your own test payments.", markdown: `The tutor panel in [Payment Labs](/labs) answers questions about a payment you pick: why it was declined, what a 3-D Secure outcome means, how a dispute works. It reads that payment, its 3-D Secure steps and its dispute, never a card number (none is stored), and it only talks about payments.

## Limits and safety

- 10 questions a day on Free, 100 on Pro and trial. A failed answer is not counted.
- If you type something that looks like a real card number, the question is refused before anything is sent.
- Questions and the selected payment's data are sent to an AI provider (Anthropic) to produce the answer. Do not type personal data.
- The tutor can be wrong. Check what it says against the [glossary](/knowledge/glossary) and the [status codes](/knowledge/status-codes).

## API

\`POST /v1/tutor\` with \`{"question": "...", "transaction_id": "tx_...", "history": []}\`. \`GET /v1/tutor\` shows whether it is switched on and how many questions you have left today.` },
  fromReadme("webhooks", "Webhooks", "Guides", "Signed events, retries, the delivery inspector and replay.", "Webhooks"),
  fromReadme("endpoints", "Endpoint reference", "Reference", "Every endpoint in one table.", "Endpoints"),
].filter(Boolean);

// Generated pages
pages.push({ slug: "risk-and-fraud", title: "Risk scoring and fraud controls", category: "Concepts", summary: "How a risk score, thresholds and rules work together, and what the trade-offs cost.", markdown: `A payment risk system answers one question quickly: **approve, ask for more, or decline?** It has to stop fraud without turning away good customers.

## Score first, then decide

A **risk score** combines signals such as the amount compared with the customer's usual, whether the device is known, the country, how many payments happened in the last hour, how old the account is, and whether the customer passed strong authentication. A higher number means more risk.

A score is not a yes or no. Because risk is continuous, each business draws its own lines:

| Score | Typical action |
|---|---|
| Low | Approve without friction |
| Middle | Step-up authentication or manual review |
| High | Decline |

## Rules on top

**Rules** are explicit conditions, such as "more than five payments in an hour: review". They are easy to explain and to change quickly when a new attack appears. Models see patterns that rules miss, and rules cover cases where you know the answer. Most systems use both.

## The trade-off

Every setting has a cost on both sides:

- **False negatives** let fraud through: lost goods plus chargebacks and fees.
- **False positives** decline good customers: lost sales, and customers who may not come back.
- **Manual review** is accurate but costs time per case.

The right thresholds depend on your margins, average basket and how much fraud you face. Fixed thresholds also go stale: fraud patterns and customer behaviour change, so the numbers must be monitored and recalibrated.

## Signals are not proof

Location, device and time are hints. A holiday looks like fraud to a naive rule, and a determined criminal on a known device can look perfectly normal. Use several signals, and keep a path for the customer to prove who they are.

## Try it

The [risk engine lab](/labs/risk) lets you tune thresholds and rules on a practice set and see the cost. The [KPI page](/labs/kpis) shows approval and decline rates for your own payments. The [fraud and risk course](/academy/fraud-and-risk) walks through it.` });

pages.push({ slug: "idempotency-and-retries", title: "Idempotency and safe retries", category: "Guides", summary: "Why a timeout must never lead to a second charge, and how idempotency keys prevent it.", markdown: `## The problem

You send a payment request and the connection drops. Did the payment happen? You cannot tell. If you simply send it again, the customer may be charged twice. If you do nothing, an order may go unpaid.

## The fix: an idempotency key

Send a unique value in an \`Idempotency-Key\` header with every request that changes something. The server remembers the key and the result:

1. First request with the key: do the work, store the result.
2. Same key, same request: return the stored result and do nothing again.
3. Same key, **different** request: refuse it. It is almost certainly a bug.

\`\`\`
POST /v1/cards/crd_.../authorize
Idempotency-Key: order-1042-attempt-1
\`\`\`

## Rules of thumb

- Generate the key once per **intent** (one order, one payout), not once per attempt.
- Reuse the **same** key and the **same** body when you retry.
- Keep keys for a limited time: here 24 hours.
- Read-only requests (GET) do not need one.
- Some operations are idempotent by nature: setting a card to frozen twice leaves it frozen.

## Timeouts

A timeout means **unknown**, not failed. The safe order is:

1. Retry with the same key, or
2. Look the payment up by your own reference, or wait for the webhook,
3. Only then decide to start a new payment with a new key.

## Related protections

Webhooks need **replay protection** (a timestamp in the signature, and storing event IDs you have processed). APIs need **rate limiting** so that retries do not become a flood: wait longer between each retry. Keep an **audit log** so you can show what happened.

## Try it

In the [card controls and idempotency lab](/labs/controls), tick "simulate a timeout", authorize, then press the button again, with and without the key.` });

pages.push({ slug: "tokenization", title: "Tokenization", category: "Concepts", summary: "How tokens replace card numbers, what a token lifecycle looks like, and why a stolen token is worth less.", markdown: `## The problem with card numbers

A card number (the **PAN**) works anywhere. If a merchant stores it and is breached, every stolen number can be used elsewhere. Storing card numbers also puts the merchant under heavy security rules (PCI DSS).

## What a token does

A **token** is a stand-in value. The merchant or wallet keeps the token, and the real number stays in one protected place. Two common kinds:

| Kind | Issued by | Works with |
|---|---|---|
| Gateway (vault) token | Your payment provider | That provider only |
| Network token | The card network, through the issuer | Across the network, within its domain |

## Network token controls

- **Requestor**: the wallet or merchant that asked for it. The token is bound to it.
- **Domain**: where it may be used, such as one merchant or only online.
- **Cryptogram**: each payment carries a one-time value. A recorded payment cannot be replayed.
- **Lifecycle**: it is provisioned, activated after identity checks, can be suspended and resumed, and deleted, all without cancelling the card.
- **Card updates**: when the card is reissued or expires, the issuer updates the token behind the scenes. The merchant does not need new details, which is why network tokens often raise approval rates.

## What tokens do not do

A token does not authenticate the customer. It also moves trust to whoever runs the token service. Fraudsters still try to get tokens provisioned onto their own devices, so provisioning needs strong identity checks.

## Try it

The [tokenization lab](/labs/tokens) simulates provisioning, activation, domain checks, cryptograms, suspension and a card reissue, with test cards only. The [tokenization course](/academy/tokenization) walks through it.` });

pages.push({ slug: "agentic-payments", title: "Agentic payments and AI controls", category: "Concepts", summary: "What changes when software buys on a person's behalf, and the controls that keep it safe.", markdown: `## From assistant to agent

A chatbot answers. An **agent** acts: it searches, compares, decides and, with the right access, pays. That changes the question from "can we move the money?" to "can software move money for a person while identity, intent, limits and accountability stay intact?"

## What a payment system must know

| Question | Control |
|---|---|
| Who is the customer? | Normal authentication of the account holder |
| Which agent is acting? | A separate credential for each agent, never the person's own key |
| What was it asked to do? | The stated intent, kept in the audit trail |
| What may it buy? | An allow-list of merchants or categories |
| How much? | A per-purchase limit and a total budget |
| For how long? | An expiry, and revocation at any time |
| When must a person agree? | A confirmation rule above a set amount |
| Can we prove what happened? | An audit log of every request and decision |

Together these make a **mandate**.

## Enforce outside the model

Language models can be wrong, and can be tricked by text in a web page or email (**prompt injection**). Asking the model to behave is not a control. The limits must live in the payment system, so a confused or compromised agent hits the same wall. Agents also retry, so every request should carry a unique ID that makes a repeat harmless (see [idempotency](/knowledge/idempotency-and-retries)).

## Human in the loop

Small, routine purchases can run on their own. Larger or unusual ones should pause for approval. The person should see the merchant, the amount and the reason before they decide.

## AI elsewhere in payments

AI also helps with fraud scoring ([risk scoring](/knowledge/risk-and-fraud)), routing, reconciliation and support. Grounding answers in real data and documents (**RAG**) reduces made-up answers. Whatever the use, keep a person responsible, log decisions, and measure the model: precision and recall, false positives, drift and, for text models, how often they are wrong.

## Try it

The [agent payments lab](/labs/agents) lets you give a simulated agent a mandate and try to make it overspend. The [AI in payments course](/academy/ai-in-payments) covers the rest.` });

pages.push({ slug: "test-cards", title: "Test cards", category: "Reference", summary: "Every test card for Visa, Mastercard and American Express, and what each one does.",
  markdown: "Use these numbers with any future expiry. Visa and Mastercard use a 3-digit security code, American Express a 4-digit one. The PIN for card-present tests is `1234`. Real card numbers are always refused.\n\n" +
    Object.values(SCH.SCHEMES).map((s) => `## ${s.name}\n\n${s.note}\n\n| Number | What it does |\n| --- | --- |\n` + SCH.TEST_CARDS.filter((c) => c.scheme === s.id).map((c) => `| \`${c.number}\` | ${c.label} |`).join("\n")).join("\n\n") });
const codeRows = Object.entries(GLOSS).map(([k, v]) => `| \`${k}\` | ${v} |`).join("\n");
pages.push({ slug: "status-codes", title: "Status and response codes", category: "Reference", summary: "What every SBX status code, 3-D Secure status and card-present response code means.",
  markdown: "Payment results carry a status `code` and `message`. Scheme response codes differ by scheme:\n\n## Zanboxx codes\n\n| Code | Meaning |\n| --- | --- |\n" + codeRows + "\n\n## Scheme response codes\n\n| Scheme | Decline | Insufficient funds | Expired | Invalid card |\n| --- | --- | --- | --- | --- |\n" +
    Object.values(SCH.SCHEMES).map((s) => `| ${s.name} | ${s.responses.decline.code} ${s.responses.decline.message} | ${s.responses.nsf.code} | ${s.responses.expired.code} | ${s.responses.invalid_card.code} |`).join("\n") });
pages.push({ slug: "glossary", title: "Glossary", category: "Reference", summary: `${TERMS.length} payments terms in plain language.`,
  markdown: TERMS.slice().sort((a, b) => a[0].localeCompare(b[0])).map(([t, d]) => `### ${t}\n\n${d}`).join("\n\n") });

pages.push({ slug: "pos-acquiring-and-certification", title: "POS acquiring and certification", category: "Concepts", summary: "How a payment terminal gets approved to work with an acquirer: host certification, Level 1, 2 and 3, test accounts, keys, logs and when to certify again.", markdown: `## Why terminals are certified

A terminal is not just a screen with a card reader. It builds a message, signs it, sends it through an acquirer and a card scheme to an issuer, and must act correctly on the answer. If it fills one field wrongly, the payment can fail, be priced wrongly or shift liability. So every acquirer and card scheme tests terminals before they go live, and tests them again when something important changes.

## The three kinds of approval

**Acquirer host certification** checks the interface between the acquirer and a card scheme: that the acquirer's systems build and read the scheme's messages correctly. The messages follow the ISO 8583 style: a message type, a bitmap and numbered *data elements* such as DE4 (amount) or DE22 (how the card was read). Host certification is needed when the acquirer adds something new, such as a new transaction type or a new scheme.

**Level 1 and Level 2** approve the terminal itself. Level 1 covers the hardware and the low-level communication with the card. Level 2 covers the payment kernel, the software that runs the card conversation. An accredited laboratory performs them once per terminal model and kernel, and a letter of approval is issued. For contactless there is one approval per scheme's kernel.

**Level 3** checks one deployment: this terminal, configured this way, connected to this acquirer, for this scheme. It can only be requested for a terminal that already has Level 1 and 2. It is repeated for every scheme and every terminal model.

## How a Level 3 test is done

A test tool plays the card, and a simulator plays the scheme and issuer. The tester runs scripted test cases on the real terminal. Two logs come out: the **card-terminal log** (what the card and terminal said to each other, including chip tags) and the **network log** (what the acquirer and scheme saw). The checker compares them. Typical findings: the amount in DE4 differs from the amount the card approved, the point-of-sale entry mode in DE22 does not match how the card was read, chip data is missing, or a terminal that lost the answer never sent a reversal.

Which test cases apply depends on the terminal type, its capabilities (chip, contactless, PIN types, cashback, refunds), the merchant category, and the country. A mobile POS has different cases from an ATM.

## Setting up the test

The acquirer issues a test merchant ID and terminal ID, a profile that describes the terminal's capabilities, and a connection (an address and port, often with a VPN or TLS). If the terminal does online PIN or message authentication, the two sides exchange keys in a **key ceremony**: each custodian gets one *component* and a *check value*, enters it separately, and the system combines them inside a hardware security module. The check value catches typing mistakes. Test and production use separate ceremonies, so a test key never protects live traffic.

## When to certify again

Typically when you launch a deployment for a scheme for the first time, make a major upgrade that changes the payment flow or adds a function such as cashback or refunds, change how the terminal's messages map to the acquirer host, put a new system between the terminal and acquirer, or move to new hardware. Cosmetic changes outside the payment flow do not need it.

## Timing

Implementation and testing happen once and depend on the merchant. Level 3 takes roughly two weeks per test iteration plus one to two weeks of review, for each scheme and each terminal model. Running a pre-certification first, with the same test cases, helps pass in one iteration.

## Practise it

The [POS acquiring and certification lab](/labs/acquiring) lets you scope a project, run a key ceremony, set the terminal profile, find mismatches between the logs, and answer recertification scenarios. Everything is simulated with made-up keys and simplified rules. The [course](/academy/pos-acquiring) adds a quiz and a certificate of completion.` });

pages.push({ slug: "ecommerce-fraud-schemes", title: "E-commerce fraud schemes and the checks that catch them", category: "Concepts", summary: "Nine common online fraud schemes, the checks that help (address, security code, 3-D Secure, your own lists) and why one check is never enough.", markdown: `When the card is not in the shop, an approval only tells you the account had funds and was not reported stolen. It does not prove the real cardholder is buying. In card-not-present sales the merchant usually carries the loss for fraud the issuer approved, which is why checks at your end matter.

## Nine schemes worth knowing

- **Clean fraud.** Everything checks out: valid details, matching address, correct code, a plausible location. The most dangerous kind, because your usual rules pass it.
- **Account takeover.** A criminal gets into a real customer's account, changes the email or address and buys. Watch changes to contact details followed quickly by orders.
- **Friendly fraud.** The cardholder (or a relative) disputes a purchase that was in fact delivered. Defence is evidence, not a stricter checkout.
- **Identity theft.** Someone uses stolen personal data to open accounts and buy.
- **Affiliate fraud.** Fake leads or inflated traffic to collect referral payouts.
- **Re-shipping.** A recruited person receives goods bought with stolen cards and forwards them. The delivery address looks innocent.
- **Botnets.** Infected machines make the order look as if it comes from near the cardholder, so a simple location match is fooled.
- **Phishing, pharming and whaling.** Fake messages or redirected sites steal credentials; whaling targets specific staff with tailored messages.
- **Triangulation.** The fraudster sells cheap goods to a real buyer, then orders from a genuine shop with a stolen card. Both sides look innocent, and the fraudster collects the buyer's card details too.

## The checks, and what each one really tells you

- **Address verification (AVS).** The issuer compares the billing address you send with its records and returns a result code **separate** from the approve or decline. Exact match: proceed. Partial match (street or postal code only): look closer, since the customer may have moved or typed it in another format. No match: investigate before shipping. Unavailable: treat it as unknown, not as bad. **An issuer decline always wins**: never accept a declined payment because the address matched. It only works for cards from some countries.
- **Security code (CVV).** Proves someone has the card details in front of them. A no-match is a signal to weigh with others (it can be a typo, so allow one re-entry), not an automatic decline. Never store it after authorisation.
- **3-D Secure.** Authenticates the cardholder. A fully authenticated payment shifts fraud liability to the issuer. An attempted authentication gives less protection, and a failed one should not be sent for authorisation. It does not stop account takeover or friendly fraud, so keep screening.
- **Your own lists.** A **negative file** of details from confirmed fraud (emails, addresses, devices) and a **positive file** of trusted repeat customers. Put only confirmed fraud in the negative file, not every disputed order, and have a way to remove an innocent victim whose details were misused.
- **Velocity.** Limits on how many orders, cards and amounts one card, address, phone, email, device or network address can produce in a period. Tighter for new customers, looser for proven ones.
- **Input hygiene.** Run the card-number check (Luhn) before asking the issuer, to catch typos. Do not pre-fill the expiry date. Show returning customers only the last four digits.

## Signals that deserve a second look

Larger-than-usual orders; many of the same item; rush shipping; shipping outside your country; billing and shipping that differ (especially on high-value goods); several different cards from one network address; one card with several shipping addresses; a very short time between attempts on one card; free-mail addresses with no history; network country that differs from billing country. None is proof. Each adds weight, which is exactly what a risk score does. Try it in the [risk lab](/labs/risk).

## Order of checks

1. Authenticate (3-D Secure) where it applies.
2. Your own screening: negative file, velocity, high-risk locations. Stop or send to review here.
3. Authorise with address and security code, and read the results.
4. Only then pay for an outside fraud score, and only on payments still undecided. Scoring every tiny, low-risk order costs more than the fraud it prevents.
5. Review the suspicious ones by contacting the cardholder with a number you looked up yourself, never the one on the order.

## Measure it

Track gross fraud as a share of sales, recoveries as a share of gross fraud, how fast you review flagged orders, and complaints from good customers. The aim is less fraud with the least harm to good sales. Related: [Risk scoring and fraud controls](/knowledge/risk-and-fraud), [Chargeback defence and evidence](/knowledge/chargeback-defence-and-evidence).` });
pages.push({ slug: "chargeback-defence-and-evidence", title: "Chargeback defence and evidence", category: "Concepts", summary: "How to avoid chargebacks, answer copy requests, assemble compelling evidence, and monitor rates, plus authorisation, delivery and recurring-billing rules that cause them.", markdown: `A chargeback takes back the sale amount and adds your own handling cost. Most are avoidable, and many that are not can be won with the right evidence. The full liability for a chargeback sits in your merchant agreement, so read it.

## Why they happen

Customer disputes, fraud, processing errors and authorisation problems. Many come from avoidable mistakes: charging before shipping, double billing, an unrecognisable name on the statement, an unclear refund policy, slow replies.

## Prevent

- **Say it clearly at checkout.** Product description, total price including shipping and tax, the currency, delivery time, refund policy, and who will appear on the statement. If you use a billing provider, tell customers the name they will see.
- **Currency conversion.** If you offer paying in the customer's currency, they must actively choose it after seeing the rate and fee. Never make it the default.
- **Confirm orders** by email within a business day and warn about delays. Keep stock information honest.
- **Make contact easy.** A visible email and phone number, and response targets you monitor. Most customers who can reach you ask for a refund instead of a dispute.
- **Refund quickly** when a customer is right. A prompt credit is cheaper than a dispute.
- **Test your fulfilment** with your own orders: time from order to billing, and from return to credit. Delays create disputes.
- **Prevent duplicates**: require a positive click, show an "order being processed" message, and flag identical orders placed close together.
- **Do not repeat a hard decline.** Ask for another payment method. Hard declines such as lost or stolen must never be retried; soft ones may be retried a limited number of times if worthwhile.

## Authorisations and shipping

The shipping date counts as the transaction date for goods. An approval is valid for a limited time, so if you ship well after approval (a backorder, say), get a new one first. For delayed delivery, authorise the deposit and the balance separately. For split shipments, make sure the later authorisations still carry the authentication result, or the fraud protection can be lost. Deposit sales only for your own business.

## Recurring billing

Get and keep the cardholder's consent: the amount (or its range), how often, and for how long. Warn customers ahead of any charge outside the agreed range. Offer easy cancellation, check cancellation and complaint logs daily, and refund promptly when a cancellation arrives too late. Mark recurring payments as such so issuers see them correctly. For digital services, do not bill free-trial users who never used the service, and avoid renewal tricks that make "free" look free. Keep stored card details fresh with an account-updater service, and never store the security code.

## Respond to copy requests

When an issuer asks for proof of a sale, answer fully and quickly. An unanswered or illegible request almost always becomes a chargeback. Include: card number (as allowed), expiry, cardholder name, date, amount, authorisation code, your name and web address, a description of the goods, the shipping address and the address-check result. Helpful extras: time, email, phone, a detailed description, and whether a signature was obtained on delivery.

## Compelling evidence

For fraud and not-received disputes you can show that the cardholder took part or benefited:

- Goods collected in person: signature, copy of the identification shown.
- Goods delivered: proof of delivery and time to the **same physical address** that matched the address check. A signature is not always required.
- Digital goods: the buyer's network address and email, a description of what was downloaded, the date and time, and proof the account was used after the transaction date.
- Earlier undisputed orders that used the same network address, email, phone or physical address.
- The cardholder later acknowledged the purchase, by phone or in writing.
- You requested the address check or security-code check and the issuer returned "unavailable": the issuer's own gap can shift responsibility back.

Practise assembling evidence in the dispute lab: pick evidence that fits the category and see how it changes the outcome.

## Recover and monitor

Contact customers who truly received goods and keep the chargeback, politely first by email, then phone, then a collections agency for larger amounts. Track chargebacks **by reason**, show gross and **net after representment**, and track card-present and card-absent separately, and web separately from phone and mail. Card schemes watch merchant dispute and fraud ratios monthly; too high and your acquirer will ask for a reduction plan, and in the worst case you can lose protections or be placed in a higher-risk programme. Related: [Payment lifecycle](/knowledge/payment-lifecycle), [E-commerce fraud schemes](/knowledge/ecommerce-fraud-schemes).

## A method for building the pack

1. **Read the claim.** What exactly does the cardholder say? Your pack answers that, not a general story.
2. **List what proves the opposite.** For fraud: matching device and IP across earlier undisputed orders, account history, delivery to the cardholder's own address. For goods not received: carrier proof of delivery with a signature or photo, and the full scan history. For not as described: a dated copy of the product page and the full message thread. For a duplicate: a reference and receipt for each purchase. For a cancelled subscription: the audit log and the terms accepted.
3. **Leave out what helps the other side.** A customer's complaint, a carrier delay notice or a photo of a defect supports the claim. Do not send it, but do not contradict it either: your note must stay true.
4. **Keep it short.** Six well-chosen documents beat twelve. Weak documents, such as your internal score or a general policy, add little. Irrelevant ones cost credibility.
5. **Label and explain.** Give each document an exhibit letter. Write a short cover note with a timeline, point to each exhibit, and say what you ask the bank to do. Keep the tone calm and factual; do not accuse the customer.
6. **Send once, on time.** Evidence can usually be submitted once, and late evidence is not read.

Practise on five fictional cases in the [Dispute evidence pack lab](/labs/evidence).` });

pages.push({ slug: "wallet-provisioning-issuer-view", title: "Wallet provisioning and tokens: the issuer's view", category: "Concepts", summary: "What happens when a card is added to a phone wallet, how the issuer decides, and what it sees when the token is used.", markdown: `Adding a card to a phone or watch wallet involves four parties: the **cardholder**, the **wallet provider**, a **token service** run by the card network, and the **issuer**. This guide follows the flow from the issuer's side. The merchant and wallet side is in [Tokenization](/knowledge/tokenization).

## Two numbers

- The **funding account number** (FPAN) is the real card number.
- The **device account number** (DPAN, the token) replaces it. It lives in the token service's vault and on the device or a secure server. It is specific to that device, works only for wallet payments, matches the card's type, billing country, currency and issuer, comes from its own reserved number ranges and expires after a set period (often years, and the limit varies by service).

**Tokenization** is swapping the number. **Digitization** is delivering the tokenized card to the device. Because merchants and acquirers only ever see the token, a breach on their side exposes numbers that are useless elsewhere. Only the network turns the token back into the real number for the issuer.

## Step 1: the eligibility decision

The issuer is asked whether this card may be added. It receives the real card number and expiry, the wallet and device type, the security code and address the customer typed, and the wallet provider's own risk recommendation: device score, account score, device location, device network address, reason codes and how many tokens already exist for the card. It answers with one of three decisions:

- **Green path: approve.** The token is created at once.
- **Yellow path: approve, but verify first.** The issuer proves it is the real cardholder before activation.
- **Red path: decline.**

Good practice: one weak signal alone usually means verify, not refuse. Several signals that agree (new device, far from the cardholder, wrong code and address, many tokens) mean decline. Try the decisions in the [issuer lab](/labs/issuer).

## Step 2: the activation code

On the yellow path the issuer chooses how the cardholder gets a one-time code: a masked mobile number, a masked email, an automated or voice call, the call centre, a website or the banking app. Use a contact you already hold, never one typed into the request. A method chosen in the reply overrides any default set up for the card range. Limit the attempts: after too many wrong or expired codes the token is deactivated and the customer starts again.

## Step 3: notifications

The issuer is told when the code is delivered, when the token's state changes (suspended, resumed, deactivated, or an exception such as retries exceeded, expired code or a wrong code), and when tokenization completes, which includes the token, its expiry and the final decision (green or yellow). The issuer must reply, but the reply does not change the outcome.

## At payment time

1. The acquirer sends the token, its expiry, how the card was read and, for chip payments, the chip data.
2. The token service maps the token to the real number, checks the token's expiry, checks the transaction counter and validates the cryptogram (or the dynamic code for stripe-style contactless). The chip data is not forwarded.
3. The issuer receives the real number and expiry, the wallet identifier and flags saying a token was used and the cryptogram was valid.
4. The issuer checks the real card's expiry and standing and approves or declines. If the real card expires, the issuer must update the token service so the token keeps working.

In clearing the issuer again sees the real number plus a token marker, the assurance level and which party requested the token. Retrievals and chargebacks use the real number.

## Operations

Issuers need a way to map real numbers to tokens (messages, a customer-service API, a portal or bulk upload), customer-service tools to investigate and re-provision, and reporting on enablement, eligibility decisions, activation success and verification outcomes. An API is generally the better option than a portal for scale.

## Why customers like it

Tap-and-go is fast, the phone is always in hand and the real number never leaves the secure store. Related: [Tokenization](/knowledge/tokenization), [Risk scoring and fraud controls](/knowledge/risk-and-fraud), [Tokenization course](/academy/tokenization).` });

pages.push({ slug: "terminal-messages-and-batches", title: "Terminal messages, reversals and batches", category: "Concepts", summary: "How a terminal and its acquirer host talk: reading a message type, the data elements that matter, what to do when an answer is lost, voids, tips, offline sales and closing the day.", markdown: `A payment terminal and its acquirer host exchange short, strict messages. Most networks base them on the ISO 8583 standard, but every acquirer fixes its own layout, so the details below are the common ideas, not any one host's specification. Practise them in the [Terminal messaging lab](/labs/terminal).

## Reading a message type

The **message type** is four digits, and each digit has a job.

1. **Version of the standard.** 0 is the oldest layout, 1 and 2 are later ones, 8 and 9 are for national and private use.
2. **Class.** 1 authorisation, 2 financial (the money moves now), 3 file action, 4 reversal, 5 reconciliation (settlement totals), 8 network management (log on, echo test, key change).
3. **Function.** 0 request, 1 response, 2 advice (this already happened, you can only accept it), 3 advice response.
4. **Origin.** 0 acquirer side, 2 issuer side, with a repeat variant of each.

So **0210** is a financial response, and **0400** is a reversal request. A **request** can be refused. An **advice** cannot: it tells the host what the terminal has already done.

## The message body

After the type comes a **bitmap**, a row of bits that says which **data elements** follow. A few appear almost everywhere.

- **Processing code**: what kind of transaction (sale, refund, void, balance) and which account type.
- **Amount**: whole minor units, so 12.50 is 1250.
- **Trace number (STAN)**: six digits, assigned by the terminal, unique for that terminal. It names the transaction in every later message about it.
- **Entry mode**: how the card was read (typed, stripe, chip, contactless) and whether a PIN could be taken. Issuers use it for risk and for liability.
- **Condition code**: the situation, such as customer present, mail or telephone order, or recurring.
- **Terminal and merchant identifiers**: which terminal, in which shop.
- **Chip data**: one large element carrying the chip's tags, such as the cryptogram and the terminal's verification results.
- **Reference number and approval code**: assigned by the host in the answer. The terminal must keep both.
- **Response code**: 00 means approved. Others say why not: do not honour, insufficient funds, unable to locate, duplicate.
- **Message authentication code**: proves the message was not altered on the way.

## When the answer is lost

The terminal sends a sale and the line drops. The host may have approved it, and the customer's money may be held, but the terminal never saw the answer. It cannot assume either outcome. It must send a **reversal** carrying the original's trace number and amount, and **repeat it until the host answers**. No other transaction and no batch close may go first. If the host never saw the sale, it simply says there is nothing to undo.

A reversal is a technical undo of something that did not complete. It is **not a refund**. A refund is a separate, customer-visible transaction.

## Void, refund and tip

- A **void** cancels a sale that is still in the open batch. The host finds the original by matching several fields: amount, trace number, time and reference. All must repeat the original exactly. If the batch has closed, the sale has already gone to settlement and the merchant must **refund** instead.
- A **refund** is a new transaction with its own processing code.
- A **tip** is added after the first approval. The final amount is the base plus the tip, and good designs carry the base and the tip as separate values so the totals and the receipt can both be right. The screen must make clear that the customer is typing a tip, never a PIN.

## Offline sales and the floor limit

When a terminal cannot reach the host, it may approve small amounts on its own, up to a **floor limit** set by the acquirer for that kind of merchant. It stores the sale and later sends an **advice** with a marker showing it approved the sale locally. Above the floor limit the sale must go online. Two rules keep this safe: offline approval only below the limit, and every stored sale sent **before** the batch closes.

## Closing the batch

At the end of the day, usually automatically, the terminal sends a **batch close** with its totals: count and amount of sales, count and amount of refunds. The host compares them with what it holds.

1. The terminal first settles anything outstanding: any reversal, then any offline advices.
2. It sends the totals. If they match, the batch is closed and a new one opens.
3. If they do not, the host answers with a mismatch code. The terminal **uploads** its transactions one by one so the host can rebuild the totals, then closes again with a later-attempt code.

An open batch should not sit for long. Many terminals prompt, or close on their own, after a week at most, because unsent sales are unsettled money.

## Security of the link

Messages travel over an encrypted channel and carry a message authentication code. PINs have their own protection and key scheme: see [EMV decision flow and PIN keys](/knowledge/emv-decision-flow-and-pin-keys). Card numbers are not written into logs. A terminal that logs them has a compliance problem.

## Quick checks when a test fails

- A void not found: compare amount, trace number, time and reference with the original answer, not with your memory.
- A duplicate: you reused a trace number. Each new sale needs a new one.
- A mismatch at close: look for an offline sale not yet sent, a tip you adjusted on the terminal but never sent, or a reversal that never finished.
- Chip data disagreeing with the amount field: the cryptogram was signed over the amount, so the issuer cannot trust it.` });
pages.push({ slug: "emv-decision-flow-and-pin-keys", title: "EMV decision flow and PIN keys", category: "Concepts", summary: "From card power-up to the issuer's answer: what the terminal and the chip each decide, how action codes work, and how PIN keys are managed with master/session keys and DUKPT.", markdown: `This guide follows a chip transaction step by step and then looks at how the PIN is protected on its way to the issuer. The [card-present course](/academy/card-present) covers the cryptogram itself. Try the decision in the [Terminal messaging lab](/labs/terminal).

## The steps

1. **Power up.** The terminal powers the chip and the chip answers.
2. **Application selection.** The chip lists its applications, each named by an **application identifier**: a five-byte registered prefix for the scheme or domestic network, then an extension for the product. The terminal picks one it also supports. Domestic networks have their own identifiers, so a card may be accepted at home and not abroad.
3. **Start processing.** The terminal sends a **Get Processing Options** command with the data the chip asked for in a **processing options data object list**. The chip answers with an **application interchange profile** (what it supports) and an **application file locator** (which records to read).
4. **Read the records.** The terminal reads those records. The data inside is in **tag-length-value** form: a tag naming the item, its length, then its value.
5. **Processing restrictions.** Version match, expiry date, not-yet-effective date, and whether this kind of use is allowed (domestic or international, goods or cash). A failure sets a bit but does not decline by itself.
6. **Offline data authentication.** The terminal checks the card is genuine without calling anyone. **Static** authentication checks that data was signed, which stops edits but not copies. **Dynamic** and **combined** authentication make the chip sign fresh data, which also stops copies. Static is being retired.
7. **Cardholder verification.** The chip holds a ranked **verification method list**: online PIN, offline PIN (plain or enciphered), signature, none, or a check done on the customer's own device. The terminal takes the first method it supports that applies.
8. **Terminal risk management.** The terminal checks the floor limit, may randomly choose the transaction to go online, and checks how long since the card last went online.
9. **Terminal action analysis.** The terminal decides: decline, go online or approve offline. See below.
10. **First cryptogram request.** The terminal asks the chip for one of three answers: a **transaction certificate** (approve offline), an **authorisation request cryptogram** (go online), or an **application authentication cryptogram** (decline).
11. **Online.** If asked to go online, the terminal sends the request with the cryptogram. The issuer checks it and answers with a response code, and usually its own response cryptogram.
12. **Second cryptogram request.** The terminal tells the chip the outcome. The chip can still decline, for example when the issuer's response cryptogram fails to verify.
13. **Issuer scripts.** The issuer may send commands to update the card, such as changing limits or blocking it.

Contactless and quick-chip flows shorten this: the card may leave before the issuer's answer, so the response cryptogram and scripts are skipped.

## Action codes in detail

The terminal keeps a record of what it saw: the **terminal verification results**, five bytes of flags such as expired, floor limit exceeded or PIN not entered. It compares those flags with two sets of **action codes**: one stored in the terminal, set with the acquirer and scheme's advice, and one stored in the chip, set by the issuer. Each set has three codes:

- **Denial**: if a matching flag is set, decline.
- **Online**: if a matching flag is set, go online.
- **Default**: used when the terminal cannot go online.

The terminal combines the terminal's and the issuer's code with OR, then checks which TVR bits match. The order is fixed: denial first, then online (when it can), otherwise approve offline. A terminal that cannot go online uses the default code instead of the online code.

## The card has the last word, but only downward

The chip may answer differently from what the terminal asked. The ranking is approve offline, then go online, then decline. The chip can **move toward decline** (asked for offline approval, it answers go online or decline) but **never toward approval** (asked to go online, it cannot answer approve offline). That one rule is why a stolen terminal cannot talk a card into approving more than the card's own limits allow.

## PIN keys

An online PIN is typed on an encrypted PIN pad and leaves the pad as an **encrypted PIN block**: the PIN mixed with the card number, then encrypted, so the same PIN looks different on each card. The question is which key encrypts it.

### Master and session keys

- A **terminal master key** is loaded once, in a key ceremony, and shared with the acquirer's host.
- For each transaction (or periodically) the host sends a **new session key**, encrypted under the master key.
- The terminal encrypts the PIN block under the session key. The host decrypts the session key with the master key, then the PIN block.
- Weakness: a leaked master key exposes everything under it, and the host must keep a key per terminal.

### DUKPT: a new key for every transaction

**Derived unique key per transaction** puts a **base derivation key** at the acquirer, never in a terminal. Each terminal is loaded with an initial key derived from it and a **key serial number**. For every transaction the terminal derives a fresh key from its stored keys and a counter inside the serial number, uses it once, and erases it.

- The terminal sends the encrypted PIN block and the key serial number.
- The host re-derives the same key from the base key and the serial number, and decrypts.
- A stolen terminal reveals no earlier keys, and one leaked transaction key tells you nothing about the next.

Older schemes use triple DES. Newer ones use AES. Either way the PIN block is decrypted only inside a **hardware security module**, a tamper-resistant device, and never in ordinary software.

## Offline PIN

With offline PIN, the terminal sends the PIN to the chip itself, which compares it with its stored value. The PIN never goes to the host, so no PIN block travels in the message. The terminal may encipher it with the card's own public key. Offline methods suit places with poor connections but leave less trail for the issuer.

## Common mistakes

- Treating a bit in the verification results as a decline. It is only a flag until the action codes are applied.
- Assuming the online code applies when the terminal cannot reach the network.
- Logging a PIN block, or any unencrypted PIN, for debugging.
- Using one test key everywhere and then reusing it in production.` });
pages.push({ slug: "settlement-routing-and-the-acquirer", title: "Settlement, routing and what an acquirer does", category: "Concepts", summary: "On-us and off-us transactions, dual and single message processing, how netting and funding work, and what an acquirer does from onboarding to account closure.", markdown: `The [payment lifecycle](/knowledge/payment-lifecycle) page shows the four parties. This guide goes one level deeper on routing, settlement and the acquirer's side.

## On-us and off-us

When the **same bank** is both acquirer and issuer, the payment is **on-us**. It never needs to cross a card network: the bank checks the account, approves and settles internally. The merchant is usually unaware and is charged as usual. The bank keeps both sides of the fee and pays little or nothing to the network, which is why banks like on-us volume.

When the acquirer and issuer differ, the payment is **off-us**. It is routed over a network to find the issuer. Network fees apply, and the acquirer pays **interchange** to the issuer. Cross-border payments are always off-us.

## Dual message and single message

- **Dual message.** The authorisation is one message and the clearing is a second one, usually in a file later. In between, the amount is only held. This leaves room for tips, adjustments, partial shipments and fraud checks. It is the norm for credit and for travel, hotels and fuel.
- **Single message.** One message carries both the approval and the money movement, so it is final at once. It suits cash withdrawals and many debit payments, where the amount is known and nothing changes afterwards.

The split is not strict. Many networks run debit in dual message, and some credit schemes use single message domestically. Check which one your acquirer and the scheme use before designing a flow.

## Settlement step by step

1. **Authorisation.** The issuer approves. No money has moved.
2. **Batching.** The acquirer collects approved transactions from its terminals, usually daily.
3. **Submission.** The acquirer sends the batch to the network in a clearing file.
4. **Netting.** The network adds up what each issuer owes and each acquirer is owed, and produces **one net position per member** instead of millions of small transfers.
5. **Fund transfer.** Net amounts move between issuers and acquirers. Cardholders are billed by their issuers separately.
6. **Merchant funding.** The acquirer credits the merchant, net of fees, on the agreed schedule. The whole journey takes from hours to a few days.

Files used in this exchange are structured, standardised data files, which is why many members call them **electronic data interchange**.

## Four-party contracts

The cardholder has a contract with the issuer. The issuer and acquirer are each members of a network. The acquirer has a contract with the merchant. The merchant and the cardholder have a sales contract under consumer law. **There is no contract between issuer and acquirer** or between acquirer and cardholder. They are bound together by network rules, which is why a network rule can decide a dispute.

## What an acquirer does

1. **Recruit.** Understand the merchant's needs, agree pricing and terms.
2. **Underwrite.** Assess credit and fraud risk before the first transaction. What is sold and how long until it is delivered (a ticket for next year is a long exposure), the merchant's finances, checks against fraud databases and against money-laundering and sanctions lists.
3. **Deploy.** Provide terminals or a gateway, assign a merchant and a terminal identifier, and get each terminal approved (see [POS acquiring and certification](/knowledge/pos-acquiring-and-certification)).
4. **Support.** Terminal faults, reconciliation questions, changes of bank account.
5. **Handle disputes.** When an issuer charges a sale back, the acquirer checks the claim against network rules and either represents it with evidence or debits the merchant. See [Chargeback defence and evidence](/knowledge/chargeback-defence-and-evidence).
6. **Monitor.** Networks measure acquirers on fraud and dispute rates and fine them when thresholds break, so the acquirer watches each merchant continuously and may hold funds or close accounts.
7. **Close.** When a merchant stops trading, especially through insolvency, sales already settled can still be disputed for months. If the merchant cannot repay, **the acquirer absorbs the loss**. This is the credit exposure underwriting tries to price.

## Why fees differ

An acquirer that takes more risk charges more. High-dispute sectors, long delivery times and new businesses pay higher rates, and may be asked for a reserve that the acquirer holds back. Pricing is either blended (one rate for everything) or **interchange plus** (the pass-through cost plus a clear markup). The second is more transparent.

## Other parties you will meet

- **Payment service provider**: lets a merchant accept many methods through one contract, often taking on the merchant relationship itself.
- **Independent sales organisation**: sells acquiring services on behalf of an acquirer but does not hold the merchant's funds.
- **Gateway**: the secure link that passes the payment request to the acquirer.
- **Payment initiation provider**: starts a bank transfer on the customer's consent, bypassing the card networks entirely.

## Checking your understanding

If a payment fails after a hotel stay, is it dual or single message? Which party absorbs a sale charged back after the merchant has gone bankrupt? Why can netting turn many billions of purchases into a handful of transfers? The [Terminal messaging course](/academy/terminal-messaging) asks these and more.` });

pages.push({ slug: "how-interchange-and-fees-work", title: "How interchange and fees work", category: "Concepts", summary: "Who sets interchange, what decides the rate, four fee shapes with worked examples, incentives, blended versus interchange-plus pricing, and the cost of settling late.", markdown: `When a customer pays 100.00 by card, the merchant does not receive 100.00. Part of the amount goes to the issuer as **interchange**, part to the card scheme, and part stays with the acquirer. This guide shows how the interchange part is built. Try it in the [Fees lab](/labs/fees). Every rate on this site is invented for teaching.

## Who sets interchange, and who earns it

Interchange is paid by the **acquirer** to the **issuer** on each payment. The card scheme usually publishes the rates but does not keep the interchange itself. Participants do not negotiate it payment by payment. The scheme earns its own, separate **scheme fee**.

## What decides the rate

1. **Where the merchant and the issuer are.** Both in the same country is **domestic**. Different countries in the same region is **intraregional**. Different regions is **interregional**. Cheapest to dearest is usually in that order.
2. **The kind of card.** Debit usually costs less than credit, and premium or corporate cards cost more.
3. **How the card was used.** Chip, contactless and strongly authenticated online payments cost less. Manually keyed and unauthenticated online payments cost more, because they carry more fraud.
4. **Local conditions.** Markets differ in maturity, how many people use cards, fraud levels, and what a cash or bank transfer would cost instead. Rates also reflect competition between schemes.

A **rate designator** is the code attached to a transaction so everyone applies the same row of the rate table. If the acquirer sends the wrong one, the issuer or the clearing system may reject the message.

## Four fee shapes

- **Flat**: a fixed amount per payment, such as 0.10.
- **Percentage**: a share of the amount, such as 0.30%.
- **Combined**: a flat part plus a percentage, such as 0.05 + 0.35%.
- **Percentage with a minimum and maximum**: the percentage is worked out, then held between a floor and a ceiling.

Worked example, percentage: 0.30% of 100.00 is 0.30. The issuer keeps 0.30 out of the 100.00 it owes, so the acquirer is credited **99.70**.

Worked example, combined, on a cash withdrawal: a flat 0.50 plus 0.15% of 200.00 (0.30) is 0.80. For cash the issuer paid out money, so the acquirer is credited the cash amount **plus** the fee: **200.80**.

Worked example, minimum and maximum: 1.10% of 10.00 is 0.11, but the minimum is 0.20, so the fee is 0.20. On a very large payment the maximum would apply instead.

## Incentives

Rates are used to steer behaviour. A lower rate for chip, contactless and strongly authenticated online payments rewards the ways of paying that cut fraud. A higher rate for keyed or unauthenticated payments passes the cost of risk to the people who take it.

## What the merchant pays

The merchant's total fee is interchange + scheme fee + acquirer markup. How it is shown is the **pricing model**:

- **Interchange-plus**: the merchant sees each part. Costs move with the real cost of each payment. It is more transparent and cheaper when most payments are cheap.
- **Blended**: one flat rate for everything. It is simple to understand and budget, but the merchant overpays on cheap payments (domestic debit, contactless) and underpays on dear ones (foreign credit, keyed). The acquirer keeps the difference.

Compare both for your own mix of payments before signing. The [Fees lab](/labs/fees) does this for any single payment.

## Late settlement costs money too

A participant in a net debit position must fund its settlement account by the **value date**. Failing to do so brings interest, cost recovery and a daily assessment. A typical rule is a flat daily charge for small amounts and a percentage of the unpaid amount for large ones. Example with invented numbers: owing 30,000.00 for 20 days at 200.00 a day costs 4,000.00. The charge is usually worked out only after the debt is paid, so it arrives later as its own bill.

## Where the numbers come from

Real rates are published by the card schemes and by regulators in some regions, which cap them. Rates change, so always use the current published table and your own contract. See also [Settlement, routing and what an acquirer does](/knowledge/settlement-routing-and-the-acquirer) and [Clearing, settlement advice and reconciliation](/knowledge/clearing-settlement-advice-and-reconciliation).` });

pages.push({ slug: "clearing-settlement-advice-and-reconciliation", title: "Clearing, settlement advice and reconciliation", category: "Concepts", summary: "The three clearing steps, presentment windows, rejections, net settlement and value dates, billing, how to reconcile an advice, and the dispute ladder with who pays what.", markdown: `Authorisation checks that a payment can happen. **Clearing** and **settlement** make it pay. This guide follows the acquirer's side of that path and shows how to check that the money that arrives is the money you expected. Practise it in the [Clearing and reconciliation lab](/labs/clearing).

## The three steps of clearing

1. **Submission.** The acquirer collects the day's captured sales, mostly from the files its terminals and gateways upload, and sends them to the clearing system in a file. Each sale becomes a **first presentment** message carrying the amount, date and time, approval code, merchant and terminal identifiers, and the rate designator.
2. **Acknowledgement.** The clearing system checks every file and message and replies. It acknowledges groups of accepted messages, not each transaction.
3. **Notification.** The issuer is sent the messages that were accepted. The acquirer is told about chargebacks the issuer raised.

The acquirer starts clearing, because it wants to be paid. The issuer starts the dispute cycle.

## Windows and cycles

A sale must be presented within a fixed number of days: shorter for electronically recorded sales (seven in our lab) and longer for manual ones (thirty). After that, clearing refuses it. Files may be sent at any hour, but the system processes them in scheduled **cycles** several times a day, and a file sent after the last **cut-off** waits for the next settlement day. Some days have no processing at all.

## Checks and rejections

Every file and message is edited. A **file** is rejected whole for things like a repeated file id, a missing header or trailer, or a trailer count that does not match the messages. A **message** is rejected for things like an invalid expiry date, a rate designator that does not exist, or a sale already presented. The rejection report names the file, the field and up to ten error codes.

If every message in a file is rejected, the file is rejected too. Rejected items are **never paid**. The acquirer must fix them and send them again in a new file, within the presentment window. That is why an unnoticed rejection becomes lost money.

## Settlement and the advice

Clearing moves data. **Settlement** moves money. At each settlement cut-off the settlement system adds up all credits and debits for each participant and works out one **net position**. It then sends a **settlement advice** to the settlement bank: the net amount, the settlement date and the **value date**, which is the day funds must move.

Funds move only on days the settlement bank is open, so holidays and weekends push the value date. A participant in net debit must fund its account by then. A participant in net credit is paid.

The advice gives you **one** number. It does not list what is in it.

## Billing arrives in the same flow

The scheme bills participants for its services and for fees. Those charges can be collected through settlement itself, by direct debit, or as fee-collection messages in the clearing file. Three different organisations can appear on one invoice: the one being invoiced, the one that received the service, and the one that pays. They may all be different.

## Reconciliation: the three-way match

To check the advice, you add together the cycle summary reports for the files that settled that day. The summary lists each file, how many messages were accepted and their total. The advice net should equal:

accepted totals − fees − chargebacks and other debits

Then compare that against **your own** total of what you sent. Any gap must be explained by something on the reports:

- sales **rejected** and not yet paid,
- **fees** deducted,
- **chargebacks** received,
- **timing**, such as a file that settled on a later day,
- **currency** differences if settlement is in another currency.

If the gap cannot be explained, it is a real break and must be investigated before the money is assumed to be safe.

Two worlds exist. In **dual message** processing, clearing is separate from authorisation, so the clearing reports above are your source. In **single message** processing (typical for PIN debit), authorisation carries the financial data, so the daily control report from the switch is matched against the advice instead, and fees come through as separate fee-collection messages.

## The dispute ladder

Disputes run through the same clearing files, and money moves at each step:

1. **First presentment**: acquirer credited, issuer debited.
2. **First chargeback**: the issuer returns it with a reason code. Issuer credited, acquirer debited.
3. **Second presentment**: the acquirer answers with evidence. Acquirer credited again.
4. **Arbitration chargeback**: the issuer still disagrees. Issuer credited again.
5. **Arbitration case**: either side asks the scheme to rule. The loser pays filing and administrative fees. A participant that broke dispute-processing rules also pays a technical fee for each violation.

Chargeback reasons fall into four groups: authorisation, fraud, cardholder dispute and processing errors. If someone broke the rules and caused a loss but no chargeback reason fits, a **compliance case** is used instead, usually after a pre-compliance attempt. Merchants should read the evidence advice in [Chargeback defence and evidence](/knowledge/chargeback-defence-and-evidence).

All figures, windows and fees in our labs are invented. Use your scheme's current rules for real work.` });

pages.push({ slug: "how-qr-payments-work", title: "How QR payments work", category: "Concepts", summary: "What is inside a QR payment code, static versus dynamic, merchant- versus consumer-presented codes, how the money moves behind them, and what a good implementation looks like.", markdown: `A QR code on a till, a bill or a screen is a way to pass a short piece of text to a phone quickly and without typing mistakes. In payments, that text says who should be paid and, often, how much. This guide explains what is inside, the main kinds of QR payment, and how the money then moves. Take a code apart in the [QR payments lab](/labs/qr). All names and accounts on this site are fictional.

## A QR code is only text

The black and white squares are an encoding of a string of characters, with built-in error correction so a scratched or dirty code can still be read. The code itself contains no security. Anyone can print any text. What a payment app does with that text is where the payment lives.

## What a merchant's payload looks like

Most merchant codes follow an open convention of **tag-length-value** fields: a two-digit tag, a two-digit length, then the value. For example, tag 59 with length 14 and the value BLUE BEAN CAFE means the payee name. Common fields:

- **Format version** and **initiation method** (static or dynamic).
- **Payee account information**: an identifier for the scheme or app, and the payee's account or merchant ID inside it.
- **Merchant category code**, **currency** (a three-digit number such as 978 for euro), **amount** if there is one, **country**, **payee name** and **city**.
- **Additional data**, such as a bill number or a **reference label** that lets the payee match the payment to an order.
- A **checksum** (CRC-16) as the very last field.

The checksum is a short number worked out from all the text before it. A scanner recalculates it and refuses the code if it differs. It catches damage and careless edits. It does **not** stop a forger, who can simply calculate a new one.

## Static and dynamic codes

- A **static** code is printed once and stays the same. It carries no amount, so the payer types one. It is cheap and works for a market stall, a tip jar or a donation box. Its weakness is that nothing ties a payment to one order, so matching depends on amount and time, and anyone can stick a different code over it.
- A **dynamic** code is made for one invoice. It carries the amount and a reference, expires after a short time, and should work **once**. It suits online checkout and a till screen. It reconciles cleanly and gives a forger much less room.

## Who shows the code

- **Merchant-presented**: the payee shows a code, the customer's app scans it and the customer approves. Everything above describes this kind.
- **Consumer-presented**: the customer's app shows a code and the terminal scans it. The code holds a short-lived **token** that the payee's acquirer redeems with the customer's wallet. It must never contain the card number, and it should expire in minutes or seconds. See [Tokenization](/knowledge/tokenization).

## How the money moves

It depends on what stands behind the code:

- **Card-backed**: the app turns the scan into an ordinary card or token payment. Authorisation, clearing and settlement follow the usual path, and chargeback rights usually exist. See [the payment lifecycle](/knowledge/payment-lifecycle).
- **Bank-transfer-backed**: the app asks the customer's bank to send a transfer to the payee's account, often as an instant payment. There is no card network and no interchange. Rights to reverse a payment are set by the bank and by local law, and are usually weaker than a card chargeback, because an instant transfer is final.
- **Wallet balance**: the app moves money inside its own ledger, and settles with banks separately.

## Regional schemes

Several countries have their own QR payment standards on top of local instant bank transfers. They differ in the fields they carry, how amounts are confirmed and who is liable, so always read the local scheme's rules. The ideas in this guide (payee, amount, reference, expiry, single use) apply to all of them.

## What a good implementation looks like

- The app shows the **payee name** it read from the code, the **amount** and the **currency** before the customer confirms.
- Dynamic codes **expire** and are **single use**, and the payee checks the reference and the amount against the invoice it issued.
- The payee displays codes on a screen it controls, or protects printed codes against stickers placed over them.
- The customer's code is a **token** with a short life.

Next: [QR fraud and safe scanning](/knowledge/qr-payment-fraud-and-safe-scanning).` });

pages.push({ slug: "qr-payment-fraud-and-safe-scanning", title: "QR fraud and safe scanning", category: "Concepts", summary: "Seven common QR payment schemes, what customers, merchants and providers can check, and what to do after paying the wrong account.", markdown: `Because a QR code is only text, the risk is not in the code. It is in **who made it, who sees it and what the customer assumes**. This guide lists the common schemes and the checks that stop them. Practise on seven examples in the [QR payments lab](/labs/qr).

## Common schemes

1. **Sticker over a sticker.** A criminal covers the merchant's printed code with their own. The payee name can be copied, but the **account** is the criminal's. Customers pay, and the merchant sees nothing.
2. **Tampered invoice.** A code on a fake or altered invoice asks for more than the invoice shows, or pays another account.
3. **Code in a message.** An email, text or chat asks you to scan an attached code for a parcel fee, a fine or a refund. The message creates urgency so you do not look closely.
4. **Fake support or fake survey.** The code sends you to a page or an app that asks for your card or your login rather than making a payment.
5. **Reused or old dynamic code.** A payee that accepts an expired or already paid code can be tricked into double payment or into refunding twice.
6. **Shoulder-surfed or photographed customer code.** If the customer's code is a long-lived token, a photo of it can be reused. A short-lived one cannot.
7. **Quishing.** The word for phishing through a QR code. Because the link is hidden from the eye, a code on a poster, a parking meter or a menu can lead anywhere.

## What the customer can check

- Read the **payee name and account** your app shows. Do they match the business? Do not rely on the logo.
- Compare the **amount** with the bill. If your app lets you edit it, check twice.
- Be suspicious of **urgency**: "pay now", "service stops", "refund waiting".
- Treat a code that opens a **web page asking for card details** as a red flag. A real payment app does not ask you to type your card number into a page you reached by scanning.
- Look for **tampering**: a sticker with a different edge, a code printed on paper over metal.
- If unsure, contact the business through a number or address you already trust.

## What the merchant can do

- Prefer **dynamic** codes that show on a screen the merchant controls.
- If you must print a static code, put it behind a cover, fix it so it cannot be overlaid, check it daily, and name the payee account on the sign next to it.
- Check the **reference and amount** of every incoming payment against the order, and reject expired or repeated references.
- Tell staff that customers will report a failed payment, and that a "payment failed but money gone" report may mean a swapped sticker.

## What the payment provider can do

- **Show the payee name** the code resolves to, and verify it, not just copy what the code says.
- Warn on **new or unusual payees**, high amounts and edited amounts.
- Check the **checksum** and the format, refuse malformed codes, and enforce expiry and single use.
- For consumer-presented codes, issue **short-lived tokens** and bind them to a device.
- Offer a simple way to **report** a bad code, and take it down quickly.
- For bank transfers, apply the same name-check and delay rules as any other transfer, because instant payments cannot be called back.

## If you paid the wrong account

Act at once. Contact your bank or payment provider, tell them it was a fraud or an error and give the time, amount and payee shown. Report it to the business and to the police if it was fraud. For instant bank transfers, recovery depends on the receiving bank and on how quickly it was told. Card-backed payments may be disputed. See [Chargeback defence and evidence](/knowledge/chargeback-defence-and-evidence) for how disputes work.

## The core habit

Look at the **payee**, the **amount** and the **message** before you press confirm. The scan is only the start of the payment.` });

pages.push({ slug: "account-to-account-payments", title: "Account-to-account payments: batch, instant and direct debit", category: "Concepts", summary: "How bank-to-bank payments are identified, batch versus instant credit transfers, recall and return, direct debit and mandates, and how they compare with cards.", markdown: `An account-to-account payment (often shortened to **A2A**) moves money straight from one bank account to another. There is no card, no card network and no interchange. This guide covers how these payments are identified, the main ways they travel, and what can go wrong. Try each in the [Account-to-account transfers lab](/labs/transfers). Banks, names and rules there are fictional.

## Identifying the account

Most countries identify an account with a long number that includes a **bank code** and an **account number**. International formats add a country code and two **check digits**. The check digits are worked out from the rest of the number, so a mistyped digit almost always makes the check fail and the payment is stopped before any money moves. They catch typing errors, not fraud.

A newer protection is the **payee name check** (also called confirmation of payee): before you send, the bank compares the name you typed with the name on the receiving account and reports **match**, **close match** or **no match**. It catches wrong-account errors and some fraud, but not a customer who is knowingly paying a criminal under a convincing name.

## Credit transfers: batch and instant

A **credit transfer** is the payer pushing money to the payee.

- **Batch** credit transfers are collected during the day and exchanged between banks at set **cut-offs**. They settle in the next cycle, which can be hours or days. Until a cut-off passes, the sender can often **cancel**. They usually allow higher limits and run on business days.
- **Instant** credit transfers settle within seconds, at any hour, any day. The money is available to the payee immediately and the payment is **final**: there is no cancel button. Limits are usually lower, and the receiving bank must support the service.

Because an instant payment cannot be taken back, banks do their checks **before** it is sent: the number, the name, the limit, and warnings for new payees and large amounts.

## Recall and return

If a transfer went to the wrong place, the sender's bank can send a **recall** request to the receiving bank. The receiving bank decides. For a genuine error it will often ask the payee and return the money if they agree. For fraud the chance depends on **speed**: criminals move money on within minutes through other accounts, so a late recall may recover little or nothing.

A payment can also be **returned** by the receiving side, for example because the account is closed or the details are wrong. The money comes back to the sender, usually a day or more later for batch payments.

## Direct debit: the payee pulls

In a **direct debit** the payee collects money from the payer's account under a **mandate**, an authority the payer gave. It suits bills and subscriptions where the amount varies. The protections are different from a credit transfer:

- The payer can **cancel the mandate** at any time, and later collections are rejected.
- Many schemes give a **no-questions refund window** (here 56 days) for collections the payer disputes, and a longer period for unauthorised ones.
- The payee must follow rules on notice of amount and date, and a collection above the agreed maximum is rejected.

## Payments started by an app

Open banking lets a regulated third party ask your bank to make a payment on your behalf, with your **consent**. See [Open banking payments and transfer fraud](/knowledge/open-banking-payments-and-transfer-fraud).

## Settlement and the money's journey

Banks do not send each payment one by one. Batch payments are **netted**: each bank pays or receives one balance per cycle through a central bank or settlement system. Instant payments are usually settled in near real time, or the banks pre-fund a buffer. For the same idea in the card world, see [Settlement, routing and what an acquirer does](/knowledge/settlement-routing-and-the-acquirer).

## Comparing A2A with cards

- **Cost**: usually lower than cards, because there is no interchange.
- **Speed**: instant is faster than card settlement to a merchant.
- **Protection**: weaker. There is no card-style chargeback for a purchase that goes wrong, so scams and disputes rely on bank rules and local law.
- **Fraud shape**: far more **authorised push payment** fraud, where the customer is tricked into sending the money.

Good A2A systems therefore put the safety in **before** the payment: checks, delays, warnings and clear payee names.` });

pages.push({ slug: "open-banking-payments-and-transfer-fraud", title: "Open banking payments and transfer fraud", category: "Concepts", summary: "How a payment started by an app works with bank consent, why the app never sees your login, the common push-payment scams and the defences that work.", markdown: `**Open banking** lets a customer allow a regulated third party to use their bank account. For payments, a **payment initiation** provider asks the customer's bank to send a transfer, so a shop can be paid by bank transfer without handling the customer's bank login. This guide explains the flow and then looks at the fraud that surrounds bank transfers. Practise in the [Account-to-account transfers lab](/labs/transfers).

## The flow

1. **The app asks.** At checkout the customer picks "pay by bank". The shop's provider sends a payment request to the customer's bank: amount, payee, reference.
2. **Redirect.** The customer is sent to their own bank's app or site.
3. **Consent.** The bank shows what is being requested: who, how much, and that it is a one-off payment. The customer **approves with their usual strong authentication** or refuses.
4. **Payment and status.** The bank makes the transfer, usually instant, and tells the provider whether it was accepted, so the shop can release the goods.

The provider **never sees the customer's bank credentials**. Consent is limited to what was shown, and it **expires** if the customer does not act quickly.

## Why merchants like it

Lower cost than cards, quick confirmation, and no card number to protect. For customers it can be fast, but they give up the card's dispute rights unless the provider or bank offers its own protection.

## Variable and recurring payments

A customer can give a longer consent for repeated payments up to a **limit**, such as a monthly bill. The limit and the payee are agreed at the start, and the customer can withdraw consent in their bank app.

## Authorised push payment fraud

Most losses on bank transfers are not hacks. The customer is **tricked into authorising** the payment. Common patterns:

- **Safe account scam.** A caller says to be the bank or the police and tells the customer to move money to a "safe account". The bank never does this.
- **Invoice or supplier change.** An email says a supplier's bank details have changed. The next invoice goes to a criminal.
- **Investment and romance scams.** Promises of guaranteed returns or a long online relationship, followed by requests for money.
- **Purchase scams.** A cheap item is offered, but the seller insists on a bank transfer to "hold it" and refuses a protected payment.
- **Impersonation of a friend or family member** by message.

## Defences that work

For the **customer**: stop when you are rushed, told to ignore warnings or told to lie to your bank. Confirm bank details by a number or address you already trust, never one in the message. Prefer a payment method with protection for purchases from people you do not know.

For the **bank or provider**:

- Run the **payee name check** and show the result clearly.
- Show a **warning** that matches the likely scam, not a generic one.
- Add **friction** to risky payments: a new payee, a large amount, a change from normal behaviour. Friction can be a pause, a question or a short delay for the first payment to a new payee.
- Watch **receiving accounts**: new accounts that receive many payments and move them out quickly are mule accounts.
- Make **recall and reporting** fast and clear, because minutes matter.

## Who pays when it goes wrong

Rules differ by country. Some regions require banks to **reimburse** victims of authorised push payment fraud in certain cases, with conditions such as the customer acting with care and reporting promptly. Others leave much of the loss with the customer. Always check the rules where you operate. In the lab, the "Would you send it?" scenarios practise the warning signs, and a successful instant scam shows that recovery is often partial or nil.

For how a payment can be disputed afterwards on a card, see [Chargeback defence and evidence](/knowledge/chargeback-defence-and-evidence). For the QR version of the same risks, see [QR fraud and safe scanning](/knowledge/qr-payment-fraud-and-safe-scanning).` });

pages.push({ slug: "ussd-and-mobile-money", title: "USSD and mobile money", category: "Concepts", summary: "How a USSD session works, what a wallet menu looks like, agents and cash-in and cash-out, limits, lost replies and reconciliation.", markdown: `**USSD** (unstructured supplementary service data) is a feature of mobile networks that lets a phone open a short text session with a service by dialling a code such as *123#. It needs no app, no data connection and no smartphone. That made it the base of **mobile money** in many countries, where a large share of people have a phone but no bank account. Drive one in the [USSD mobile money lab](/labs/ussd).

## How a session works

When you dial the code, your phone sends it to the mobile network, which passes it to the service's server. The server replies with text, the phone shows it, and each reply you type goes back the same way. The phone is just a keypad and a screen. **The server keeps the state**: which menu you are on and what you have typed so far. That is why a session has a **timeout** of a minute or so, and why a dropped connection loses your place.

Screens are **short**. The limit is around 182 characters, so menus are terse and each step asks one thing: pick an option, enter a number, enter an amount, confirm, enter your PIN.

## A typical wallet menu

1. Balance.
2. Send money to a phone number.
3. Buy airtime.
4. Pay a merchant using a short code on the till.
5. My account: history and change PIN.

Sending money usually asks for the number, the amount, a **confirmation screen that shows the fee**, then the PIN. Nothing moves until the PIN is accepted.

## Mobile money in brief

A mobile money **wallet** is an account held by a provider and tied to a phone number. Money enters and leaves through **agents**: small shops or kiosks that take cash and credit the wallet (**cash-in**) or pay out cash against the wallet (**cash-out**). Between wallets, money moves instantly inside the provider's own ledger. Providers hold matching funds in a **trust account** at a bank, and settle with banks and other providers separately. Many also connect to bank accounts, pay bills and take merchant payments.

## Limits and controls

- **Per-transaction and daily limits** cap loss and meet regulation.
- **PIN with a retry limit.** Three wrong tries lock the wallet; unlocking needs an agent who checks identification.
- **Know-your-customer tiers.** Lightly verified wallets get low limits; fully verified ones get higher limits.
- **Duplicate protection.** If the same payment is sent twice within moments, a good menu asks "send again?" rather than paying twice.

## When the reply is lost

A session can fail after the money has moved: the provider posted the payment but the confirmation never reached the phone. The customer sees nothing and may send again. The right habit is: **check your last transactions first**. The provider's side should be **idempotent**, so retries with the same reference do not pay twice. See [Idempotency and safe retries](/knowledge/idempotency-and-retries) for the same idea in APIs.

## Reconciliation

The provider's ledger, the agents' cash positions and the bank trust account must agree every day. Cash-in increases wallet money and decreases the agent's e-float; cash-out does the reverse. Differences are investigated like any reconciliation break. See [Clearing, settlement advice and reconciliation](/knowledge/clearing-settlement-advice-and-reconciliation).

## How it compares

- **vs app**: USSD works on any phone and without data, but is slower, text-only and less flexible.
- **vs SMS banking**: USSD is interactive within one session; SMS is one message at a time and cannot carry a secure PIN entry as safely.
- **vs card**: no card, and the rights come from the provider's terms and local mobile money regulation.

Next: [Mobile money safety](/knowledge/mobile-money-safety).` });

pages.push({ slug: "mobile-money-safety", title: "Mobile money safety", category: "Concepts", summary: "SIM swap, PIN safety, phishing by text, reversal scams, agent risks, and the controls providers should apply.", markdown: `Mobile money moves real money over simple channels, so criminals target the weakest links: the SIM card, the PIN, the agent and the customer. This guide covers the main risks and the controls that reduce them. Try them in the [USSD mobile money lab](/labs/ussd).

## SIM swap

A **SIM swap** happens when a criminal persuades the mobile operator (or bribes a shop employee) to move your number to a new SIM that they hold. Your phone loses service and the criminal now receives your calls and texts, including one-time codes. With a PIN they have watched or guessed, they can empty the wallet from their handset.

Signs: sudden "no service", a text saying a SIM was replaced, or alerts you did not expect.

What helps:

- **A hold on sending** for a period after a SIM change, with an alert to the customer on another channel. In the lab, turn this on and compare the outcome.
- **Operator checks** before a SIM is replaced: identification, a call to the old number and a waiting period.
- **Quick reporting**: if service drops without reason, use another phone to call the provider at once and block the wallet.

## PIN safety

- Choose a PIN that is **not** a birthday, repeated digits or a sequence. A good system rejects weak PINs.
- **Never say it aloud** and never give it to an agent, a "support" caller or a friend. A real provider never asks for it.
- **Shield the keypad** in shops and queues. Shoulder-surfing plus a swapped SIM is a common combination.
- Change it if you think it was seen. Wrong tries lock the wallet, which protects you from guessing.

## Phishing by text and call

Messages say your wallet will close, you have won a prize or a transfer was sent by mistake and must be returned. Some include a code to dial. Dialling can start a transfer or give the sender your account details. Treat any message that **urges you to act fast** as suspect. Contact the provider using a number you already trust, and never reply with a PIN.

A **reversal scam** is common: a criminal sends you a genuine payment "by mistake", then asks you to send it back. The first payment may later be reversed after your refund has gone. Ask the provider to handle a mistaken payment, not the sender.

## Agents

Agents are the human link. Risks include an agent who asks for your PIN, who takes extra fees, who cashes out without proper checks, or who is impersonated. Check the agent's code on the sign, enter your own PIN on your own phone, and keep the receipt message. Providers watch agents for unusual cash-in and cash-out patterns and may limit float.

## Lost replies and double payments

If a payment froze or showed no result, **check your last transactions before trying again**. Sending twice can pay twice. Providers help with a duplicate check and by making their side idempotent.

## What providers should do

- Enforce **limits**, **PIN lockouts** and **weak-PIN rejection**.
- Hold or limit activity after a **SIM change** and alert the customer.
- Watch for **mule wallets** that receive many small payments and cash out quickly.
- Check **agent behaviour** and train agents.
- Offer a simple way to **report**, freeze and recover.
- Keep **logs** so a disputed payment can be traced without storing the PIN.

## If something goes wrong

Act in minutes. Call the provider from another phone, block the wallet and SIM, report to the operator and the police if it was fraud, and keep the messages. For how payments are matched afterwards, see [Clearing, settlement advice and reconciliation](/knowledge/clearing-settlement-advice-and-reconciliation).` });

pages.push({ slug: "how-emv-3d-secure-works", title: "How EMV 3-D Secure works", category: "Concepts", summary: "The roles, the messages and the order of events in an EMV 3-D Secure authentication, from checkout to authorisation.", markdown: `**3-D Secure** is a check that happens between checkout and authorisation. The issuer is asked whether the person paying is the cardholder, and the answer travels with the payment. This guide walks through the parts and the order. Try each flow in the [3DS Assurance lab](/labs/3ds).

## Who does what

- The **3DS Requestor** is your site or app.
- The **3DS Server** speaks the protocol for you. It is usually run by your gateway or a specialist provider.
- The **Directory Server** is the card network's switch. It finds the right issuer from the card number.
- The **ACS** is the issuer's access control server. It weighs the risk and decides.

## The order of events

1. Your checkout collects the card and as much buyer and device data as it can.
2. Optionally, a hidden issuer page runs in the buyer's browser to read device signals (the 3DS Method).
3. The 3DS Server sends an **authentication request** (AReq) through the Directory Server to the ACS.
4. The ACS answers (ARes). Status **Y** means authenticated silently. **C** means a challenge is needed. **N**, **R** and **U** are denied, rejected and unavailable. **A** means an attempt was recorded.
5. If a challenge is needed, the buyer is sent to the issuer's page or screen (CReq and CRes) and answers it.
6. The ACS sends the final **result** (RReq) to the merchant side. Trust this message.
7. You authorise the payment through your acquirer and pass on the authentication value, the ECI and the directory server transaction ID.

## Three channels

- **Browser**, where the buyer is on a web page.
- **App**, where an SDK inside your app collects the data and shows the challenge.
- **Merchant-initiated (3RI)**, where nobody is at a screen, for example a later subscription payment that refers back to an authenticated first payment.

## Why it matters

Fully authenticated payments normally move fraud liability to the issuer. Without the proof you pass at authorisation, you lose that protection. Authentication is also a conversion problem: every challenge costs some buyers. The rest of this series covers how to reduce friction without losing safety.

## Versions

Version 2.2 or newer is the sensible target. Newer versions carry more data for the issuer, including token details and richer recurring-payment fields, and add smoother flows for out-of-band approval. Check your provider's supported versions rather than assuming.` });
pages.push({ slug: "frictionless-challenge-and-risk-data", title: "Frictionless, challenge and risk data", category: "Concepts", summary: "How an issuer decides between a silent approval and a challenge, which data helps, and how to avoid unnecessary friction.", markdown: `Every authentication ends either **frictionless** (the buyer sees nothing) or with a **challenge** (the buyer proves who they are). The issuer chooses, based on the data you send and what it already knows. Play the issuer's role in the [3DS Assurance lab](/labs/3ds).

## What the issuer weighs

- **Device**: has this device been used with this card? Is the browser familiar?
- **Amount**: is it in the cardholder's normal range?
- **Place**: does the device location match the billing country?
- **Speed**: many attempts in a short time looks like card testing.
- **Account changes**: a password reset or a new delivery address just before a big order is a sign of account takeover, even on a known device.
- **History and tokens**: a long history or a phone-wallet token is a strong comfort signal.

## What you can do

- Send the full cardholder set: name, email, phone, billing and shipping address. Real values only. Placeholders and guesses reduce trust.
- Send complete device data from the browser or SDK.
- Use a current protocol version.
- Authenticate the first payment of a subscription properly, and link later merchant-initiated payments to it.
- Do not force a challenge on every order. Reserve it for orders you judge risky.

## Reading the trade-off

Approving a fraudulent payment costs the full loss and a chargeback. Challenging a genuine buyer costs a share of them, who leave. Declining a genuine buyer loses the sale and may lose the customer. The right setting for each payment is the cheapest mistake, not the most cautious one.

## Measure it

Track challenge rate, completion rate and abandonment by issuer, plus the fraud rate on exempted payments. Change one setting at a time so you can see what helped.` });
pages.push({ slug: "out-of-band-and-decoupled-authentication", title: "Out-of-band and decoupled authentication", category: "Concepts", summary: "How banking-app approval works, why it loses payments on phone browsers, how to fix it, and when decoupled authentication is used.", markdown: `Many issuers now confirm payments in their banking app instead of by text. This is called **out-of-band** authentication, because the confirmation happens on a different channel from the checkout. See both flows in the [3DS Assurance lab](/labs/3ds).

## The normal flow

The buyer sees the issuer's frame, which says to open the banking app. They approve there with a fingerprint or face, and the result reaches the merchant side from the issuer.

## The phone-browser problem

When the buyer is in a mobile browser and the banking app is on the same phone, three things can go wrong. The browser may pause or drop the page while the app is in front. The buyer may forget to come back or may not find the tab. And a design that needs a Complete button press can time out even though the buyer approved.

Merchants and issuers sometimes see lower success on this path, with the issuer reporting a timeout while the merchant never learns the buyer approved.

## Fixes

- Have the issuer deliver the result directly to the merchant, so the order can finish without the buyer's return trip. This is the strongest fix.
- Show a countdown so the buyer knows how long they have.
- If no push message arrives, offer a clear way to open the app manually.
- Keep the checkout able to resume when the result arrives late.
- Newer protocol versions add smoother hand-offs between the merchant app and the banking app.

## Decoupled authentication

Decoupled authentication is a separate path for when the normal challenge page cannot be used: the device has no suitable screen, the issuer's challenge service is unavailable, a challenge cannot finish, or the buyer is not present. The issuer contacts the buyer another way (a push, a text, an email or a call) and reports back later. You set how many minutes you will wait. It is the only way to challenge a merchant-initiated payment.

Plan for the wait: show the buyer what to expect, and decide what you do when the time runs out. Treat a timeout as not authenticated.` });
pages.push({ slug: "exemptions-sca-and-liability", title: "Exemptions, SCA and liability", category: "Concepts", summary: "Which payments may skip a challenge, who carries the fraud when they do, and how to use exemptions without raising your loss.", markdown: `European rules on **strong customer authentication (SCA)** ask for two of three factors on most online payments: something the buyer knows, has or is. EMV 3-D Secure is the usual way to meet this. The rules also allow some payments to skip it. Run the numbers yourself in the strategy simulator of the [3DS Assurance lab](/labs/3ds).

## Common exemptions

- **Low value**: small payments, within limits that the rules set.
- **Trusted beneficiary**: a merchant the buyer has added to a trusted list at their bank.
- **Recurring**: later payments of the same amount to the same merchant after an authenticated first payment.
- **Secure corporate**: business payments made through dedicated, secure processes.

Details, limits and who may apply them vary by region and change over time. Check the current rules and your provider's guidance before relying on one.

## The catch

An exempted payment does not get the **liability shift**. If it turns out to be fraud, the loss falls on the merchant side, not the issuer. An exemption removes friction but also removes protection.

The issuer can still decide to challenge an exempted payment. Be ready for that.

## Using exemptions well

1. Start with a payment type where your fraud rate is very low, such as recurring payments.
2. Monitor fraud on exempted payments separately.
3. Set a stopping point: if the fraud rate crosses it, stop requesting the exemption.
4. Never use an exemption in place of good data. Rich data gives silent approvals with the liability shift intact.

## Not every payment needs it

Payments outside the scope of the rules, such as merchant-initiated payments or some non-European transactions, follow different rules. Use the readiness check in the lab to see which of your flows need what.` });

pages.push({ slug: "debit-and-credit-transaction-types", title: "Debit and credit transaction types", category: "Concepts", summary: "Every card transaction type, split into money leaving the cardholder (debit) and money coming back (credit), and how to choose between void and refund.", markdown: `Card payments use the words debit and credit in two different ways. This guide sets them apart and then goes through every transaction type. Try them in the [Transaction types lab](/labs/types).

## Two meanings

A **debit card** or **credit card** is the kind of card. A **debit transaction** or **credit transaction** is the direction of money. A debit transaction takes money from the cardholder. A credit transaction gives it back or cancels a debit. A refund on a debit card is still a credit transaction.

## Debit side: money leaving the cardholder

- **Purchase**: authorise and capture together, for goods handed over now.
- **Pre-authorisation**: reserve money when the final amount is unknown, for example a hotel or rental.
- **Incremental authorisation**: raise an open hold.
- **Completion**: collect what was spent, no more than the hold. The difference is released.
- **Tip adjustment**: add a tip while the sale is still open.
- **Cash advance**: cash against a credit card, with a fee and interest from day one.
- **Cashback**: cash handed over with a purchase.
- **Quasi-cash**: something as good as cash, such as casino chips. It costs more.
- **Recurring or instalment**: later payments the merchant starts under stored consent.
- **Account verification**: a zero-amount check. No money moves.

## Credit side: money coming back, and undo

- **Refund**: money back after a sale has cleared.
- **Original credit**: money sent to a card with no earlier sale, for example a payout.
- **Chargeback**: the issuer takes money back from the merchant after a dispute.
- **Representment**: the merchant's answer to a chargeback, with evidence.
- **Void**: cancel before clearing. No money moves.
- **Reversal**: a technical undo for a transaction that did not complete cleanly.

## Void or refund?

Ask one question: has it settled? Before settlement the amount is only a hold or an open sale, so void it. It is free, fast and the buyer's hold simply drops. After settlement money has moved and the only way back is a refund, which costs effort and often the original fee. A reversal is the same effect as a void but sent by the system when something failed, not by a person who changed their mind.

## What goes wrong

- Refunding a payment that has not settled, which leaves two debits to chase.
- Forgetting a reversal after a time-out, leaving a hold for no goods.
- Adding a tip after the batch closes.
- Collecting more than the hold in a completion.
- Treating a quasi-cash sale like a normal one and being surprised by the fee.

## Following the money

Think in four numbers: what the cardholder can spend, what is held, what the merchant is owed but not yet paid, and what the merchant has been paid. The lab shows each type as a ledger over those four.` });

pages.push({ slug: "credit-card-account-lifecycle", title: "Credit card account lifecycle", category: "Concepts", summary: "How an issuer runs a credit card account from the first statement to recovery, delinquency or write-off, and where each rule bites.", markdown: `So far the platform has followed a payment from the merchant's side. This guide follows the issuer's side: how a credit card account behaves month after month. Run it yourself in the [Card account lifecycle lab](/labs/account).

## The shape of an account

An account has a **credit limit**, rates, fees and a set of rules. Each month a **billing cycle** ends with a **statement**. The statement shows the balance, the interest and fees billed, the **minimum payment** and the **payment due date**. Between statements the account collects purchases, cash advances and payments.

## A month in the life of an account

1. **Transactions arrive.** An authorisation first reserves credit (open-to-buy goes down), then the posted transaction replaces the hold.
2. **Interest accrues daily** on the balances that earn it.
3. **The statement is cut.** Interest and fees are billed, the minimum is set.
4. **The customer pays.** The payment is applied to fees, interest and balances in a rule-based order.
5. **The due date arrives.** If the minimum was not paid, a late fee follows, grace is lost and delinquency starts counting.

## The paths an account can take

- **Pays in full every month.** Retail purchases cost no interest. Only cash advances and fees cost money.
- **Pays the minimum.** The account stays current but loses grace, so new purchases start accruing interest at once.
- **Pays late.** A late fee, a lost grace period and sometimes a note on the credit file.
- **Stops paying.** The account moves through stages (late, delinquent at 30 days, seriously delinquent at 60, and a last stage at 90 or more). Cash is blocked first, then all spending, then the card is closed. At the last stage many issuers stop charging interest and fees and pass the account to collections or write it off.
- **Falls behind and recovers.** Enough payments to clear the overdue amount return the account to current.

## Closing the books

Issuers close each day after all transactions are in, and run the heavier work on statement and due dates. Once a day is closed, nothing more may post to it, and closings can only be undone in reverse order. This discipline is what makes the monthly figures repeatable and auditable.

## What to remember

Rules vary by product, country and regulator. The lab uses invented rates and thresholds so you can see the shape of the rules without a real product's numbers.` });
pages.push({ slug: "interest-grace-and-minimum-payments", title: "Interest, grace and minimum payments", category: "Concepts", summary: "How daily interest is worked out, why grace matters, why cash is different, and why a good minimum payment must cover interest and fees.", markdown: `Interest and the minimum payment look simple and are the source of most confusion about credit cards. This guide explains each step. Check your own numbers in the [Card account lifecycle lab](/labs/account).

## Daily interest

For each day, the balance that earns interest is multiplied by the annual rate and divided by the **year base** (360 or 365 days, set by the product). The days are added up over the cycle and billed on the statement. For example, 1,000 at 18 percent on a 365-day year earns about 0.49 a day, so about 15.29 over 31 days.

A product may instead use a monthly method that treats every month as 30 days. In a 31-day month that gives a slightly lower figure (14.79 for the same balance). Neither is wrong. The method is part of the terms.

## Grace

A **grace period** makes new retail purchases interest-free as long as the previous statement was paid in full by the due date. Miss that and you lose grace for the whole cycle: interest runs on the retail balance too, including purchases made earlier in the cycle.

## Why cash is different

**Cash advances** accrue interest from the day the cash is taken, usually at a higher rate, and usually with a fee. There is no grace, whatever you paid last month.

## What earns interest

The balance that earns interest is not always the whole balance. A product may include or exclude billed interest and fees, and amounts under dispute are normally left out while the dispute is open. The lab's model charges interest only on cash and retail principal.

## The minimum payment

A good minimum is built from three parts: a flat floor or a percentage of principal, plus the interest and fees billed this cycle, plus anything already past due, never more than the whole balance. The second part is the important one. If a minimum is smaller than the new interest and fees, then paying it still lets the balance grow.

## What it means in practice

- Paying in full is the cheapest way to use a card.
- Paying the minimum keeps the account current but removes grace.
- Cash advances cost more even if you pay on time.
- A payment applied to the cheap balance first leaves the expensive one running.` });
pages.push({ slug: "delinquency-collections-and-charge-off", title: "Delinquency, collections and charge-off", category: "Concepts", summary: "What happens to a credit card account when payments stop: stages, fees, restrictions, recovery and write-off.", markdown: `When a cardholder stops paying, the account does not fail all at once. It moves through stages, and the issuer's rules change at each one. See the stages in the [Card account lifecycle lab](/labs/account).

## How delinquency is counted

The clock starts at the first due date that was missed. **Days past due** is the number of days since that date. If a later payment clears the overdue amount, the clock resets. If the customer pays only part, it keeps running.

## The stages

A common ladder looks like this.

- **Late (1 to 29 days).** A late fee, and the grace period is lost.
- **Delinquent (30 days).** Cash may be blocked and the account may be reported to credit bureaus.
- **Seriously delinquent (60 days).** All spending is blocked.
- **Final stage (90 days or more).** The card is closed. Many issuers stop charging interest and fees. The account moves toward collections or charge-off.

Thresholds and actions vary by product and by law.

## Overlimit

Interest and fees can push the balance past the limit even when the customer stops buying. An overlimit fee may follow, and the next minimum includes the amount over the limit.

## Recovery

An account that has fallen behind can return to current when the customer pays at least the overdue amount. Some issuers then **reage** the account, which means they treat it as current again after enough on-time payments.

## Collections

The issuer, or a collection agency, contacts the customer, offers payment plans and may settle for less than the full balance. The rules on how and when customers can be contacted are set by law.

## Charge-off

A **charge-off** is an accounting decision: the issuer treats the unpaid balance as a loss. It does not cancel the debt. Interest and fees normally stop, the credit limit is set to zero, the account is reported accordingly, and the debt may still be pursued or sold. Some issuers also write off very small balances automatically, and refund very small credit balances.

## What it means for product design

Each stage is a lever. Earlier action keeps more customers from going further down. Too aggressive loses good customers who had one bad month. The lab lets you see where a missed payment leads and how long recovery takes.` });

pages.push({ slug: "how-marketplace-payouts-work", title: "How marketplace payouts work", category: "Concepts", summary: "How a platform collects buyer payments and pays sellers: balances, fees, delays, schedules and verification.", markdown: `A marketplace takes the buyer's money and owes most of it to a seller. This guide follows that money from sale to bank account. Try it in the [Payouts lab](/labs/payouts).

## The seller balance

For each seller the platform keeps a balance with three parts.

- **Pending**: sales that have not yet cleared.
- **Available**: money that can be paid out now.
- **Reserved**: money held back as protection.

## From sale to payout

1. A buyer pays. The platform records the sale and takes its **commission**, often a percentage plus a fixed fee.
2. The rest becomes pending, then available after a **settlement delay** of a few days.
3. On the **payout schedule** (daily, weekly, monthly or on request) the available balance is sent to the seller's bank account, if it is above the **minimum payout** and the seller is **verified**.

## Why wait

Between the sale and the payout, a buyer can ask for a refund or dispute the charge. Money that has not left the platform can cover those. Money that has already gone cannot.

## Verification

Before paying, the platform checks who the seller is and that the bank account is theirs. Until then it holds the money. This protects against fake sellers and stolen identities but delays honest ones, so platforms try to make verification quick.

## Choices a platform makes

- **Delay**: shorter pleases sellers, longer protects the platform.
- **Schedule**: more frequent is easier for sellers and costs more in transfer fees.
- **Instant payouts**: sent at once for a fee, normally only for trusted sellers.
- **Fees**: how the commission is built and whether it is returned on a refund.

## Failed payouts

A payout can fail at the bank. For a temporary failure, such as a time-out, retry with the same reference so it cannot be paid twice. For a permanent one, such as a closed account or a name mismatch, ask the seller for new details instead of retrying.` });
pages.push({ slug: "payout-risk-reserves-and-negative-balances", title: "Payout risk, reserves and negative balances", category: "Concepts", summary: "How refunds and chargebacks after a payout create risk for platforms, and how reserves, holds and monitoring reduce it.", markdown: `Paying sellers is where a platform takes on risk. The buyer can still dispute a payment after the seller has been paid. See it happen in the [Payouts lab](/labs/payouts).

## How a negative balance happens

A seller sells 1,800 and is paid out the same day. Two weeks later a chargeback arrives for 1,500 plus a dispute fee. The balance is empty, so it goes negative: the seller owes the platform. The platform can try to recover it from future sales, ask for repayment, or lose it.

## What reduces the risk

- **A settlement delay** keeps money on the platform longer, so refunds and disputes arrive while it can still cover them.
- **A rolling reserve** holds back a share of each sale for a fixed time. Later chargebacks are taken from the reserve first.
- **Verification** stops fake sellers from being paid at all.
- **Holds for review** when behaviour changes sharply: a big jump in volume, a new category, a changed bank account.
- **Limits on first payouts** while a seller has no history.
- **Dispute monitoring**: sellers with high dispute rates get higher reserves or longer delays.

## The trade-off

Every control costs the honest seller something. A longer delay or higher reserve means slower cash. The aim is to apply the cost where the risk is, not to everyone.

## Order of recovery

When a debit arrives, the usual order is available balance, then reserve, then pending funds. Only what remains makes the balance negative. Some platforms then block further payouts until it is cleared.

## Card network pressure

A platform that carries many disputes can be put under monitoring by card networks, so controlling seller risk is also about keeping the platform's own card acceptance.` });
pages.push({ slug: "how-buy-now-pay-later-works", title: "How buy now, pay later works", category: "Concepts", summary: "Pay in four and monthly plans, who earns what, and how the schedule and cost of credit are worked out.", markdown: `Buy now, pay later splits a purchase into instalments. This guide explains the two common plan types and the money behind them. Build one in the [BNPL lab](/labs/bnpl).

## Two plan shapes

**Pay in four.** A quarter at checkout, then three instalments about two weeks apart. The buyer usually pays no interest.

**Monthly plans.** A larger order spread over three, six or twelve months, with interest. Each payment is the same size. Early payments are mostly interest, and later ones mostly principal.

## Who pays whom

The merchant is paid up front, less a **merchant discount fee** (a percentage of the order). The provider then collects the instalments from the buyer and carries the risk of non-payment.

On pay in four the provider earns only from the merchant. On monthly plans it also earns interest. Late fees add a small extra, usually capped at a share of the order.

## Working out a monthly plan

The payment is the order amount times the monthly rate, divided by one minus the rate-adjusted factor for the number of months. For a 600.00 order over six months at 19.9 percent a year, each payment is about 105.88 and the interest over the plan is about 35.31.

## Returns

A return reduces what is still owed first. If the buyer has already paid more than the new total, the excess goes back to their card.

## Why merchants offer it

BNPL can raise conversion and basket size. The cost is the discount fee, which is usually higher than a card fee.

## What to remember

Rules on BNPL differ by country and are changing. In some places it is treated as consumer credit, with affordability and disclosure obligations. The lab shows how the money works, not the legal position.` });
pages.push({ slug: "bnpl-risk-returns-and-stacking", title: "BNPL risk, returns and stacking", category: "Concepts", summary: "How providers judge affordability, why stacking is dangerous, and how late payments and returns change the picture.", markdown: `A BNPL provider carries the risk from checkout until the last instalment. This guide covers how it judges that risk. Test decisions in the [BNPL lab](/labs/bnpl).

## Affordability

A simple test compares what the customer already pays each month, plus the new plan, with their income. Under about 35 percent, approve. Between 35 and 45 percent, offer a smaller plan. Above that, decline. A real lender also uses credit data and its own rules. The point is to check whether the plan fits, not just whether the customer is likely to pay.

## Stacking

**Stacking** is taking several plans at once, perhaps with several providers, so no one sees the full picture. Three or more open plans, or a burst of new plans in a week, is a risk flag.

## Missed payments

A missed instalment brings a late fee within a cap, may pause further plans and may be reported. For the provider it is a cost, because the merchant was already paid up front.

## Returns

A return reduces what is still owed first. If the buyer has paid more than the new total, the excess goes back to their card. A full return cancels the rest of the plan.

## Fraud

A fraudster can use a stolen identity to open a plan and have the goods delivered. Providers treat early missed payments on a new account, and unusual delivery addresses, as fraud signals.

## Controls

- Limit the number of open plans.
- Offer smaller plans instead of a flat decline when it makes sense.
- Pause new plans after a miss.
- Share data on open plans where the law allows.
- Watch for plans opened and abandoned in quick succession.` });

pages.push({ slug: "how-card-verification-values-work", title: "How card verification values work", category: "Concepts", summary: "What the 3 digits on a card are, how they are computed from the card data, and why CVV1, CVV2 and iCVV differ.", markdown: `A card verification value is a short code that proves the card data was made by someone who holds a secret key. A thief who copies the card number and expiry cannot compute it, because the key never leaves the issuer's security module.

## What goes in

The inputs are the card number, the expiry date (year then month) and a three-digit service code. The result depends on a secret **card verification key**, which is a double-length triple DES key.

## The calculation

1. Join card number, expiry and service code, then pad with zeros to 32 hexadecimal digits.
2. Split into two 16-digit blocks.
3. Encrypt block 1 with the left half of the key (single DES).
4. XOR the answer with block 2.
5. Encrypt that with both key halves (triple DES).
6. Decimalise: read the result left to right and take the first three digits from 0 to 9. If fewer than three are found, take the letters A to F as 0 to 5.

The Cryptography lab shows every one of these steps with its working values.

## Three flavours

- **CVV1** protects the magnetic stripe and uses the real service code.
- **CVV2** is printed on the card for online payments. It uses the same method with the service code replaced by 000, so a stripe value cannot be turned into a printed value.
- **iCVV** protects the stripe copy stored on a chip. It uses 999, so a copied chip image cannot be written to a stripe and used there.

## Why separate values matter

Each flavour answers a different attack. If the stripe copy and the printed value were the same, a shop that stored one could be used to forge the other. The service code swap makes each value useless outside its place.

## Where it is checked

The issuer's host sends the card data and the received value to its security module and gets back a match or no match. The key stays inside the module. When a check fails the real module says only that it failed; the lab shows the expected value so you can see what went wrong.

## Limits

A card verification value stops forged cards made from stolen numbers. It does nothing against a customer whose real card is stolen, or against a shop that keeps the printed value after the payment. That is why standards forbid storing it.` });

pages.push({ slug: "how-pins-are-verified-and-protected", title: "How PINs are verified and protected", category: "Concepts", summary: "PIN verification values, PIN blocks, shared transport keys, translation and PIN change, in plain steps.", markdown: `A PIN must never travel or be stored in clear. Two ideas make that possible: a **PIN block** that is encrypted whenever it moves, and a **PIN verification value** that lets the issuer check a PIN without storing it.

## The PIN block

The PIN pad builds a 16-digit block before encrypting it. In the common basic format the PIN field is a zero, the PIN length, the PIN and filler digits. A second field holds zeros and the last twelve digits of the card number without its check digit. The two fields are combined with XOR, and the result is encrypted under a shared **PIN key**. Another format fills the PIN field with random letters so identical PINs do not give identical blocks.

Mixing the card number into the block means a captured block cannot be reused on a different card.

## The PIN verification value

When a PIN is set, the module builds a 16-digit input from eleven digits of the card number, a key index and the first four PIN digits. It encrypts that with a **PIN verification key** and decimalises the result to four digits. The issuer stores only that value.

To check a PIN later, the module opens the block, rebuilds the value and compares it with the stored one.

## The offset method

A second long-standing method stores something different. The module encrypts the card number (the validation data) under the PIN verification key and converts the result to digits with a **decimalisation table**, which maps each hex digit to a decimal digit. The first digits form a **natural PIN** that belongs to the card, not the customer. The issuer stores the digit-by-digit difference between the customer's chosen PIN and that natural PIN: the **offset**.

To check a PIN, the module rebuilds the natural PIN, adds the stored offset digit by digit (ignoring carries) and compares the result with the PIN from the block.

## Comparing the two

- **Verification value method**: the stored value is computed from the PIN, a key index and part of the card number. Changing a PIN means computing a new value. Only four digits are kept.
- **Offset method**: the natural PIN comes from the card number and key, and the stored offset is the difference. Changing a PIN means storing a new offset; the natural PIN never changes. The decimalisation table is part of the secret set-up, and a weak or exposed table makes guessing easier.

Both keep the PIN out of storage and both depend on a key that never leaves the security module.

## Translation

A cash machine network and an issuer rarely share a key. A **translate** command decrypts a block under the sender's key and re-encrypts it under the receiver's key inside the module. Nobody sees the PIN at any point.

## Changing a PIN

The old PIN is checked first. Only then is the new PIN's verification value produced and stored.

## What goes wrong

- **Wrong key**: the decrypted block looks like random data and fails the layout check. This is how a key mismatch between partners usually shows up.
- **Wrong card number**: the block opens to a different PIN, which then fails the comparison.
- **Short verification values**: with only four digits and a limited number of tries, a stolen value could be guessed, so issuers also count wrong attempts and lock the card.

The Cryptography lab lets you build a block, open it under the right and wrong keys, translate it and change a PIN.` });

pages.push({ slug: "emv-cryptograms-arqc-and-arpc", title: "EMV cryptograms: ARQC and ARPC", category: "Concepts", summary: "How a chip card proves itself online and how the issuer answers, with the key hierarchy behind it.", markdown: `When a chip card goes online, it sends a **cryptogram**: a short code that only the genuine card can make for that exact transaction. The issuer checks it, and answers with a cryptogram of its own. Both sides then know who they are talking to.

## The key hierarchy

Each issuer holds a secret **issuer master key**. From it, and from the card number and card sequence number, a **card master key** is derived and written into the chip when the card is personalised. For each transaction, the chip derives a fresh **session key** from the card key and its transaction counter.

Derivation matters because a key found in one card exposes nothing about other cards, and a session key exposes nothing beyond one transaction.

## The request cryptogram (ARQC)

The chip joins the transaction data (amount, other amount, country, terminal result bits, currency, date, type, a random number from the terminal) with card data (what the card supports, its transaction counter and its own risk result). It pads the data and computes a message authentication code with the session key. That 8-byte code is the request cryptogram.

## The issuer's check

The issuer's module rebuilds the card key, then the session key from the counter it received, recomputes the code and compares. A match shows the card is genuine and nothing in the data was changed. A different amount, date or counter gives a completely different code.

## The response cryptogram (ARPC)

If the issuer approves, it combines the request cryptogram with a response code, encrypts the result with the session key and sends it back. The chip recomputes it. A match shows the answer came from the real issuer, not from a device in between that is approving everything.

That two-way check is called **online mutual authentication**.

## Scripts

An issuer can also send commands to the card, for example to block an application. Each command carries a code made with a separate message authentication key so the card knows it is genuine.

## In the lab

The Cryptography lab runs each of these steps with invented keys and a simplified message layout, and lets you change a single digit to watch the cryptogram change.` });

pages.push({ slug: "offline-data-authentication-sda-dda-cda", title: "Offline data authentication: SDA, DDA and CDA", category: "Concepts", summary: "How a terminal with no connection checks a chip card using public key signatures, and what each method does and does not prove.", markdown: `Some payments are decided with no connection to the issuer. The terminal still wants to know the card is genuine. Public key cryptography allows that without sharing any secret with the terminal.

## The chain of trust

A scheme-level authority holds a private key. Its matching public key is loaded into every terminal. The authority signs a certificate for each issuer's public key, and each issuer signs the data or certificates for its cards. The terminal starts from the key it already trusts and works down the chain.

## Static data authentication (SDA)

The issuer signs a fixed block of card data. The terminal recovers the issuer key, hashes the card data itself and compares it with the signed copy.

What it proves: the data was signed by the issuer and has not been changed.

What it does not prove: that this card is the one that was signed. Anyone can copy the data and the signature to a fake card, and the check passes. That is the weakness.

## Dynamic data authentication (DDA)

The card has its own private key, kept secret inside the chip, and a certificate for the matching public key. The terminal sends a fresh random challenge; the card signs it. A copy has no private key, so it cannot answer, and a replayed old signature fails because the challenge is new each time.

What it does not cover: the transaction. A device between card and terminal could change the amount without breaking the signature.

## Combined authentication (CDA)

The card signs its challenge answer together with the cryptogram and a hash of the transaction data. The terminal compares what it sent with what the card signed. A changed amount is caught.

## Comparison

- SDA: data is genuine. A copy passes.
- DDA: the card is genuine. The amount is not protected.
- CDA: the card and the transaction data are protected.

The Cryptography lab runs all three against five attacks so you can see which one catches which. Its signatures use a simpler scheme than real cards do, so it teaches the idea, not the card formats.` });

pages.push({ slug: "merchant-risk-onboarding-and-monitoring", title: "Merchant risk: onboarding and monitoring", category: "Concepts", summary: "How a payment company scores a merchant when it joins, applies its own rules, and keeps watching because losses arrive late.", markdown: `Approving a merchant is not a one-time decision. A platform or acquirer is on the hook for what the merchant does after approval: refunds, disputes and sometimes disappearing with customers' money. Merchant risk is the practice of scoring that exposure and acting on it.

## What goes into an onboarding score

- **Who they say they are**: company name, registration, owners, how long the company has existed, whether the website matches the declared business. This is often called know your business.
- **What they plan to do**: type of business, expected monthly volume, typical basket size, share of cross-border sales.
- **Where they are**: country risk band.
- **Screening results**: checks on owners and directors.

Each signal adds points. The total is a score, grouped into bands such as low, medium, high and severe. Good systems also show the top few signals behind the score and a reason code for each.

## Policy turns a score into action

The score alone does nothing. A **policy** maps each band to actions, and each client sets its own appetite:

- approve as is
- approve but ask for enhanced checks
- send to an analyst
- hold a **reserve** (a percentage of sales kept for some days)
- delay settlement
- freeze payouts
- reject

Clients also write exceptions: for example, reject any online gaming merchant scoring above 60, whatever the policy says.

## Why monitoring matters

Chargebacks usually arrive weeks after the sale. A merchant that looks fine on day one can ramp up volume, change its payout bank account and vanish before the first dispute lands. So platforms rescore on events: a volume spike, a jump in basket size, a surge in declines, a new country, a changed payout account, or the chargeback ratio rising.

Because the disputes themselves are delayed, the early signals (volume, basket size, payout changes) matter more than the late one.

## Money is the lever

The practical defence is control over timing and amount: hold a reserve, delay settlement, or freeze payouts. A merchant who has already been paid cannot repay what they have taken.

## Trade-offs

A stricter policy catches more bad merchants and turns away more good ones. An analyst band between approve and reject lets people decide the hard cases at the cost of time. The Merchant risk lab lets you move those lines on an invented portfolio and see both costs.` });

pages.push({ slug: "explainable-risk-decisions-and-audit-trails", title: "Explainable risk decisions, drift and audit trails", category: "Concepts", summary: "Why every automated merchant decision needs reasons and a record, and how a team notices a model going stale.", markdown: `A risk score that cannot be explained is hard to defend to a merchant, a regulator or your own colleagues. Three habits make automated decisions trustworthy.

## Explain every decision

For each decision, keep the top drivers of the score (which signals added the most points) and a short reason code for each. A merchant told only that it was declined has no way to fix anything; a reviewer told that director screening and company age drove the score knows what to check.

## Keep an audit record

Log the inputs, the score, the band, the decision, the policy, the model version and the time. Months later, a regulator or a merchant may ask why a merchant was held. The record answers that without anyone having to guess how the model behaved at the time.

## Watch for drift

Models are trained on the past. When today's merchants look different, the model's scores become less reliable. A common check is a **population stability index**: for each feature, split values into buckets, compare the share of merchants in each bucket in the training data with today's, and sum a measure of the difference.

- below 0.1: stable
- 0.1 to 0.25: watch
- above 0.25: retrain and revalidate

## A safe update rhythm

A typical rhythm is daily feature updates, weekly retraining and a monthly validation with a human approval before a new model goes live. Compare the new model with the old on precision (how many flagged merchants were really bad), recall (how many bad merchants were caught) and false positives (good merchants wrongly flagged).

## Separate clients, separate rules

A platform serving several acquirers keeps each client's thresholds, policies and data separate. One client's appetite must never leak into another's decisions.

## In the lab

The Merchant risk lab produces a sample audit record for every score and a drift check on three features, so you can see what stable, watch and retrain look like.` });

pages.push({ slug: "analysing-payment-data-first-questions", title: "Analysing payment data: first questions to ask", category: "Concepts", summary: "A practical starting list for exploring transactions, chargebacks and merchants, and the traps that make payment metrics lie.", markdown: `Payment data looks simple: rows of payments. The traps are in the definitions, the timing and the joins. These are the first questions to ask of any transaction file, and how to avoid the common mistakes.

## Start with counts you can trust

- How many rows, and over what dates? A file that stops on the last day of a month may be missing late-arriving records.
- How many rows are declined, approved and refunded? Decide once whether a refunded row counts as a sale, and say so.
- Are there duplicates? Count distinct transaction identifiers against rows.

## Rates need two honest numbers

A decline rate is declined rows divided by all attempts. A chargeback ratio is chargebacks divided by transactions, but which transactions? Common choices are all attempts, approved transactions, or transactions from the same month. Pick one and state it. The same data can show a ratio of 0.8 or 1.2 per cent depending on the choice.

## Chargebacks are late

A dispute usually opens weeks after the sale. If you divide this month's chargebacks by this month's sales you mix sales that have had time to be disputed with sales that have not. Either wait, or match each chargeback back to its sale month and compare like with like. In the practice files, disputes on late-March sales mostly open after the data ends, so a naive March ratio looks too good.

## Join carefully

Chargebacks link to transactions by transaction identifier, and transactions link to merchants by merchant identifier. When you join, check the row count before and after. A join that multiplies rows will inflate every total.

## Group and compare

Break any rate by business type, country, channel and merchant. Averages hide the story: one bad merchant in a good group can drag the group's ratio up. Look at the worst ten merchants as well as the group figure, and require a minimum volume (for example 20 transactions) before trusting a merchant's ratio.

## Look for change over time

Compare each merchant's volume month by month. A merchant whose volume grows several times in a month, with a larger average ticket, deserves a look. That is one of the signals the Merchant risk lab monitors.

## A small SQL pattern

For a chargeback ratio by business type, join the three tables, count non-declined transactions and chargebacks separately, and divide. In plain structure:

    select business_type,
           chargebacks * 1.0 / approved as ratio
    from (counts of approved transactions and of chargebacks per business type)

Build the two counts in separate queries first, then combine them. Doing it in one join is the usual way to double-count.

## Practise

The Practice datasets page has three invented files and ten questions with checkable answers. Work them in a spreadsheet, SQL or Python and check yourself there.` });

pages.push({ slug: "hce-wallets-limited-use-keys", title: "Phone wallets without a secure chip: limited-use keys", category: "Concepts", summary: "How a software wallet keeps a stolen key from being worth much: short-lived keys, one-time codes, device checks and refills.", markdown: `Phone wallets promise one thing: a card can be used from a phone without handing over the card number. How that is done depends on where the secrets live, and the two common designs behave differently.

## Secure element wallets

The secrets sit in a tamper-resistant chip. The chip makes payment codes itself and refuses to reveal its keys. Security rests on the chip and on whoever manages the chip, so devices need approved hardware and the arrangements with phone makers matter.

## Host card emulation wallets

An ordinary app acts as the card. Because the phone's normal memory is not as hard to attack, designers assume the phone may be compromised and reduce what is at stake:

- The phone holds only a small batch of **limited-use keys**, each good for a few payments.
- Every payment carries a counter and a one-time cryptogram.
- The server tracks the counter and rejects any code it has seen.
- The app asks for a new batch when it runs low, which needs a network connection.
- The server records a **device fingerprint** at provisioning and refuses payments from another one.
- Large payments need the phone unlocked and the cardholder verified.

## Provisioning is the weak moment

The identity check at provisioning decides whether the wallet can be trusted. Strong signals mean approve straight away, middling ones mean step-up with a code sent to a contact the issuer already has, and weak ones mean refuse. See [Wallet provisioning and tokens: the issuer's view](/knowledge/wallet-provisioning-issuer-view).

## What to measure

Track provisioning approval rate, step-up completion rate, the share of tokens used within a week, payments declined for device mismatch or replay, and keys refilled per device. A sudden rise in clone declines is worth investigating.

## Try it

The Cloud payments lab lets you provision a device, make payments, replay one, clone the phone, run out of keys and suspend the token. The Mobile wallets and HCE course walks through the same ideas in order.` });

pages.push({ slug: "reading-card-messages-bitmaps-and-fields", title: "Reading card messages: bitmaps, fields and conversion", category: "Concepts", summary: "A step-by-step method for reading compact card messages, spotting common faults and converting to XML-style documents.", markdown: `Most card payments cross several systems, and each hop turns data from one shape into another. When something goes wrong, the fastest way to find out why is to read the raw message. This guide gives a method for reading and for converting.

## The classic shape

A message starts with a four-digit **type code**, followed by a **bitmap** that lists which numbered fields come next, followed by the fields themselves. Fixed fields have a set length. Variable fields begin with a short length prefix. There are no separators, so the reader depends entirely on the lengths.

## How to read one

- Check the type code first. Is it a request or a response, and does it match what you expected?
- Convert the bitmap to bits and list the fields it announces.
- Walk the fields in order, counting characters. Stop at the first thing that does not look right.
- Do not trust anything after the first anomaly; later fields are probably shifted.

## Common faults

- A length prefix that is wrong or not numeric.
- A bit set in the bitmap with no field behind it, or a field present with no bit.
- A letter in a field that must be numeric.
- A required field that is absent.
- A message cut short by the network.

## Converting between styles

Newer systems exchange structured, nested documents with named elements. Converting a compact message into one is mostly mapping: field numbers to element names, minor-unit amounts to decimal amounts, codes to readable results. The risks are in the details. Always carry the currency, never assume the number of decimals, keep the mapping table under version control, and mask card numbers in every log.

## Safe logging

Log the raw message and the parsed form so support can compare them. Mask the card number to the first six and last four digits at most, and never log security codes or PIN data.

## Practise

The Messaging explorer builds and reads messages in a simplified teaching profile and offers eight broken messages to diagnose. The Card messaging formats course covers the same ground in order. Related: [Terminal messages, reversals and batches](/knowledge/terminal-messages-and-batches).` });

pages.push({ slug: "bits-bytes-and-hex-for-payments", title: "Bits, bytes and hex for payments", category: "Concepts", summary: "The byte-level reading skills behind raw payment messages: hex, packed decimal, ASCII and EBCDIC, bitmaps and tag-length-value.", markdown: `Almost every payment fault that looks mysterious comes down to bytes being read the wrong way. This guide gives the reading skills you need before opening a raw message.

## Hex is a way to write bytes

A byte is eight bits. Two hex digits write one byte, from 00 to FF. Each hex digit is four bits, so you can convert by eye: 5 is 0101 and A is 1010, which makes 5A equal to 01011010.

## Packed decimal

When a field holds digits, each digit fits in four bits. Packed decimal stores two digits per byte, so 12 50 means 1250 and a 16-digit number needs eight bytes. If a byte holds a hex digit above 9, it is not valid packed decimal.

## Characters

ASCII and EBCDIC are two tables that map bytes to characters. The digit 1 is 31 in ASCII and F1 in EBCDIC. If text appears as nonsense between two systems, check the character set at each end.

## Bitmaps

A bitmap says which numbered fields are present. Write the hex as bits, then read from the left. C0 is 11000000, so the first two fields are present.

## Tag-length-value

Many chip and terminal exchanges use elements made of a tag, a length and a value. If the length byte is 81, the real length is in the next byte. Some elements are constructed, which means their value is more elements. Decode from the outside in, and check that every length matches the bytes that remain.

## Common mistakes

- Reading a length as decimal when it is hex.
- Forgetting a padding digit in packed decimal.
- Mixing up the byte order of a multi-byte number.
- Assuming text is ASCII when the host sends EBCDIC.

## Practise

The Bits, bytes and hex lab converts between all of these, and the TLV decoder draws elements as a tree. The Bits, bytes and TLV course walks through them in order. Next, read a whole message in the [Messaging explorer](/labs/messages).` });

pages.push({ slug: "testing-a-payments-api-with-saved-scenarios", title: "Testing a payments API with saved scenarios", category: "Concepts", summary: "How to cover every payment outcome, make tests repeatable, handle timeouts and run the same checks in CI.", markdown: `Testing a payments integration is different from testing most software, because the same request can end in many ways and some of them are slow or uncertain. This guide gives a practical approach.

## Cover every outcome

A good suite has at least these cases: approved, declined, insufficient funds, expired card, timeout with unknown outcome, a payment that needs extra authentication, a refund, a partial refund, a refund that is too large, and a repeated request. The decline and status codes page lists each code and how to trigger it.

## Cause outcomes on demand

In the Zanboxx sandbox you can choose the outcome by test card, by scenario name, or by the cents of the amount with the amount scenario. Using the amount keeps tests readable: a test that charges 10.51 and expects insufficient funds explains itself.

## Make tests repeatable

Each request needs a fresh request id, because a reused id is rejected as a duplicate. Put a unique value in every id. Never rely on data left by another test, and keep each test about one behaviour.

## Expect the right things

For each call check the HTTP status and a few key fields, such as the status code and the state. Checking too much makes tests brittle; checking too little hides bugs. Keep a value such as the transaction id to use in the next step.

## Handle timeouts properly

A timeout means the outcome is unknown. A test for it should wait for the webhook or poll the payment, then check the final state. Do not retry with a new request id.

## Run the same checks in CI

Saved scenarios can be run from the command line with your test key as a secret. A non-zero exit code fails the build, so a change that breaks refunds is caught before release.

## Practise

Open the Saved scenarios lab, add the starter scenarios and run them. Then edit one so that it expects the wrong code and read the report. The Testing a payments API course covers the same ideas in order. See also [Idempotency and safe retries](/knowledge/idempotency-and-retries).` });

pages.push({ slug: "troubleshooting-a-payment-step-by-step", title: "Troubleshooting a payment step by step", category: "Concepts", summary: "A repeatable order for finding what went wrong: outcome, timing, ids, data shape, keys, state, then act and record.", markdown: `When a payment misbehaves, work through the same eight questions in the same order. The order matters: the cheap checks come first.

## 1. Name the message
Which message failed, and in which direction: request, response, reversal or notification? Write the symptom in one line.

## 2. Read the outcome
Look up the result code. Decide whether it is final, retryable or unknown. A decline for insufficient funds will not change in a minute, so retrying it only adds load.

## 3. Check the timing
A timeout means unknown, not failed. A response that arrives after your timeout may still mean money moved, so reverse it or reconcile it. Retry with the same request id.

## 4. Match ids and counters
Compare the identifiers each side quotes: request id, trace number, counters. A reversal that names the wrong original is rejected. A counter that does not go up looks like a replay. Webhooks can arrive out of order, so decide by the event's own time.

## 5. Check the data shape
Look at the length prefix, the bitmap against the fields present, fixed length fields, the character set, the currency's decimal places and the time zone of every timestamp.

## 6. Check keys and proof
When checks fail for a whole group of cards, suspect a key version change. For disputes, check whether authentication was completed. An approval is not proof of authentication.

## 7. Check the state
Is the payment authorised, settled, voided or disputed? A settled payment needs a refund, a held amount is not yet paid out, and a dispute deadline is strict.

## 8. Act and write it down
Pick the smallest safe action and record the cause and the fix. Practise on the [casebook](/labs/casebook) and download the one page flowchart.` });
pages.push({ slug: "reading-status-bits-and-building-requests", title: "Reading status bits and building requests", category: "Concepts", summary: "How a few bytes carry many yes or no facts, how a rule turns flags into a decision, and how to build tag, length, value data by hand.", markdown: `Chip systems report a lot of information in very few bytes. Two skills unlock most of it: reading a status word bit by bit, and building a request element by element.

## One fact per bit
A byte has eight bits and each bit can mean one thing. Write the word in binary, look up each bit that is set, and list the facts. Two bytes carry sixteen.

## Flags are not decisions
A rule turns flags into a decision, always in the same order: decline flags first, then flags that need an online check, then approval. When an online flag and a decline flag are both set, decline wins. Some flags are notes only. Try it in the [Status bits lab](/labs/statusbits), which uses an invented word and invented rule.

## Tag, length, value
Every element is a tag, a length and a value. Up to 127 bytes the length is one byte. Above that, a prefix byte says how many length bytes follow: 81 for one, 82 for two.

## Building from the inside out
For an element that contains others, encode the inner elements first, add their full sizes, then write the outer tag, length and content. Common mistakes are a wrong length, a wrong order, or a fixed size field that is too short. The [Request builder lab](/labs/builder) lets you build elements and shows the length bytes appear, then checks eight exercises.

## Where this shows up
Short fields, length prefixes and wrongly sized values are the same faults you see in the [messaging explorer](/labs/messages) and the [casebook](/labs/casebook). See also the [TLV decoder](/labs/tlv).` });
pages.push({ slug: "pin-block-and-pin-offset-explained", title: "PIN block and PIN offset explained", category: "Concepts", summary: "How a PIN is protected on the way to the bank and while the bank checks it, and why the two are used together.", markdown: `A PIN needs protection in two different places. The PIN block covers it in transit. A stored value such as a PIN offset lets the bank check it later without keeping it.

## The PIN block: in transit
The PIN is arranged into a fixed-size block and mixed with part of the card number, so equal PINs look different on every card. The block is scrambled under a key. At each switch it is unscrambled and scrambled again under the next link's key, inside secure hardware. That is called translation, and it means no single key protects the whole route.

## The offset: at rest
The bank's secure module derives a natural PIN from the card number and a secret key. The customer's chosen PIN differs from it, and the bank stores only that difference, the offset. To verify, the module recovers the PIN from the block, derives the natural PIN again, applies the offset and compares. The compare happens inside the module.

Offsets are one method among several. Many issuers store a verification value instead.

## Not alternatives
The block and the offset are not rivals. One protects the journey, the other protects the filing cabinet. Both rely on keys and on secure hardware.

## What still goes wrong
- Keys and offsets get out of step after a key change.
- A block is translated twice from the same source key.
- Try counters are kept per channel instead of once.
- A clear PIN is written to a log.
- An offset is not updated after a PIN change.

Practise on a toy model in the [PIN journey lab](/labs/pin) and with the PIN deck in the [casebook](/labs/casebook). A simple version for beginners is in [PIN safety explained](/intelligence/pin-safety-explained-the-sealed-envelope-and-the-locker-list).` });
pages.push({ slug: "chargeback-journey-and-costs", title: "The chargeback journey and what it costs", category: "Concepts", summary: "Who acts at each step of a chargeback, how deadlines layer, how the ratio is watched, and when a refund is cheaper.", markdown: `This guide names the card schemes where that helps. It is an independent explainer, not affiliated with any scheme. Rules and thresholds change and acquirers often set stricter limits, so check your acquirer's current rules. Figures here were last checked on 1 December 2026 against public documentation.

## Five parties
The cardholder, the issuer (the cardholder's bank), the card scheme, the acquirer (the merchant's bank or provider) and the merchant. The issuer files the chargeback, the scheme routes it, the acquirer debits the merchant and the merchant decides whether to accept or answer.

## Three stages
1. **The chargeback.** The money is pulled back before any evidence is read.
2. **The response (representment).** The merchant sends evidence through its acquirer to the issuer. One of the schemes calls this a second presentment.
3. **Escalation.** The issuer can challenge the response in pre-arbitration. After that the scheme itself can rule, and the loser pays a fee. So the issuer does not have the last word.

## Layered deadlines
The cardholder normally has about 120 days, with longer limits for some goods and services still to be delivered. The schemes give the acquirer roughly a month to six weeks, depending on the scheme. Acquirers keep part of that, so a merchant often sees one to three weeks. See it with the [test clock](/labs/clock).

## Evidence must fit the claim
Delivery proof does not answer a claim that the purchase was never made. For fraud claims, a completed 3-D Secure authentication can shift liability to the issuer. For one scheme's fraud-type disputes, Compelling Evidence 3.0 lets a merchant show at least two earlier undisputed payments with the same card, made 120 to 364 days before, with matching device or network details.

## Ratios and programmes
A chargeback ratio is chargebacks divided by payments. Mastercard's excessive chargeback programme starts at 100 chargebacks in a month together with a 1.5 percent ratio, calculated on the previous month's sales, and a higher tier starts at 300 and 3 percent. Visa's monitoring programme counts fraud reports and disputes together, applies only above a minimum monthly volume, and uses thresholds that differ by region and date. For Europe the published warning level moved from 2.2 percent to 1.5 percent on 1 April 2026.

## Refund or chargeback
A refund you give yourself usually avoids the dispute fee and does not count toward the ratio. A chargeback costs the fee, your handling time and the sale if you do not win. Compare them in the [cost calculator](/labs/chargeback-cost).

## Try it
Step through the [chargeback journey lab](/labs/chargeback-journey) and run a sandbox dispute. Practise matching proof to claims in the [evidence matcher](/labs/evidence-match), test your beliefs in the [myths deck](/labs/chargeback-myths) and keep the [prevention checklist](/labs/chargeback-checklist) nearby. The [evidence pack lab](/labs/evidence) and the [casebook](/labs/casebook) cover the evidence side.` });
pages.push({ slug: "iso-20022-for-beginners", title: "ISO 20022 for beginners", category: "Concepts", summary: "What ISO 20022 is, how a credit transfer is built from named elements, and where mapping and faults go wrong.", markdown: `ISO 20022 is a standard for describing payment messages. Instead of fixed-size fields, a message is built from named elements nested inside each other, written in XML.

## Why it exists
Older formats gave each fact a fixed slot, so names, addresses and invoice details were squeezed or cut. A named element can carry richer, structured data. That helps screening, reconciliation and automation.

## The shape of a credit transfer
A credit transfer message (the kind named pacs.008) has a **group header** about the whole message and one or more **credit transfer transaction** blocks. Each payment has its references, the **amount with its currency**, a settlement date, the **debtor** (who pays), the **creditor** (who is paid), their banks (called agents), and **remittance information** saying what the payment is for.

## Mapping from old formats
Migration is mostly mapping. The ordering customer's name goes to the debtor name, the beneficiary's account to the creditor account, the amount and currency to the settlement amount with a currency attribute, charges to the charge bearer, and the free text to remittance information.

## Common faults
- A tag closed in the wrong order, or a character such as & not escaped.
- An amount without its currency, or with too many decimals for the currency.
- A date not in year-month-day form.
- A header count that does not match the content.
- A required element missing, such as the creditor account.
- An account number in a bank code element, or the reverse.

## Try it
The [ISO 20022 lab](/labs/iso20022) uses real element names with a much smaller, invented subset. It is not a complete or official schema, so always work from the official message definitions at work. Compare it with older formats in the [messaging explorer](/labs/messages), and see where the messages travel in the [rails atlas](/labs/rails).` });
pages.push({ slug: "payment-rails-compared", title: "Payment rails compared", category: "Concepts", summary: "Push and pull, instant and batch, gross and net, and which rail suits which job around the world.", markdown: `A payment rail is the route a payment takes between banks. This guide compares the main ones. It is an independent overview; rules, limits and hours change, so check the current rules of the scheme and your bank. Facts here were last checked on 3 December 2026 where marked in the atlas.

## Four questions that sort most rails
1. **Push or pull?** Does the payer send the money, or does the payee ask for it?
2. **Instant or batch?** Seconds at all hours, or collected and settled later?
3. **Gross or net?** One payment at a time, or the balance?
4. **Final or reversible?** What happens when a payment goes to the wrong person?

## A tour
- **Europe.** A batch credit transfer that arrives by the next business day. An instant credit transfer, under ten seconds at all hours, with no scheme-wide maximum so banks set limits. A large-value system settling bank-to-bank euro payments one by one with immediate finality on business days.
- **United Kingdom.** Faster Payments, usually within seconds, at all hours.
- **United States.** ACH, in batches, for credits and pulled debits, with a same-day option and a return window that is up to 60 days from settlement for unauthorised consumer debits. A large-value system for dollars. And FedNow, instant at all hours, with its limit raised to 10 million dollars from November 2025.
- **India.** UPI, instant at all hours, with phone and QR payments and requests the payer can approve.
- **Brazil.** Pix, instant at all hours, push payments with QR codes, designed to be final with a special return mechanism for scams and errors.
- **Worldwide.** Cards, pull payments with a dispute process, and bank transfers over a messaging network for international payments.

## Rules of thumb
Instant usually means final. Pull needs permission and usually comes with a return period. Batch is cheap and slow. International payments cross several banks.

## Try it
Compare them in the [rails atlas](/labs/rails) and test yourself on ten cases. See the [chargeback journey](/labs/chargeback-journey) for how card disputes work, and the [ISO 20022 lab](/labs/iso20022) for how many of these systems describe payments.` });
pages.push({ slug: "writing-payment-requirements", title: "Writing payment requirements", category: "Concepts", summary: "A user story, Given/When/Then criteria, exceptions, a non-functional checklist and open questions for payment features.", markdown: `Good payment requirements are short, testable and honest about what can go wrong. This guide gives a shape you can reuse.

## 1. User story
Who wants what, and why. *As a shopper, I want to pay by card so that I can finish checkout quickly.* Name the party carefully: payer, merchant, bank and operations team have different needs.

## 2. Acceptance criteria in Given / When / Then
- **Given** a card that cannot cover the amount
- **When** the payment is submitted
- **Then** it is declined with the insufficient-funds code and the customer can choose another way to pay

Write the happy path first. Then add declines, retries, duplicates and refunds.

## 3. Exceptions
Timeouts after sending, repeated requests, responses that arrive late, limits, cut-off times, name mismatches, returns. For each, say what the system does and what the person sees.

## 4. Non-functional checklist
Safe repeats (idempotency), no card numbers or PINs in logs, test data only, timeouts and retry limits, an audit record for every state change, rate limits and clear errors.

## 5. Open questions
Rules you do not own: limits, currencies, retention, who approves large refunds. Put them in writing and name an owner.

## Try it
The [spec starter](/labs/spec-starter) builds this skeleton from a few choices and can save matching checks as [saved scenarios](/labs/scenarios). It is a starting point: replace the invented details with your own rules. See also [payment rails compared](/knowledge/payment-rails-compared) for the rail you are specifying for, and [idempotency and safe retries](/knowledge/idempotency-and-retries).` });
pages.push({ slug: "payments-interview-preparation", title: "Preparing for a payments interview", category: "Concepts", summary: "What payments interviews ask, how to structure answers, and a two-week practice plan.", markdown: `Payments interviews test whether you understand how money and messages move, and whether you can think clearly when something goes wrong. This guide is a plain plan, not a script.

## What gets asked
- **Basics.** Issuer and acquirer, authorisation, capture and settlement, refunds and voids, interchange.
- **Risk and disputes.** Chargebacks, strong authentication, fraud versus approval rate, evidence.
- **Engineering.** Safe retries, idempotency, webhooks, keeping card data out of systems, testing.
- **Rails and messages.** Push and pull, instant versus batch, gross versus net, message standards.
- **Analyst and product.** Writing requirements, working with constraints, measuring a checkout, explaining things simply.
- **Scenarios.** A double charge, a drop in approvals, doubled chargebacks, a missing settlement.

## How to answer
1. **Start with the picture.** One or two sentences on what the thing is.
2. **Then the detail that matters.** Who is involved, what moves, when.
3. **Then the risk.** What can go wrong and how you would handle it.
4. **Use your own example.** A real situation beats a perfect definition.

For scenario questions, think out loud in order: confirm the facts, find where it started, check what changed, fix the customer, then the cause, then prevention.

For behavioural questions use situation, task, action, result, and keep it to a couple of minutes.

## A two-week practice plan
- **Days 1 to 3.** Question cards in the basics category, plus glossary cards each day.
- **Days 4 to 7.** Your role's categories: risk, engineering or analyst. Do one mock interview each day.
- **Days 8 to 10.** Scenario cards and the [casebook](/labs/casebook).
- **Days 11 to 14.** Mixed mock interviews. Say your answers out loud and time them.

## Be honest
Say what you do not know and how you would find out. Interviewers value clear thinking over memorised words, and rules differ by region, network and bank.

## Try it
Use the [interview prep lab](/labs/interview-prep), follow a [learning path](/academy/paths) and check your level with the [placement test](/academy/placement).` });
pages.forEach((p, i) => { p.order = i; });
const bySlug = Object.fromEntries(pages.map((p) => [p.slug, p]));
module.exports = { pages, bySlug, TERMS };
