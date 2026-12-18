"use strict";
// Course: smart routing and multi-currency cards. Own wording from general knowledge. Every route, fee, rate and balance in the labs and
// in this course is INVENTED for teaching and labelled so. Not affiliated with any network, scheme, bank or provider; no real network is named.
const T = (id, text, hint, check) => ({ id, text, hint, check });
const Q = (q, options, answer, why) => ({ q, options, answer, why });
const spread = (q) => { const o = q.options.slice(); let h = 0; for (const ch of "routing|" + q.q) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const to = h % o.length; [o[q.answer], o[to]] = [o[to], o[q.answer]]; return { ...q, options: o, answer: to }; };
const LESSONS = [];
const add = (title, md) => LESSONS.push({ title, md });

add("Why a payment has more than one way to travel", `Many payments can take more than one **route**. A route is a path from the merchant to the money: a card network, a local debit network, a bank transfer, a wallet. Which one a payment takes is a decision, and somebody or something makes it, even when nobody notices.

## Where the choice appears

- A card may carry two networks, for example a local one and a global one, and the merchant's setup decides which gets the payment.
- A merchant with several acquirers or payment providers can send a payment through any of them.
- A customer can pay by card or by bank transfer for the same basket, and the checkout can nudge them.
- A payment that fails on one route can be tried again on another.

## What a route changes

| What changes | Why the merchant cares |
|---|---|
| **Acceptance cost** | The fee the route takes, usually a percentage plus a flat amount |
| **Approval rate** | The share of attempts that succeed |
| **Fraud exposure** | How much fraud reaches the merchant and who pays for it |
| **Dispute economics** | How often a payment is challenged, what each dispute costs and how often the merchant wins |
| **Speed and cut-offs** | When the money arrives |
| **Currency handling** | Whether a conversion happens, who does it and at what margin |

A router weighs these. A weak router looks at only the first one. This course shows why that is not enough, and then builds up a better rule step by step.

## About the numbers in this course

Everything numeric here is **invented** for teaching. The four routes in the lab are fictional (Route Alpha, Beta, Gamma and Delta). They are not any real network or provider, and the fees and rates are not real prices. Real fees depend on contracts, regulation, card type and region, and they change. Treat the figures as practice material, not as a guide to any real cost.

## Try it

Open the **Intelligent routing lab** (/labs/routing). The table at the top lists the four routes with their invented base figures. You will use it in every lesson.

*Answer: a route can differ in cost, approval rate, fraud exposure, dispute economics, speed and currency handling, not just in fee.*`);

add("Least-cost routing and its blind spot", `**Least-cost routing** sends each payment to the eligible route with the lowest fee for that payment. It is the oldest and simplest routing rule, and it is a fine start. It is also easy to explain: the router compares a few numbers and picks the smallest.

## How it works

For one payment the router works out the fee on each eligible route. In the lab: fee = amount x percentage + flat amount, plus a currency conversion cost where one applies. It picks the lowest.

Example with invented figures, 80.00 in euro on a debit card, domestic:

| Route | Fee |
|---|---|
| Alpha | 80 x 0.20% + 0.03 = 0.19 |
| Beta | 80 x 1.60% + 0.10 = 1.38 |
| Delta | 80 x 0.90% + 0.05 = 0.77 |

Least cost picks Alpha, and saves 1.19 against Beta. The saving is real, and over a million payments it adds up.

## The blind spot

Least cost assumes every attempt succeeds, nothing goes wrong afterwards and all routes carry equal risk. None of that is guaranteed.

- A route with a lower fee may **decline more**. A declined payment pays no fee, but it also pays the merchant nothing. The lost sale is a cost.
- A route may let **more fraud** through, or leave the fraud liability with the merchant.
- A route may produce more **disputes**, or give the merchant fewer chances to win them.

A fee is paid only on approved payments. A lost sale is lost on every decline. If a route approves 1.5 points less often on a basket of 80, the lost sales are about 1.20 on average, which can swallow the whole fee saving.

## Another simple rule: max approval

The opposite rule sends each payment to the route with the highest approval rate. It protects revenue, but it ignores cost. If the best-approving route is also the dearest, the rule can overpay on every payment.

Each simple rule looks at one number. The next lesson combines them.

## Try it

In the Intelligent routing lab, rank an 80 euro debit payment with the strategy set to least cost. Then switch to max approval and rank it again. Do they pick the same route?

*Answer: not always. That disagreement is the whole reason to go beyond a single number.*`);

add("Risk-adjusted routing: put every cost in one currency", `**Risk-adjusted routing** adds up everything a route is expected to cost and picks the route with the best expected result. The trick is to turn each concern into the same unit, money, so they can be added.

## The expected-net idea

For a payment of amount A on a route, with approval probability p:

- **Acceptance cost** = p x (fee + conversion cost). You pay the fee only when it is approved.
- **Lost sales** = (1 - p) x A. A decline loses the sale.
- **Fraud cost** = p x fraud rate x A x (1 - share shifted away). A fraudulent approved payment can be charged back to the merchant, unless liability sits elsewhere.
- **Dispute cost** = p x dispute rate x (dispute fee + (1 - win rate) x A). Every dispute costs a fee, and the merchant loses the amount when it does not win.

**Expected net = A - acceptance cost - lost sales - fraud cost - dispute cost.**

The route with the highest expected net is the best one for this payment. Nothing is mysterious: it is the same arithmetic as least cost, with the missing costs added.

## A worked example, invented figures

Amount 100.00. Route X: fee 0.50, approval 90%. Route Y: fee 1.50, approval 96%. Ignore fraud and disputes for now.

| | Route X | Route Y |
|---|---|---|
| Acceptance cost | 0.90 x 0.50 = 0.45 | 0.96 x 1.50 = 1.44 |
| Lost sales | 0.10 x 100 = 10.00 | 0.04 x 100 = 4.00 |
| Expected net | 100 - 10.45 = 89.55 | 100 - 5.44 = 94.56 |

Route Y costs three times as much per approved payment, and it is still better by 5.01 on every 100 of sales. Least cost would pick X and lose money.

## Why the weights matter

Expected net treats a euro of lost sales, a euro of fraud and a euro of fee the same. A real business may not. A merchant with a tight fraud programme may weight fraud higher, because chargeback ratios can trigger monitoring programmes. The lab offers a **weighted** strategy, with a weight for each of the four parts, so you can see how opinions change the pick. Weights are a policy decision, not a mathematical fact.

## Try it

Rank a 600 euro credit-card payment in the lab with risk-adjusted and then least cost. Read the breakdown table: which column explains the difference?

*Answer: usually the lost sales column. On a large basket a small difference in approval outweighs a fee gap.*`);

add("Fraud exposure and who carries it", `Fraud cost is not the same on every route, and it is not the same for every payment on the same route. Three things move it.

## 1. The route's own fraud rate

Some routes see more fraud because of who uses them and how. A bank transfer where the customer logs in at their own bank has very little payment fraud of the stolen-credential kind. A card-not-present route sees more. The lab uses invented base rates in basis points (1 basis point is 0.01%).

## 2. The payment itself

Larger baskets, cross-border cards and risky goods carry more fraud. In the lab, a cross-border card doubles the fraud rate and a basket above 500 raises it by half again. The traffic mixes add a fraud-pressure factor, for example for risky digital goods.

## 3. Who holds the liability

Strong customer authentication, such as **3-D Secure** on cards, can **shift the liability** for some fraud from the merchant to the issuer when the cardholder authenticated. In the lab, 3-D Secure cuts the fraud rate and shifts most of what remains. The price is a little extra friction, which shows up as a small approval penalty. Check the effect by ranking the same payment with and without 3-D Secure.

## The routing consequence

A router that knows a payment was authenticated can accept a route it would otherwise avoid, because the fraud exposure is lower. A router that sees a risky payment can prefer a route with strong fraud tools or a bank-based route, even at a higher fee.

## Cautions

- Fraud rates come from history. A new fraud pattern is invisible until it has happened.
- Routing must not become a way to hide fraud from a monitoring programme by spreading it across routes. Ratios are measured per route and per programme, and the aim is less fraud, not better-looking numbers.
- Liability rules are set by the network and the law, and they change. The lab's rule is a teaching simplification.

## Try it

Rank a 300 euro credit-card payment from a cross-border card, once without 3-D Secure and once with it. Compare the fraud column of the chosen route.

*Answer: the fraud cost falls sharply with 3-D Secure, and the ranking can change because of it.*`);

add("Dispute economics", `A **dispute** (chargeback) is a challenge to a payment after it has settled. It is a cost even when the merchant wins, because answering takes time and many routes charge a fee for each one. Dispute economics is how often it happens, what each one costs and how often the merchant wins.

## The pieces

- **Dispute rate**: the share of approved payments that are disputed.
- **Dispute fee**: charged for each dispute, win or lose.
- **Win rate**: the share the merchant recovers by presenting evidence.
- **Amount at risk**: the sale amount, lost when the dispute is lost.

Expected dispute cost for one approved payment = dispute rate x (fee + (1 - win rate) x amount).

## Example, invented figures

A 200.00 sale. Route Beta: dispute rate 0.35%, fee 20.00, win rate 55%. Route Gamma (pay by bank): dispute rate 0.02%, fee 5.00, win rate 90%.

- Beta: 0.0035 x (20 + 0.45 x 200) = 0.0035 x 110 = 0.385 per payment
- Gamma: 0.0002 x (5 + 0.10 x 200) = 0.0002 x 25 = 0.005 per payment

Per payment these look small. At a million payments the first is 385,000 and the second is 5,000. The figures are invented but the point is real: dispute cost is a rate times a size, so it grows with volume and with basket size.

## Why it can flip a decision

For low-value goods the dispute fee dominates: a 15.00 sale with a 15.00 dispute fee is lost even when won. For high-value goods the amount lost dominates, so the win rate matters most. A route whose rules let the merchant win more often is worth a premium.

## Effects beyond the money

- A high dispute ratio can lead to monitoring programmes, extra fees and eventually restrictions on a merchant account. That is a risk the arithmetic does not show, and a reason to use a weight above 1 on disputes in policy.
- Disputes arrive weeks later. A router that learns from them learns slowly, which is why simulations and cautious rules are useful.

## Try it

In the simulation, run the traffic mix **Risky digital goods** and look at the dispute column for each strategy. Then do the same for **High ticket**. Which strategy has the smallest dispute cost, and is it also the cheapest in fees?

*Answer: it differs by mix. The lowest-fee strategy is not usually the lowest-dispute one.*`);

add("Guardrails, fallbacks and retries", `A router that only maximises a number can do silly things. Real routers add rules around it.

## Guardrails

- **Exclusions**: never use this route for this merchant, currency or card type. Reasons include a contract, a compliance rule or a route under maintenance.
- **Approval floor**: do not use a route whose approval rate for this kind of payment is below a limit, even when it is cheapest. The lab's min approval setting does this, and tells you when it removed a route.
- **Eligibility**: some routes only take certain currencies, amounts or card types. In the lab, Route Alpha takes domestic debit only, and Route Gamma takes euro and zloty only, up to 5,000.
- **Volume commitments**: a contract may require a share of traffic to a route. A router can honour that with a quota.

Guardrails belong in policy, not in the maths, so they can be reviewed and changed without touching the model.

## Cascading (fallback)

When a payment is declined **softly**, it can be tried again on the next ranked route. A soft decline is one that might succeed elsewhere, such as an issuer system being busy or a route-level error. The lab's Pay button does this and shows each attempt.

Be careful about which declines to retry:

| Decline type | Retry elsewhere? |
|---|---|
| Soft: temporary, system or route error | Often yes |
| Hard: stolen card, closed account, fraud suspected | **No**. Retrying only repeats a refusal and can look like card testing |
| Needs authentication | Retry with authentication, not with a new route |

Also limit the number of attempts. Each attempt may carry a fee, adds delay and shows on the cardholder's statement or app as a pending authorisation.

## Don't double charge

Use a stable payment id for all attempts so that a success on one route is not followed by a second charge on another. The first approval ends the cascade.

## Try it

Save a policy that excludes Route Beta, then rank a payment and read the note. Then press Pay with "force the first route to decline" ticked and watch the second attempt.

*Answer: the excluded route is missing from the ranking, and the forced decline shows a second attempt on the next ranked route.*`);

add("Simulating a policy before trusting it", `Changing routing rules on live traffic is risky: a mistake costs money immediately and is hard to see. A **simulation** replays a realistic mix of payments through each rule and reports the expected result, so you can compare before you decide.

## What the lab simulation does

You choose a traffic mix, a number of payments and a seed. The lab generates that many payments with a spread of amounts, card types, currencies, cross-border flags and 3-D Secure use. It evaluates all routes for each, applies each strategy, and adds up the expected cost, lost sales, fraud and disputes. The report shows net as a share of volume, the approval rate, the routes used and the difference against least cost.

## Reading the result

- **Net as a share of volume** is the headline. A difference of 0.5 points on a very large volume is a large sum.
- **Route share** shows how the strategy spreads traffic. A strategy that sends everything to one route has a concentration risk.
- **Versus least cost** is the number to argue about. If it is small for your mix, the extra complexity may not be worth it.

## Limits of any simulation

- The **seed** makes it repeatable. A different seed gives a slightly different sample, so a small difference may be noise. Try several seeds before believing it.
- It shows **expected values**, not what will happen on a given day.
- Its inputs are **assumptions**. The lab's routes are invented. Real approval and fraud rates must come from your own history, measured per route, card type and amount band.
- Routes react. If you send more traffic to a route, its rates may change.
- It cannot see fraud or disputes that have not happened yet.

## A sensible way to roll out a real change

1. Replay history through the new rule.
2. Run it on a small share of live traffic, with the old rule on the rest, and compare.
3. Watch approval, fraud and dispute figures per route for at least one dispute cycle.
4. Keep an easy way back.

## Try it

Run the simulation for the mix **Cross-border heavy** with seed 1 and then seed 2. Which strategy wins in both? How much does the gap move?

*Answer: risk-adjusted usually wins in both, and the gap moves a little with the seed, which is why one sample is not proof.*`);

add("The multi-currency card and currency hunting", `A **multi-currency card** is linked to balances in several currencies, for example euro, dollar, pound, zloty and yen. When you pay, the card decides which balance to use. This choice is **currency hunting**: finding the cheapest way to cover a bill in a currency you may not hold enough of.

## The basic order of play

1. **Same currency first.** If the shop bills in a currency you hold, spend that balance. No conversion, no markup.
2. **Hunt for the rest.** If the balance is short, cover the remainder from other balances.
3. **Convert as little and as cheaply as possible.** Each conversion has a rate and a markup.
4. **Decline if you cannot cover it**, or if conversion is switched off.

## What a conversion costs

The **middle rate** is the fair rate between two currencies at that moment. The card's rate is worse than the middle rate by a **markup**, often shown in basis points. In the lab (invented numbers) the markup depends on the currencies, and for a pair the larger of the two applies.

To cover 100.00 in dollars from euro with a middle rate of 1 euro = 1.10 dollars and a markup of 0.35%:

debit = 100 / 1.10 / (1 - 0.0035) = 91.23 euro (rounded up to the cent).

The cost is the gap between this and the fair 90.91, which is about 0.32 euro.

## How the hunt chooses

The lab offers three strategies:

- **Cheapest**: use the balance with the lowest markup for this pair, and on ties the one that is larger.
- **My order**: use balances in an order you set.
- **Largest balance**: use the biggest balance first.

It can **split** the payment across several balances when one is not enough. Each leg has its own cost, and the total is shown in euro.

## Why not always convert the cheapest way?

Cheapest is not always what you want. You may prefer to keep a balance for an expected bill, or to use up a currency before it loses value. That is why the order and the switch to allow conversion exist.

## Dynamic currency conversion

At a till abroad you may be asked whether to pay in the shop's currency or your own. If you choose your own, the **shop's partner** does the conversion, usually at a larger margin than your card would. The lab's invented margin is 3.5%. On a 200.00 dollar bill with a middle rate of 0.90 euro per dollar, the fair amount is 180.00 euro and the shop would bill 186.30. Paying in the shop's currency and letting your card convert would normally cost less. Check the quoted rate before you accept.

## Try it

Open the **Multi-currency card lab** (/labs/multicurrency). Pay 120 dollars with the default balances and read the legs. Then try 120 euro, and then an amount larger than all your balances.

*Answer: the dollar bill uses the dollar balance first, then converts the rest. The euro bill uses euro only. The oversized bill is declined with insufficient funds.*`);

add("Rate shopping and putting it together", `Converting money is also a **market** where you can shop. The same amount can buy different amounts of the other currency from different providers, because each takes a different margin and some add a flat fee.

## Quote and compare

In the lab's rate board, three invented desks quote the same conversion. One has a mid margin, one a low margin plus a small flat fee, and one a high margin. For a large amount the low-margin desk wins. For a small amount the flat fee can make it worse than a desk with a slightly higher margin and no fee. Always compare the **amount received**, not the margin alone.

## Quote locks

A rate moves. A **quote lock** holds a quoted rate for a short time, a few seconds to a minute. If you accept in time, you get the rate you saw. If the lock has expired, the provider must refuse and ask you to quote again. The lab returns an error and a message for this case. A design lesson follows: an expired lock should be a clear, recoverable error, not a silent change of price.

## Joining both halves

A merchant that sells in many currencies makes two decisions on each payment:

1. **Which route** should carry it? (Lessons 1 to 6)
2. **Which currency** should it be priced and settled in, and who converts? (Lessons 7 and 8)

The two interact. A route with a lower fee but a worse conversion margin can cost more in total. The lab's routes include an invented conversion cost for non-euro payments, so you can see the effect: rank the same 100.00 payment in euro and in dollars and compare.

## What to take away

- Use the full expected cost, not the fee alone.
- State the policy: weights, floors and exclusions, and keep them in one reviewable place.
- Test with a simulation, roll out in small steps, and measure per route.
- Show customers the real choice when they can pick the currency.
- Keep every claim about real prices to your own contracts. The figures in this course are invented.

## Where the labs stop

Neither lab is wired into the sandbox gateway's payment endpoint. They are standalone teaching tools. Nothing here moves real money, uses real card data, or says anything about any real provider.

## Try it

Get quotes for 1,000 euro to dollars, then for 20 euro to dollars. Does the same desk win both times? Then lock a quote for one second, wait, and accept it.

*Answer: the best desk can change with the amount because of the flat fee, and a lock that has expired is refused with a quote_expired error.*`);

const QUIZ = [
  ["What does risk-adjusted routing add to the least-cost rule?", ["Lost sales, fraud cost and dispute cost, so the pick maximises expected net", "A random choice among routes", "A rule that always uses the newest route", "Only the approval rate"], 0, "It prices the other effects in money and adds them to acceptance cost."],
  ["A 100.00 payment goes on a route with a 1.00 fee and 90% approval. Ignoring fraud and disputes, what is the expected net?", ["89.10", "99.00", "90.00", "89.00"], 0, "0.90 x 99 = 89.10. Equivalent: 100 - 0.90 x 1.00 - 0.10 x 100 = 89.10."],
  ["On a 100.00 payment, route X has fee 0.50 and approval 90%. Route Y has fee 1.50 and approval 96%. Ignoring fraud and disputes, how much better is Y in expected net?", ["5.01", "1.00", "0.61", "Y is worse"], 0, "X nets 89.55, Y nets 94.56. The gap is 5.01."],
  ["Why can a high-fee route be the right pick on a large basket?", ["A lost sale on a large basket costs more than the fee gap", "Fees do not matter on large baskets", "High fees improve security", "Large baskets are never disputed"], 0, "A one-point approval difference on a large basket is worth more than a small fee difference."],
  ["Why does 3-D Secure lower the expected fraud cost in the lab?", ["It cuts the fraud rate and shifts liability for what is left", "It removes the dispute fee", "It raises the approval rate", "It converts currency"], 0, "Authentication reduces fraud and can shift liability, at the price of a little friction."],
  ["Which declines should a cascade NOT retry on another route?", ["Hard declines such as a stolen card", "A busy issuer system", "A route timeout", "A temporary route error"], 0, "A hard decline repeats on any route and can look like card testing."],
  ["What is the purpose of an approval floor in a routing policy?", ["To stop a cheap route with a low approval rate from being used", "To raise fees", "To pick the most expensive route", "To disable fraud checks"], 0, "It removes routes whose approval falls below a limit, whatever their fee."],
  ["A shop bills 100.00 dollars. The card holds dollars. What happens first?", ["The dollar balance is spent and nothing is converted", "All balances are converted to euro", "The payment is declined", "The shop converts the amount"], 0, "Same currency first: no conversion, no markup."],
  ["A card must cover 100.00 dollars from euro. Middle rate 1 euro = 1.10 dollars, markup 0.35%. What euro amount is debited, rounded up to the cent?", ["91.23", "90.91", "110.00", "92.00"], 0, "100 / 1.10 / 0.9965 = 91.228, rounded up to 91.23."],
  ["A shop offers to bill in your home currency. A 200.00 dollar bill has a fair value of 180.00 euro and the shop adds 3.5%. What do you pay in euro?", ["186.30", "183.50", "180.00", "193.50"], 0, "180 x 1.035 = 186.30, which is 6.30 above the fair amount."],
  ["A rate quote lock expires before you accept. What should the provider do?", ["Refuse and ask for a new quote", "Apply a different rate without telling you", "Apply the old rate forever", "Charge a penalty"], 0, "A clear, recoverable error is safer than a silent change of price."],
  ["Why should a routing simulation be run with more than one seed?", ["One sample can mislead, and a small gap may be noise", "A seed changes the fee", "Seeds raise approval rates", "Only the first seed is valid"], 0, "Different seeds give different samples, so repeat to see how stable the gap is."],
];

module.exports = [
  { id: "smart-routing-multicurrency", title: "Smart routing and multi-currency cards", level: "Advanced", minutes: 150,
    summary: "How a payment chooses its route: from least-cost routing to risk-adjusted routing that weighs acceptance cost, approval, fraud and dispute economics, with guardrails, fallbacks and simulation, plus how a multi-currency card hunts for the cheapest balance and how rate shopping and quote locks work. All figures are invented.",
    lessons: LESSONS,
    quiz: QUIZ.map((x) => spread(Q(x[0], x[1], x[2], x[3]))),
    tasks: [
      T("disagree", "See least cost and risk-adjusted pick different routes.", "In /labs/routing rank a 600 euro credit payment and read the line under the table.", (a) => !!(a.route && a.route.did && a.route.did.disagree)),
      T("xborder", "Rank a cross-border payment with 3-D Secure.", "Tick both boxes in the routing lab and press Rank the routes.", (a) => !!(a.route && a.route.did && a.route.did.cross_border && a.route.did.three_ds)),
      T("guard", "Save a policy with a guardrail.", "Set min approval or exclude a route, press Save policy and rank a payment.", (a) => !!(a.route && a.route.did && a.route.did.guardrail_set)),
      T("simulate", "Simulate traffic and compare strategies.", "Press Simulate all strategies in section 3 of the routing lab.", (a) => !!(a.route && a.route.did && a.route.did.simulated)),
      T("cascade", "Recover a payment with a fallback route.", "Tick force the first route to decline and press Pay.", (a) => !!(a.route && a.route.did && a.route.did.recovered)),
      T("native", "Pay in a currency you hold, then in one you must convert.", "In /labs/multicurrency pay in the same currency, then spend more than that balance.", (a) => !!(a.mcw && a.mcw.did && a.mcw.did.spent_native && a.mcw.did.converted)),
      T("dcc", "Compare shop conversion with paying in the shop's currency.", "Preview a payment with the till offering your home currency.", (a) => !!(a.mcw && a.mcw.did && a.mcw.did.dcc_compared)),
      T("lock", "Let a rate lock expire.", "Get quotes with a lock of 1 second, wait, then accept the best quote.", (a) => !!(a.fx && a.fx.did && a.fx.did.shopped && a.fx.did.lock_expired)),
    ] },
];
