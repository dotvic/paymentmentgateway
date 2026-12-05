"use strict";
// Payment cryptography, deepened. Own wording. All keys are public teaching keys, all values invented. Never use real keys.
module.exports = {
  id: "payment-cryptography",
  minutes: 130,
  summary: "How card verification values, PIN verification, PIN blocks, chip cryptograms, key hierarchies and offline authentication work, using public teaching keys in a safe lab, with worked examples, key management lessons and an incident lesson.",
  replace: {
    0: `Every card payment relies on three promises. **Confidentiality** means nobody can read a PIN in transit. **Integrity** means nobody can change an amount unnoticed. **Authenticity** means the card, the issuer or the terminal really is who it claims.

Two families of tools deliver them. **Symmetric** cryptography uses one shared secret key; in cards that is mostly triple DES, used between the card or terminal and the issuer's host. **Asymmetric** cryptography uses a public and a private key; in cards it is used offline between the chip and the terminal. A **message authentication code** or **cryptogram** is a short code computed over data with a secret key. A **security module** holds the keys and performs the commands so a key never appears in clear outside it.

In this course every key is a public teaching key, the message layouts are simplified, and you use test cards only.

## Which promise needs which tool

| Need | Tool | Example in payments |
|---|---|---|
| Keep a value secret | Encryption | The PIN block between pad and bank |
| Detect changes | Message authentication code | A MAC on a terminal message |
| Prove the sender holds a key | MAC or signature | The chip's cryptogram |
| Prove the issuer vouched for data | Digital signature | Offline card data authentication |
| Keep keys safe | Hardware security module | The issuer's PIN and cryptogram checks |

Older systems use triple DES, a block cipher that is being replaced by AES in newer designs. The ideas in this course carry over to both. Standards and scheme rules say which is used where, and they keep changing.

## A small MAC example (a toy key, invented data)

A MAC takes a key and a message and returns a short tag. Here is a real, standard method (AES-CMAC) with a **public teaching key** \`000102030405060708090A0B0C0D0E0F\`, truncated to 8 bytes. This is not the exact scheme cards use, but it shows the behaviour.

| Message | MAC (first 8 bytes) |
|---|---|
| \`amount=1250;cur=978;ctr=0042\` | 738C91362C73C9FE |
| \`amount=4250;cur=978;ctr=0042\` | 409D2CC7F74B67D5 |
| \`amount=1250;cur=978;ctr=0043\` | 190A04C9FA09B9DD |

Change one digit of the amount, or of the counter, and the MAC is completely different. A receiver who holds the key recomputes the MAC and compares. A mismatch means the message was changed or the sender did not hold the key. A thief who changes 1250 to 4250 cannot produce a matching MAC without the key.

## Where a key must never be

- In source code or a configuration file.
- In a log, an email or a chat message.
- On a developer's laptop in clear.
- In a place reachable from the open internet.

A key lives in a hardware security module, or is split into components in a key ceremony.

## Common mistakes

- **Confusing encryption with integrity.** Encryption hides. A MAC detects change. Often you need both.
- **Using real keys in training or tests.**
- **Believing "it is encrypted" means "it is safe".** Key handling decides.

## Check yourself

1. Which promise does a MAC mainly give? *Answer: integrity and that the sender holds the key.*
2. What happens to a MAC if one digit of the amount changes? *Answer: it is completely different, so the receiver rejects it.*
3. Where do keys live? *Answer: inside hardware security modules, or split into components in a ceremony.*
`,
    1: `The three digits on a card are a **card verification value**: the card number, expiry and a service code are padded, split into two blocks, encrypted in a chain with the issuer's secret key and then reduced to three decimal digits. Nobody without the key can compute it.

There are three flavours. **CVV1** is on the stripe and uses the real service code. **CVV2** is printed on the card and uses 000. **iCVV** is on the chip's copy of the stripe and uses 999. Each flavour is useless in the others' place, which defeats a thief who steals one kind and tries to forge another.

Open the Cryptography lab and run *Generate card verification value*, then *Verify* it with the right and then a wrong key.

## The steps (a simplified outline)

1. Build a 32-hex-digit input from the card number, expiry and service code, padded with zeros.
2. Split it into two 16-digit halves, A and B.
3. Encrypt A with the first key. XOR the result with B. Encrypt that with the full key pair. The output is a 16-hex-digit string.
4. **Decimalise:** scan the output left to right and take the first three characters that are digits 0 to 9, in order. If there are fewer than three, go through again and turn letters A to F into digits 0 to 5.

### Worked decimalisation (invented output)

Suppose the output string is \`A3F7 19C2 0B84 D5E6\`.

| Step | Result |
|---|---|
| Scan for digits in order | A (skip), 3, F (skip), 7, 1, 9, ... |
| First three digits | 3, 7, 1 |
| CVV | **371** |

If the output were \`ABCD EF12 CDEF ABCD\`, only two digits (1 and 2) appear. The method would then take 1 and 2, then convert the first letter A to 0. CVV = 120.

## Why the three flavours differ

| Flavour | Where it lives | Service code in the calculation |
|---|---|---|
| CVV1 | Magnetic stripe | The real one, such as 201 |
| CVV2 | Printed on the card, typed online | 000 |
| iCVV | Chip's stored copy of stripe data | 999 |

A thief who skimmed a stripe and wants to make an online payment needs the printed value. The CVV1 from the stripe was computed with a different service code, so it does not match. A thief who copies a chip's data onto a stripe card carries an iCVV that the issuer rejects at stripe level, which exposes the counterfeit.

## Why a printed CVV helps online

A thief with only a card number still lacks the CVV2. A merchant must not **store** it after authorisation. If a merchant's database leaks, the CVV2 is not in it, so the numbers alone are less useful.

## Testing in the lab

1. Generate a value with the teaching key.
2. Verify it with the right key: pass.
3. Verify with a wrong key: fail.
4. Change the service code: the value changes.

## Common mistakes

- **Storing the CVV2 after authorisation.**
- **Thinking the CVV is random.** It is a function of the card data and the key.
- **Using the same key for different jobs.**

## Check yourself

1. Which service code does CVV2 use? *Answer: 000.*
2. In the worked decimalisation, what is the CVV? *Answer: 371.*
3. Why must merchants not store CVV2? *Answer: so a database leak does not give criminals the value they need for online payments.*
`,
    2: `A PIN is never stored. At set-up the issuer computes a four-digit **PIN verification value** from part of the card number, a key index and the first four digits of the PIN, and stores only that.

On a cash machine the PIN pad builds a **PIN block**: the PIN field is combined with part of the card number and encrypted under a shared **PIN key**. Because the card number is mixed in, a stolen block does not work for another card. Networks rarely share keys, so a **translate** command re-encrypts the block from one key to another inside the module. To **verify**, the module opens the block, recomputes the verification value and compares it. To **change** a PIN the old one is verified first.

There is a second common method, the **offset method**: derive a **natural PIN** from the card number and a key through a decimalisation table, and store only the digit-by-digit difference between it and the customer's PIN. Use *Generate a PIN offset* and *Verify a PIN using the offset method* to compare it with the verification value.

Try building a block under one key and opening it under the other: you get nonsense, which is what a key mismatch looks like in real life.

## Two ways to check a PIN, side by side

| | Verification value | Offset |
|---|---|---|
| What is stored | A short value derived from card data, key and PIN | The difference between natural PIN and chosen PIN |
| Check | Recompute the value from the received PIN and compare | Recompute the natural PIN, add the offset, compare to the received PIN |
| Changing the PIN | A new value is computed and stored | A new offset is computed and stored |
| A stolen database gives | Values that cannot be reversed without the key | Offsets that mean nothing without the key and the module |

Both rely on a key inside a security module and on try counters.

## Worked example: the offset (invented digits)

| | D1 | D2 | D3 | D4 |
|---|---|---|---|---|
| Natural PIN | 4 | 8 | 2 | 1 |
| Chosen PIN | 7 | 3 | 0 | 5 |
| Offset (mod 10, no carries) | 3 | 5 | 8 | 4 |

Stored offset 3584. To verify a received PIN: compute the natural PIN 4821, add 3584 digit by digit mod 10, get 7305, compare.

The PIN security journey course walks the offset and the block in full.

## Translating a block

A translate command takes: the block, the incoming key, the outgoing key. It decrypts, then immediately encrypts, **inside the module**. The caller gets only the new ciphertext.

Why translate at all? The bank and the network do not share keys. Each link has its own, so one key leak exposes one link, not all.

## Key mismatch in practice

If the module is told to open a block with the wrong key, it still produces a result: a random-looking value. The PIN check then fails. This looks like "every PIN is wrong" and is often a sign of a key problem, not a customer problem.

| Symptom | Likely cause |
|---|---|
| Every PIN fails at once after a change | Key version or key exchange problem |
| Some PINs fail | Customers mistyped, counters, or a card-specific problem |
| One acquirer's PINs all fail | Their key to the network is out of step |

## Common mistakes

- **Treating "wrong PIN" at scale as a customer issue.**
- **Mixing up the key used for blocks and the key used for verification values.**
- **Allowing unlimited checks.**

## Check yourself

1. What does a translate command do? *Answer: it re-encrypts the block from one key to another inside the module.*
2. What is stored in the offset method? *Answer: the digit-by-digit difference between the natural PIN and the chosen PIN.*
3. What does it usually mean when every PIN fails after a change? *Answer: a key problem.*
`,
    3: `Each card has its own key, derived from the issuer's master key, the card number and the card sequence number. For every transaction the chip derives a **session key** from that card key and its **transaction counter**, so a captured key is useful for one card at most and one transaction at most.

The chip computes an **ARQC**, a message authentication code over the transaction data and card data, with the session key. The issuer rebuilds the same key, recomputes the code and compares; a match proves a genuine card and unchanged data. If the issuer approves it returns an **ARPC** made from the ARQC and a response code, so the card can check the answer. Together this is **online mutual authentication**.

In the lab, change one digit of the amount in *Verify the request cryptogram* and watch it fail.

![From master key to cryptogram](/diagrams/key-hierarchy.svg "The issuer master key gives a card key, the card key and transaction counter give a session key, and the chip computes the ARQC. The issuer rebuilds the key, compares, and returns an ARPC.")

## Why a hierarchy

If every card shared one key, one stolen card would expose all. With a hierarchy:

| Level | Key | If stolen |
|---|---|---|
| 1 | Issuer master key | Everything, so it never leaves the HSM |
| 2 | Card key (derived from the master) | One card |
| 3 | Session key (derived from the card key and counter) | One transaction |

The issuer does not store a key per card. It **recomputes** the card key from the master and the card's number and sequence number when needed.

## Worked flow (invented data)

1. The card has counter 0042. The terminal sends amount 45.00, currency EUR, date and a random number.
2. The chip derives the session key for counter 0042 and computes the ARQC.
3. The issuer receives the transaction data and ARQC. It derives the card key from its master key, then the session key for counter 0042, and recomputes.
4. Match: the card is genuine and the data is unchanged.
5. If approved, the issuer computes an ARPC from the ARQC and the response code, and sends it back.
6. The chip checks the ARPC. A match shows the answer came from the real issuer.

### What each attack faces

| Attack | Result |
|---|---|
| Change the amount | The recomputed ARQC differs. Declined |
| Replay an old ARQC | The counter is not higher than the last. Declined |
| Forge an ARQC without the card | The attacker lacks the session key |
| Forge an approval to the card | The attacker lacks the key to make a valid ARPC |

## Using the toy example

The AES-CMAC example from lesson 1 shows the same behaviour: a changed amount or counter gives a different MAC. Real EMV derivation and MAC algorithms are defined in specifications. Use the lab for exercises.

## Common mistakes

- **Thinking the card sends its key.** It never does.
- **Forgetting the counter.** It is part of the session key.
- **Ignoring ARPC.** Without it, a card cannot check the issuer's answer.

## Check yourself

1. How many levels are in the hierarchy above? *Answer: three.*
2. What does the issuer recompute? *Answer: the card key and session key, and then the ARQC.*
3. What does the ARPC give the card? *Answer: proof that the answer came from the real issuer.*
`,
    4: `When a terminal cannot reach the issuer it uses public key signatures. A key the terminal already trusts certifies the issuer's key, which certifies the card's data or key.

**Static** data authentication proves the issuer signed the card data, but a copy of the data and signature passes too. **Dynamic** authentication has the card sign a fresh challenge with a private key kept inside the chip; a copy cannot do that and a replay fails. It does not protect the amount. **Combined** authentication signs the cryptogram and transaction data as well, so a man in the middle who changes the amount is caught.

Run the offline panel with each method and attack. The interesting cell is static authentication against a clone: it passes.

## The chain of trust

1. The **scheme's root key** is stored in every terminal. The scheme's public key is trusted.
2. The scheme signs the **issuer's public key** in a certificate.
3. The issuer signs the **card's data** (static) or the card's own public key (dynamic).
4. The terminal checks each link in turn, from the root down.

If any link fails, the offline authentication fails.

## The three methods compared

| | SDA (static) | DDA (dynamic) | CDA (combined) |
|---|---|---|---|
| What the card proves | The issuer signed this data | It holds a private key, via a fresh signature | The same, and signs the cryptogram and the transaction data |
| Private key in the chip? | No | Yes | Yes |
| Clone with copied data passes? | **Yes** | No | No |
| Replay of an old response passes? | Yes | No | No |
| Man in the middle changes the amount? | Not covered | Not covered | Caught |
| Cost of the chip | Lowest | Higher | Higher |

## Worked attack table (invented lab results)

| Attack | SDA | DDA | CDA |
|---|---|---|---|
| Honest card | Pass | Pass | Pass |
| Clone made from copied static data | **Pass** | Fail | Fail |
| Replay of a recorded response | Pass | Fail | Fail |
| Amount changed in transit | Pass | Pass | **Fail** |

Read down the columns: SDA passes three of the four, which is why it has been phased out. DDA fixes cloning and replay. CDA fixes the last case.

## What offline authentication does not do

It proves the **card data**, not the **person**. The PIN or other cardholder verification does that. It also does not make the issuer approve: offline approval still follows the action codes and limits.

## Common mistakes

- **Believing a "chip" always means strong authentication.** Older SDA chips can be cloned.
- **Skipping the chain.** An unverified issuer certificate proves nothing.
- **Mixing up offline data authentication and the online cryptogram.** They answer different questions.

## Check yourself

1. Which method passes a clone made from copied data? *Answer: static (SDA).*
2. Which method catches an amount changed in transit? *Answer: combined (CDA).*
3. What does offline authentication not prove? *Answer: who the cardholder is.*
`,
  },
  append: [
    { title: "Managing keys", md: `Cryptography is only as strong as the way keys are handled. Most real failures are key-handling failures, not broken algorithms.

## The life of a key

| Stage | What happens | Control |
|---|---|---|
| Generate | A random key is created inside an HSM | Never outside secure hardware |
| Distribute | The key reaches the systems that need it | Key ceremony with split components, or encrypted under a higher key |
| Store | The key sits in an HSM or encrypted under another key | No clear copies |
| Use | The key performs commands | Access control, logs, limits |
| Rotate | A new key replaces the old | A plan, with overlap |
| Retire | The key stops being used | Archive or destroy as the rules say |
| Destroy | The key is erased | Witnessed, logged |

## Key types and purposes

Every key has **one purpose**: a PIN key must not be used as a MAC key, a card-data key must not protect messages. Using one key for two jobs lets an attacker use one function to attack the other.

## Split knowledge and dual control

- **Split knowledge:** no one person knows the whole key. Two or more custodians each hold a component.
- **Dual control:** a sensitive step needs two people present.

### Worked example (invented)

A bank loads a new PIN key:

1. Custodian A and Custodian B each hold a printed component sealed in a tamper-evident bag.
2. They go into the key room together and enter their components into the HSM in turn.
3. The HSM shows a check value after each. Both match the paper.
4. The HSM combines the components into the key. The sheets are destroyed under witness.
5. The log records names, date, witnesses and check values.

No single person ever knew the key, and the result is verifiable.

## Rotation

Keys are changed on a schedule and when a leak is suspected. A rotation plan must handle:

- **Overlap:** old and new keys valid together while systems switch.
- **Stored data:** things encrypted under the old key may need re-encrypting.
- **Counterparties:** a key shared with a network or partner needs both sides to move together.
- **Testing:** try the new key with real traffic before retiring the old.

## Check values

A check value is a short code computed from a key (for example by encrypting zeros). It lets two parties confirm they hold the same key without showing it. It does not reveal the key.

## Common mistakes

- **One key for many purposes.**
- **No rotation plan until a leak.**
- **Keeping a clear backup "for safety".**

## Check yourself

1. Why does each key have one purpose? *Answer: so a weakness in one function cannot be used to attack another.*
2. What is split knowledge? *Answer: no one person knows the whole key.*
` },
    { title: "Incidents and a review checklist", md: `Finish the course by looking at how cryptography fails in practice and what to check.

## Four incidents (invented)

| Incident | What happened | Lesson |
|---|---|---|
| The shared test key | The same key protected test and live PIN traffic. A test environment leak exposed live PIN blocks | Separate keys for each environment |
| The clear key file | A developer kept a working key in a configuration file in a code repository | Keys in HSMs, scanning for secrets in code |
| The silent downgrade | A terminal fell back to a weaker method when the strong one failed, and criminals forced the failure | Fail closed: do not accept weaker methods silently |
| The unchecked certificate | A system accepted an issuer certificate without checking the chain | Verify every link |

## Reading an incident

1. What was exposed: a key, a block, a log?
2. What could an attacker do with it: read, forge, replay?
3. What limited the damage: hierarchy, counters, derived keys?
4. What would have prevented it?

## A review checklist

1. **Purpose.** Does each key have exactly one job?
2. **Storage.** Are keys only in HSMs or split components?
3. **Environments.** Are test and live keys separate?
4. **Algorithms.** Are the ones in use approved and not scheduled for retirement?
5. **Hierarchy.** Do card and session keys limit the damage of a leak?
6. **Counters and replay.** Are counters checked, and old values refused?
7. **Failures.** Does the system fail closed?
8. **Logs.** Do logs hold no keys, PINs or clear blocks?
9. **Rotation.** Is there a tested plan?
10. **People.** Are dual control and split knowledge used for key work?

## Using the lab

1. Generate and verify a card verification value.
2. Fail a PIN check by using the wrong key.
3. Verify a correct PIN.
4. Set and check a PIN with the offset method.
5. Translate a PIN block to another key.
6. Verify a request cryptogram and see the response cryptogram.
7. See a cloned card pass static authentication.
8. Pass the operations quiz.

## Check yourself

1. What does "fail closed" mean? *Answer: if the strong check cannot be done, refuse rather than accept a weaker one.*
2. Which incident came from reusing a key across environments? *Answer: the shared test key.*
` },
  ],
  quiz: [
    ["A MAC is computed over 'amount=1250'. An attacker changes it to 'amount=4250' without the key. What happens?", ["The MAC still matches", "The receiver's recomputed MAC differs, so the message is rejected", "The MAC is deleted", "The key is revealed"], 1, "Without the key the attacker cannot produce a matching MAC."],
    ["An output string A3F7 19C2 0B84 D5E6 is decimalised by taking the first three digits in order. What is the value?", ["371", "A3F", "317", "193"], 0, "Scanning left to right the digits are 3, 7, 1."],
    ["Which offline method passes a clone made from copied static data?", ["SDA", "DDA", "CDA", "None"], 0, "Static authentication has no private key in the chip, so a copy passes."],
    ["Every PIN suddenly fails at one acquirer after a key change. The likely cause is:", ["Customers forgot their PINs", "A key mismatch between the acquirer and the network", "The cards expired", "The counters are full"], 1, "Mass failures point to a key problem."],
    ["The issuer's master key is stolen. Which design limits the damage if a card key is stolen instead?", ["A single key for all cards", "A hierarchy that derives a different key per card and per transaction", "Using the PIN as the key", "No keys"], 1, "Derived keys mean a stolen card key exposes one card, and a session key one transaction."],
  ],
};
