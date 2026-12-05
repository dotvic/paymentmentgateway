"use strict";
// POS acquiring, deepened. Own wording. All plans, durations and values are invented teaching examples.
module.exports = {
  id: "pos-acquiring",
  minutes: 110,
  summary: "How terminals get approved with an acquirer: host certification, Level 1, 2 and 3, scope and test cases, test accounts, keys and logs, when to certify again, with a worked project plan, a go-live checklist and a defect-triage lesson.",
  replace: {
    0: `Three approvals exist. **Acquirer host certification** checks the interface between the acquirer and a card scheme. **Level 1 and 2** approve the terminal's hardware and its payment kernel, once, by an accredited lab. **Level 3** checks one deployment: this terminal, configured this way, with this acquirer, for each scheme. Level 3 can only be requested once Level 1 and 2 are in place.

![Who certifies what in POS acquiring](/diagrams/pos-certification.svg "Level 1 and 2 approve the terminal hardware and kernel once. Level 3 checks one deployment and needs Level 1 and 2 first. Host certification covers the acquirer to scheme interface.")

## What each approval asks

| Approval | Question it answers | Who does it | How often |
|---|---|---|---|
| Host certification | Can this acquirer's systems send and receive the scheme's messages correctly? | The acquirer with the scheme | Per scheme, when the interface changes |
| Level 1 | Does the hardware of the chip and contactless reader meet the specification? | An accredited lab, for the terminal maker | Per hardware model |
| Level 2 | Does the payment kernel (the software that handles the card) follow the specification? | An accredited lab, for the terminal maker or the kernel vendor | Per kernel version |
| Level 3 | Does this combination of terminal, settings and acquirer behave correctly end to end? | The acquirer or a lab with the scheme's tests | Per deployment and scheme |

Other approvals exist alongside these, for the **security** of the PIN pad and of the device, set by the card industry's security bodies. A terminal needs those too.

## An analogy

Think of building a car for sale in one country. The engine and body are type-approved once (Level 1 and 2). Each importer then checks that the car as sold, with its local settings and fuel, meets local rules (Level 3). The road network's own safety is checked separately (host certification).

## Why order matters

Level 3 tests assume the kernel and hardware are already proven. If they are not, a failing test could be anywhere. The labs and schemes therefore require Level 1 and 2 letters before they start Level 3.

## Worked example (invented)

A retailer buys a new countertop terminal and wants to accept two schemes through its acquirer.

| Check | Result |
|---|---|
| Terminal hardware and kernel have Level 1 and 2 letters | Yes |
| Acquirer host certified for both schemes | Yes |
| Level 3 for this terminal with this acquirer | Not yet. Needed for each scheme |
| Device security approvals | Yes |

Only the third box remains. The project is scoped as a Level 3 effort for two schemes.

## Common mistakes

- **Starting Level 3 without Level 1 and 2 letters.**
- **Assuming one approval covers all schemes.**
- **Forgetting the security approvals.**

## Check yourself

1. Which approval checks one deployment? *Answer: Level 3.*
2. Which approvals are done once per hardware or kernel? *Answer: Level 1 and Level 2.*
3. Why are Level 1 and 2 needed before Level 3? *Answer: Level 3 tests assume the hardware and kernel are already proven.*
`,
    1: `Terminals and acquirers exchange ISO 8583 style messages: a message type, a bitmap and numbered **data elements**. DE4 is the amount, DE3 the processing code, DE22 how the card was read, DE41 and DE42 the terminal and merchant IDs, DE55 the chip data, DE64 the message authentication code. A wrong value in one of them is the most common reason a Level 3 test fails.

## What a test compares

A Level 3 test checks that what the **card and terminal** did matches what was sent to the **acquirer and network**.

| Item | Card-terminal log | Network message | Must agree |
|---|---|---|---|
| Amount | 45.00 | DE4 = 000000004500 | Yes |
| Currency | EUR | DE49 = 978 | Yes |
| How the card was read | Chip | DE22 = chip entry | Yes |
| Cryptogram | The one the card produced | Inside DE55 | Yes |
| Cardholder verification | PIN online | PIN block present, entry mode says PIN | Yes |
| Date and time | Terminal clock | DE7, DE12, DE13 | Close |

## Worked example: a failing test (invented)

A test case "chip sale with online PIN, 45.00". The tester finds:

- The card log shows amount 45.00 and an online PIN entered.
- The network message shows DE4 = 000000045000 (450.00). The issuer simulator declines because the cryptogram was computed over 45.00.

Cause: the terminal's code added two extra zeros when building DE4. Fix and rerun. This is typical: a data element built from a displayed amount rather than from the minor-unit value.

## Elements to double-check

| Element | Typical fault |
|---|---|
| DE3 | Wrong processing code for refunds or cashback |
| DE4 | Wrong length or decimal shift |
| DE22 | Says "swipe" for a chip read, or does not say PIN was used |
| DE25 | Wrong condition code for unattended or mail order |
| DE41 / DE42 | Test IDs sent to live, or the reverse |
| DE55 | Missing or malformed chip data, wrong lengths inside |
| DE64 | MAC computed over the wrong bytes |

## What the MAC does

DE64 is a **message authentication code**. It lets the host check that the message was not changed and that it came from a terminal holding the right key. A single changed byte makes it fail. Most "MAC error" responses come from the wrong key, a wrong byte range or a message changed after the MAC was added.

## Common mistakes

- **Building a field from display text.**
- **Testing with live IDs.**
- **Changing the message after the MAC.**

## Check yourself

1. What is DE4 for 45.00? *Answer: 000000004500.*
2. Which element carries the chip data? *Answer: DE55.*
3. What does a MAC protect? *Answer: that the message was not changed and came from a holder of the key.*
`,
    2: `What you must test depends on the **terminal type** (POS, mobile POS, ATM, unattended), its **capabilities** (chip, contactless, stripe, fallback, PIN types, cashback, refunds, risk management), the **merchant category** and the **country**. A mobile POS reports a different terminal level from a countertop device. A transit merchant must support offline verification. List the cases before you start, not after.

## Building the scope

1. **Terminal type and level.** Countertop, mobile, unattended, ATM.
2. **Entry modes.** Chip, contactless, stripe (fallback), manual.
3. **Cardholder verification.** Online PIN, offline PIN, signature, none, device verification for tap.
4. **Functions.** Sale, refund, void, pre-authorisation, completion, cashback, reversal, tip.
5. **Special cases.** Offline approval, referral, forced acceptance, transit offline.
6. **Schemes and products.** Each scheme's debit and credit products.
7. **Country and currency.**

### Worked scope (invented)

A terminal for a petrol station pay-at-pump, in one country, two schemes.

| Dimension | In scope? |
|---|---|
| Unattended terminal, no cashier | Yes. Condition code and terminal type differ |
| Chip and contactless | Yes |
| Stripe fallback | No. Disabled by policy |
| Online PIN | Yes |
| Offline PIN | No |
| Pre-authorisation and completion | Yes. A fill of unknown price |
| Cashback | No |
| Refund | No at the pump. Done at the shop |
| Reversal | Yes |
| Two schemes | Yes. Each needs test cases |

That leaves about 40 test cases per scheme (sale, pre-auth, complete, reversal, in each entry mode and CVM, with approvals, declines and card-specific cases).

## Test case list

A good case has:

- **An identifier** and a short name.
- **Preconditions.** Which card, terminal setting, amount.
- **Steps.**
- **Expected result** on the terminal, on the network message and in the logs.
- **Evidence to keep.** Logs, screenshots, receipts.

## Special amounts

Test cases often use amounts that trigger conditions: just under and over the floor limit, just under and over the contactless limit, and amounts that need extra verification.

| Amount (invented limits) | Purpose |
|---|---|
| 0.01 | Smallest sale |
| 49.99 | Just below the floor limit of 50.00 |
| 50.01 | Just above it |
| 100.00 | Above the contactless limit, needs PIN or device verification |

## Common mistakes

- **Writing the scope after the tests.**
- **Forgetting special cases such as reversals.**
- **No evidence kept.**

## Check yourself

1. Why does terminal type change the scope? *Answer: unattended and mobile devices have different capabilities and requirements.*
2. Name two amounts that are useful in tests. *Answer: just below and just above a limit.*
`,
    3: `A test tool plays the card and a simulator plays the scheme and issuer. You compare the **card-terminal log** with the **network log**: do amount, entry mode, currency and chip cryptogram agree? Setup needs a test merchant and terminal ID, a terminal profile, a connection, and for online PIN and MAC a **key ceremony**: two custodians, two components, check values to catch typos, a hardware security module to combine them, and separate ceremonies for test and production.

## The setup list

| Item | Notes |
|---|---|
| Test merchant ID and terminal ID | Issued by the acquirer for tests only |
| Terminal profile | Which functions and limits are on |
| Connection | Network address, port, certificates |
| Test cards or a card simulator | For each scheme and product |
| Simulator for the scheme and issuer | Returns scripted answers |
| Keys | For PIN and MAC |
| Logging | Tools to capture both logs for each test |

## The key ceremony

Keys must not be known by any one person. A **key ceremony** loads them safely.

1. Two **custodians** each hold one **component**, a part of the key that is meaningless alone.
2. Each enters their component into the device in turn. Neither sees the other's.
3. Each component has a **check value**: a short code computed from the key. If a custodian mistypes, the check value will not match, and the error is caught.
4. The device (HSM or terminal) combines the components into the key. The key is never shown.
5. The ceremony is logged, with names, date, witness and check values.
6. Test and production keys use **separate ceremonies**, so a test key never protects live traffic.

### Worked example (invented)

| Step | Custodian A | Custodian B |
|---|---|---|
| Component | Enters A1 | Enters B1 |
| Check value shown | 4F2A | 91C3 |
| Matches the paper? | Yes | **No** |

B mistyped. The device shows a different check value from the sheet. B enters again, and the check value matches. Without check values, the wrong key would be loaded and every PIN and MAC would fail later, with no hint why.

## Comparing the logs

For each test run:

1. Find the card-terminal log entry.
2. Find the network message for the same trace number.
3. Compare amount, currency, entry mode, PIN indicator and cryptogram.
4. Check the simulator's answer and the terminal's reaction.
5. File both logs with the result.

## Common mistakes

- **One person loads a whole key.**
- **Skipping check values.**
- **Reusing a test key in live.**
- **Running tests without capturing logs.**

## Check yourself

1. What is a check value for? *Answer: to catch typing mistakes when a component is entered.*
2. Why are there two custodians? *Answer: no one person should be able to know the whole key.*
3. Why separate ceremonies for test and live? *Answer: so a test key never protects live traffic.*
`,
    4: `Certify again when you launch for a new scheme, change the payment flow or add a function like cashback or refunds, change how the terminal's messages map to the host, put a new system between terminal and acquirer, or move to new hardware or a new kernel. A cosmetic change does not need it. Plan roughly two weeks per test iteration plus one to two weeks of review, for every scheme and every terminal model.

## A decision table

| Change | Re-certify? | What |
|---|---|---|
| Receipt wording | No | Nothing |
| Screen colours and logos | No | Nothing |
| New scheme | Yes | Level 3 for the new scheme, host certification if the acquirer is new to it |
| Add cashback or refunds | Yes | Host and Level 3 for the new function |
| New terminal model | Yes | Level 1 and 2 (the maker), Level 3 |
| New kernel version | Yes | Level 2, then Level 3 |
| New payment gateway between terminal and acquirer | Yes | Level 3 again, since messages are mapped |
| Change of message mapping | Yes | Level 3 |
| Change of key management | Check | Security review, key ceremony |
| Change of PIN pad firmware | Yes | Device security re-approval |

## A planning example (invented)

A retailer has 3 terminal models and 2 schemes and adds refunds.

- Each model-scheme pair needs its own Level 3 for refunds: 3 x 2 = **6** tests of the new function.
- Each takes an iteration of about two weeks, plus review of one to two weeks.
- Run in parallel by two testers: roughly 6 to 8 weeks.

Plan the dates with the business **before** promising a launch.

## Defects and rework

A failed test means a fix, then a new run. Allow for **two or three iterations** for each new combination, especially the first.

| Iteration | Typical outcome |
|---|---|
| 1 | Many findings: formatting, flags, timeouts |
| 2 | A few left: edge cases, reversals |
| 3 | Clean run with evidence, submitted for review |

## Common mistakes

- **Promising a date before counting the model-scheme pairs.**
- **Treating a "small" mapping change as cosmetic.**
- **Not keeping the previous approval letters** for audit.

## Check yourself

1. Does a new receipt wording need re-certification? *Answer: no.*
2. How many Level 3 runs for 3 models and 2 schemes? *Answer: 6, one per model-scheme pair.*
3. How many iterations should you plan for? *Answer: two or three.*
`,
  },
  append: [
    { title: "A project plan, start to finish", md: `Here is one invented project plan for adding a terminal to an acquirer's estate. Use it as a template.

## The project (invented)

A retail chain wants to roll out 500 countertop terminals of one model in 12 stores, accepting two schemes, using one acquirer.

## Phases

| Phase | Weeks | Activities |
|---|---|---|
| 1. Scope | 1 | List functions, entry modes, CVMs, schemes. Agree test cases |
| 2. Prepare | 2 | Test IDs, profiles, connection, keys (ceremony), test cards, tools |
| 3. Build and self-test | 3 | Configure the terminal. Run all cases. Fix defects |
| 4. Level 3, scheme 1 | 3 | Formal tests with evidence. Review |
| 5. Level 3, scheme 2 | 3 | The same, in parallel if resources allow |
| 6. Pilot | 2 | Two stores, live keys, real cards, close monitoring |
| 7. Rollout | 4 | Remaining stores in waves |
| 8. Review | 1 | Lessons learned, documentation update |

Total about 16 weeks if phases 4 and 5 run in parallel, and 19 if one follows the other.

## Roles

| Role | Duty |
|---|---|
| Project owner | Dates, budget, decisions |
| Acquirer test lead | Test IDs, simulator, review of evidence |
| Terminal vendor | Configuration, kernel, fixes |
| Retailer's IT | Network, store readiness |
| Key custodians | Key ceremonies |
| Test engineers | Run cases and record evidence |

## Risks and answers

| Risk | Mitigation |
|---|---|
| Vendor fix takes weeks | Agree a service level up front |
| Key custodians unavailable | Name two backups |
| A scheme changes its rules mid-project | Watch bulletins, allow contingency |
| Pilot finds a live-only issue | Keep the pilot small, with a quick rollback |
| Evidence incomplete | Capture logs for every test from day one |

## Go-live checklist

1. Level 1, 2 and security approvals in hand.
2. Level 3 letters for each scheme.
3. Live keys loaded by ceremony, test keys removed.
4. Live merchant and terminal IDs set.
5. Receipts, refunds and reversals tested in the pilot.
6. Settlement tested end to end: pilot batches reach the bank.
7. Support process ready: who answers a store's call?
8. Rollback plan.

## Check yourself

1. How long is the plan above, with the two Level 3 phases in parallel? *Answer: about 16 weeks (19 if sequential).*
2. Why pilot before rollout? *Answer: live-only issues appear with real cards and keys, and the pilot limits the damage.*
` },
    { title: "Triage of test defects", md: `During Level 3 you will have defects. Triage them quickly.

## Classes of defect

| Class | Example | Usual owner |
|---|---|---|
| Terminal software | Wrong DE4 length, wrong cryptogram flag | Vendor |
| Configuration | A function turned on that should be off | Retailer or vendor |
| Message mapping | A field in the wrong place | Whoever owns the gateway |
| Acquirer host | The host rejects a valid message | Acquirer |
| Simulator or test data | The simulator answer is wrong | Test lead |
| Process | Evidence missing | Test engineer |

## Triage steps

1. **Reproduce.** Run the case again. Can you repeat it?
2. **Capture.** Both logs for the same run.
3. **Locate.** Which hop produced the wrong data? Card to terminal? Terminal to gateway? Gateway to host?
4. **Classify.** Which class and owner.
5. **Assign and track.** Severity, owner, due date.
6. **Retest.** After the fix, run the failed case and neighbours.

## Worked example (invented)

Case 17: contactless sale of 120.00 above the CVM limit.

- Expected: the terminal asks for a PIN or device verification.
- Actual: the terminal approves with no verification.
- Logs: the card asks for online PIN. The terminal's configuration has the CVM limit set to 200.00.
- Class: configuration. The limit should be 100.00.
- Fix: change the profile, rerun cases 15 to 19.

## Severity

| Severity | Meaning | Action |
|---|---|---|
| Blocker | Prevents the test run or breaks security | Fix before anything else |
| Major | Wrong behaviour in a required function | Fix before submission |
| Minor | Cosmetic or non-required | May be accepted, record it |

## Recertification scenarios (practice)

Decide whether to recertify.

1. A new receipt logo. *Answer: no.*
2. A new kernel version. *Answer: yes, Level 2 and Level 3.*
3. A gateway now sits between terminal and acquirer. *Answer: yes, Level 3.*
4. Cashback is added. *Answer: yes, host and Level 3 for the function.*
5. A new store with the same model, settings and acquirer. *Answer: no new certification, but test the connection and IDs.*
6. A new scheme is accepted. *Answer: yes, Level 3 for the scheme.*

## Check yourself

1. What is the first triage step? *Answer: reproduce the defect.*
2. In the worked example, what was wrong? *Answer: the CVM limit was configured at 200.00 instead of 100.00.*
` },
  ],
  quiz: [
    ["A terminal's DE4 is 000000045000 but the card log shows 45.00. What is the likely fault?", ["The currency", "Two extra zeros were added when building the field", "The wrong scheme", "The key"], 1, "000000045000 is 450.00 in minor units."],
    ["A custodian's check value does not match the sheet. What happened?", ["The key is fine", "A component was mistyped", "The terminal is approved", "The test passed"], 1, "Check values exist to catch typing errors."],
    ["A retailer has 4 terminal models and 3 schemes and adds a new function. How many Level 3 runs are needed for the function?", ["3", "4", "7", "12"], 3, "Each model-scheme pair needs its own run: 4 x 3 = 12."],
    ["Which change needs no re-certification?", ["A new kernel version", "Receipt wording", "A new gateway", "Cashback"], 1, "Cosmetic changes with no effect on messages or behaviour do not."],
    ["After a failed test, what do you do first?", ["Rewrite the test", "Reproduce it and capture both logs", "Ask for approval anyway", "Reboot everything"], 1, "You need a repeatable failure and evidence before locating the cause."],
  ],
};
