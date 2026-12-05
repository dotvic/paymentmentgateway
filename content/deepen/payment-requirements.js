"use strict";
// Payment requirements, deepened. Own wording. All numbers are invented for teaching.
module.exports = {
  id: "payment-requirements",
  minutes: 100,
  summary: "How analysts and product owners turn a payment idea into clear requirements: roles, user stories, Given/When/Then criteria, exceptions, non-functional needs, open questions and a full worked spec for a refund feature, with a review checklist.",
  replace: {
    0: `A **user story** says who wants what and why: *As a shopper, I want to pay by card so that I can finish checkout quickly.* It keeps the team focused on the outcome, not the screen. For payments, name the party clearly: the payer, the merchant, the bank or the operations team are different people with different needs.

## The parts of a story

| Part | Question it answers | Example |
|---|---|---|
| Who | Which party? | As a merchant's support agent |
| What | What do they want to do? | I want to refund part of an order |
| Why | What value does it give? | so that I can fix a pricing mistake without a full refund |

A story with no *why* invites guesses. A story with no *who* usually hides a conflict between parties.

## The cast of a payment

Different people want different things from the same payment.

| Party | Typical wish |
|---|---|
| Payer | A fast, safe checkout and a clear receipt |
| Merchant | To be paid, with few false declines and little fraud |
| Support agent | To see what happened and fix it without a developer |
| Finance | Figures that add up and match the bank |
| Risk | To stop bad payments without blocking good ones |
| Compliance | A record that proves the rules were followed |

Write a story for each party that is affected, not only for the payer.

## Worked example: weak and strong (invented)

- **Weak:** *As a user, I want payments to work.* Nobody can test this.
- **Better:** *As a shopper, I want to pay by card so that I can finish checkout without leaving the site.*
- **Strong, with a second party:** *As a finance analyst, I want every captured payment to appear in the daily report with its fee so that I can match it to the bank statement.*

The third story is not about the shopper at all, but without it the project fails at month-end.

## Size

A good story fits in a few days of work. If it hides many steps, split it.

- Too big: *As a merchant, I want to manage payments.*
- Split into: view a payment, refund a payment, partly refund a payment, export payments.

## Common mistakes

- **Writing every story for "the user".**
- **Hiding a solution in the story** (for example "using a drop-down") when the need is what matters.
- **Stories that are really tasks**, such as "set up the database".

## Check yourself

1. Which party wants figures that match the bank? *Answer: finance.*
2. What does the "why" part of a story do? *Answer: it states the value, so the team can judge solutions.*
3. Why split a big story? *Answer: so each piece is small enough to build and test.*
`,
    1: `**Acceptance criteria** say when the story is done. The **Given / When / Then** shape keeps them testable: *Given* a card that cannot cover the amount, *When* the payment is submitted, *Then* it is declined with the right code and the customer is offered another way to pay. Write the happy path first, then the declines, retries and duplicates.

![Acceptance criteria you can test](/diagrams/given-when-then.svg "Given a card that cannot cover the amount, when the payment is submitted, then it is declined with the right code and another way to pay is offered. Write happy path, declines, retries, then duplicates.")

## The three parts

- **Given:** the starting situation, with the specific data that matters.
- **When:** one action.
- **Then:** the observable result: what the user sees, what is stored, what is sent.

## Good and bad criteria (invented)

| Bad | Why | Better |
|---|---|---|
| The payment should work well | Cannot be tested | Given a valid card and a 25.00 basket, when the shopper pays, then the order is marked paid and a receipt for 25.00 is shown |
| Declines are handled | Which declines? How? | Given a card with insufficient funds, when the payment is submitted, then the shopper sees "payment declined" and is offered another card |
| It should be fast | No number | Then the result is shown within 3 seconds for 95 of 100 payments |

A criterion is good when a stranger could write the test from it, without asking you.

## A set for one story

Story: *As a shopper I want to pay by card so that I can finish checkout.*

1. Given a valid card and enough funds, when the shopper pays 25.00, then the payment is approved and the order is marked paid.
2. Given a card with insufficient funds, when the shopper pays, then the payment is declined and the order stays unpaid.
3. Given a payment that times out, when the shopper presses Pay again, then the shopper is not charged twice.
4. Given a payment already approved, when the same request is sent again, then no second charge is made.
5. Given a card that requires extra authentication, when the shopper completes it, then the payment continues. When the shopper abandons it, then the order stays unpaid.

## Order of writing

1. Happy path.
2. The most common decline.
3. Timeouts and retries.
4. Duplicates.
5. Rare cases, such as limits and currency.

## Common mistakes

- **Several actions in one When.** Split them.
- **A Then that cannot be observed**, such as "the system is robust".
- **Only the happy path.** Most bugs live in the other four.

## Check yourself

1. How many actions should a When contain? *Answer: one.*
2. What makes a criterion testable? *Answer: a stranger could write the test from it.*
3. Which case does criterion 3 above cover? *Answer: a retry after a timeout, so no double charge.*
`,
    2: `Payments fail in ordinary ways: timeouts, repeats, late responses, limits, name mismatches, cut-offs. List them as **exceptions**. Add a **non-functional checklist** (safe repeats, no secrets in logs, audit trail, timeouts, rate limits) and keep a list of **open questions** for the people who own the rules. The spec starter lab builds this skeleton for you and can turn some criteria into saved test scenarios.

## A list of ordinary payment exceptions

| Exception | Example question to settle |
|---|---|
| Timeout | What does the user see? Is the outcome looked up? |
| Duplicate request | Is a second charge impossible? How is it detected? |
| Late response | What if the answer arrives after the user left? |
| Decline | Which reasons are shown, which are hidden? |
| Limit reached | Daily, per payment, per card? What message? |
| Name mismatch | Block, warn or accept? |
| Cut-off | What happens to a payment sent just after the cut-off time? |
| Partial amount | Are partial refunds or captures allowed? |
| Currency | Which currencies and how are amounts rounded? |
| Cancelled by user | What state is the order left in? |

Each row becomes at least one Given/When/Then.

## Non-functional requirements

These describe *how well*, not *what*.

| Area | Example requirement (invented numbers) |
|---|---|
| Safe repeats | A repeated request never moves money twice |
| Speed | 95% of authorisations shown within 3 seconds |
| Availability | The checkout works 99.9% of the time in a month |
| Security | No card numbers, security codes or PINs in logs |
| Audit | Every refund records who, when, amount and reason |
| Limits | No more than 100 requests a minute per key |
| Data | Records kept for the period the rules require |

Always attach a **number** where you can. "Fast" is an opinion. "Within 3 seconds for 95% of payments" is a requirement.

## Open questions

You will not know everything. Write down what you do not know and **who** can answer.

| Question | Owner | Needed by |
|---|---|---|
| Which refund time limit applies? | Product owner | Before design |
| Are partial captures allowed with our provider? | Provider contact | Before build |
| What retention period applies to receipts? | Compliance | Before launch |

An open question written down is a plan. An open question forgotten is a bug.

## Common mistakes

- **Leaving the exceptions for the testers to discover.**
- **Non-functional wishes without numbers.**
- **Hiding open questions** to look finished.

## Check yourself

1. Name three ordinary payment exceptions. *Answer: for example timeout, duplicate request and decline.*
2. Why attach a number to speed? *Answer: so it can be tested.*
3. What three things does an open question need? *Answer: the question, an owner and a date.*
`,
  },
  append: [
    { title: "Mapping the flow", md: `Before writing criteria, draw how the payment moves. A flow shows who does what, in what order, and where it can fail.

## A simple flow for a card payment

1. The shopper presses Pay.
2. The merchant's server sends a payment request.
3. The provider asks the issuer to approve.
4. The answer returns: approved, declined or needs authentication.
5. The merchant shows the result and updates the order.
6. Later, the provider confirms by a webhook and settles the money.

## Questions to ask at each step

| Step | Question |
|---|---|
| 1 | Can the shopper press twice? |
| 2 | What if the request is sent but the answer is lost? |
| 3 | What if the issuer is slow? |
| 4 | Which results exist, and what does each lead to? |
| 5 | What if the page is closed before the result? |
| 6 | What if the webhook arrives before the page result, or twice? |

Every question is a missing requirement until you answer it.

## States

List the states a payment can be in and the moves between them. For example:

| From | Event | To |
|---|---|---|
| Created | Sent to provider | Pending |
| Pending | Approved | Paid |
| Pending | Declined | Failed |
| Pending | Timeout | Unknown |
| Unknown | Looked up as approved | Paid |
| Paid | Refunded in full | Refunded |
| Paid | Partly refunded | Partly refunded |

A state table settles many arguments. It also shows **impossible moves**: a payment cannot go from Failed to Refunded.

## Worked example (invented)

An analyst maps the refund flow and finds a gap. A refund can be started by support, but nobody has said what happens if the payment is still **pending**. Two answers are possible: block the refund until the payment is paid, or cancel the payment instead. The analyst adds it to the open questions with the product owner as owner.

## Common mistakes

- **Drawing only the happy path.**
- **Mixing states of the order and states of the payment.** They differ.
- **Ignoring who sends each message.**

## Check yourself

1. Which state do you reach after a timeout? *Answer: unknown, until looked up.*
2. Why is a state table useful? *Answer: it shows every allowed move and exposes impossible ones.*
` },
    { title: "A full worked spec: partial refunds", md: `Here is one small feature specified from start to finish. All values are invented.

## The need

Support agents often must refund part of an order, for example when one item of three is returned.

## The story

*As a support agent, I want to refund part of a paid order so that I can fix a returned item without refunding the whole order.*

A second story for finance: *As a finance analyst, I want each refund to appear in the daily report with its reason so that I can match it to the bank.*

## Acceptance criteria

1. Given a paid order of 100.00 with nothing refunded, when the agent refunds 30.00, then the refund is created, the order shows 30.00 refunded and 70.00 remaining.
2. Given an order with 70.00 remaining, when the agent refunds 80.00, then the refund is refused with the message "amount above remaining".
3. Given a refund request that times out, when the agent presses Refund again, then only one refund of that amount is made.
4. Given two agents refund 40.00 each at the same moment on an order with 70.00 remaining, then one succeeds and one is refused.
5. Given a refund of 0.00 or a negative amount, then it is refused.
6. Given an order still pending, when the agent tries to refund, then the refund is refused with the message "payment not yet paid".
7. Given any successful refund, then the audit log records the agent, time, amount and reason.

## Exceptions

- The provider rejects the refund (card closed). The agent sees the reason and can choose a bank transfer instead (open question).
- The refund succeeds at the provider but our system fails to record it. A daily check compares both sides.

## Non-functional requirements

- A repeated refund request never refunds twice.
- 95% of refunds complete within 5 seconds.
- Only agents with the refund permission can refund, and amounts above 500.00 need a second person.
- No card data in logs.

## Open questions

| Question | Owner |
|---|---|
| How long after the sale may a refund be made? | Product owner |
| Does a refund return our fee? | Finance |
| Is refunding to a different method allowed? | Compliance |

## Test scenarios

Each criterion becomes a test. Criterion 1 is: create a paid order of 100.00, refund 30.00, check the order shows 30.00 refunded and 70.00 remaining. Save these in the spec starter lab as scenarios.

## Check yourself

1. Which criterion defends against a double refund after a timeout? *Answer: criterion 3.*
2. Which defends against the race of two agents? *Answer: criterion 4.*
3. What does the spec say about large refunds? *Answer: amounts above 500.00 need a second person.*
` },
    { title: "Numbers, data and reports", md: `Requirements often fail on small details of data. Settle them early.

## Amounts and currencies

- Say how amounts are stored: integers in the smallest unit plus a currency code.
- Say how rounding works when a percentage is taken. For a fee of 2.9% on 10.55 the result is 0.30595, which rounds to 0.31. Say whether to round half up or half to even, and whether rounding happens per line or on the total.
- Say which currencies are supported and how exchange rates are chosen.

### Worked example (invented)

Three items cost 3.33 each, with a 10% discount on the order. Total 9.99. Discount 0.999.

| Rule | Discount | Total |
|---|---|---|
| Round the discount on the order | 1.00 | 8.99 |
| Discount each line then round | 0.33 each, 0.99 | 9.00 |

One cent differs. Multiply that by a million orders and finance has a 10,000.00 question. The requirement must say which rule applies.

## Identifiers and references

- Which id does the customer see? Which does the bank see?
- Is there one reference that follows the payment from checkout to report?

## Dates and times

- Which time zone is used for cut-offs and reports?
- What counts as "today"?
- Which days are business days, and whose calendar?

## Reports and exports

For each report, say who reads it, how often, and which columns. Typical columns: date, payment id, amount, currency, fee, net, status, reference.

## Retention and privacy

Say how long data is kept, who may see it, and what is removed on request. Ask compliance.

## Common mistakes

- **Leaving rounding unspecified.**
- **"Daily" with no time zone.**
- **A report with no reference to match to the bank.**

## Check yourself

1. Why specify the rounding rule? *Answer: different rules give different cents, and the differences add up.*
2. Which detail makes a daily report ambiguous? *Answer: the time zone.*
` },
    { title: "Reviewing a spec", md: `The last skill is to review a spec, yours or a colleague's, before work starts.

## The review checklist

1. **Who.** Is every affected party named in a story?
2. **Why.** Does each story say the value?
3. **Testable.** Could a stranger write a test from each criterion?
4. **Happy path and unhappy paths.** Are declines, timeouts, duplicates and limits covered?
5. **Concurrency.** What if two things happen at once?
6. **States.** Are all states and moves listed?
7. **Numbers.** Do speed, size and limits have values?
8. **Data.** Are amounts, rounding, time zones and references defined?
9. **Security and audit.** Are secrets, logs and audit trails covered?
10. **Open questions.** Is each one written with an owner and a date?

## Exercise: find the gaps

Read this requirement and list what is missing. Answers follow each.

*"Customers can cancel an order and get their money back."*

1. Which payment states can be cancelled? *Answer: not said. Pending and paid behave differently.*
2. Full or partial refund? *Answer: not said.*
3. Back to which card or method? *Answer: not said.*
4. How fast and what does the customer see? *Answer: not said.*
5. What if the refund fails? *Answer: not said.*
6. Who may do this, and is there a limit? *Answer: not said.*

Six gaps in one sentence is normal. The review is where they get found cheaply.

## Review in practice

- Read the spec aloud to someone from another role. Their questions are the gaps.
- Ask a developer "what would you build from this?" and a tester "what would you test?".
- Keep the checklist short enough that people use it.

## Finish the labs

Use the spec starter to generate a spec for a payment idea of your own, then save a matching test scenario. Compare the generated skeleton with the checklist above and fill what is missing.

## Check yourself

1. Why review before building? *Answer: gaps are cheapest to fix on paper.*
2. How many gaps did the example sentence have? *Answer: at least six.*
` },
  ],
  quiz: [
    ["Which story names a second party who is easy to forget?", ["As a shopper I want to pay", "As a finance analyst I want each payment in the daily report with its fee", "As a user I want it to work", "As a developer I want a database"], 1, "Finance depends on reports that match the bank, so it needs its own story."],
    ["Which criterion is testable?", ["The checkout should feel fast", "Given a card with insufficient funds, when the shopper pays, then the payment is declined and another card is offered", "The system is robust", "Payments are secure"], 1, "It states the situation, one action and an observable result."],
    ["A payment times out. Which state is it in until it is looked up?", ["Paid", "Failed", "Unknown", "Refunded"], 2, "A timeout means the outcome is unknown."],
    ["Three items of 3.33 each take a 10% order discount. Rounding the order discount gives a total of:", ["8.99", "9.00", "9.99", "8.00"], 0, "10% of 9.99 is 0.999, rounded to 1.00, so the total is 8.99. Rounding per line would give 9.00."],
    ["Which is a good non-functional requirement?", ["Payments should be quick", "95% of authorisations are shown within 3 seconds", "The system is nice", "Speed matters"], 1, "It has a measurable number that can be tested."],
    ["What should every open question have?", ["An owner and a date", "A colour", "A long description", "Nothing"], 0, "An owner and a date turn a doubt into a plan."],
  ],
};
