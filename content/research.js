"use strict";
// Evergreen explainers written by the Zanboxx team. Dated notes, not news: nothing here claims a current event.
module.exports = [
  { slug: "why-payments-get-declined", title: "Why good payments get declined", published_at: "2026-11-01T09:00:00Z", tags: ["cards", "authorisation"], summary: "Most declines are not fraud. A look at the usual causes and what a merchant can change.",
    markdown: `## The short version

Most declined card payments are from real customers. Issuers decline for many reasons, and only some are about the customer's money.

## The common causes

- **Insufficient funds.** The most common soft decline. A retry later may work.
- **Do not honour.** A generic refusal. The issuer will not say why. Treat it as hard.
- **Suspected fraud.** The issuer's models flagged the payment. Authentication with 3-D Secure often turns these into approvals.
- **Wrong details.** A mistyped number, expiry or security code.
- **Technical.** Timeouts and issuer outages. These are the only ones worth retrying at once, and only after checking the first attempt did not succeed.

## What a merchant can change

1. Send complete data: billing address, email and device information improve issuer confidence.
2. Authenticate when it is cheap to do so. A frictionless 3-D Secure flow shifts liability and lifts approval rates.
3. Show clear messages. "Try another card" converts better than a code.
4. Do not hammer a hard decline. Repeated attempts look like card testing.

You can try each of these outcomes with the test cards in the [Payment Labs](/labs).` },
  { slug: "reading-a-settlement-report", title: "Reading a settlement report without fear", published_at: "2026-10-25T09:00:00Z", tags: ["settlement", "finance"], summary: "Payouts rarely match sales. Here is how to walk from one to the other.",
    markdown: `## Why the numbers differ

A payout is a net amount. Starting from the gross sales in the batch you subtract refunds, chargebacks, fees and any reserve, and you add reversals and fee credits.

## A method that works

1. Check the batch cut-off. Sales after the cut-off belong to the next batch.
2. Sum approved captures. Ignore authorisations that were never captured.
3. Subtract refunds, in the batch where they settled, not where the sale was.
4. Subtract disputes at the time the money was withdrawn.
5. Subtract fees. Under blended pricing this is one line; under interchange++ it splits into interchange, scheme fee and markup.
6. Compare with the bank credit. A difference left over is a question for the acquirer.

Practise on a generated report in the Academy course on [clearing, settlement and reconciliation](/academy/settlement).` },
  { slug: "chip-cards-and-cryptograms", title: "How a chip card proves it is real", published_at: "2026-10-18T09:00:00Z", tags: ["emv", "card-present"], summary: "A plain-language walk through the chip's cryptogram and why copying the number is not enough.",
    markdown: `## The problem with the stripe

The magnetic stripe stores the same data on every swipe. Copy it and you have the card.

## What the chip does instead

At each transaction the terminal sends the chip the amount, currency, date and a random number. The chip adds its own transaction counter and signs the lot with a secret key that never leaves the chip. The result is the **cryptogram**.

The issuer holds the same key, computes the expected cryptogram, and compares. If the amount was changed, the data replayed, or the card cloned, the values differ and the payment is declined.

## What this does not stop

Chip security protects card-present payments. Online, the card number alone is still used, which is why 3-D Secure exists. Lost and stolen cards are handled with PINs and blocking.

See it work, and watch it fail when a bit is flipped, in the [EMV lab](/labs) and in the Academy course on [chip, stripe, POS and ATM](/academy/card-present).` },
  { slug: "how-a-card-payment-works-lemonade-stand", title: "How a card payment works: the lemonade stand", published_at: "2026-11-29T09:00:00Z", tags: ["explained simply", "cards"], summary: "A card payment is a short chain of questions and answers. Here it is as a lemonade stand.",
    markdown: `## Imagine a lemonade stand

You buy a cup of lemonade for 2 coins, but you do not have coins. You have a card. What happens?

## The chain of helpers

1. **You tap your card.** The little machine at the stand is the **terminal**. It reads who your card belongs to.
2. **The machine asks the stand's bank.** The stand's bank is called the **acquirer**. It helps the shop get paid.
3. **The stand's bank asks your bank.** Your bank is the **issuer**, because it gave you the card.
4. **Your bank checks.** Is this really your card? Is there enough money? Does anything look strange?
5. **The answer comes back.** Yes (approved) or no (declined). The machine shows it in a second or two.

## Where is the money?

Nothing moves yet. The first part only says *yes, we promise this money is there*. The real money moves later, in a big batch, usually the same night or the next day. That is called **settlement**.

## Why so many helpers?

Because the stand and your bank do not know each other. The helpers pass messages along so that everybody can trust the answer.

## Try it

In the [Payment Labs](/labs) you can send a pretend payment, with a test card and pretend money, and watch each answer come back. The [card payments course](/academy/card-payments) goes step by step.` },
  { slug: "what-is-a-chargeback-explained-simply", title: "What is a chargeback? Explained simply", published_at: "2026-11-28T09:00:00Z", tags: ["explained simply", "disputes"], summary: "A chargeback is a way to ask the bank to take a payment back. Think of a toy that never arrived.",
    markdown: `## A toy that never arrived

You pay for a toy online. Weeks pass and it never comes. You asked the shop for your money back, but nobody answers.

## Ask the bank for help

You tell your bank. Your bank says: *let us ask the shop what happened.* This is a **dispute**, and if the money is taken back it is a **chargeback**.

## The shop gets to answer

The shop has a short time to show proof: *here is the tracking number, here is the signed delivery note.* The shop's answer is called **evidence**.

## Who decides?

A referee at the card system looks at both sides and decides. If the shop proves it sent the toy, the shop keeps the money. If it cannot, the money goes back to you.

## Why deadlines matter

If the shop answers too late, it loses even if it was right. That is why shops keep good records.

## Try it

Make a pretend dispute in the [evidence pack lab](/labs/evidence) and see how a ruling is made. The guide on [chargeback defence](/knowledge/chargeback-defence-and-evidence) has more.` },
  { slug: "settlement-explained-the-piggy-bank", title: "Settlement explained: the shop's piggy bank", published_at: "2026-11-27T09:00:00Z", tags: ["explained simply", "settlement"], summary: "When does a shop really get its money? Think of a piggy bank that is emptied once a day.",
    markdown: `## Many small payments

A shop sells 100 lemonades in a day. Each time, the bank said yes to the card. But the shop has not got 100 separate bits of money. That would be messy.

## One big batch

At the end of the day, all the yeses are put in a list. This list is a **batch**. The bank adds them up and sends **one** payment to the shop.

## Why is it less than the total?

A few things are taken out first:

- A small **fee** for the helpers who moved the money.
- Money for any **refunds** the shop gave back.
- Money held for an open **dispute**.

What is left is the **payout**.

## Why not instantly?

Banks work in batches and check things before moving money. A one day wait is normal.

## Try it

Close a pretend batch in the [Payment Labs](/labs) and compare each line with the total. The [settlement report article](/intelligence/reading-a-settlement-report) shows how to read one.` },
  { slug: "3d-secure-explained-the-grown-up-check", title: "3-D Secure explained: the grown-up check", published_at: "2026-11-26T09:00:00Z", tags: ["explained simply", "authentication"], summary: "Sometimes the bank asks you to prove it is really you. That is 3-D Secure.",
    markdown: `## The shop asks a grown-up

You are buying something online. The shop wants to be sure the real card owner is here, not someone who found the number.

## The secret question

So the bank steps in and asks you something only you can answer: a code on your phone, or a tap in your banking app. This is **3-D Secure**.

## Three possible endings

- **Passed:** it was you. The payment goes ahead.
- **Failed:** it was not you. The payment stops.
- **Not available:** the check could not run. The shop may still try, but it has less proof.

## Why bother?

If a payment was checked and it still turns out to be fraud, the **bank** usually carries the loss, not the shop. That is called a *liability shift*. If the check was not done, the shop carries more risk.

## Try it

Pay with the pretend test cards that trigger each ending in the [Payment Labs](/labs), and read the [decline codes](/decline-codes) page.` },
  { slug: "tokens-explained-the-cloakroom-ticket", title: "Tokens explained: the cloakroom ticket", published_at: "2026-11-25T09:00:00Z", tags: ["explained simply", "security"], summary: "A token is a stand-in for your card number, like the ticket you get at a cloakroom.",
    markdown: `## The cloakroom

You give your coat to the cloakroom and get a little ticket with a number. Nobody can wear the ticket. If you lose it, a thief cannot use it to take a coat unless they are at that cloakroom.

## Cards work the same way

Your card number is valuable, so shops try not to keep it. Instead a secure service keeps the real number and gives the shop a **token**, a random-looking stand-in.

## What the shop does

Next month, to charge you again, the shop sends the token. The secure service swaps it for the real number and passes it on. The shop never saw or stored the real number.

## What if the shop is hacked?

The thief gets tokens. Tokens are useless anywhere else, so the real card number stays safe.

## Phones work like this too

When you pay with your phone, it uses a special single-use stand-in for your card, which is why it is safer than showing the card.

## Try it

Make a pretend token in the [Payment Labs](/labs) and read how [limited-use keys](/knowledge/hce-wallets-limited-use-keys) work.` },
  { slug: "fraud-checks-explained-the-doorman", title: "Fraud checks explained: the doorman", published_at: "2026-11-24T09:00:00Z", tags: ["explained simply", "risk"], summary: "A fraud system is like a doorman who lets friendly guests in and asks questions of odd ones.",
    markdown: `## A doorman at a party

A good doorman does not stop everybody. He watches for things that look odd.

## What looks odd?

- Someone buys ten expensive things in one minute.
- A card used in two countries an hour apart.
- Lots of tiny payments, as if somebody is testing which numbers work.
- A card that was declined five times and then suddenly works.

## What can the doorman do?

- **Let them in:** nothing looks wrong.
- **Ask a question:** ask for the grown-up check from 3-D Secure.
- **Say no:** the risk is too high.

## The hard part

If the doorman is too strict, real guests are turned away and go home unhappy. If he is too relaxed, thieves get in. Fraud teams spend their time finding the balance.

## Try it

See how rules score a pretend payment in the [Payment Labs](/labs), and read [why good payments get declined](/intelligence/why-payments-get-declined).` },
  { slug: "webhooks-explained-the-doorbell", title: "Webhooks explained: the doorbell", published_at: "2026-11-23T09:00:00Z", tags: ["explained simply", "developers"], summary: "Instead of asking again and again, a webhook is a doorbell that rings when something happens.",
    markdown: `## Are we there yet?

Imagine waiting for a parcel. You could open the door every minute to look. That is tiring, and the parcel is rarely there.

## Or install a doorbell

A **webhook** is a doorbell. When something happens, such as a payment succeeding, the payment system sends a message to your website's address. You only act when it rings.

## What the message holds

A short note: *what happened, to which payment, and when*.

## Things that can go wrong

- **The bell rings twice.** Your website should notice the repeat and not do the job twice.
- **Two bells in the wrong order.** *Refunded* might arrive before *paid*. Look at the time on the note.
- **You were out.** If nobody answers, the system tries again later.

## Try it

Watch pretend webhooks arrive in the [Payment Labs](/labs), and try the [casebook](/labs/casebook) cases about repeats and ordering.` },
  { slug: "buy-now-pay-later-explained-the-chocolate-bar", title: "Buy now, pay later explained: the chocolate bar", published_at: "2026-11-22T09:00:00Z", tags: ["explained simply", "lending"], summary: "Buy now, pay later lets you take something home and pay in small parts. Someone still has to be paid.",
    markdown: `## Four little payments

You want a game that costs 40 coins, but you only have 10. A helper says: *take it now, pay me 10 coins today and 10 more each week for three weeks.*

## Who pays the shop?

The helper pays the shop the full amount, or nearly all of it, right away. The shop is happy. Now you owe the helper.

## How does the helper earn?

Mostly from a fee paid by the shop, and sometimes from late fees paid by customers who miss a date.

## What can go wrong?

- You miss a payment, and a fee is added.
- You buy several things and forget how much you owe in total.
- A return needs the helper to be told, so your plan changes.

## The big idea

Paying later is still paying. It is a loan, even if it looks like a shopping button.

## Try it

Play with a pretend plan in the [Payment Labs](/labs) and read the [BNPL guide](/knowledge).` },
  { slug: "interchange-explained-who-gets-the-small-cut", title: "Interchange explained: who gets the small cut", published_at: "2026-11-30T09:00:00Z", tags: ["explained simply", "fees"], summary: "When a shop takes a card, a few helpers each take a tiny slice. Here is who and why.",
    markdown: `## The 100 coin cake

You buy a cake for 100 coins with a card. The shop does not receive all 100. A small part goes to the helpers who made the payment possible.

## Three slices

1. **Your bank's slice** (the issuer). It takes the risk that you do not pay, runs the card and pays for fraud checks. This slice is called **interchange**, and it is usually the biggest.
2. **The card network's slice.** The network owns the roads that messages travel on. It charges a very small fee for every payment.
3. **The shop's bank's slice** (the acquirer, or its payment company). It runs the terminal or website connection and settles the money. This is its **margin**.

## What the shop sees

Often the shop sees only one number, for example *2 percent*. Inside it are all three slices. Some providers show them separately, which is called **interchange plus** pricing.

## Why do fees differ?

A card in the same country, a debit card, a card used with a chip, or a card entered online can each cost a different amount. Riskier ways of paying usually cost more.

## Try it

Look at the fee line in a pretend payout in the [Payment Labs](/labs) and read the [settlement report article](/intelligence/reading-a-settlement-report).` },
  { slug: "refund-or-void-explained-cancelling-a-toy-order", title: "Refund or void? Cancelling a toy order", published_at: "2026-11-30T10:00:00Z", tags: ["explained simply", "payments"], summary: "A void stops a payment before money moves. A refund gives money back after it moved.",
    markdown: `## Two ways to undo

You ordered a toy and changed your mind. The shop can undo the payment in two ways, and which one depends on timing.

## Void: stop it before the truck leaves

Until the end of the day, the payment is only a *promise*, as when you ask a friend to save you a seat. The shop can cancel the promise. No money moved, so nothing needs to move back. This is a **void**.

## Refund: send it back after the truck left

Once the day's batch has been settled, the money really moved to the shop. To undo it, the shop sends money back. This is a **refund**, and it is a new movement of money. It can take a few days to show on your statement.

## Why does it matter?

- A void is quick and usually leaves no trace on your account, apart from a short hold.
- A refund can take days and may leave the original fee with the shop.
- A settled payment cannot be voided. The system will say no and you must refund.

## Try it

Void one pretend payment and refund another in the [Payment Labs](/labs), then try the void-after-settlement case in the [casebook](/labs/casebook).` },
  { slug: "what-is-an-api-explained-the-restaurant-menu", title: "What is an API? The restaurant menu", published_at: "2026-11-30T11:00:00Z", tags: ["explained simply", "developers"], summary: "An API is a menu: it lists what you can ask for and the kitchen does the rest.",
    markdown: `## A restaurant

At a restaurant you do not walk into the kitchen. You read a **menu**, pick something and tell the waiter. The kitchen cooks and the waiter brings back your food, or says *sorry, we are out of that*.

## An API works the same way

A payment system is the kitchen. An **API** is the menu and the waiter:

- The **menu** lists what you may ask for: *create a payment, look up a payment, give a refund*.
- Your **order** is a request, with the details the kitchen needs: how much, which currency, which card.
- The **answer** comes back as a short message: *done*, or *not done, and why*.

## Why a menu helps

Everyone asks in the same way, so a shop, an app or a robot can all use the same kitchen without knowing how it works inside.

## Keys

The kitchen only serves people it knows. An **API key** is like a membership card that says who is ordering.

## Careful with repeats

If the waiter does not answer, ordering again may get you two meals. Payment systems have a way to say *this is the same order*, called a **request id**.

## Try it

Make a test key and send your first request in the [Payment Labs](/labs), and read the [API docs](/openapi.json) or the [decline codes](/decline-codes).` },
  { slug: "agentic-payments-explained-a-robot-that-shops-for-you", title: "Agentic payments: a robot that shops for you", published_at: "2026-11-30T12:00:00Z", tags: ["explained simply", "ai"], summary: "What if an AI helper could buy things for you? Fun idea, but it needs careful rules.",
    markdown: `## A helper that can shop

Imagine a helper robot. You say *buy me soap, the same kind as last time, and keep it under 10 coins*. It finds the soap and pays. That is an **agentic payment**: payment made by a software agent acting on someone's behalf.

## What could go wrong?

A robot is fast and does exactly what it thinks it was told. So people worry about:

- **Mistakes.** It buys 20 soaps because it misread the plan.
- **Tricks.** A web page hides a sneaky message that tells the robot to spend more.
- **Whose fault?** If something goes wrong, who pays: you, the shop, the robot's maker?
- **Proof.** The shop and the bank need to know that you really allowed this purchase.

## The ideas that keep it safe

- **Small allowance.** The robot gets a limited-use stand-in for your card, with a spending cap, an expiry and a list of allowed shops, instead of your real card.
- **Ask first for big things.** Anything above a limit goes back to you for a tap of approval, like the grown-up check.
- **A clear receipt.** Every purchase records what was asked, what was bought and who approved it, so a dispute can be sorted out.
- **A stop button.** You can take the allowance away at any time.

## Still being worked out

This area is new. Banks, card systems and shops are still deciding the rules, so details may change. The safe ideas above are the same ones used for [limited-use keys](/knowledge/hce-wallets-limited-use-keys) and [3-D Secure](/intelligence/3d-secure-explained-the-grown-up-check).

## Try it

Practise with limited-use keys in the [cloud payments lab](/labs/hce), where a key works only a few times and then stops.` },
  { slug: "pin-safety-explained-the-sealed-envelope-and-the-locker-list", title: "PIN safety explained: the sealed envelope and the locker list", published_at: "2026-11-30T19:00:00Z", tags: ["explained simply", "security"], summary: "Your PIN is protected while it travels and while it is checked. Two ideas, one story.",
    markdown: `## A PIN has two trips

When you type your PIN, it makes two trips. First it travels from the keypad to your bank. Later, your bank has to check it. Each trip has its own protection.

## Trip one: the sealed envelope

The keypad does not send your PIN. It puts the PIN in a **sealed envelope**, called a **PIN block**. The envelope also has your card number mixed in, so two people with the same PIN have envelopes that look completely different.

The envelope passes through several post offices. At each one, a locked room opens it, puts it in a *new* envelope with a *new* lock and sends it on. This is **translation**. No one post office has a key that works for the whole journey.

## Trip two: the locker list

Your bank does not keep your PIN in a drawer. A secure machine works out a **standard code** from your card number and a secret key. You picked your own code, so the bank writes down only *how far yours is from the standard one*. That note is the **offset**.

Later the secure machine opens the envelope, works out the standard code again, adds the note and checks that it matches. It never tells anyone your PIN.

## Not rivals, partners

The envelope protects the journey. The note protects the filing cabinet. Banks use both, and secure machines do the sensitive parts.

## Are they perfect?

No. Someone who could use the secure machine as much as they liked could try many guesses. That is why your card is **blocked after three wrong tries**, and why that count must be kept in one place.

## Try it

Send a pretend PIN through a toy version in the [PIN journey lab](/labs/pin). It is a teaching toy, not a real scheme. The guide on [PIN block and PIN offset](/knowledge/pin-block-and-pin-offset-explained) has the grown-up version.` },
  { slug: "chargeback-myths-busted-explained-simply", title: "Chargeback myths, busted: explained simply", published_at: "2026-12-01T18:00:00Z", tags: ["explained simply", "disputes"], summary: "Four common beliefs about chargebacks, and what is really true.",
    markdown: `## Ten things people believe

Chargebacks are full of beliefs that sound right and are not. Here are four that trip people up.

## "The bank decides and that is that"

Not quite. The bank decides the first round. After that the merchant can ask again, and a referee at the card scheme can make the final ruling. The loser pays a fee, so most cases never get that far.

## "If I win, it costs nothing"

You often pay a fee even when you win, and your time is spent too. That is why a quick refund is often cheaper than a fight.

## "Any proof will do"

Imagine a friend says *I never ate your cake*, and you show a photo of the oven. The photo is real, but it does not answer what they said. Evidence has to match the claim: proof of *who* for fraud, proof of *arrival* for missing goods, proof of *two purchases* for a double charge.

## "The money comes back while we talk"

Usually the money is taken first. The shop has to win to get it back.

## Try it

Test yourself in the [myths deck](/labs/chargeback-myths) and practise choosing the right proof in the [evidence matcher](/labs/evidence-match). For the grown-up version read [the chargeback journey and what it costs](/knowledge/chargeback-journey-and-costs). This is an independent explainer, not affiliated with any card scheme.` },
  { slug: "iso-20022-explained-a-form-with-labelled-boxes", title: "ISO 20022 explained: a form with labelled boxes", published_at: "2026-12-03T18:00:00Z", tags: ["explained simply", "messaging"], summary: "A payment message written as labelled boxes inside boxes, instead of squeezed fixed slots.",
    markdown: `## The old way: a form with squeezed boxes

Imagine a paper form with small boxes. The name box fits 35 letters. A long company name gets cut. The address has two lines, so a street with a long name is squeezed. Everything goes in a fixed place, whether it fits or not.

## The new way: labelled boxes of any size

**ISO 20022** is a way of writing payment messages with **labelled boxes inside boxes**. There is a box called *Debtor*, which means *the one who pays*. Inside it is a box called *Name*. Next to it is a box called *Account*. Each fact has its own label, so nothing is cut or guessed.

## What is in a payment

- A **cover box** that says what this message is and how many payments it holds.
- For each payment: a **reference**, the **amount and its currency**, the **date**, **who pays**, **who gets paid**, **their banks** and **what it is for**.

## Why people care

- Computers can read labelled boxes without guessing, so checking and matching get easier.
- Longer, cleaner names and details survive the trip.
- But every bank has to move its old forms to the new boxes, which is the hard part.

## Mistakes are small and common

A tag not closed, an amount with no currency, a date written the wrong way round, an account number placed in the bank box. The lab lets you find them.

## Try it

Explore a pretend payment in the [ISO 20022 lab](/labs/iso20022) and read the [beginner guide](/knowledge/iso-20022-for-beginners). It uses real label names and a much smaller invented example, so it is a good map but not the full thing.` },
];
