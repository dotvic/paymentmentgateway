"use strict";
// API testing, deepened. Own wording. Amounts and ids are invented teaching examples; the magic-amount cents follow the sandbox's own table.
module.exports = {
  id: "api-testing",
  minutes: 100,
  summary: "Cause every payment outcome on demand with magic amounts, test cards and scenarios, write saved scenarios with expected results, design a test plan from requirements, test idempotency, timeouts and webhooks, read failures and run the same checks in CI.",
  replace: {
    0: `A payments call can succeed, be declined, time out with an unknown result, or ask for extra authentication. A good test suite covers all of them, not only the happy path. It must also be safe to repeat: tests that reuse a request id will be rejected as duplicates, so each run needs fresh ids.

A sandbox helps by letting you cause each outcome on demand, without real money.

## Why payments are hard to test

| Difficulty | Why it matters |
|---|---|
| Many outcomes | Approved, declined (many reasons), pending, needs authentication, unknown |
| Money state | A test that charges leaves a payment that may need a refund to be tidy |
| Repeat safety | The same request twice must not charge twice, and your tests must respect that |
| Asynchronous events | Webhooks arrive later, and possibly twice or out of order |
| Time | Expiry, cut-offs and retries depend on clocks |
| Shared environment | Other people's tests run on the same sandbox |

## What a good suite checks

1. **Happy path:** the normal purchase works and returns what you expect.
2. **Declines:** each reason you handle in the product.
3. **Unknown outcomes:** a timeout is handled without double charging.
4. **Repeats:** the same request id returns the same result.
5. **Refunds:** full, partial and over-refund.
6. **Authentication:** the extra-step flow.
7. **Webhooks:** valid, invalid signature, duplicate, late.
8. **Input errors:** missing fields, wrong types, bad amounts.

### Worked example (invented)

A team tests a checkout. The first suite has only "purchase succeeds". It passes for months. Then a production incident: after a gateway timeout the shop's code retried with a new request id and charged customers twice. A suite with checks 3 and 4 would have caught it. The lesson: tests should come from the **ways it can go wrong**, not only from the way it should go right.

## Common mistakes

- **Only testing success.**
- **Reusing request ids across runs.**
- **Tests that leave live-looking mess behind.** Name and tidy your test data.

## Check yourself

1. Which outcome is the easiest to forget in tests? *Answer: the unknown outcome after a timeout.*
2. Why do tests need fresh request ids on every run? *Answer: a reused id is rejected as a duplicate.*
`,
    1: `Zanboxx gives three ways to pick an outcome. A **test card number** fixes it by card. A **scenario** such as decline or timeout fixes it by name. With the **amount** scenario, the cents of the amount choose the outcome: 10.51 is insufficient funds, 10.02 is a decline, 10.40 is a timeout.

The decline and status codes page lists every code and how to trigger it. Use it as a checklist for your own tests.

## Three ways, compared

| Way | You set | Good for |
|---|---|---|
| Test card number | The card in the payment | Testing card behaviour: brand, 3-D Secure needed, always-decline cards |
| Named scenario | A scenario name in the request | Quickly forcing one outcome, such as decline or timeout |
| Magic amount | The cents of the amount | Putting many outcomes in one data file without changing cards |

## Magic amounts in practice

| Amount | Outcome |
|---|---|
| 10.00 | Approved (no special cents) |
| 10.02 | Declined |
| 10.40 | Timeout, unknown result |
| 10.51 | Insufficient funds |

Check the codes page for the full list. Because the cents decide the outcome, a test for "insufficient funds" is just a payment of 10.51.

### Why the amount trick helps

A test file can hold rows such as:

| Case | Amount | Expected status | Expected code |
|---|---|---|---|
| Normal | 10.00 | approved | none |
| Declined | 10.02 | declined | the decline code from the page |
| Funds | 10.51 | declined | insufficient funds |
| Timeout | 10.40 | unknown | handled as pending |

One loop runs all rows. Adding a case is adding a row.

## Using cards and scenarios together

Use a card to put the customer in a state (a card that needs authentication), and the amount to choose how the payment ends. Keep one rule: each test sets **only the things it is about**, so a failure points to one cause.

## Combining with real-looking data

Use varied amounts and names so that tests catch formatting bugs: one with cents like .99, one with a large amount, one with a minimum. Currencies with other decimals are worth a test too.

## Common mistakes

- **Hard-coding magic amounts in many places.** Put them in one table.
- **Assuming the sandbox's rules match production's.** Check the differences you rely on.
- **Testing only one card brand.**

## Check yourself

1. Which amount causes a timeout? *Answer: 10.40.*
2. What is the advantage of magic amounts? *Answer: one loop can run many outcomes with no change of card.*
`,
    2: `A scenario is a short list of calls. Each step names the method and path, sends a body, and states what you expect: the HTTP status and a few fields in the response. A step can keep a value, such as a transaction id, for later steps.

Keep scenarios small and about one behaviour each: a purchase then a partial refund, a decline by magic amount, an over-refund that must be rejected. Failures are easier to read when a scenario tests one thing.

![A small test scenario](/diagrams/test-scenario.svg "A purchase, a partial refund using the kept transaction id, and an over-refund that must be rejected.")

## Anatomy of a step

| Part | Example (invented) |
|---|---|
| Name | "Partial refund of 4.00" |
| Method and path | POST to the refunds path |
| Body | The transaction id kept earlier, amount 4.00 |
| Expect: status | 200 |
| Expect: fields | refund status is "succeeded", refunded amount is 4.00 |
| Keep | The refund id, for a later step |

## A scenario in words

**Scenario: partial refund, then over-refund**

1. Purchase of 10.00 (magic cents for approval). Expect status 201 (created) and payment status approved. Keep the transaction id.
2. Refund 4.00 of that transaction. Expect success. Expect the refunded total 4.00.
3. Refund 7.00 of the same transaction. Expect a rejection: the total would exceed 10.00. Expect a 4xx status and an error code for refund too large.

Three steps, one idea: refunds cannot exceed the purchase.

## Choosing what to expect

- **Always check the status.** A wrong status is the clearest signal.
- **Check the fields that matter,** not every field. Over-checking makes tests brittle when harmless fields are added.
- **Check identifiers are present,** not their exact value, since values change each run.
- **Check amounts exactly.** Money must match to the cent.

## A set of scenarios (invented plan)

| Scenario | Behaviour |
|---|---|
| Purchase succeeds | Happy path |
| Purchase declined, 10.02 | Decline handling |
| Insufficient funds, 10.51 | Retry advice |
| Timeout, 10.40, then look up | Unknown outcome |
| Same request id twice | Idempotency |
| Partial refund | Refund maths |
| Over-refund | Limits |
| Void before capture | State rules |
| Refund after void | Invalid state |

Nine scenarios, each short, cover most of the money logic.

## Common mistakes

- **Scenarios that test five things.**
- **Depending on the order of scenarios.** Each should create its own data.
- **Expecting exact timestamps.**

## Check yourself

1. Why keep each scenario to one behaviour? *Answer: failures are easier to read and fix.*
2. What should you check exactly? *Answer: the status and amounts.*
`,
    3: `When a step fails the runner stops and shows which check failed, what it expected and what it got. Start with the first failed check; later steps often depend on it. If the status is right but a field is wrong, the contract changed. If the status itself differs, read the error code against the catalogue.

Try it: save the starter scenarios, run them all, then edit one to expect the wrong code and see how the report reads.

## Reading a report

A report might say (invented):

| Step | Check | Expected | Got | Result |
|---|---|---|---|---|
| 1 Purchase | status | 201 | 201 | Pass |
| 1 Purchase | payment status | approved | approved | Pass |
| 2 Refund 4.00 | status | 200 | 200 | Pass |
| 2 Refund 4.00 | refunded total | 4.00 | 40.00 | **Fail** |
| 3 Over-refund | | | | Not run |

The first failure is step 2: the refunded total is 40.00 instead of 4.00.

## Thinking it through

1. **Is it the test or the system?** Re-read the expectation. 4.00 is right.
2. **What could produce 40.00?** An amount sent in minor units where major units were expected, or a decimal shift. Compare what was sent: the body had "amount": 400 or 4000?
3. **Where did it go wrong?** The scenario sent 4.00 but the field format expects whole minor units, or vice versa.
4. **Fix and rerun.**

In this example the test body used the wrong unit. The system was right.

## Patterns of failure

| What you see | Likely cause |
|---|---|
| Status differs (expected 200, got 401) | Key wrong or missing |
| Status 400 | The request is malformed: a missing field or wrong type |
| Status 409 or a duplicate error | A reused request id |
| Right status, wrong field | A contract change, or a data problem in the test |
| Intermittent failures | Time or order dependence, shared data |
| Everything fails at once | The sandbox or network, not the scenarios |

## The error catalogue

Every error has a code. Learn to read it before you change the test: the code often says exactly what to fix.

## Common mistakes

- **Fixing the last failure first.**
- **Loosening a check to make it pass.** That hides the bug.
- **Ignoring flaky tests.** They hide real failures.

## Check yourself

1. Where do you start reading a failed report? *Answer: at the first failed check.*
2. What does "right status, wrong field" suggest? *Answer: the contract changed, or the test sent or expected the wrong data.*
`,
    4: `The same scenarios run from the command line. Download the runner, set your test key as a secret, and run it after every change. A non-zero exit code fails the build.

Avoid flaky tests. Use unique request ids per run, never depend on the order of other tests, and treat a timeout as an unknown outcome: poll or wait for the webhook before deciding.

## A pipeline (invented)

1. A developer pushes a change.
2. The pipeline builds the code.
3. It runs the unit tests.
4. It runs the scenarios against the sandbox, with the test key from the secrets store.
5. A non-zero exit fails the build, and the report is saved.
6. Only a passing build can be deployed.

## Secrets

- Store the test key in the pipeline's secret store, never in the repository.
- Use a **test** key only. A live key must never run in CI.
- Rotate the key if it appears in a log.

## Unique ids

Each run generates fresh request ids, for example by combining a run number with the step name. Reusing an id from last night's run would be rejected as a duplicate.

## Timeouts and webhooks in tests

A timeout scenario must not assume what happened. A good test:

1. Sends the payment with the timeout amount (10.40).
2. Expects an unknown or pending result.
3. **Polls** the payment, or waits for the webhook, up to a limit.
4. Checks the final state.

Tests must not wait forever. Set a limit (for example 30 seconds) and fail with a clear message.

## Making tests reliable

| Habit | Why |
|---|---|
| Fresh ids per run | No duplicates |
| Each scenario creates its own data | No order dependence |
| Reasonable time limits | No hangs |
| Clear names and messages | Faster diagnosis |
| Tidy up where possible | Less mess in the sandbox |
| Run at a quiet time or in a private account | Fewer clashes |

## Measuring the suite

| Measure | Example target |
|---|---|
| Pass rate on unchanged code | 100%, and any flake is fixed |
| Time to run | Under 5 minutes |
| Coverage of outcomes | Every code you handle in the product has a scenario |

## Common mistakes

- **Letting flaky tests stay.** People learn to ignore red.
- **A live key in CI.**
- **No time limit on waits.**

## Check yourself

1. What does a non-zero exit code do? *Answer: fails the build.*
2. How should a test handle a timeout outcome? *Answer: poll or wait for the webhook with a limit, then check the final state.*
`,
  },
  append: [
    { title: "Testing idempotency, timeouts and webhooks", md: `Three behaviours cause the most serious payment bugs. Here is how to test each one.

## Idempotency

**Rule:** the same request id with the same body returns the first result and does nothing again. The same id with a different body is refused.

| Test | Steps | Expect |
|---|---|---|
| Same request twice | Send a purchase of 10.00 with id R1. Send it again with id R1 | Both answers show the same payment id. Only one payment exists |
| Same id, different body | Send R1 with 10.00, then R1 with 12.00 | The second is refused with a clear error |
| New id, same body | Send with R2 | A second payment, which is correct, since it is a new intent |

## Timeouts

**Rule:** a timeout means unknown. The client must look up the payment or retry with the **same** id, never with a new one.

| Test | Steps | Expect |
|---|---|---|
| Timeout, then lookup | Pay 10.40. Receive a timeout or unknown result. Look up the payment | A final state is found (approved or failed), not "no such payment" |
| Timeout, then retry with the same id | Retry R3 | The first result is returned. No second charge |
| Timeout, then retry with a new id (a deliberate bug check) | Send R4 for the same order | The test shows two payments. This is the bug, and a good client never does it |

## Webhooks

**Rule:** verify the signature, refuse old copies, and handle each event id once.

| Test | Steps | Expect |
|---|---|---|
| Valid event | Send a signed event | Accepted and processed once |
| Bad signature | Alter one byte | Rejected |
| Old timestamp | Resend a valid event with an old timestamp | Rejected |
| Duplicate | Send the same event id twice | Processed once, answered OK both times |
| Out of order | Deliver "refunded" before "paid" | The state ends correct, or the event waits |

### Worked example (invented)

A team's webhook handler passes valid and bad-signature tests. The duplicate test fails: the second delivery created a second shipment. The fix is to store processed event ids. Without that test, customers would have received two parcels.

## A habit

For each rule in the API security course, write a test that breaks it on purpose and confirms the system defends itself.

## Check yourself

1. What should the second request with the same id and a different body get? *Answer: a refusal.*
2. What does a duplicate webhook test check? *Answer: that the event is processed only once.*
` },
    { title: "Building a test plan from requirements", md: `A test plan turns a requirement into specific tests. This lesson links to the requirements course.

## From criteria to scenarios

Each Given/When/Then becomes at least one scenario.

| Criterion | Scenario |
|---|---|
| Given a card with insufficient funds, when the payment is submitted, then it is declined with the right code | Pay 10.51. Expect declined and the insufficient funds code |
| Given a payment that times out, when the shopper presses Pay again, then they are not charged twice | Pay 10.40. Retry with the same id. Expect one payment |
| Given a paid order of 10.00 with 4.00 refunded, when a refund of 7.00 is requested, then it is refused | Purchase, refund 4.00, refund 7.00. Expect refusal |
| Given a refund of 0.00, then it is refused | Refund 0.00. Expect a 4xx |

## The plan

| Item | Content |
|---|---|
| Scope | What is covered and what is not |
| Scenarios | The list, each linked to a requirement |
| Data | Cards, amounts, names |
| Environment | Sandbox, keys, secrets |
| Entry and exit | When testing starts and when it can stop |
| Risks | What might go wrong with the testing itself |
| Reports | Where results go |

## Coverage matrix (invented)

| Requirement | Scenario | Status |
|---|---|---|
| R1 Purchase approval | S1 | Pass |
| R2 Decline handling | S2, S3 | Pass |
| R3 No double charge | S4, S5 | **Fail** (S5) |
| R4 Refund limits | S6, S7 | Pass |
| R5 Webhook safety | S8, S9, S10 | Not run |

A glance shows where the risk is: R3 fails and R5 has not been run.

## Test levels

| Level | What | Where |
|---|---|---|
| Unit | One function, such as the refund total calculation | In the code, fast |
| API scenarios | The payment API's behaviour | Against the sandbox |
| End to end | A full checkout in a browser | Fewer, slower |
| Exploratory | A person tries odd things | Occasionally |

Most payment logic is best covered at the API scenario level. Keep end-to-end tests few.

## A checklist for a new feature

1. List the requirements and their exceptions.
2. Write a scenario for each criterion and each exception.
3. Add idempotency, timeout and webhook tests.
4. Add input errors.
5. Run them locally, then in CI.
6. Review failures by the first failed check.
7. Keep the suite fast and reliable.

## Practice in the lab

1. Create a payment with the amount scenario.
2. Save a scenario.
3. Run a scenario.
4. Get a scenario to pass.
5. See a failing scenario report.

## Check yourself

1. Which row of the matrix needs attention first? *Answer: R3, which fails.*
2. Which level covers most payment logic? *Answer: API scenarios against the sandbox.*
` },
  ],
  quiz: [
    ["Which amount triggers a timeout in the sandbox?", ["10.02", "10.40", "10.51", "10.00"], 1, "10.40 is the timeout amount in the table."],
    ["A refund test expects 4.00 but the report shows 40.00. What is the most likely cause?", ["A decimal or unit mistake in the test or the request", "The sandbox is down", "The card expired", "A webhook"], 0, "A tenfold difference points to a unit or decimal shift."],
    ["A client retries after a timeout with a new request id and charges twice. Which test would catch this?", ["A happy path purchase", "A timeout scenario followed by a check that only one payment exists", "A refund test", "A currency test"], 1, "Only a timeout test exercises the retry."],
    ["A duplicate webhook created a second shipment. What is the fix?", ["Ignore webhooks", "Store processed event ids", "Retry sooner", "Increase the timeout"], 1, "Event ids make handling idempotent."],
    ["Why must a CI pipeline use a test key and not a live key?", ["Live keys are slower", "A live key could move real money from automated tests", "Test keys are shorter", "It does not matter"], 1, "Automated tests must never touch real money."],
  ],
};
