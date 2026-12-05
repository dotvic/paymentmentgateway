"use strict";
// Flagship course 6: instant payments and open banking. Own wording from general knowledge and public sources.
// Invented figures are labelled. Rules, limits and dates change, so facts carry a "last checked" date (5 December 2026).
// Not affiliated with any scheme, regulator or bank named here; names are used only to describe how public systems work.
const T = (id, text, hint, check) => ({ id, text, hint, check });
const Q = (q, options, answer, why) => ({ q, options, answer, why });
const LESSONS = [];
const add = (title, md) => LESSONS.push({ title, md });

add("What instant really means", `An **instant payment** moves money from one bank account to another in seconds, at any hour of any day, and tells both people the result straight away. Four properties together make a payment instant. Remove one and you have something slower.

| Property | What it means | What slower rails do instead |
|---|---|---|
| **Fast** | Money is available to the receiver within seconds, usually under ten | Hours or days, after a cut-off |
| **Always on** | Works at night, at weekends and on holidays | Only on bank days |
| **Confirmed** | Payer and payee both get a clear success or failure at once | A status that arrives later |
| **Final** | Once credited, the payment is not simply taken back | Often cancellable before the next cycle |

## Why finality is the part that surprises people

A card payment can be disputed for months. A batch transfer can often be cancelled before its cut-off. An instant payment is **credited and available** almost at once, so the receiver may spend or move the money immediately. This is wonderful for a shop that wants to ship now. It is dangerous when the payer was tricked, because there is no quiet window in which to catch the mistake.

## Instant is a promise made by several parties

Behind one tap, at least five parties keep a promise:

1. The **payer** gives the instruction.
2. The **payer's bank** checks it and reserves the money.
3. A **clearing and settlement service** passes it on and keeps the books.
4. The **receiver's bank** checks the account and credits it.
5. The **receiver** sees the money.

Each step has a time budget. If any one of them is slow, the whole payment fails or becomes "unknown", which is the hardest state to handle and is the subject of a later lesson.

## A day in the life (invented)

Mia owes her friend Jonas 24.50 for dinner at 23:40 on a Sunday.

| Time | What happens |
|---|---|
| 23:40:02 | Mia confirms in her banking app |
| 23:40:03 | Her bank checks funds and the name, and reserves 24.50 |
| 23:40:05 | The payment reaches Jonas's bank |
| 23:40:06 | Jonas's bank credits his account and confirms |
| 23:40:07 | Mia sees "Sent". Jonas sees a notification |

Four seconds, on a Sunday night. With a batch transfer Jonas would have waited until Monday at the earliest.

## The short history

Several countries built their own instant schemes in different years, each with its own rules and style. This course tours the main ones in a later lesson. The important point now: instant payments grew **region by region**, so the details (limits, names, messages) differ, while the ideas are the same everywhere.

## Common mistakes

- **Calling any "same day" transfer instant.** Faster is not the same as always on and final.
- **Forgetting that finality cuts both ways.** It helps receivers and hurts people who sent by mistake or were tricked.
- **Treating the payer's app screen as the whole story.** The receiver's bank also has a say.

## Check yourself

1. Name the four properties of an instant payment. *Answer: fast, always on, confirmed and final.*
2. Why is finality a risk for the payer? *Answer: the money is available to the receiver at once, so a mistaken or tricked payment is hard to stop or recover.*
3. A transfer arrives in two hours on Saturday. Is it instant? *Answer: no, it is not fast enough to count, even though it is quicker than a normal batch.*
`);

add("Anatomy of an instant payment", `This lesson follows one payment through the machinery and looks at what each party checks and sends. The details differ by scheme, but the shape is almost always the same.

## The messages, in plain words

Modern bank payments use **ISO 20022** messages (see the bank payments flagship for the full tour). For an instant credit transfer, four kinds of message matter:

| Message role | What it says | Typical name |
|---|---|---|
| **Payment instruction** | "Move this amount from A to B" | A credit transfer message (pacs.008) |
| **Status** | "Accepted", "Rejected", with a reason | A status report (pacs.002) |
| **Return** | "I credited it, now I am sending it back" | A return message (pacs.004) |
| **Recall request** | "Please give it back, it was an error" | An investigation or recall message (camt.056) |

You do not need to memorise the codes. You need to know that an instruction, a status, a return and a recall are different things, and that only the first two happen in the fast path.

## The fast path, step by step

1. **Payer's bank validates.** Is the account real and funded? Is the payment allowed? Is it fraud? This must happen in a fraction of a second.
2. **Funds are reserved.** The money is held so it cannot be spent twice while the payment is in flight.
3. **Instruction is sent** to the scheme or clearing service, with a **timestamp**.
4. **Receiver's bank validates.** Does the account exist and accept credits? Does the name match? Is the account closed?
5. **Receiver's bank accepts or rejects** and sends a status back.
6. **The scheme records the result.** If accepted, the reserved money is released to the receiver's side in the scheme's books.
7. **Both banks tell their customers.**

## The clock

Instant schemes run against a timer. A common design is a total budget of about ten seconds. A payment that has not been accepted before the timer runs out is **rejected** by the scheme, and the payer's bank releases the reservation. This protects the customer from a payment that hangs forever.

### A budget in milliseconds (invented)

| Step | Budget | Used in this example |
|---|---|---|
| Payer's bank checks and reserves | 1,000 ms | 700 ms |
| Network to the scheme | 300 ms | 120 ms |
| Scheme processing | 500 ms | 180 ms |
| Network to the receiver's bank | 300 ms | 120 ms |
| Receiver's bank checks and credits | 2,000 ms | 900 ms |
| Status back and confirmations | 1,000 ms | 400 ms |
| **Total** | **5,100 ms** | **2,420 ms** |

The example payment uses 2.4 seconds of a ten-second window. If the receiver's bank takes 8 seconds, the total would be over the limit and the payment would be rejected, even though the receiver's bank did nothing wrong in its own eyes.

## When the answer does not come

What if the payer's bank sent the instruction but never got a status? This is the **unknown outcome**, and handling it is the hardest part of instant payments:

| Situation | Safe action |
|---|---|
| Rejected by scheme or receiver | Release the reservation, tell the payer it failed |
| Accepted | Debit, tell the payer it worked |
| No answer before the timeout | Do **not** tell the payer it failed. Ask the scheme for the status. Do not send it again as a new payment |

A good design asks "what happened to payment X?" using the same unique id rather than guessing. A bad design guesses and either double-pays or tells the payer it failed when it succeeded.

## Ids that tie it together

| Id | Purpose |
|---|---|
| **Instruction id** | The sending bank's own reference |
| **End-to-end id** | Travels with the payment unchanged, so payer, payee and reconciliation all see the same reference |
| **Transaction id** | Created by the scheme for its own books |

If you build a merchant integration, the **end-to-end id** is your best friend. It lets you match a bank credit to an order without guessing from the amount.

## Common mistakes

- **Retrying an unknown outcome as a new payment.** That can pay twice.
- **Showing "failed" to the customer before the outcome is known.**
- **Using only the amount to match payments.** Two orders of 20.00 look the same.

## Check yourself

1. What happens if the receiver's bank answers after the time window? *Answer: the scheme has already rejected the payment, so the payer's bank releases the reservation.*
2. What should a bank do after a timeout with no status? *Answer: ask for the status of the same payment, not guess and not send a new one.*
3. Which id helps a merchant match a credit to an order? *Answer: the end-to-end id.*
`);

add("Liquidity and settlement behind the screen", `Messages move in milliseconds. **Money** has to be settled between banks, and for instant payments that happens around the clock, which is a real change from banks that only settle on working days.

## Two ways to settle an instant payment

| Model | How it works | Trade-off |
|---|---|---|
| **Pre-funded** | Each bank sets aside money in a special account or pool in advance. Each payment moves value between these balances in real time | Simple and safe, but a bank must keep enough money parked and top it up |
| **Real-time gross** | Each payment is settled one by one in an account at the central bank | Very safe, but needs the central bank's systems to run 24/7 |

Many schemes use a pre-funded account at the central bank or a pool the scheme manages. The details differ, so check the scheme you work with. The principle is the same: **a payment is only completed when the sending bank has enough money in its settlement position**.

## Liquidity in one example (invented numbers)

Bank Alpha starts Friday evening with 500,000.00 in its instant settlement position.

| Item | Amount |
|---|---|
| Opening position | 500,000.00 |
| 3,000 outgoing payments, average 80.00 | -240,000.00 |
| 1,250 incoming payments, average 80.00 | +100,000.00 |
| **Position on Saturday morning** | **360,000.00** |

Check: 3,000 x 80 = 240,000. 1,250 x 80 = 100,000. 500,000 - 240,000 + 100,000 = 360,000.

If the weekend keeps draining 140,000.00 a day and the bank cannot top up when the central bank's normal services are shut, the position would last about 2.6 days (360,000 / 140,000). That is why a bank needs a **liquidity plan**: a limit on how low the position can fall, an alert before it does, and a way to top it up even at night.

## What goes wrong

| Event | Effect |
|---|---|
| Position too low | The bank's payments are rejected until it tops up, and customers see failures |
| Position too high | Idle money that could earn interest elsewhere |
| A busy event (payday, a shopping sale) | Sudden outflows or inflows, so the plan must expect peaks |
| A bank fails to connect | Payments to its customers fail, and the scheme may disconnect it |

## Why this matters to non-banks

If you are a payment company, you may not have your own position. You may use a bank's. Then your limits, your cut-offs and your **settlement times** depend on the bank's liquidity plan. Ask three questions before you build on it:

1. Is the service really 24/7 for both sending and receiving?
2. What limits apply per payment and per day?
3. What happens to my payments when the bank is short of liquidity?

## Common mistakes

- **Assuming 24/7 messaging means 24/7 settlement.** Check what happens at weekends.
- **Setting the alert at zero.** By then payments are failing.
- **Ignoring paydays.** Peaks are predictable.

## Check yourself

1. Which model parks money in advance? *Answer: pre-funded.*
2. In the example, what is the weekend-morning position? *Answer: 360,000.00.*
3. Why does a bank need a liquidity alert above zero? *Answer: so it can top up before payments start failing.*
`);

add("A tour of the main schemes", `Instant payments exist in many forms. This tour covers the best-known ones in our own words. **Last checked 5 December 2026.** Rules, limits and volumes change, so treat the numbers as a snapshot and look at each scheme's own published rules before you rely on them. We are not affiliated with any scheme or regulator named here.

## At a glance

| Scheme | Region | Launched (approx.) | Style |
|---|---|---|---|
| **SEPA Instant Credit Transfer (SCT Inst)** | Euro area and more of Europe | 2017 | A common scheme with many banks, used through national and pan-European clearing services |
| **Faster Payments** | United Kingdom | 2008 | One of the earliest. Near-instant, runs 24/7 |
| **RTP** | United States | 2017 | A network run by a bank-owned company |
| **FedNow** | United States | 2023 | A service run by the central bank |
| **UPI** | India | 2016 | A very high volume mobile-first system with simple addresses |
| **Pix** | Brazil | 2020 | A central-bank-led system with simple keys and QR codes |

## What differs

### Limits

Per-payment limits change over time. Two examples from public announcements: the US schemes RTP and FedNow have both raised their network limits to **10 million** (RTP in February 2025, and FedNow from November 2025, after a step to 1 million in June 2025), and the UK Faster Payments limit has been raised to 1 million per payment by the scheme, while a bank may set a much lower limit for each customer. A scheme limit is a **ceiling**. Your bank's limit is usually far lower.

### Addresses

| Style | Example |
|---|---|
| Account number or IBAN | Used in SCT Inst and Faster Payments |
| Alias, such as a phone number or a handle | UPI uses addresses like a name at a bank handle. Pix uses keys such as a phone number, email or tax id |
| QR code | Common in Pix and UPI, and growing in Europe |

An **alias** makes sending friendlier, because you do not type 22 characters. It also makes **name display** more important, so the payer can see who they are paying.

### Operating hours and speed

All of them aim to be always on and fast. The time budget in SCT Inst is **ten seconds**. Other schemes set their own targets. In practice the typical payment is far quicker.

## Why Europe is changing now

In Europe, an **Instant Payments Regulation** requires banks to offer instant euro transfers at prices no higher than ordinary transfers, and to check the payee's name before sending. For banks in the euro area, the main obligations were to **receive** instant payments from 9 January 2025 and to **send** them and check the payee from 9 October 2025. For banks in member states outside the euro area, the dates are later (receiving from January 2027, sending and the payee check from July 2027). Payment institutions and e-money institutions have their own later dates for sending and receiving. Check the regulator's current text for your situation.

## Fees

| Scheme style | Who usually pays |
|---|---|
| Consumer to consumer | Often free |
| Business sender | A small flat fee, often below card cost |
| Request to pay | Depends on the provider |

Costs come from the bank and the provider, not from a card-style percentage. For a merchant, a flat fee can be cheaper than a card on large baskets and dearer on tiny ones. Run both through a worked comparison, like the one in the next lessons, rather than guessing.

## Reading a new scheme in five questions

1. Who runs it and who can join?
2. What is the time budget and the hours?
3. What are the limits (scheme and bank)?
4. How do you address someone (account, alias, QR)?
5. What happens on an error: return, recall, dispute?

## Common mistakes

- **Quoting a limit from memory.** They change.
- **Assuming one scheme's rules apply to another.**
- **Forgetting the bank's own, lower, limit.**

## Check yourself

1. Which two US schemes exist, and who runs each? *Answer: RTP, run by a bank-owned company, and FedNow, run by the central bank.*
2. What is the SCT Inst time budget? *Answer: about ten seconds.*
3. Why check a scheme's current rules? *Answer: limits and dates change often.*
`);

add("Names, aliases and verifying the payee", `A wrong digit in an account number is caught by check digits. A **right** account that belongs to the **wrong person** is not. That is the weakness the payee check was built for.

## What the check does

Before the payer confirms, the payer's bank asks the receiver's bank: "Does the name entered match the name on this account?" The answer comes back in a second or two. The payer sees a result before any money moves.

| Result | Meaning | What the payer sees |
|---|---|---|
| **Match** | The name matches | Continue |
| **Close match** | Almost, such as a missing middle name | The bank shows the registered name and asks you to confirm |
| **No match** | The name does not fit the account | A clear warning. Send only if you are sure |
| **Not possible** | The check could not run | A notice that it was skipped |

### Worked examples (invented)

| Typed name | Name on the account | Result |
|---|---|---|
| Anna Kowalska | Anna Kowalska | Match |
| A Kowalska | Anna Kowalska | Close match |
| Anna Nowak | Anna Kowalska | No match |
| Acme Trading | Acme Trading Ltd | Close match |
| Acme Trading | Zeta Imports Ltd | No match |

A business that changes its supplier details by email should treat a **no match** as a red flag. This is the classic invoice scam: a message says "our bank details have changed", and the new account belongs to a criminal.

## Why the check helps and where it stops

| It helps with | It does not stop |
|---|---|
| Typing mistakes | A person who is tricked into sending to the right name, for example a fake "safe account" call |
| Changed-supplier invoice fraud | A mule account in the name the fraudster gave |
| Payments to a closed or wrong account | A payment the payer wants to make but should not |

The check answers "is this who you think it is?". It cannot answer "should you pay them?".

## Aliases

Some schemes let people use a phone number, handle or tax id as an address. The scheme keeps a directory that maps the alias to an account. This brings new questions:

- **Who owns the alias?** If a phone number is reassigned, the alias must be updated, otherwise money can go to the new owner.
- **How is the name shown?** Showing the account holder's name before sending is the standard protection.
- **How does it get removed?** A person must be able to delete or move an alias.

## In the Zanboxx lab

The transfers lab lets you run the name check on its own, see a **mismatch**, and try sending anyway. The lab records whether you saw the result and what you did next.

## What to build into your own product

1. Run the check **before** the confirm button, not after.
2. Show the **registered name** when the result is a close match.
3. Make a no-match warning hard to dismiss.
4. Log that the warning was shown. It matters for disputes about who was at fault.
5. Offer a path to verify through another channel, such as a call to a known number.

## Common mistakes

- **Hiding the result in small print.**
- **Treating a close match as a full match.**
- **Letting a user confirm in one tap after a no match.**

## Check yourself

1. What does a "close match" mean? *Answer: nearly the same, so the registered name is shown for the payer to confirm.*
2. Does a name match prove the payment is safe? *Answer: no, it only shows the account holder's name fits.*
3. Why must a reassigned phone number alias be updated? *Answer: otherwise money could reach the new owner of the number.*
`);

add("Scams, mules and fraud at instant speed", `When a payment is final within seconds, the fraud problem changes shape. Stolen card numbers matter less. **Tricking the real account holder into paying** matters more. This is called an **authorised push payment (APP) scam**: the customer approves the payment themselves, so strong authentication does not stop it.

## The common patterns

| Scam | How it works |
|---|---|
| **Impersonation** | A caller pretends to be the bank or police and says "move your money to a safe account" |
| **Invoice redirection** | A supplier's bank details are changed by a forged email |
| **Purchase scam** | A buyer pays for goods that do not exist |
| **Investment or romance** | A long story builds trust, then asks for transfers |

## Mule accounts

The scammer needs somewhere to receive the money. A **mule account** is an account used to receive and move stolen money, opened with fake details or lent by a person who does not understand the risk. Mules move money onward within minutes, which is why speed helps criminals.

### An example flow (invented)

| Time | Event |
|---|---|
| 10:00 | Victim pays 4,800.00 to account M1 |
| 10:02 | M1 sends 4,000.00 to account M2 and 800.00 to cash |
| 10:05 | M2 sends 3,900.00 abroad |
| 10:30 | Victim realises and reports |
| 10:31 | Bank asks for the money back. M1 has 0.00, M2 has 100.00 |

Recovery is almost nothing. The only effective defences happen **before** the first payment, or in the first minutes.

## Defences a bank or provider can use

| Defence | What it does |
|---|---|
| **Payee name check** | Catches wrong or invented names |
| **Risk scoring in milliseconds** | Looks at amount, payee age, device, behaviour, how the session was started |
| **Friction for risky payments** | A warning, a question, a delay |
| **Limits for new payees** | A small first payment, or a lower daily limit |
| **Mule detection at the receiving bank** | Spots accounts that receive many payments and move them out at once |
| **Fast reporting and sharing** | Banks tell each other quickly so funds can be frozen |

### Weighing friction (invented numbers)

A bank sends 100,000 instant payments a month. Of those, 100 are scams, averaging 2,500.00. That is 250,000.00 of loss a month.

A new-payee warning causes 3 in 100 customers to abandon a payment, and it stops half the scams.

| Effect | Value |
|---|---|
| Scams stopped | 50 x 2,500.00 = 125,000.00 saved |
| Genuine payments abandoned | 3% of 100,000 = 3,000 |
| If a third of those customers pay again later by another route | 2,000 are truly lost |

The bank has to ask whether 2,000 annoyed customers are worth 125,000.00. Usually yes, but a warning that is **specific** (shown only for new payees, large amounts or unusual sessions) cuts the cost of friction. This is why scoring is better than blanket rules.

## Who pays?

Rules differ by country and change. In the United Kingdom, for example, there is a mandatory reimbursement scheme for many APP scams, with a cap and a shared cost between the sending and receiving firms. In the European Union, new rules agreed in 2025 treat some impersonation scams as unauthorised payments, so the user's bank may have to refund. **Check the current rules** in your market before you write product promises. Our description is general, not legal advice.

## In the Zanboxx lab

The transfers lab lets you send an instant payment to a **new payee** and shows what that does to your balance. It then lets you ask for a recall and see why it fails when the money has already moved on.

## Common mistakes

- **Relying on strong authentication to stop scams.** The customer is the one authorising.
- **Warning every payment equally.** People stop reading.
- **Waiting for the victim to report.** Receiving-bank signals can act earlier.

## Check yourself

1. Why does strong authentication not stop an APP scam? *Answer: the genuine customer approves the payment, tricked.*
2. What is a mule account? *Answer: an account used to receive and move stolen money.*
3. Why are targeted warnings better than blanket ones? *Answer: they cut abandoned genuine payments and are read more often.*
`);

add("Request to pay and pay by bank", `So far the payer pushed the money. Merchants and billers want the opposite flow: "here is what you owe, please pay". Instant rails allow this through **request to pay** and **pay by bank**.

## The idea

A **request to pay** is a message from a payee to a payer that says: pay this amount, to this account, with this reference, by this date. The payer's bank app shows it, the payer approves, and an instant credit transfer follows. The payee does not need the payer's card or account number.

| Feature | Request to pay | Card payment | Direct debit |
|---|---|---|---|
| Who starts the money moving | The payer approves | The merchant, with card details | The merchant, with a mandate |
| Can the payer refuse? | Yes, before paying | Yes, before paying | Not each time. The mandate allows collection |
| Settlement | Instant | Days | Days |
| Chargeback | No, but there are bank-level protections | Yes | A refund right |

## A checkout in steps

1. The shopper picks **Pay by bank**.
2. The merchant (or its provider) creates a payment request with an **end-to-end id** equal to the order number, and the amount.
3. The shopper chooses their bank and is sent to its app or page.
4. The bank authenticates the shopper and shows the payment.
5. The shopper approves. The instant payment is sent.
6. The merchant gets a **status**: pending, accepted, rejected or expired.
7. The merchant ships when the status is final and good.

### The states a merchant must handle

| State | Meaning | Action |
|---|---|---|
| **Created** | Request exists | Wait |
| **Pending approval** | Shopper has not decided | Show a countdown. Do not ship |
| **Accepted** | Money is on its way or credited | Ship when your provider says final |
| **Rejected** | Shopper refused or bank said no | Offer another method |
| **Expired** | Timeout | Offer to try again |
| **Unknown** | No status after a long wait | Ask the provider for the status, never guess |

## Money and cost, with invented numbers

A shop sells baskets averaging 60.00.

| Method | Fee | Cost on 60.00 |
|---|---|---|
| Card | 1.50% + 0.10 | 0.90 + 0.10 = **1.00** |
| Pay by bank | 0.25 flat | **0.25** |

On a 12.00 basket: card is 0.18 + 0.10 = 0.28, pay by bank 0.25. On a 600.00 basket: card is 9.10, pay by bank 0.25. A flat fee is relatively cheaper as baskets grow. The saving on 10,000 baskets of 60.00 is 10,000 x (1.00 - 0.25) = **7,500.00**.

Do not stop at the fee. Count what you lose too: some shoppers do not finish a bank redirect, and refunds, support and reconciliation take effort.

## Refunds

There is no card-style reversal. A refund is a **new credit transfer** back to the payer. You need the payer's account, which the original payment gives you, and you must link the refund to the order with a reference so the books stay clear.

## Reconciliation

Use the end-to-end id and the order id. A credit with no matching request, or a request marked accepted with no credit, is a **break** to investigate. The settlement and reconciliation flagship shows how.

## Common mistakes

- **Shipping when the status is only pending.**
- **No expiry.** Requests that never end leave orders hanging.
- **Not saving the payer's account for refunds.**

## Check yourself

1. Who approves a request to pay? *Answer: the payer, in their bank.*
2. How is a refund made? *Answer: as a new credit transfer back to the payer.*
3. On a 600.00 basket, which method is cheaper in the example? *Answer: pay by bank, 0.25 against 9.10.*
`);

add("Open banking: access with consent", `**Open banking** lets a customer allow a regulated third party to **see** their bank data or **start** a payment from their bank account, without sharing their banking password with that party. In Europe it grew from the second Payment Services Directive (PSD2). The United Kingdom built its own version. Other regions have their own rules or industry standards, and the details keep changing.

## The cast

| Role | Who | Job |
|---|---|---|
| **Account holder** | The customer | Gives and withdraws consent |
| **ASPSP** | The bank that holds the account | Provides the secure access interface |
| **AISP** | An account information provider | Reads account data with consent |
| **PISP** | A payment initiation provider | Starts a payment with consent |
| **TPP** | Any third-party provider, such as an AISP or PISP | Must be authorised and identifiable |

## Two kinds of service

| Service | What it does | Example |
|---|---|---|
| **Account information** | Shows balances and transactions from several banks in one app | A budgeting app |
| **Payment initiation** | Starts one credit transfer from the customer's account | Pay by bank at a checkout |

A **variable recurring payment** (VRP), used in the United Kingdom, is a longer-lived permission to make a series of payments within agreed limits. It looks like a sweeping standing order under the customer's control.

## The consent journey

1. The customer chooses to connect a bank in the TPP's app.
2. The TPP redirects the customer to the **bank** (or its app), proving who the TPP is.
3. The customer logs in at the bank, with **strong authentication**, and sees **what** the TPP asks for and **for how long**.
4. The customer approves. The bank gives the TPP a **token** limited to those permissions.
5. The TPP uses the token. The customer can see and revoke the connection.

The TPP never sees the customer's password. This is the main security gain compared with the older "screen scraping" method, where a service logged in as the customer.

### Consent in a table

| Property | Why it matters |
|---|---|
| **Scope** | Only the accounts and data types the customer allowed |
| **Purpose** | The reason, stated so the customer can judge it |
| **Duration** | Consent expires and must be renewed. The EU lengthened its renewal period from 90 to 180 days in 2023 |
| **Revocation** | The customer can cancel at the bank or at the TPP |

## Trust between machines

How does a bank know a TPP is real? A TPP is **authorised** by a regulator and holds **certificates** issued for that purpose. The bank checks the certificate on every call. In Europe these are special certificates tied to the TPP's authorisation. In the UK, a directory of approved providers does a similar job.

## The bank's interface

Banks must offer a **dedicated interface**, usually an API, that works well enough for TPPs. Some banks implement a shared standard such as the Berlin Group or the UK standard, and others use their own. For developers this means integration effort: many banks, many small differences. That is why aggregators exist, selling one API in front of many banks.

## Where the rules are going

In the European Union, lawmakers reached a provisional agreement on a new Payment Services Regulation and a third Directive (PSD3) in November 2025. The proposals add permission dashboards that show customers what they have shared, stronger rules that interfaces must perform as well as the bank's own channels, and rules on fraud and name checks. The text and dates were still being finalised when we last checked on 5 December 2026, so confirm the current position before relying on any date. In the US, the open banking rule from the consumer finance regulator has been subject to legal challenge and revision, so check its status too.

## In the Zanboxx lab

The transfers lab includes an **app payment** flow: an app asks to pay, you see a consent screen, and you approve or refuse. Try both. The lesson to take: the app **does not see your login or your balance**, and the consent is once-only for that payment.

## Common mistakes

- **Treating consent as one-off.** It has scope and expiry.
- **Asking for more data than needed.**
- **Showing a consent screen the customer cannot understand.**

## Check yourself

1. What does a PISP do? *Answer: starts a payment from the customer's account with their consent.*
2. Why is open banking safer than screen scraping? *Answer: the TPP never sees the customer's password.*
3. Who can revoke consent? *Answer: the customer, at the bank or at the provider.*
`);

add("Building it: integration, errors and testing", `This lesson turns the ideas into a build plan. Use the Zanboxx transfers lab as a safe place to practise each behaviour.

## The architecture in five boxes

1. **Your checkout** creates a payment request.
2. **Your payment provider or bank API** creates the request and returns a redirect link.
3. **The shopper's bank** authenticates and sends the instant payment.
4. **A webhook** or status call tells you the result.
5. **Your order system** moves the order to paid.

## Design rules

| Rule | Why |
|---|---|
| **One order id, one end-to-end id** | Reconciliation and duplicates |
| **Idempotent creation** | A retried request must not create two payments |
| **Webhooks plus polling** | Webhooks can be lost. Poll for pending requests |
| **Expiry on every request** | Hanging requests confuse customers |
| **Store the payer's account** | Needed for refunds |
| **Never trust the redirect alone** | A shopper can return to your page without paying. Confirm through the server status |

## Handling the hard cases

| Case | What to do |
|---|---|
| Shopper closes the tab after approving | The webhook still arrives. Complete the order from it |
| Webhook arrives twice | Process by event id once |
| Bank is down | Offer another method. Do not leave the shopper hanging |
| Status unknown | Poll with the same id until final. Alert if it stays unknown past a limit |
| Partial or wrong amount | Compare the credit with the request. Treat a short payment as not paid |
| Payment after expiry | Match by reference. Refund or accept by policy |

## An error table (invented codes)

| Code | Meaning | Customer message | Your action |
|---|---|---|---|
| name_mismatch | Payee name check failed | Check the details | Let them correct |
| insufficient_funds | Not enough money | Not enough funds | Offer another method |
| limit_exceeded | Over the bank's limit | Over your limit | Offer to split or use another method |
| consent_refused | Customer said no | Payment cancelled | Return to checkout |
| timeout_unknown | No answer | We are checking | Poll, do not retry as new |

## A test plan

| Test | Steps | Expect |
|---|---|---|
| Happy path | Send an instant transfer in the lab | Status completed, balance reduced |
| Name mismatch | Check a wrong name, then try sending | Warning seen, you chose what to do |
| New payee scam | Send instantly to a new payee | A loss is recorded. Recall fails |
| Consent | Approve one app payment and refuse another | One paid, one refused, no money moved on refusal |
| Judgement | Answer the scenario cards | All correct |
| Late webhook | Complete an order from the status, not the redirect | One order paid once |

## Monitoring

Watch these numbers daily:

- **Success rate** of requests from created to accepted.
- **Abandon rate** at the bank step.
- **Unknown or stuck** requests older than a few minutes.
- **Refund rate** and **time to refund**.
- **Reconciliation breaks** from the day before.

A drop in success at one bank often means that bank's interface changed or failed.

## Common mistakes

- **Marking an order paid from the browser return.**
- **No polling fallback.**
- **No daily reconciliation.**

## Check yourself

1. Why poll as well as use webhooks? *Answer: webhooks can be lost or delayed.*
2. When is an order paid? *Answer: when the server-side status says the payment is final and good.*
3. What should you store for refunds? *Answer: the payer's account details from the payment.*
`);

add("Capstone: design a pay-by-bank checkout", `Pull the course together by designing a checkout for an invented online shop. Work through each step, then check your answers.

## The brief (invented)

**BlueKite Outdoors** sells tents and camping gear in the euro area. It takes 12,000 orders a month with an average basket of 140.00 and uses cards only. Its owners want to add pay by bank to cut cost and be paid faster. Their worries: scam and fraud losses, shoppers who do not finish, and how to refund.

## Step 1: is it worth it?

Card cost: 1.50% + 0.10 on 140.00 = 2.10 + 0.10 = **2.20**. Pay by bank: 0.30 flat.

If 15% of orders (1,800) move to pay by bank, the saving is 1,800 x (2.20 - 0.30) = **3,420.00** a month.

Now include the cost of lost orders. Suppose pay by bank completes 4 points less often than card on those shoppers. Of 1,800 orders, that is 72 lost orders. Lost margin at 35% of 140.00 (49.00 each) is 72 x 49.00 = **3,528.00**. The loss is **bigger** than the saving, so the plan is not yet worth it.

*Reflect:* what could lift completion by a few points? A prominent button, remembering the bank, a mobile app deep link, a clear error message. If completion matched the card, the saving would stand at 3,420.00 a month.

## Step 2: the flow and states

Draw the states from the earlier lesson: created, pending, accepted, rejected, expired, unknown. Decide the timeout (for example 10 minutes), when to ship (on a final accepted status) and what to show at each state.

## Step 3: the risk plan

| Risk | Control |
|---|---|
| Wrong payee name on the supplier side | Not relevant here, because the shop's account is fixed and shown by the provider |
| Shopper tricked into paying a fake shop | Display the shop's verified name in the bank's screen |
| Fraudulent chargeback-like claims | There is no chargeback. Keep proof of delivery anyway |
| Money laundering misuse | Use the provider's checks. Look for unusual refund patterns |
| Fake refund requests to other accounts | Refund **only** to the payer's original account |

## Step 4: refunds and reconciliation

| Case | Handling |
|---|---|
| Full refund | A credit transfer to the original account for the full amount, referenced to the order |
| Partial refund | Same, with the partial amount. Track the remaining refundable amount |
| Payment from a different account than the customer's | Hold and review before shipping |
| Credit with no request | Break. Find the payer or return the money |

Reconcile daily: the provider's report against your orders, then against the bank statement.

## Step 5: the checklist

1. Providers and banks covered, with 24/7 service confirmed.
2. End-to-end id equal to the order number.
3. Idempotent creation, expiry, webhook and polling.
4. Clear messages for each state and each error.
5. Refund flow tested.
6. Daily reconciliation and a named owner of breaks.
7. Monitoring of success rate, abandon rate and stuck requests.
8. Privacy and consent wording reviewed by a professional.
9. Current rules for your market checked, with the date.

## Using the labs

Finish by running the lab tasks of this course: an instant transfer, a name check failure, an instant payment to a new payee, an app payment that you approve and one that you refuse, and the scenario cards. Each task proves you have seen the behaviour, not only read about it.

## Check yourself

1. In the brief, why is the first plan not worth it? *Answer: the lost margin (3,528.00) is larger than the fee saving (3,420.00).*
2. What is the only safe refund destination? *Answer: the payer's original account.*
3. Which three numbers do you monitor daily? *Answer: for example success rate, abandon rate and stuck requests.*
`);

// Spread the correct answer across positions (deterministic).
const spread = (q) => { const o = q.options.slice(); let h = 0; for (const ch of "instant|" + q.q) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const to = h % o.length; [o[q.answer], o[to]] = [o[to], o[q.answer]]; return { ...q, options: o, answer: to }; };
const QUIZ = [
  ["Which set lists the four properties of an instant payment?", ["Fast, always on, confirmed, final", "Cheap, private, reversible, batch", "Fast, reversible, weekday, slow", "Free, always on, cancellable, batch"], 0, "Instant means fast, always on, confirmed and final."],
  ["A bank sent an instant instruction but got no status before the timeout. What is the safe action?", ["Tell the payer it failed and send again", "Ask for the status of the same payment and do not send a new one", "Do nothing for a week", "Debit twice"], 1, "An unknown outcome is resolved by asking, not guessing."],
  ["Which id travels unchanged with the payment and helps match it to an order?", ["Instruction id", "End-to-end id", "Scheme transaction id only", "The payer's phone number"], 1, "The end-to-end id is the same for all parties."],
  ["A bank starts the weekend with 500,000.00 in its instant position. Outgoing 240,000.00, incoming 100,000.00. What is the position?", ["360,000.00", "340,000.00", "140,000.00", "600,000.00"], 0, "500,000 - 240,000 + 100,000 = 360,000."],
  ["Which result should make a payer stop and confirm the details another way?", ["Match", "No match", "Fast", "Pending"], 1, "A no match means the account holder's name does not fit."],
  ["Why does strong authentication not stop an authorised push payment scam?", ["It is too slow", "The genuine customer approves the payment", "Banks do not use it", "It only works for cards"], 1, "The customer is tricked into authorising it."],
  ["On a 600.00 basket, card costs 1.50% plus 0.10 and pay by bank costs 0.25. Which is cheaper and by how much?", ["Pay by bank by 8.85", "Card by 8.85", "Equal", "Pay by bank by 0.25"], 0, "Card is 9.00 + 0.10 = 9.10. Pay by bank is 0.25. The difference is 8.85."],
  ["How is a pay by bank order refunded?", ["By a chargeback", "By a new credit transfer to the payer's original account", "By cash", "It cannot be refunded"], 1, "A refund is a separate transfer back."],
  ["An order is shipped when the shopper returns to the shop page from the bank, before any status arrives. What is wrong?", ["Nothing", "The redirect alone is not proof of payment", "The page is too fast", "The shopper used a phone"], 1, "Confirm the payment through a server-side status."],
  ["Which role starts a payment from the customer's account with their consent?", ["AISP", "PISP", "ASPSP", "Scheme"], 1, "A payment initiation provider starts the payment."],
  ["Why is open banking considered safer than screen scraping?", ["It is faster", "The third party never sees the customer's password", "It needs no consent", "Banks pay for it"], 1, "The customer logs in at the bank, not at the third party."],
  ["BlueKite moves 1,800 orders a month to pay by bank, saving 1.90 each in fees, but loses 72 orders with 49.00 margin each. What is the net monthly effect?", ["A gain of 3,420.00", "A loss of 108.00", "A gain of 108.00", "A loss of 3,528.00"], 1, "Saving 1,800 x 1.90 = 3,420. Loss 72 x 49 = 3,528. Net = -108."],
];

module.exports = [
  { id: "instant-payments-open-banking", title: "Instant payments and open banking", level: "Intermediate", minutes: 170,
    summary: "How instant payments work from the message to the settlement, how liquidity and time budgets shape them, a tour of the main schemes, payee name checks, scams and mule accounts, request to pay and pay by bank, open banking with consent, and a capstone checkout design.",
    lessons: LESSONS,
    quiz: QUIZ.map((x) => spread(Q(x[0], x[1], x[2], x[3]))),
    tasks: [
      T("instant", "Send an instant transfer.", "In /labs/transfers choose speed instant and press Send.", (a) => !!(a.xfer && a.xfer.did && a.xfer.did.instant)),
      T("name", "See a payee name check fail.", "Press 'Check the name only' with a wrong name for a known account.", (a) => !!(a.xfer && a.xfer.did && a.xfer.did.name_check && a.xfer.did.mismatch_seen)),
      T("newpayee", "Lose money to an instant payment to a new payee.", "Send an instant transfer to a new payee and see the loss recorded.", (a) => !!(a.xfer && a.xfer.did && a.xfer.did.scam_lost)),
      T("norecall", "See a recall fail after instant fraud.", "After the instant payment to a new payee, press Recall.", (a) => !!(a.xfer && a.xfer.did && a.xfer.did.recall_failed)),
      T("consent", "Approve one app payment and refuse another.", "Use section 3 with Approve and Refuse.", (a) => !!(a.xfer && a.xfer.did && a.xfer.did.initiation_paid && a.xfer.did.consent_refused)),
      T("judge", "Judge all seven requests correctly.", "Answer each scenario in 'Would you send it?'.", (a) => !!(a.xfer && a.xfer.did && a.xfer.did.all_correct)),
    ] },
];
