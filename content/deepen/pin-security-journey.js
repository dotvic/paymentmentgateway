"use strict";
// PIN security journey, deepened. Own wording. All values are invented toy examples, never real keys or PINs.
module.exports = {
  id: "pin-security-journey",
  minutes: 90,
  summary: "How a PIN is protected while it travels and while it is checked: the PIN block, per-link keys, translation in secure hardware, the stored offset, try counters, and what can go wrong, with a worked toy model and an incident lesson.",
  replace: {
    0: `A PIN has to be protected in two places. **In motion**, between keypad and bank, it is protected by the **PIN block**. **At rest**, when the bank needs to check it later, it is protected by how it is stored, for example with a **PIN offset**. They are not alternatives; they are used together.

## Why a PIN is special

A card number is printed on the card and passes through many hands. A PIN is the one secret that proves the person holding the card is the owner. If a PIN leaks, a stolen card is a cash machine. That is why the whole path, from keypad to the bank's checker, is built so that **nobody ever sees the PIN in clear**: not the shop, not the network, not the bank's staff.

## The journey

1. The customer types the PIN on a **secure PIN pad**. The pad is tamper-resistant hardware.
2. The pad immediately builds a **PIN block** and encrypts it. The clear PIN never leaves the pad.
3. The terminal sends the encrypted block with the transaction.
4. At each switch on the way (the acquirer, the network) the block is **translated** inside secure hardware from one key to the next.
5. At the issuer, a secure module decrypts the block and checks the PIN.
6. The module answers yes or no. Nothing readable leaves it.

## Worked picture (invented)

| Hop | Key used | Who can read the PIN |
|---|---|---|
| Keypad to terminal | Key A | No one outside the pad |
| Terminal to acquirer | Key A (the block is unchanged) | No one |
| Acquirer to network | Key B (translated in hardware) | No one |
| Network to issuer | Key C (translated in hardware) | No one |
| Inside the issuer's module | The module's own keys | Only the module |

At no stage is the PIN visible to a person or to ordinary software.

## Common mistakes

- **Thinking encryption of the connection is enough.** The PIN block is protected separately, inside hardware.
- **Logging a PIN block.** Even encrypted, it must not be logged.
- **Treating "at rest" as "in the database".** It means the way the bank can check a PIN later.

## Check yourself

1. Where is the clear PIN ever visible? *Answer: only inside secure hardware, such as the pad and the issuer's module.*
2. What are the two places a PIN must be protected? *Answer: in motion, and at rest.*
`,
    1: `The PIN is first arranged into a fixed-size block and mixed with part of the card number, so the same PIN looks different on every card. The block is then scrambled under a key. At every switch on the way the block is unscrambled and scrambled again under the next link's key, *inside secure hardware*. This is called translation. Each link has its own key, so one leaked key does not expose the others.

## Building a block (a toy example, invented)

One common format combines two 16-digit fields by an exclusive-or (XOR), digit by digit.

**PIN field:** a 0, the PIN length, the PIN digits, then padding F up to 16 digits.

For PIN 1234: \`0 4 1 2 3 4 F F F F F F F F F F\` → \`041234FFFFFFFFFF\`.

**Card field:** four zeros, then the 12 right-most digits of the card number, leaving out the check digit. For a toy number ending in 4321 0987 6543 (invented): \`0000432109876543\`.

**XOR the two:** hex digit by digit.

| Position | PIN field | Card field | XOR |
|---|---|---|---|
| 1 to 4 | 0412 | 0000 | 0412 |
| 5 to 8 | 34FF | 4321 | 77DE |
| 9 to 12 | FFFF | 0987 | F678 |
| 13 to 16 | FFFF | 6543 | 9ABC |

Block before encryption: \`041277DEF6789ABC\`. This is then encrypted under a key.

A second customer with the same PIN 1234 and a different card number gets a different block, so an attacker who sees the encrypted block of one card learns nothing about another card with the same PIN.

## Why mix in the card number

Without it, two customers with PIN 1234 would produce identical encrypted blocks. Someone watching the traffic could count how many customers use each PIN, and a stolen block could be used with another card. Mixing binds the block to one card.

## Translation

At each hop, a **hardware security module (HSM)** does this:

1. Decrypt the block with the incoming key.
2. Immediately encrypt it with the outgoing key.
3. Send it on.

The clear block exists only inside the HSM's protected memory for an instant. An operator with full control of the switch's software still cannot read it.

## Per-transaction keys

Many terminals use a scheme that derives a **new key for every PIN entry** from a secret base key and a counter. A thief who records one key finds that it unlocks only one block. This is the idea behind derived unique key per transaction (DUKPT) methods.

## Different formats

Formats differ. Some do not use the card number, and newer formats use stronger encryption. The receiving side must be told which format arrives. If it expects one format and gets another, every PIN will fail.

## Common mistakes

- **Using an encryption key for several hops.** A leak then exposes all of them.
- **Not matching format between sender and receiver.**
- **Translating in ordinary software** rather than in an HSM.

## Check yourself

1. Why does the same PIN produce different blocks on different cards? *Answer: part of the card number is mixed in before encryption.*
2. What does a switch do to the block? *Answer: it translates it from the incoming key to the outgoing key inside secure hardware.*
3. Why use a new key per entry? *Answer: a stolen key then unlocks only one block.*
`,
    2: `The bank's module works out a **natural PIN** from the card number and a secret key. The customer chooses their own PIN, and the bank stores only the **offset**: the difference between the two. To check a PIN the module pulls the PIN out of the block, works out the natural PIN again, applies the offset and compares. Nothing readable leaves the module. Different issuers use other methods too, such as stored verification values.

![How a PIN is checked with an offset](/diagrams/pin-offset.svg "The bank stores only the offset between a natural PIN and the customer's PIN. To check, the module extracts the PIN, recomputes the natural PIN, applies the offset and compares, all inside secure hardware.")

## The arithmetic (toy example, invented)

The difference is taken digit by digit, **without carrying**: each digit is added or subtracted modulo 10.

| | Digit 1 | Digit 2 | Digit 3 | Digit 4 |
|---|---|---|---|---|
| Natural PIN (from the card and key) | 4 | 8 | 2 | 1 |
| Customer's chosen PIN | 7 | 3 | 0 | 5 |
| Offset = chosen minus natural (mod 10) | 3 | 5 | 8 | 4 |

So the stored offset is **3584**.

Check: natural plus offset, digit by digit mod 10: 4+3=7, 8+5=13 gives 3, 2+8=10 gives 0, 1+4=5. The result is 7305, the customer's PIN. ✔

## Verification

1. The module receives the encrypted block and card number.
2. It decrypts the block and extracts the entered PIN, say 7305.
3. It computes the natural PIN for this card: 4821.
4. It adds the stored offset 3584: 4821 + 3584 (digit-wise mod 10) = 7305.
5. It compares 7305 with the entered PIN. Equal: correct.

If the entered PIN is 7306, the comparison fails, the **try counter** goes up, and the answer is "wrong PIN".

## Changing a PIN

When the customer chooses a new PIN, the bank computes a new offset from the same natural PIN, and stores it. The natural PIN does not change, because it comes from the card and the key. The card needs no replacement.

## Why bother with an offset

A database of encrypted PINs would be a prize: break the key and you get every PIN. A database of offsets is useless without the module and the key, because an offset alone says nothing about the PIN.

## Other methods

Some issuers store a **PIN verification value**: a value computed from the PIN, the card data and a key, which the module recomputes and compares. The idea is the same. The bank stores something that proves a PIN is right without storing the PIN.

## Common mistakes

- **Using carries in the digit arithmetic.** It is digit by digit, mod 10.
- **Thinking the offset is the PIN.** It is only the difference.
- **Storing offsets with their keys in the same place.**

## Check yourself

1. In the example, what is the offset? *Answer: 3584.*
2. What does the bank store? *Answer: only the offset (or a verification value), not the PIN.*
3. What changes when the customer changes their PIN? *Answer: the offset. The natural PIN stays the same.*
`,
    3: `The offset is only as safe as the keys and the module. A thief with the table and free use of the module can guess quickly, so **try counters** and tight module controls matter. Counters must be kept once, where the PIN is checked. Key versions must match the offsets, offsets must be updated when a PIN changes, and a clear PIN must never reach a log.

## Guessing

A four-digit PIN has 10,000 possibilities. If an attacker could try them freely, every PIN would fall in seconds. Two limits stop this.

- **Try counter.** Three wrong tries block the card for PIN use. Then guessing can try at most three PINs per card.
- **Module controls.** The module checks only on request of authorised systems, with logs and limits. A thief who steals the table of offsets and gets free use of a module could test millions of guesses. So the module must not be open for general use.

### Numbers (invented)

| Setup | Chance of guessing a four-digit PIN |
|---|---|
| 3 tries, a fixed card | 3 in 10,000 (0.03%) |
| Unlimited tries | Certain, within seconds |

With 100,000 stolen cards and 3 tries each, a thief guessing the most common PINs could still crack a few percent of cards. That is why counters, device checks and fraud monitoring are all needed, and why PINs like 1234 are discouraged.

## Where to keep the counter

Counters must be kept **once**, at the place that checks the PIN. If every channel has its own counter, a criminal can try 3 PINs at an ATM, 3 online, and 3 more at a shop. The total is then 9 or more, not 3.

## A list of things that must hold

| Control | What goes wrong without it |
|---|---|
| One counter in one place | Many more guesses than the limit |
| Key versions match offsets | Right PINs fail after a key change |
| Offsets updated when a PIN changes | The new PIN fails, or the old one still works |
| No clear PIN in logs, dumps or screens | Every PIN in the log is exposed |
| HSM access controls and logging | A thief with network access uses it as a guessing tool |
| Separate keys for test and live | A test leak exposes live PINs |
| Separation of duties for key handling | One person can steal a key |

## Worked incident (invented)

A bank adds a mobile app that lets customers check their PIN with the app's own counter. At the ATM, the PIN counter blocks after three tries. In the app, a thief with a stolen card number and a script tests a different PIN list, three tries at a time, for each of several reset sessions. After thousands of tries, a few PINs are found.

- Cause: two counters.
- Fix: a single counter in the PIN check service, used by every channel, with alerts on repeated blocks.

## Common mistakes

- **Separate counters per channel.**
- **Allowing the check service open access inside the network.**
- **Logging PINs "for debugging".**

## Check yourself

1. What is the chance of guessing a four-digit PIN in three tries? *Answer: 3 in 10,000, which is 0.03%.*
2. Why must the counter be kept once? *Answer: separate counters allow many more guesses in total.*
3. What must never reach a log? *Answer: a clear PIN.*
`,
  },
  append: [
    { title: "A toy journey, step by step", md: `Walk through the whole journey with the toy numbers. Do the arithmetic yourself, then use the lab to check. **All values are invented.** Never use real PINs, keys or card numbers in an exercise.

## Setup

- PIN chosen by the customer: **7305**.
- Natural PIN for this card: **4821**.
- Stored offset: **3584** (from the last lesson).
- PIN block before encryption: \`041277DEF6789ABC\`.

## Step 1: the keypad

The customer types 7305. The pad builds the PIN field \`047305FFFFFFFFFF\`, XORs the card field and encrypts under Key A.

## Step 2: the terminal and acquirer

The block travels as ciphertext. The terminal cannot read it. The acquirer's HSM decrypts under Key A and encrypts under Key B.

## Step 3: the network

The network's HSM translates from Key B to Key C.

## Step 4: the issuer

The issuer's module decrypts under Key C, undoes the XOR with the card field and recovers 7305.

## Step 5: the check

The module computes natural PIN 4821, adds the offset 3584 digit-wise mod 10, and gets 7305. Equal: **approved**.

## Variants to try

| Variant | What happens |
|---|---|
| The customer enters 7306 | The module computes 7305 and compares: wrong. The counter goes to 1 |
| The wrong key version is used at the issuer | Decryption yields garbage and every PIN fails |
| The format at the issuer is different | The extracted PIN is wrong or invalid, every PIN fails |
| Three wrong tries | The card is blocked for PIN use |
| The customer changes PIN to 2468 | The new offset is 2468 minus 4821 digit-wise: 2-4=-2 gives 8, 4-8=-4 gives 6, 6-2=4, 8-1=7, so **8647** |

Check the last one: 4+8=12 gives 2, 8+6=14 gives 4, 2+4=6, 1+7=8. That is 2468. ✔

## The lab

1. Send a PIN through the toy journey.
2. Get an approval.
3. Block the PIN.
4. Pass the PIN journey quiz.

## Check yourself

1. In the variants, what causes every PIN to fail? *Answer: a wrong key version or a wrong block format.*
2. What is the offset for a new PIN of 2468 with natural PIN 4821? *Answer: 8647.*
` },
    { title: "Incidents and good practice", md: `Close with the things that go wrong in practice and the habits that prevent them.

## Four incidents (invented)

| Incident | What happened | Lesson |
|---|---|---|
| The log | A debug option left on wrote decrypted PIN blocks to a log | Never log PIN data. Audit the logs regularly |
| The shared key | One key was used for all links between a bank and a network | One leaked key exposed all traffic. Use a key per link |
| The test key in live | A test key was loaded in production | Separate ceremonies and clear labelling |
| The skimmer | A hidden camera and a fake keypad copied PINs at a petrol pump | Inspect devices, use tamper-resistant pads, educate customers |

## Good practice for banks and processors

- Use HSMs for all steps that touch a PIN.
- Keep one try counter at the place of checking.
- Separate keys per link and per environment.
- Rotate keys on a schedule, and immediately after a suspected leak.
- Use dual control and split knowledge for keys, so no one person holds a full key.
- Log access to modules, never PIN data.
- Monitor for patterns: many wrong PINs, many blocked cards.

## Good practice for merchants and terminal owners

- Use approved PIN pads only.
- Check devices for signs of tampering.
- Keep PIN pads in view and in good repair.
- Never ask customers for their PIN, and never record it.

## Good practice for customers (to tell them)

- Cover the pad when you type.
- Never share your PIN, even with the bank. Banks do not ask for it.
- Do not use obvious PINs such as 1234 or your birth year.
- Report a lost card at once.

## A review checklist

1. Where is a PIN clear? Only inside secure hardware?
2. Is each hop under its own key?
3. Is the format agreed at both ends?
4. Is there one counter, in one place?
5. What do we store to check a PIN, and where are the keys?
6. Can anyone read a PIN in logs, dumps or screens?
7. Are test and live separated?
8. Who can use the HSM and who watches them?

## Check yourself

1. Name two good habits for terminal owners. *Answer: use approved PIN pads and inspect for tampering.*
2. Why use a key per link? *Answer: so one leaked key does not expose other links.*
` },
  ],
  quiz: [
    ["The natural PIN is 4821 and the customer chooses 7305. What is the offset (digit by digit, mod 10)?", ["3584", "3484", "3594", "2716"], 0, "7-4=3, 3-8=5 mod 10, 0-2=8 mod 10, 5-1=4."],
    ["Why is the same PIN encrypted differently on different cards?", ["The pad is random", "Part of the card number is mixed in before encryption", "The bank changes PINs", "It is not"], 1, "Mixing binds the block to one card."],
    ["A bank has separate try counters in its ATM and app channels. What is the risk?", ["None", "Many more guesses in total than the intended limit", "Faster approvals", "Fewer blocks"], 1, "Each channel allows its own tries, so the total multiplies."],
    ["A switch translates a PIN block. Where?", ["In the terminal", "In ordinary application code", "In a hardware security module", "In a log"], 2, "The clear block must exist only inside protected hardware."],
    ["After a key version change at the issuer, every correct PIN fails. What is the likely cause?", ["The customers forgot", "Key versions no longer match the stored data or traffic", "The card expired", "The counter is high"], 1, "The module decrypts or derives with the wrong key, so results are wrong."],
  ],
};
