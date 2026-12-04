"use strict";
// Flagship course 4: disputes, fraud and risk. Written from public sources and general knowledge in our own words. Invented figures are labelled. Scheme programme facts last checked 4 December 2026.
const T = (id, text, hint, check) => ({ id, text, hint, check });
const Q = (q, options, answer, why) => ({ q, options, answer, why });
const LESSONS = [];
const add = (title, md) => LESSONS.push({ title, md });

add("The shape of loss", `Payments businesses lose money in three different ways, and they need different tools. Mixing them up is the most common reason a risk team fixes the wrong thing.

## Three kinds of loss

- **Fraud.** Someone who is not the rightful owner uses a card, an account or credentials. The real owner did not agree to the payment.
- **Disputes.** The cardholder or the bank challenges a payment. Some disputes are fraud. Many are not: goods never arrived, the item was not as described, the shopper was charged twice, or a subscription was not cancelled.
- **Credit and merchant risk.** The merchant itself cannot make good on its promises, for example because it goes out of business before delivering. Customers then dispute, and the acquirer is left to pay.

These overlap. A single chargeback can be fraud, a dispute and a merchant failure all at once. Still, ask three separate questions about any loss: *who did this, who is asking for the money back, and who ends up paying?*

## Who pays

The answer depends on the rules for the payment method and on how the payment was checked.

| Situation | Who usually carries the loss |
|---|---|
| Card-present payment, chip and PIN used correctly | The issuer, in most cases |
| Online card payment, shopper fully authenticated | Usually the issuer, because liability moves to it |
| Online card payment, not authenticated | Usually the merchant |
| Merchant cannot repay a dispute | The acquirer |
| Bank transfer the customer was tricked into sending | Depends on the country and the scheme rules |

These are tendencies, not laws. Network rules, local regulation and the contract all matter, and they change. When you design a control, always look up the rule that applies to your case.

## The cost is more than the amount

A merchant that loses a disputed sale loses more than the sale price.

### Worked example (invented numbers)

A shopper buys goods for **100.00** with a stolen card. The goods cost the merchant **60.00**.

| Item | Amount |
|---|---|
| Sale amount debited back to the merchant | 100.00 |
| Goods that were shipped and are gone | 60.00 |
| Chargeback fee | 15.00 |
| Staff time to handle the case | 10.00 |

The sale was never real revenue, so the 100.00 was never really earned. What the merchant actually paid to learn this is **60.00 + 15.00 + 10.00 = 85.00**, and it also lost the margin it would have made on a genuine order. To pay for this one fraud, the merchant has to make many genuine sales.

![Who pays for each kind of loss](/diagrams/loss-map.svg "A map of three kinds of loss: fraud, disputes and merchant failure, and who usually carries each one: the issuer, the merchant or the acquirer, depending on authentication and the rules that apply.")

## Why prevention is cheaper than cure

Every fraud that gets through costs the full amount plus fees plus time, and it also adds to the ratios that networks and acquirers watch. Every genuine customer you wrongly refuse costs the margin on that sale and may cost the customer for good. A good risk programme does not aim for zero fraud. It aims for the lowest **total** cost.

## Common mistakes

- **Counting only the fraud amount.** Add goods, fees and time.
- **Treating every dispute as fraud.** Many are service or delivery problems, and the fix is in operations, not in a fraud rule.
- **Assuming someone else always pays.** If the issuer is liable today, rules or your authentication choices can move that liability.
- **Judging by amount alone.** A small fraud rate can still breach a monitoring ratio.

## Check yourself

1. A merchant sells goods costing 40.00 for 80.00 to a fraudster. The chargeback fee is 12.00 and staff time is 8.00. What did the fraud cost the merchant beyond the reversed sale? *Answer: 40.00 + 12.00 + 8.00 = 60.00.*
2. Name the three kinds of loss. *Answer: fraud, disputes, and credit or merchant risk.*
3. Why is "zero fraud" the wrong target? *Answer: blocking too hard loses genuine sales. The aim is the lowest total cost.*
`);

add("Types of card fraud", `Good controls start with a clear picture of the attacks. This lesson names the main patterns. All the examples are invented.

## Using stolen card data online

Criminals obtain card numbers through data breaches, phishing and malware. They then try to buy something with them where no physical card is needed. This is **card-not-present fraud**, and it is the largest category for online merchants.

### Card testing

Before they spend a stolen number, criminals test whether it still works. They push many small payments through a merchant's checkout, often a few cents or one unit of currency, using numbers from a list. The merchant sees a burst of tiny attempts, most of them declined.

Invented example: in ten minutes, one device submits 40 attempts of 1.00 with 40 different card numbers. 38 are declined and 2 succeed. The two that succeeded are now "good" numbers that will be used for larger purchases elsewhere.

Testing hurts you even when nothing is stolen from you: it fills your approval-rate statistics with declines, it costs processing fees, and it can draw attention from issuers and networks.

## Account takeover

The attacker logs in to a real customer account using a stolen or reused password, then spends stored payment details or changes the delivery address. The card data is real and the account looks real. Signals are a new device, a new location, a changed email or address, and a burst of activity right after login.

## Card present fraud

Lost, stolen and counterfeit cards used in shops, or at ATMs. Chip and PIN greatly reduced counterfeit card fraud where it is used. Fraud then moves to the weakest remaining place, which is usually online.

## Friendly fraud and first-party misuse

Sometimes the cardholder really did make the purchase but disputes it anyway. The reasons vary:

- the shopper does not recognise the name on the statement
- a family member made the purchase
- the shopper regrets the purchase and finds disputing easier than returning it
- the shopper deliberately claims the goods never arrived

The industry often calls this **friendly fraud**. Many people dislike the term because it sounds harmless, and some prefer **first-party misuse** for the deliberate cases. Whatever it is called, the right defence is different from the defence against true fraud: clear descriptors, receipts, delivery proof and history of earlier genuine purchases.

![True fraud and friendly fraud compared](/diagrams/friendly-vs-true-fraud.svg "Two columns. In true fraud a criminal uses stolen data and the cardholder honestly did not make the payment, so the defence is authentication and signals. In friendly fraud the cardholder did make or receive the purchase, so the defence is clear descriptors, receipts and delivery proof.")

## Merchant fraud

Not every fraud comes from customers. Some merchants are the problem:

- **Bust-out.** A new merchant processes small, normal-looking volume to build trust, then suddenly processes a very large amount and disappears before the chargebacks arrive.
- **Transaction laundering.** A merchant processes payments for a different business that would not be accepted, hiding behind its own account.
- **Fictitious sales.** Cards the merchant controls are used to create sales that never happened.

These are the acquirer's problem, covered in the acquiring operations course.

## Refund and promotion abuse

Fraud against the merchant's own policies: claiming that an item never arrived while keeping it, returning a different item, or repeatedly using one-time offers with fake accounts.

## Worked example: reading the pattern

A merchant sees these overnight events (invented). Which type is each?

| Event | Likely type |
|---|---|
| 60 attempts of 1.00 from one device, 90% declined | Card testing |
| A long-standing customer logs in from a new country and orders three phones to a new address | Account takeover |
| Three weeks later, a dispute "not recognised" for a purchase with a matching delivery and past orders | Friendly fraud or misuse |
| A new merchant jumps from 20,000 to 400,000 volume in a week | Possible bust-out |

## Common mistakes

- **Using one defence for everything.** Extra authentication stops stolen data. It does not stop a customer who made the purchase.
- **Ignoring card testing because "no money was lost".** It makes later real fraud easier and hurts your approval rate.
- **Assuming a real device means a real customer.** Account takeover uses the customer's own device sometimes, through malware or remote access.

## Check yourself

1. Which fraud type is helped most by clear statement descriptors? *Answer: friendly fraud, where the shopper does not recognise the charge.*
2. What is the usual sign of card testing? *Answer: bursts of small attempts with many different card numbers and many declines.*
3. Why is a bust-out an acquirer problem as well as a merchant problem? *Answer: the acquirer pays the chargebacks if the merchant disappears.*
`);

add("Fraud signals and scoring", `A fraud decision is a guess made with incomplete information. Signals are the pieces of information, and a score combines them.

## Where signals come from

| Group | Examples |
|---|---|
| **Payment** | Amount, currency, card type, card country, whether the card was used before |
| **Identity** | Name, email age and domain, phone number, billing and shipping addresses |
| **Device** | Browser and device features, whether it was seen before, whether it looks automated |
| **Network** | IP address, its country, whether it comes from a proxy or hosting provider |
| **Behaviour** | How fast the form was filled, copy-pasted card numbers, number of attempts |
| **History** | Earlier orders by this customer, earlier disputes, earlier refunds |

No single signal proves anything. A billing address that differs from the shipping address is normal for gifts. A new device is normal for a new phone. Fraud shows up as a **combination** that is unusual for this customer and this merchant.

## Velocity

**Velocity** means how often something happens in a window of time. For example, five attempts with different cards from one device within ten minutes, or twenty orders to one address in a day. Velocity checks are simple, cheap and effective against testing and bots. Choose windows and limits from your own data.

## Rules and models

- A **rule** is a statement you write: *if the IP country differs from the card country and the order is above 200, send to review.* Rules are clear, quick to change and easy to explain. They need people to maintain them and can pile up.
- A **model** is a statistical system trained on past cases that outputs a score. Models find patterns people miss and handle many signals at once. They need good labelled data, monitoring, and a way to explain decisions.

Most real systems use both: rules for known patterns and hard limits, a model for the rest.

## From score to decision

A score by itself does nothing. You choose thresholds that turn it into an action.

### Worked example: a points score (invented)

| Signal | Points |
|---|---|
| New device | +20 |
| Shipping and billing in different countries | +15 |
| IP country differs from card country | +25 |
| Order is three times the customer's usual amount | +20 |
| Five attempts in ten minutes | +30 |
| Returning customer with five earlier good orders | -25 |

Decision bands: below 30 approve, 30 to 59 review, 60 and above decline.

- **Order A:** returning customer, new phone (new device +20), good history (-25). Score **-5**, so approve.
- **Order B:** first order, new device (+20), IP country differs (+25), five attempts in ten minutes (+30). Score **75**, so decline.
- **Order C:** first order, shipping in a different country (+15), new device (+20). Score **35**, so review.

![A score becomes a decision](/diagrams/score-to-decision.svg "A score line from low to high with three bands: below 30 approve, 30 to 59 manual review, 60 and above decline. Three example orders sit on the line at minus 5, 35 and 75.")

## Choosing thresholds

Moving a threshold trades one error for another.

- Lowering the decline line stops more fraud but turns away more genuine customers (**false positives**).
- Raising it lets more fraud through (**false negatives**).

Measure both. Two figures to track are **precision** (of the orders you stopped, how many were really fraud) and **recall** (of all the fraud, how much you stopped).

## Common mistakes

- **Treating the score as the truth.** It is a probability-like estimate.
- **Never revisiting thresholds.** Fraud patterns, customers and seasons change.
- **Overfitting rules to last month's attack.** Keep rules simple and review them regularly.
- **Looking only at fraud caught.** Count good customers lost too.

## Check yourself

1. In the worked example, what is Order A's score and decision? *Answer: -5, approve.*
2. What does recall measure? *Answer: the share of all fraud you stopped.*
3. Why combine rules and models? *Answer: rules cover hard limits and known patterns, models find subtle combinations.*
`);

add("Fraud controls at checkout", `Controls are the actions the system takes once it has a view of the risk. Each one adds friction for the shopper, so the question is always whether the friction is worth it.

## The toolbox

- **Block or allow lists.** Known bad devices, emails or cards are refused. Known good customers skip checks.
- **Velocity limits.** Cap attempts per card, device, IP and account.
- **Card checks.** Security code (CVV) and, in some regions, address verification, give a quick signal that the payer has the card or address details.
- **Authentication.** 3-D Secure asks the issuer to authenticate the payment. Risk-based flows only challenge when needed. A successful authentication can move liability.
- **Step-up.** For medium risk, ask for something extra: authentication, a one-time code to the customer, or a confirmation by email.
- **Holds and manual review.** Delay shipping or fulfilment until a person checks the order.
- **Delivery controls.** Limits on changing delivery address after ordering, signed delivery for high value.

## The funnel

A payment attempt passes through several filters. Each filter removes some payments, some of which were bad and some of which were good.

### Worked example (invented counts)

Out of **1,000** attempts:

| Stage | Result |
|---|---|
| Rules block outright | 30 |
| Manual review rejects | 10 |
| Shoppers abandon at the authentication step | 30 |
| Issuers decline | 60 |
| **Approved** | **870** |

1,000 - 30 - 10 - 30 - 60 = 870. Approval is 87%.

![The checkout funnel](/diagrams/fraud-funnel.svg "A funnel showing 1,000 payment attempts. 30 are blocked by rules, 10 rejected after manual review, 30 abandon at authentication and 60 are declined by issuers, leaving 870 approved.")

Look at each exit. Rule blocks are your decision. Abandonment is a cost of friction. Issuer declines are outside your control but can be influenced by sending better data.

## The cost of false declines

Strict is not automatically safe. Compare two policies on the same 10,000 orders averaging 50.00 with a 30% margin (invented).

| | Strict policy | Balanced policy |
|---|---|---|
| Orders declined | 800 | 300 |
| Of those, genuine | 600 | 100 |
| Fraud that gets through | 20 orders | 90 orders |
| Lost margin on genuine declines | 600 x 50 x 0.30 = 9,000 | 100 x 50 x 0.30 = 1,500 |
| Fraud loss (amount) | 20 x 50 = 1,000 | 90 x 50 = 4,500 |
| Chargeback fees at 15.00 | 300 | 1,350 |
| **Total cost** | **10,300** | **7,350** |

The strict policy stops more fraud and still costs more. The best policy sits where the two costs balance, and it moves when your margin, average order or fraud pattern changes. A merchant with a 5% margin should be much stricter than one with a 60% margin.

## Choosing friction wisely

- Use more friction on higher risk, not on everyone.
- Offer a second chance: if a payment fails, let the shopper retry or choose another method instead of ending the session.
- Tell the shopper what is happening ("Your bank may ask you to confirm") so that a challenge does not look like an attack.
- Keep returning customers smooth.

## Common mistakes

- **Optimising a single number.** Fraud rate alone, or approval rate alone, hides the trade-off.
- **Putting all friction at one step.** Spread checks so most of the traffic passes quickly.
- **Forgetting abandoned authentication.** Those shoppers are lost silently.
- **Copying another merchant's thresholds.** Your margin and customers are different.

## Check yourself

1. In the funnel, how many of 1,000 are approved? *Answer: 870.*
2. Why can a strict policy cost more? *Answer: it loses more genuine margin than it saves in fraud.*
3. Name two controls that add friction only for risky orders. *Answer: step-up authentication and manual review.*
`);

add("Disputes in depth", `A **dispute** starts when a cardholder tells their bank they do not accept a payment. The bank may then take the money back from the merchant's side through a **chargeback**. The detailed rules belong to each card network, and they change, so this lesson teaches the common shape. Always check the current rules for the scheme you work with.

## The ladder

![The dispute ladder](/diagrams/dispute-ladder.svg "A five step ladder from enquiry to chargeback, representment, pre-arbitration and arbitration. Each step shows who acts and that cost and risk grow as you climb.")

1. **Enquiry or retrieval request.** The issuer asks for information about a payment. This is not yet a chargeback. A prompt, clear answer often ends the matter.
2. **Chargeback.** The issuer takes the money back and sends a reason code with a deadline.
3. **Representment, also called second presentment.** The merchant and acquirer answer with evidence. If the issuer accepts, the money returns.
4. **Pre-arbitration.** The issuer disagrees and asks again, sometimes with new arguments. Some schemes have this step and some fold it into other stages.
5. **Arbitration.** The network decides. The losing side pays the fees. It is rare and expensive.

Few cases climb to the top. Most are settled at the first two rungs, by the merchant accepting the loss or the issuer accepting the evidence.

## Reason groups

Networks use many reason codes, but they fall into a handful of families:

| Family | Typical meaning | What helps |
|---|---|---|
| **Fraud** | The cardholder says they did not make the payment | Proof of authentication, linked earlier genuine purchases, delivery to the cardholder's address |
| **Authorisation** | The payment was processed wrongly: no approval, expired approval, declined and then submitted anyway | Records showing a valid approval and correct timing |
| **Processing errors** | Wrong amount, duplicate, wrong currency, paid by another means | Receipts and records showing a single correct charge |
| **Consumer disputes** | Goods or service not received, not as described, cancelled, credit not given | Delivery proof, terms accepted, communication, refund records |

Read the reason first. Evidence that does not address the reason is wasted, and sometimes harmful.

## Evidence that works

Good evidence is **specific to the reason, dated, and easy for a stranger to follow**.

- For fraud: proof that the cardholder authenticated, and a history of earlier undisputed purchases linked by device, address or account. Networks have rules for how earlier purchases may be used.
- For delivery: carrier proof with date, address and signature or photo.
- For service: logs showing the customer used it.
- For cancellation: your policy, the date the customer agreed to it, and what you did.

A one-page summary that points at each attachment helps the reviewer. Do not send everything. Send what answers the reason.

## Time limits

Cardholders have a limited window to raise a dispute, often counted from the transaction date or the expected delivery date, and it varies by scheme and reason. Merchants then have a short deadline to respond, and the acquirer sets an earlier internal deadline. Late evidence is not read.

## Worked example: the win rate

A merchant receives **100** chargebacks in a month (invented).

| Step | Cases |
|---|---|
| Chargebacks received | 100 |
| Merchant decides not to contest (low value or clearly valid) | 30 |
| Contested | 70 |
| Contested and won | 35 |
| Contested and lost | 35 |

- **Win rate on contested cases:** 35 / 70 = 50%.
- **Recovery rate on all cases:** 35 / 100 = 35%.

Both are useful and mean different things. Contesting costs staff time, so the right question is whether the expected recovery covers it. A 10.00 chargeback with a 15.00 handling cost is rarely worth contesting, but is worth preventing.

## Common mistakes

- **Treating a retrieval request as optional.** Ignoring it often leads to a chargeback.
- **Answering with the wrong evidence.** Check the reason first.
- **Missing the internal deadline.** Plan for the acquirer's earlier date.
- **Counting only wins.** A win still costs time, and the fee may not come back.

## Check yourself

1. What is representment? *Answer: the merchant and acquirer answering a chargeback with evidence.*
2. In the worked example, why are the win rate and recovery rate different? *Answer: one divides by contested cases, the other by all cases.*
3. Why read the reason before gathering evidence? *Answer: evidence must answer that specific reason.*
`);

add("Preventing disputes", `Winning a dispute is slower and costlier than preventing it. Prevention is mostly ordinary good service, plus a few specific tools.

## Why customers dispute

Customer research and merchant data point to the same few causes:

- **They do not recognise the charge.** The statement shows a name they do not know.
- **They cannot reach you.** Disputing is easier than finding the contact page.
- **They are unhappy and want a refund.** The refund process feels slower than a dispute.
- **They forgot a subscription or free trial.**
- **Something really went wrong:** late delivery, wrong item, a duplicate charge.
- **Someone else used their card.** True fraud.

Most of the first five can be fixed by the merchant.

## The tools

### A clear descriptor

The **statement descriptor** is the text on the cardholder's statement. Use a name customers recognise, add a phone number or web address if the field allows it, and keep it stable. A confusing descriptor is one of the cheapest sources of avoidable disputes.

### Easy refunds and contact

Put your contact details on the receipt and on every email. Make refunds quick. A refund costs the sale amount. A dispute costs the sale amount, a fee, staff time and a mark on your ratios.

### Honest communication

Send confirmation emails for orders, shipping updates and renewal reminders. Say clearly when a free trial turns into a paid one. Tell customers how to cancel.

### Delivery proof

Keep carrier tracking and signature or photo evidence for higher-value orders. Keep these records for longer than the dispute window.

### Pre-dispute alerts

Some issuers and networks offer **alert services**: when a cardholder starts to question a payment, the merchant is told and may refund before a chargeback is raised. Availability, cost and the effect on ratios vary by program and region, so read the terms. Refunding an alerted case is usually cheaper than losing it, but it should be a considered policy, not an automatic reflex, because a fraudster can profit from a quick refund too.

### Authentication and signals

3-D Secure and good fraud signals reduce true fraud disputes and can move liability. They also add friction, so use them where the risk is.

## Worked example: refund or dispute?

A shopper is unhappy with a 100.00 order. Compare the two paths (invented fees).

| | Refund | Dispute |
|---|---|---|
| Sale amount returned | 100.00 | 100.00 |
| Chargeback fee | 0 | 15.00 |
| Staff time | 2.00 | 10.00 |
| Counts toward dispute ratio | No | Yes |
| **Cost** | **102.00** | **125.00 plus ratio impact** |

Even before the ratio is considered, the refund is cheaper. The earlier you resolve it, the better.

## Measuring prevention

Track:

- disputes per 1,000 orders, by reason
- the share of disputes that are "not recognised", which points to descriptor problems
- the time between a customer's first contact and your reply
- the refund rate and the share of refunds issued before a dispute

When one reason grows, find its cause. A jump in "not received" often means a carrier or warehouse problem, not fraud.

## Common mistakes

- **Making refunds hard.** Customers go to their bank instead.
- **Changing the descriptor without warning.** Customers see an unknown name.
- **Treating dispute reasons as one number.** Each reason has its own fix.
- **Refunding everything automatically.** Fraudsters learn the pattern.

## Check yourself

1. Which dispute reason is most helped by a better descriptor? *Answer: the customer does not recognise the charge.*
2. Why is a refund usually cheaper than a dispute? *Answer: no chargeback fee, less handling, and it does not count toward the ratio.*
3. Why keep delivery records beyond the dispute window? *Answer: disputes can arrive late, and evidence has to still exist.*
`);

add("Fraud on bank payments", `Bank transfers and direct debits have their own fraud patterns. Many of them rely on tricking the customer rather than stealing a card number.

## Authorised and unauthorised

- **Unauthorised fraud:** someone else makes the payment without the account holder's permission, for example through stolen online banking credentials. The bank usually bears the loss under consumer protection rules, unless the customer was grossly negligent.
- **Authorised push payment (APP) fraud:** the account holder is persuaded to make the payment themselves. The payment was authorised, but the reason for it was a lie.

APP fraud grew because credit transfers are fast, hard to reverse and widely used. A criminal no longer needs to defeat the bank's security. They defeat the customer.

## Common scam types

| Scam | How it works |
|---|---|
| **Invoice redirection** | A fraudster impersonates a supplier or a manager and sends new bank details. The next real invoice is paid to the wrong account. |
| **Impersonation** | A caller pretends to be a bank, the police or a tax office and says the money is "at risk" and must be moved. |
| **Purchase scam** | A buyer pays for goods that do not exist. |
| **Romance and investment scams** | A long-running relationship or a promised high return, followed by repeated payments. |

The money often goes first to a **mule account**: an account, sometimes belonging to a real person who was recruited or deceived, that receives and then forwards the funds quickly.

## Why speed matters

On an instant payment the money can be moved on in seconds. A recall request sent an hour later usually finds an empty account. This is why controls must act **before** the payment, and why receiving banks matter as much as sending banks.

## Controls

- **Name checking (confirmation of payee).** Before the payment is sent, the payer's bank checks whether the name entered matches the name on the destination account. Several countries and schemes now offer a version of this.
- **Warnings that fit the scam.** A generic banner is ignored. A warning that matches the payment purpose, shown when the pattern fits, works better.
- **Delays and cooling-off.** A short hold on new payees or unusual high-value payments gives time to think and time to stop a fraudster.
- **Behaviour analysis.** Typing patterns, a call in progress, a first payment to a new payee, an unusual amount.
- **Mule detection.** Receiving banks watch for new accounts that receive and quickly forward funds, and freeze or return them.

## The UK reimbursement rules

From **7 October 2024**, UK firms must reimburse many victims of APP fraud on Faster Payments and CHAPS payments, up to **85,000** per claim as standard, with the cost shared between the sending and receiving firms. A firm may apply an optional excess of up to 100, except for vulnerable consumers, and victims should report within 13 months. Facts last checked on 4 December 2026 against the regulator's announcement. Rules differ in other countries and can change, so always check the current position for the market you work in.

The effect on design is large: when the receiving bank also pays, it has a reason to find mule accounts.

## Direct debit fraud and misuse

- **Mandate fraud:** someone sets up a mandate using another person's account details.
- **Misuse by the payee:** a merchant collects amounts or dates that were not agreed.
- **Disputes and returns:** the payer's protections allow a refund claim for unauthorised or incorrectly collected debits. Banks return debits for reasons such as no funds or account closed.

Because the payer has strong protections, the payee and its bank carry the risk and manage it with limits and monitoring.

## Worked example: invoice redirection (invented)

A company owes a supplier **24,000**. An email, apparently from the supplier, says the bank account has changed. The accounts clerk pays the new account.

1. The payment is instant and shows as successful.
2. Two days later the real supplier asks where its money is.
3. The company calls its bank. The money left the destination account within minutes.

A phone call to a known number, before changing any bank details, would have stopped it. This is the cheapest control: **verify changes of bank details through a second channel you already trust.**

## Common mistakes

- **Treating a victim's authorisation as the end of the discussion.** The rules and the fraud type matter.
- **Warning everyone constantly.** People stop reading.
- **Looking only at the sending side.** The receiving account is where mules show up.

## Check yourself

1. What makes APP fraud different from unauthorised fraud? *Answer: the account holder authorises the payment, having been deceived.*
2. Why is speed a problem for recalls? *Answer: the funds are usually moved on within minutes.*
3. What is the cheapest defence against invoice redirection? *Answer: confirming changes of bank details through a second, trusted channel.*
`);

add("Risk metrics and thresholds", `You cannot manage what you cannot measure, and you can easily measure the wrong thing. This lesson defines the main figures, shows how they are calculated, and explains the monitoring programmes that give some of them teeth.

## The main figures

| Figure | How it is calculated | What it tells you |
|---|---|---|
| **Fraud rate** | Fraud amount (or count) divided by sales amount (or count) | How much fraud gets through |
| **Dispute ratio** | Disputes divided by settled transactions | How many customers challenge payments |
| **Approval rate** | Approved attempts divided by all attempts | How much business you win |
| **False positive rate** | Genuine orders refused divided by all genuine orders | How much good business you turn away |
| **Win rate** | Cases won divided by cases contested | How good your evidence is |
| **Refund rate** | Refunds divided by sales | Product and service quality |

Always say whether a figure counts **transactions or money**, and which **period** it covers. A fraud rate by value and a fraud rate by count can differ by a factor of ten.

## Timing: calendar and cohort

Disputes arrive weeks or months after the sale. There are two ways to compute a ratio:

- **Calendar view:** disputes received this month divided by transactions settled this month. This is how monitoring programmes usually work, because it is simple and the data is ready.
- **Cohort view:** disputes eventually raised on this month's sales divided by this month's sales. It is more accurate but must wait for the window to close.

Use the calendar view for programme limits and the cohort view for judging a change. A new rule launched last week cannot be judged on calendar disputes yet, because the disputes from its sales are still to come.

### Worked example: a monthly dashboard (invented)

A merchant settled **20,000** transactions in a month.

| Item | Count |
|---|---|
| Fraud reported by issuers | 30 |
| Fraud disputes | 70 |
| Non-fraud disputes | 100 |
| **Total** | **200** |

Combined ratio: 200 / 20,000 = **1.00%**. Fraud by value was 0.12% of sales, the approval rate was 87% and the win rate on contested cases was 50%.

![A monthly risk dashboard](/diagrams/risk-dashboard.svg "Four invented measures for one month: a combined dispute and fraud ratio of 1.00 percent against an example limit of 1.50 percent, fraud by value of 0.12 percent, an approval rate of 87 percent, and a win rate of 50 percent on contested cases.")

## Monitoring programmes

Card networks and acquirers run monitoring programmes. A merchant or acquirer whose ratio is too high pays fees, must show a plan, and may eventually lose the ability to accept cards. The details are programme specific and they change often.

### An example: one network's programme (checked 4 December 2026)

This is a summary in our own words, from public material, and it is not affiliated with or endorsed by the network. Check the network's current documents before relying on it.

- The ratio counts, for each month, fraud-reported transactions, fraud disputes and non-fraud disputes, divided by the month's settled transactions. Some cases, for example those resolved through a rapid resolution route, are excluded.
- From **1 April 2026**, outside the Middle East and North Africa, a merchant is treated as **excessive** at **1.50%** or above. Before that the line was 2.20%.
- A merchant is only in scope above a minimum number of fraud and dispute events in the month, **more than 1,500** outside the Middle East and North Africa.
- Acquirers have their own lines, with an "above standard" band from **0.50%** and an "excessive" band from **0.70%**.
- Fees apply per case for ratio breaches.

### Why the floor matters

The merchant in the dashboard example had 200 events, far below the 1,500 floor, so it would not be in scope even though its ratio is 1.00%. A merchant with **200,000** settled transactions and **3,400** events has a ratio of 1.70%, above both the line and the floor. It is in scope. Small merchants are watched by their acquirer, not the network programme, and acquirers set their own tougher limits.

## Setting your own limits

Do not wait for a network line. Set internal limits well below it, for example amber at two-thirds of the line and red at 80%, and act at amber. Break every ratio down by product, country, channel and payment method. An average of 1.0% can hide one product at 4%.

## Reading a metric change

When a figure moves, ask in order:

1. Did the **denominator** change? A drop in sales raises every ratio.
2. Did the **mix** change? A new country or product has a different risk.
3. Did **timing** change? A batch of old disputes can arrive at once.
4. Did a **control** change? A new rule or a provider change.
5. Is it **real**? A short-term spike may be noise.

## Common mistakes

- **Comparing different definitions.** Check what each ratio counts.
- **Looking at monthly averages only.** A weekly view catches problems sooner.
- **Ignoring the denominator.** Falling sales make ratios worse with no change in risk.
- **Optimising for the programme line.** Stay far below it instead.

## Check yourself

1. In the dashboard example, what is the combined ratio? *Answer: 200 / 20,000 = 1.00%.*
2. Why is a calendar ratio unsuitable for judging a rule launched last week? *Answer: disputes from its sales have not arrived yet.*
3. Why does the volume floor matter? *Answer: small merchants may not be in scope of the network programme even with a high ratio.*
`);

add("Building a risk operation", `Tools do not run themselves. A risk operation is people, queues, feedback and rules for changing the system safely.

## The pieces

- **Detection:** rules, models and monitoring that produce alerts and scores.
- **Queues:** work that needs a person, such as orders for review, merchant alerts, dispute cases and customer complaints.
- **Decisions:** clear guidance on what to do for each kind of case.
- **Feedback:** outcomes flowing back into the rules and models.
- **Governance:** who may change rules, how changes are tested, and how decisions are recorded.

## Queues and capacity

A queue is only useful if it is worked on time. Plan capacity from numbers.

### Worked example: staffing a review queue (invented)

- Orders sent to review each day: **400**
- Average handling time: **6 minutes**
- Hours of work: 400 x 6 / 60 = **40 hours**
- Productive time per reviewer per day: about **6 hours**
- Reviewers needed: 40 / 6 = **6.7**, so seven people, plus cover for breaks and absence.

If review takes longer than the shipping promise, customers wait, so it is better to cut the queue (better rules, better thresholds) than to hire without end. Measure time to decision, not only volume.

## Reviewer quality

- Write clear guidance with examples of approve, reject and escalate.
- Sample and double-check decisions. Compare reviewers on the same cases.
- Record a reason for every decision, chosen from a short list. Those reasons become training data.
- Rotate reviewers across case types so that errors are noticed.

## The labels problem

A model learns from outcomes, and fraud outcomes arrive late. A chargeback may come weeks or months after the sale. This causes three problems.

- **Late labels.** Recent orders look clean only because disputes have not arrived. Do not train or judge on data that is too fresh.
- **Biased labels.** Orders you blocked have no outcome. You never learn whether they were fraud. Keep a small, controlled sample of borderline orders that you let through so you can measure what you are missing, where the rules and the risk allow it.
- **Changing attackers.** Patterns move, so a model degrades. Monitor its inputs and its results, and retrain on a schedule.

## Changing rules safely

1. **Propose** the change with the reason and the expected effect.
2. **Test in shadow mode:** run the rule on live traffic without acting, and look at what it would have done.
3. **Roll out gradually:** a share of traffic first.
4. **Watch** the metrics for approvals, fraud and complaints.
5. **Record** the decision and review it later. Remove rules that no longer earn their place.

## Fairness, privacy and law

Risk decisions affect real people.

- **Avoid proxies.** A rule that uses postal area, name patterns or device types may treat groups unfairly even though it never mentions a protected characteristic.
- **Collect only what you need,** keep it for as long as it is useful, and protect it.
- **Explain and allow appeals.** Customers should have a way to challenge a refusal, and a person should be able to look again.
- **Know the law.** Data protection law in many places restricts decisions made only by automated means and gives people rights to information about them. Take advice for your market.

## Working with others

Risk touches support, engineering, finance and legal. Agree who is told when a ratio turns amber, who can pause a product, and who speaks to the acquirer. Write it down before an incident.

## Common mistakes

- **Training on fresh data.** Disputes have not arrived yet.
- **Never reviewing the rules.** Old rules block good customers.
- **Skipping shadow mode.** A rule that looks fine can block half your best customers.
- **Hiding reasons from customers.** Appeals need something to appeal against.

## Check yourself

1. Why shouldn't you judge a model on last week's orders? *Answer: dispute outcomes have not arrived, so they look cleaner than they are.*
2. What is shadow mode? *Answer: running a rule on live traffic without acting on it, to see what it would do.*
3. Name one fairness risk in rules. *Answer: proxies, where a rule indirectly treats groups differently.*
`);

add("Capstone: a month of losses", `This capstone ties the course together. Work through it on paper or in a document. There is no single right answer, but there are better and worse reasoned ones.

## The scenario

**Northwind Gadgets** is an online electronics shop. All figures are invented.

| Item | Last month |
|---|---|
| Settled transactions | 120,000 |
| Average order | 85.00 |
| Fraud reported by issuers | 400 |
| Fraud disputes | 960 |
| Non-fraud disputes | 840 |
| Approval rate | 91% (was 94% three months ago) |
| Margin | 22% |

The non-fraud disputes break down as 420 goods not received, 250 not recognised, and 170 subscription or cancellation problems.

Further facts:

- Six weeks ago Northwind launched a new range of games consoles. 55% of fraud disputes are on these.
- Most fraud disputes are on orders with no authentication, shipped to an address different from the billing address.
- The acquirer has written to say the ratio is above their comfort line and asks for a plan within two weeks.
- Customer support says refunds take five working days to process.
- The "not recognised" disputes mostly show the descriptor NGX*DIGITAL.

## Questions to work through

1. **Calculate the combined ratio.** (400 + 960 + 840) / 120,000. Is it above the example line of 1.50% from lesson 8? Are you above the volume floor? What does each answer mean?
2. **Where is the problem?** Split the 2,200 events by cause. Which two or three causes are the largest and which are fixable by operations, not rules?
3. **Estimate the money.** Take 960 fraud disputes at 85.00 plus a 15.00 fee. Add margin lost on genuine orders if you tighten rules. Compare the cost of a strict and a balanced policy, as in lesson 4.
4. **Design the controls.** Which authentication, review and delivery rules would you apply to the console range? What would you do for returning customers?
5. **Fix the cheap things first.** Descriptor, refund speed, cancellation flow, delivery proof. Estimate which would remove the most disputes.
6. **Plan the measurement.** Which numbers will you report weekly? Which limits, amber and red, will you set? How will you tell, in four weeks, whether the changes worked, given that disputes arrive late?
7. **Write to the acquirer.** In five sentences, say what you found, what you are changing, when, and how you will report.
8. **Check fairness and privacy.** Does any rule you plan to use risk treating a group of customers unfairly? What would you tell a refused customer?

## A decision record

Use this format for each change.

- **Decision:** one sentence.
- **Evidence:** the numbers behind it.
- **Options considered:** at least two.
- **Expected effect:** in fraud, disputes and approvals.
- **Risks:** what could go wrong.
- **Owner and date:** who will do it and when.
- **Review:** when you will check the results.

## A checklist you can reuse

- Do we know which of the three losses we have?
- Are ratios broken down by product, country and channel?
- Are the limits set below the network and acquirer lines, with alerts?
- Do disputes have reasons recorded, and does each reason have an owner?
- Are descriptors, receipts, refunds and cancellation easy for customers?
- Do we have shadow-mode testing and a rule review schedule?
- Do reviewers have guidance, sampling and recorded reasons?
- Can customers appeal, and is the data we hold justified?

## Where to go next

- Practise in the labs: the evidence pack lab, the issuer decision desk and the merchant risk lab.
- Read the acquiring operations course for the acquirer's view of the same ratios.
- Work through the case of the week and the interview preparation cards.
`);

const QUIZ = [
  ["A shop loses a 100.00 sale to a stolen card. Goods cost 60.00, the chargeback fee is 15.00 and staff time is 10.00. What did it pay beyond the reversed sale?", ["25.00", "60.00", "85.00", "185.00"], 2, "60.00 + 15.00 + 10.00 = 85.00."],
  ["Which statement about fraud, disputes and merchant failure is best?", ["They are the same thing and need the same fix", "They overlap but need different tools and have different payers", "Only fraud costs money", "Only merchants lose money"], 1, "They overlap, but each has its own causes, owners and fixes."],
  ["A burst of 40 attempts of 1.00 with 40 different card numbers from one device, most declined, is most likely:", ["Account takeover", "Friendly fraud", "Card testing", "A bust-out"], 2, "Many small attempts with many numbers is the card testing pattern."],
  ["A cardholder disputes a purchase they made and received, because they did not recognise the descriptor. Which defence helps most?", ["Stronger authentication", "A clearer descriptor, receipts and delivery proof", "Blocking all new devices", "Declining more orders"], 1, "The cardholder made the purchase, so authentication would not have helped. Recognition and proof do."],
  ["In the points example, a first order has new device +20, IP mismatch +25 and five attempts in ten minutes +30. With a decline line of 60, the decision is:", ["Approve", "Review", "Decline", "Cannot tell"], 2, "20 + 25 + 30 = 75, above 60, so decline."],
  ["Tightening a fraud threshold usually:", ["Reduces both fraud and false declines", "Reduces fraud but increases false declines", "Increases fraud and reduces false declines", "Has no effect on cost"], 1, "Stricter rules stop more fraud and also refuse more genuine customers."],
  ["Of 1,000 attempts, 30 are blocked by rules, 10 rejected in review, 30 abandon authentication and 60 are declined by issuers. How many are approved?", ["870", "900", "930", "970"], 0, "1,000 - 30 - 10 - 30 - 60 = 870."],
  ["100 chargebacks are received, 30 are not contested, 70 are contested and 35 are won. What is the win rate on contested cases?", ["35%", "50%", "70%", "30%"], 1, "35 / 70 = 50%. The recovery rate on all cases is 35%."],
  ["What is authorised push payment fraud?", ["A thief uses stolen online banking credentials", "A card is counterfeited at a shop", "The account holder is deceived into sending the payment themselves", "A direct debit is returned for no funds"], 2, "The payment is authorised by the customer, but they were tricked."],
  ["Which control is the cheapest defence against invoice redirection?", ["Confirming a change of bank details through a second, trusted channel", "Sending money in smaller amounts", "Using a longer password", "Waiting a month to pay"], 0, "A call to a known number defeats a forged email."],
  ["A merchant settled 20,000 transactions and had 200 combined fraud and dispute events. The ratio is:", ["0.10%", "1.00%", "2.00%", "10.00%"], 1, "200 / 20,000 = 1.00%."],
  ["Why should a model not be judged only on last week's orders?", ["Last week had too few orders", "Models only work on old data", "Disputes arrive weeks later, so recent orders look cleaner than they are", "Recent orders are always more fraudulent"], 2, "Fraud labels arrive late, so fresh data is incomplete."],
];

module.exports = [
  { id: "disputes-fraud-risk", title: "Disputes, fraud and risk in depth", level: "Intermediate", minutes: 170, summary: "The three kinds of loss and who pays, card and bank-rail fraud, signals and scoring, checkout controls and the cost of false declines, disputes from enquiry to arbitration, prevention, risk metrics and monitoring programmes, building a risk operation, and a capstone month of losses.",
    lessons: LESSONS,
    quiz: QUIZ.map((x) => Q(x[0], x[1], x[2], x[3])),
    tasks: [
      T("evidence", "Win a case in the evidence pack lab.", "Open /labs/evidence, choose documents, write the note and submit.", (a) => !!(a.evid && a.evid.did && a.evid.did.won)),
      T("desk", "Score the issuer decision desk.", "Choose a decision for all 20 payments and press Score.", (a) => !!(a.assur && a.assur.did && a.assur.did.desk_done)),
      T("thresholds", "Run the score threshold lab.", "Open /labs/merchant-risk and try different reject and review lines.", (a) => !!(a.mrisk && a.mrisk.did && a.mrisk.did.thr_run)),
      T("monitor", "Run a merchant monitoring scenario.", "Use the monitoring tab of the merchant risk lab.", (a) => !!(a.mrisk && a.mrisk.did && a.mrisk.did.monitor_run)),
    ] },
];
