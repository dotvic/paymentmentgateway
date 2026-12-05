"use strict";
// USSD and mobile money, deepened. Own wording. All numbers, fees and names are invented.
module.exports = {
  id: "ussd-mobile-money",
  minutes: 110,
  summary: "How a USSD menu session works, how wallets, agents and trust accounts move money, how the send flow and PIN work, what happens when a reply is lost, and how to defend against SIM swap, PIN theft and reversal scams, with worked examples.",
  replace: {
    0: `Dialling a **short code** opens a **USSD session**. The phone is only a keypad and screen; the **network and server keep the state**. Sessions **time out** after about a minute, and screens are short (about 182 characters), so menus are terse.

## Why USSD matters

Many people have a basic phone with no data plan or no app. USSD works on every phone, needs no app and no data, and is real-time. That makes it a natural way to reach mobile money for millions of people.

## How a session works

1. The customer dials a short code such as *123#. The phone sends it to the network.
2. The network recognises it and opens a **session** with the mobile money platform.
3. The platform sends a text menu. The phone shows it.
4. The customer types a number or text and sends.
5. The platform decides the next screen from the reply and the **state** it holds.
6. This goes on until the session ends or times out.

The phone stores nothing about the menu. If the customer's phone dies halfway, the session is just abandoned.

## Limits that shape design

| Limit | Effect |
|---|---|
| About 182 characters a screen | Short menus, few options |
| Timeout of about a minute | The customer must act quickly. Slow replies lose the session |
| Text only | No pictures, no buttons |
| Session is real-time | If the network drops, the session ends |
| No secure display of the sender | Messages can be imitated by scammers |

## Worked example (invented)

A menu screen under the limit:

\`\`\`
1 Send money
2 Buy airtime
3 Pay bill
4 Balance
5 My account
\`\`\`

That is about 60 characters. A confirmation screen is longer and needs care:

\`\`\`
Send 50.00 to 0712 345 678 (Amina K)? Fee 0.50. Total 50.50. 1 Yes 2 No
\`\`\`

That is under 80 characters, so there is room to show name, amount and fee.

## Common mistakes

- **Long menus with many levels.** Each extra step loses customers.
- **Slow back-end calls.** The session may time out first.
- **Showing nothing about fees until after sending.**

## Check yourself

1. Where is the state of a session kept? *Answer: on the network and server, not the phone.*
2. Why are menus terse? *Answer: each screen is limited to about 182 characters.*
3. What happens when a session times out? *Answer: it ends, and the customer must start again.*
`,
    1: `A mobile money **wallet** is tied to a phone number. **Agents** take cash and credit the wallet (**cash-in**) or pay cash out (**cash-out**). Customer money is matched by funds in a **trust account**. Limits and **know-your-customer tiers** cap exposure.

## The cast

| Party | Role |
|---|---|
| Customer | Holds a wallet on their phone number |
| Agent | A shop or person that handles cash for customers |
| Provider | Runs the wallet platform and holds the rules |
| Bank | Holds the trust account |
| Regulator | Sets the rules on safeguarding, limits and reporting |

## Electronic money and the trust account

When a customer cashes in 100.00, the provider credits 100.00 of **electronic money** to the wallet. For every unit issued, the provider holds a unit of real money in a **trust account** at a bank, set apart from its own money. If the provider fails, the trust account is meant to cover the customers.

### A control (invented figures)

| Item | Amount |
|---|---|
| Sum of all wallet balances (e-money issued) | 5,000,000.00 |
| Trust account balance | 5,000,000.00 |
| Difference | 0.00 |

The two must match every day. A gap means something is wrong. Compare with the safeguarding idea in the settlement and finance course.

## Cash-in and cash-out

- **Cash-in:** the customer gives 100.00 in cash to an agent. The agent sends 100.00 of the agent's own e-money to the customer's wallet. The agent now has 100.00 more cash and 100.00 less e-money.
- **Cash-out:** the customer asks for 100.00 in cash. The customer's wallet is debited, the agent's e-money is credited, and the agent hands over cash.

Agents have to balance two stocks: **cash** and **e-float**. An agent with plenty of cash but no e-float cannot do cash-in. One with e-float but no cash cannot pay out. Providers help them rebalance.

### Worked example (invented)

An agent starts the day with 1,000.00 cash and 2,000.00 e-float.

| Event | Cash | E-float |
|---|---|---|
| Start | 1,000.00 | 2,000.00 |
| Three cash-ins of 100.00 | 1,300.00 | 1,700.00 |
| Two cash-outs of 150.00 | 1,000.00 | 2,000.00 |
| Another cash-out of 600.00 | 400.00 | 2,600.00 |

By the end the agent may run short of cash and must visit a bank or a super-agent.

## Tiers and limits

A wallet opened with a phone number only is allowed small amounts. Showing an identity document raises the tier and the limits.

| Tier (invented) | Checks | Balance limit | Daily limit |
|---|---|---|---|
| 1 | Phone number only | 200.00 | 50.00 |
| 2 | ID document seen | 2,000.00 | 500.00 |
| 3 | Full checks, address | 20,000.00 | 5,000.00 |

Limits cap how much a thief or a money launderer can move.

## Common mistakes

- **Treating e-money as the provider's own money.**
- **Ignoring agents' float.** A shortage stops cash services.
- **One limit for everyone.**

## Check yourself

1. What backs the e-money in wallets? *Answer: real money in a trust account.*
2. What is cash-in? *Answer: giving cash to an agent to credit your wallet.*
3. Why use tiers? *Answer: to cap the risk of customers with weaker checks.*
`,
    2: `Sending asks for the number, the amount, a **confirmation that shows the fee**, then the PIN. Nothing moves until the PIN is accepted. Wrong PINs are counted and **lock** the wallet after three tries; an agent who checks your ID unlocks it.

![Sending money by USSD](/diagrams/ussd-send-flow.svg "Number, amount, a confirmation screen showing the fee, then the PIN. Three wrong PINs lock the wallet and an agent unlocks it after checking ID.")

## The flow step by step

1. **Menu:** the customer chooses Send money.
2. **Number:** types the recipient's phone number.
3. **Amount:** types the amount.
4. **Confirmation:** the screen shows the recipient's name, the amount and the fee. This is the main protection against typing the wrong number.
5. **PIN:** the customer enters the PIN.
6. **Result:** the screen and a text message confirm, with a transaction reference and the new balance.

## Fees in numbers (invented)

A tiered fee table:

| Amount | Fee |
|---|---|
| 0.01 to 10.00 | 0.10 |
| 10.01 to 100.00 | 0.50 |
| 100.01 to 500.00 | 1.50 |

Sending 50.00 costs 0.50, so the wallet is debited **50.50**. The recipient gets 50.00. Customers must see this before they enter a PIN.

## The PIN

- The PIN is typed on the phone's keypad, and the platform checks it. The PIN is not shown on screen.
- Wrong tries are counted. Three wrong tries lock the wallet.
- Unlocking needs identity: an agent checks an ID document and the provider resets the PIN.
- A PIN must never be sent in an ordinary text message or told to anyone.

### Worked example (invented)

Sipho sends 50.00 to a number. He mistypes one digit. The confirmation screen says "Send 50.00 to Thandi Z? Fee 0.50". He expected "Amina K", so he chooses 2 (No). The mistake is caught before any money moves.

## Names on the confirmation screen

Showing the recipient's registered name is one of the best controls. If the recipient has no registered name, show a warning and ask the customer to check the number.

## Failure to avoid

A screen that asks for the PIN before showing the fee gives the customer no chance to say no. The PIN step comes last.

## Common mistakes

- **No recipient name on the confirmation.**
- **Fees hidden until later.**
- **Allowing unlimited PIN tries.**

## Check yourself

1. In which order do the confirmation and the PIN come? *Answer: confirmation first, then the PIN.*
2. Sending 50.00 with a 0.50 fee. What is debited? *Answer: 50.50.*
3. How is a locked wallet unlocked? *Answer: an agent checks ID and the provider resets it.*
`,
    3: `A payment can post while the confirmation is lost. **Check your last transactions before sending again.** A good menu warns about a **duplicate** payment, and the provider's side is **idempotent** so retries do not pay twice.

## The problem

The customer sends 50.00. The platform debits the wallet and credits the recipient. The reply is lost because the network dropped. The customer sees a blank or an error. Did the money go?

| What happened | Wallet | What the customer sees |
|---|---|---|
| Request never arrived | Not debited | Timeout |
| Posted, reply lost | **Debited** | Timeout |
| Posted, reply received | Debited | Confirmation |

The first two look alike. Sending again blindly may pay twice.

## What the customer should do

1. Do **not** send again at once.
2. Check the **balance** and the **mini statement** (last transactions).
3. If the payment is there, tell the recipient. If not, send again.
4. A text message from the provider usually arrives within moments, even if the screen did not.

## What the platform should do

- **Warn about duplicates.** If the same sender, recipient and amount arrive within a short window, ask "You sent 50.00 to this number two minutes ago. Send again?"
- **Be idempotent.** Each request carries a unique reference. A repeat with the same reference returns the first result and moves no money. See the API security course.
- **Always send a text receipt** for each transaction.
- **Offer a simple way to check status** by reference.

### Worked example (invented)

| Time | Event | Result |
|---|---|---|
| 10:00 | Sipho sends 50.00 to Amina, reply lost | Wallet debited, no confirmation |
| 10:01 | Sipho checks his mini statement | Shows the 50.00 payment, reference R9 |
| 10:01 | He calls Amina, who confirms receipt | No second payment |

If Sipho had pressed send again, the duplicate warning would have appeared. If he ignored it, 100.00 would leave his wallet.

## Reversals

A wrong payment can sometimes be reversed if the recipient agrees, or if the provider can act. This takes time and needs a procedure. Scammers exploit it (see lesson 5).

## Common mistakes

- **Sending again immediately.**
- **No duplicate warning.**
- **No receipt text.**

## Check yourself

1. What should you check after a lost reply? *Answer: your balance and last transactions.*
2. What does an idempotent platform do with a repeat of the same reference? *Answer: it returns the first result and moves no money.*
`,
    4: `In a **SIM swap** a criminal moves your number to a SIM they hold. With a watched PIN they can empty the wallet. A **hold on sending** after a SIM change, with an alert, limits the damage. Be wary of texts that urge you to dial a code, of **reversal scams**, and of anyone, even an agent, who asks for your PIN.

## How a SIM swap works

1. The criminal gathers personal details (name, date of birth) from leaks or by tricking the customer.
2. They persuade a shop or an insider to move the victim's number to a new SIM.
3. The victim's phone loses service. The criminal's phone now receives calls and texts for that number.
4. The criminal uses the number to reach the wallet, perhaps with a PIN they learned by watching or by tricking.
5. Money is moved out, often through many small payments and cash-outs.

### Worked example (invented)

A criminal swaps a victim's SIM at 09:00. At 09:10 the wallet shows a PIN reset attempt, which needs a code sent to the number. The criminal receives the code, resets the PIN and sends 500.00 in five payments.

- A **hold after a SIM change**, for example 24 hours with no outgoing payments above a small limit, stops this.
- An **alert** to the customer's other contact (a trusted number, an email) gives a chance to react.
- **Limits** cap the total.

## Other threats

| Threat | What happens | Defence |
|---|---|---|
| PIN theft | Someone watches the PIN or an agent asks for it | Cover the keypad. Never tell the PIN. Providers never ask |
| Reversal scam | The scammer "sends" money by mistake, then asks for it back, with a fake text that looks like a receipt | Check your own balance, not a text. Pay back only through the provider's reversal |
| Fake prompts | A text says "dial this code to win", which sends money | Never dial codes from messages |
| Insider fraud | Staff or agents abuse access | Separation of duties, audit logs, alerts |
| Social engineering | A caller pretends to be the provider | The provider never asks for a PIN |

## What the provider can do

- Detect SIM changes and delay high-risk actions.
- Send alerts through a second channel.
- Limit amounts after a PIN reset.
- Watch for patterns: many small sends to one new number, then cash-out.
- Educate customers and agents with plain messages.

## What agents can do

- Check ID properly for unlocks and tier upgrades.
- Never ask for or touch a customer's PIN.
- Report suspicious customers.

## Common mistakes

- **Allowing a PIN reset and full limits right after a SIM change.**
- **Believing a text receipt over the balance.**
- **No second channel for alerts.**

## Check yourself

1. What does a hold after a SIM change do? *Answer: it stops a swapped SIM draining the wallet at once.*
2. In a reversal scam, what should the victim check? *Answer: their own balance, not the text.*
3. Should an agent ever ask for your PIN? *Answer: no.*
`,
  },
  append: [
    { title: "Bill payments, airtime and merchants", md: `Mobile money is more than person-to-person transfers. This lesson covers the other flows.

## The flows

| Flow | From | To | Notes |
|---|---|---|---|
| Airtime top-up | Wallet | The mobile operator | Small amounts, very common |
| Bill payment | Wallet | A utility or school | Needs an account number and name check |
| Merchant payment | Wallet | A shop or kiosk | Often by a till number or a code |
| Salary or aid | Business or agency | Many wallets at once | Bulk payments |
| Cash-out | Wallet | Agent | Fee for the customer |

## A bill payment, step by step (invented)

1. Customer chooses Pay bill and a biller.
2. Enters the account number. The platform asks the biller to confirm the name: "Account holder: P. Dlamini".
3. Customer enters the amount, sees the fee and confirms with the PIN.
4. The platform debits the wallet, credits the biller's settlement account and sends the biller a message.
5. Both parties get receipts.

If step 2 is skipped, a mistyped number sends money to the wrong account. Name confirmation is key.

## Fees and who pays

| Flow | Typical payer |
|---|---|
| Person to person | The sender |
| Cash-out | The customer |
| Merchant payment | Often the merchant, a percentage |
| Bill payment | The customer or the biller |

### Worked example: merchant fee (invented)

A kiosk sells goods for 20.00 and pays a 1% fee. The kiosk receives 19.80 and the provider keeps 0.20.

## Bulk payments

An employer or aid agency uploads a file of 1,000 payments. The provider checks each number and amount, then pays. Controls: approve the whole file by two people, check for duplicate numbers, and give a report of failures. A single typing error is easier to make in a file than on a menu, so checks matter.

## Reconciliation

The provider and each biller or merchant compare their records every day. A payment the wallet shows but the biller does not receive is a break that must be investigated. Use a unique reference in each message.

## Check yourself

1. Why show the account holder's name when paying a bill? *Answer: it catches a mistyped account number before money moves.*
2. A 1% fee on 20.00 is how much? *Answer: 0.20.*
` },
    { title: "Designing a safe USSD service", md: `Finish with a review checklist for a USSD mobile money service.

## Checklist

1. **Menus.** Are they short, in the user's language, with the commonest actions first?
2. **Session.** Does it handle timeouts, with a clear way to continue?
3. **Confirmation.** Does the screen before the PIN show recipient name, amount and fee?
4. **PIN.** Is it hidden, counted and locked after three wrong tries? Is it never shown in texts?
5. **Duplicates.** Is there a warning, and are requests idempotent?
6. **Receipts.** Does every transaction produce a text with a reference and balance?
7. **Limits and tiers.** Are daily and balance limits set by tier?
8. **SIM swap.** Is there a delay and an alert after a SIM change?
9. **Agents.** Are they trained, checked and monitored? Is e-float watched?
10. **Reconciliation.** Do wallet balances equal the trust account daily?
11. **Support.** Is there a human way to report a problem, in plain language?
12. **Records.** Is there an audit trail for every sensitive action?

## Practice in the lab

1. Send money by USSD.
2. Trigger the duplicate warning.
3. Lose a reply, then check the history.
4. Get locked out, then unlock with an agent.
5. Cash in and cash out at the agent.
6. Lose money to a SIM swap, then block it.
7. Answer all five threat scenarios correctly.

## Worked review (invented)

A new service has a PIN step before the fee screen, no duplicate warning and full limits straight after a SIM change. Three gaps. In order of harm:

1. SIM change with full limits: a criminal can drain a wallet in minutes. Add a hold and an alert.
2. No duplicate warning: customers pay twice after lost replies. Add a warning and idempotency.
3. PIN before fee: customers cannot decline. Reorder the screens.

## Check yourself

1. Which gap is the most dangerous in the review? *Answer: full limits right after a SIM change.*
2. Where does the fee belong relative to the PIN? *Answer: the fee is shown before the PIN is asked.*
` },
  ],
  quiz: [
    ["A wallet is debited 50.50 for a send of 50.00. What is the fee?", ["0.05", "0.50", "5.00", "50.50"], 1, "50.50 minus 50.00 is 0.50."],
    ["An agent starts with 1,000.00 cash and 2,000.00 e-float and does one cash-in of 300.00. What are the new balances?", ["Cash 1,300.00, e-float 1,700.00", "Cash 700.00, e-float 2,300.00", "Cash 1,000.00, e-float 2,000.00", "Cash 1,300.00, e-float 2,300.00"], 0, "The agent takes cash in and sends e-money out."],
    ["Wallet balances total 5,000,000.00 but the trust account holds 4,900,000.00. What does this mean?", ["All is well", "A 100,000.00 shortfall that must be investigated", "Interest was added", "A rounding gap"], 1, "The trust account must match the e-money issued every day."],
    ["A text says 'I sent you 100 by mistake, please send it back'. Your balance has not changed. What do you do?", ["Send it back", "Check your own balance and do not pay", "Forward the text", "Share your PIN"], 1, "Reversal scams use fake receipts, so trust your balance rather than the text."],
    ["A customer's reply is lost after sending. The best first step is:", ["Send again", "Check the mini statement", "Change the PIN", "Dial another code"], 1, "The payment may have posted, so check before resending."],
  ],
};
