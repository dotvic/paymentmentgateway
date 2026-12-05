"use strict";
// Messaging formats, deepened. Own wording. All messages are invented teaching examples in a simplified profile.
module.exports = {
  id: "messaging-formats",
  minutes: 100,
  summary: "Read and build card messages made of a type code, a bitmap and numbered fields, compare them with XML-style documents, learn to find the fault in a broken message, and map between formats safely, with fully worked messages and a conversion lesson.",
  replace: {
    0: `Two systems that exchange money instructions must agree, to the character, on what each byte means. A **message format** is that agreement. Card systems have used a compact style for decades: a **message type code** that says what the message is, a **bitmap** that says which numbered fields are present, then the fields one after another with no separators.

Its virtue is size, which mattered on slow lines. Its cost is that a single wrong length shifts everything after it, so errors can look far from their cause.

## The three parts

| Part | What it is | Size |
|---|---|---|
| Type code | Says what the message is | 4 digits |
| Bitmap | Says which numbered fields follow | 16 hex characters for 64 fields |
| Fields | The data, in order of field number | As defined for each field |

## A first look (invented)

\`02007020000000808000164111111111111111000000000000001250000417TERM0001978\`

You will take this apart in the next lesson. Notice there are **no separators**: no commas, no new lines. The only way to know where one field ends is to know the rule for it.

## Why such a format?

- **Small.** Every character counts on a slow line.
- **Fast to read.** A program jumps from field to field.
- **Fixed by agreement.** Both sides hold the same field table.

## Why it is hard

- **No labels.** A reader sees digits, not names.
- **One error shifts everything.** If a length is wrong, every later field is misread.
- **Versions differ.** Hosts use their own variants.

## Common mistakes

- **Reading the message as text with separators.**
- **Assuming all hosts use the same fields in the same way.**
- **Ignoring the character set** (ASCII, EBCDIC) of the line.

## Check yourself

1. What are the three parts of a message? *Answer: the type code, the bitmap and the fields.*
2. Why does a wrong length cause so much trouble? *Answer: everything after it is read from the wrong place.*
`,
    1: `The type code is four digits. In the teaching profile used here, 0100 asks an issuer for approval, 0110 answers it, 0200 and 0210 are the financial pair, and 0400 and 0410 reverse an earlier request and acknowledge it.

The bitmap is 64 bits written as 16 hexadecimal characters. Bit 1 is the leftmost. A set bit means the matching field follows. Fixed fields have a set length; variable fields start with a length prefix. Build a message in the Messaging explorer, then read it back and match each field to its bit.

![Reading a message: type, bitmap, fields](/diagrams/bitmap-reading.svg "A four digit type, then a bitmap in hex. The bitmap C000000000000000 has bits 1 and 2 set, so two fields follow.")

## The field table used in these examples (a simplified profile)

| Field | Content | Format |
|---|---|---|
| 2 | Card number | Variable, two-digit length prefix |
| 3 | Processing code | 6 digits |
| 4 | Amount, minor units | 12 digits |
| 11 | Trace number | 6 digits |
| 39 | Response code | 2 characters |
| 41 | Terminal ID | 8 characters |
| 49 | Currency | 3 digits |

The lab uses its own table. The method is the same.

## Taking the message apart (invented)

\`0200 7020000000808000 16 4111111111111111 000000 000000001250 000417 TERM0001 978\`

(The spaces are added here for reading. The real message has none.)

**Step 1: type.** 0200 is a financial request.

**Step 2: bitmap.** \`7020000000808000\`. Write it in binary, byte by byte:

| Byte | Hex | Binary | Bits set (field numbers) |
|---|---|---|---|
| 1 | 70 | 0111 0000 | 2, 3, 4 |
| 2 | 20 | 0010 0000 | 11 |
| 3 to 4 | 00 00 | | none |
| 5 | 00 | | none |
| 6 | 80 | 1000 0000 | 41 |
| 7 | 80 | 1000 0000 | 49 |
| 8 | 00 | | none |

Fields present: 2, 3, 4, 11, 41, 49.

**Step 3: fields, in order.**

| Field | Characters read | Value |
|---|---|---|
| 2 | Length 16, then 16 digits | 4111111111111111 |
| 3 | 6 | 000000 (a purchase) |
| 4 | 12 | 000000001250 (12.50) |
| 11 | 6 | 000417 |
| 41 | 8 | TERM0001 |
| 49 | 3 | 978 (euro) |

All characters are used and none are left over: the message is consistent.

## The response (invented)

\`0210 3020000002808000 000000 000000001250 000417 00 TERM0001 978\`

The bitmap \`3020000002808000\` has fields 3, 4, 11, 39, 41 and 49. Field 39 is the response code 00 (approved). The trace number 000417 matches the request.

## Common mistakes

- **Counting bits from the right.** Bit 1 is the leftmost.
- **Forgetting that field 1 is special** in some profiles, where it flags a second bitmap.
- **Misreading a length prefix as part of the value.**

## Check yourself

1. Which fields does the bitmap 7020000000808000 announce? *Answer: 2, 3, 4, 11, 41 and 49.*
2. What does the response code 00 mean here? *Answer: approved.*
3. How is 12.50 written in field 4? *Answer: 000000001250.*
`,
    2: `Fields are numeric, alphanumeric or free text, and each has a length rule. Typical faults are a wrong length prefix, a letter in a numeric field, a field present but its bit missing (or the reverse), a required field absent and a message cut short by a network problem.

Because errors shift everything after them, start at the first anomaly and work forward. The Find the fault panel gives you eight broken messages to practise on.

## Fault types and how they look (invented)

Base message, which is valid:

\`02007020000000808000164111111111111111000000000000001250000417TERM0001978\`

| Fault | The message | What goes wrong |
|---|---|---|
| Wrong length prefix | prefix 17 instead of 16 | The reader takes one extra digit for field 2, then everything after it is shifted by one |
| Letter in a numeric field | field 4 is 00000000125O | The last character is the letter O, not zero. A numeric check fails |
| Bit set, field missing | Bitmap announces field 11 but the field is absent | The reader takes TERM00 as the trace number and misreads the rest |
| Field present, bit missing | Field 39 included, but the bitmap does not announce it | The reader treats the two characters as the start of field 41 |
| Required field absent | No field 4 | The host cannot process: format error |
| Message cut short | The last 5 characters are missing | The reader runs out of data before field 49 is complete |

## A method for finding the fault

1. Read the type and check it is known.
2. Convert the bitmap to a list of fields. Compare with the required fields for this type.
3. Walk through the fields in order. After each, note the position.
4. Stop at the **first** thing that does not fit: a non-digit, a length that runs past the end, a value that looks wrong.
5. Remember that later oddities may only be consequences.
6. At the end, check that all characters are used.

### Worked example

\`02007020000000808000174111111111111111000000000000001250000417TERM0001978\`

- Type 0200 is fine. The bitmap announces fields 2, 3, 4, 11, 41 and 49.
- Field 2: the prefix says 17, so 17 characters are read: 41111111111111110. The last one is really the first character of field 3.
- Field 3 (6 characters): 000000. It looks fine by luck.
- Field 4 (12 characters): 000000012500, which reads as 125.00. The amount is wrong because everything has moved one place.
- Field 11: 00417T. A letter in a numeric field. This is the first thing that is obviously wrong.
- Field 41: ERM00019. Field 49 has only 2 characters left, 78, so it is short.

**Where to start:** the letter in field 11 is the first visible symptom, but it is only a consequence. Work back to the last field that looked reasonable. Field 2 is 17 digits, which is not a valid length for this card, and the shift began there. The root cause is the prefix 17 instead of 16.

## Using the panel

Start every one of the eight broken messages by finding the first anomaly. Do not fix later fields before the first.

## Common mistakes

- **Fixing the last error first.**
- **Trusting the visible symptom.** The reported problem (wrong amount) is far from the cause (a prefix).
- **Not checking that all characters are used.**

## Check yourself

1. What is the first step in finding a fault? *Answer: read the type and the bitmap, and compare with the required fields.*
2. In the worked example, what is the root cause? *Answer: the length prefix 17 instead of 16.*
`,
    3: `A response repeats the trace number of the request so the sender can match them, and carries a response code. When an answer is lost the sender sends a **reversal** for the original, since it does not know what the issuer did. Reversals should be safe to repeat.

Amounts travel in minor units without a decimal point, so 1250 means 12.50 when the currency has two decimals. Currencies with other exponents need care; always carry the currency.

## Matching a response

The sender keeps a table of open requests keyed by trace number and terminal.

| Trace | Sent | State |
|---|---|---|
| 000417 | 10:00:00 | Waiting |
| 000418 | 10:00:20 | Waiting |

A response arrives with trace 000417. The sender matches it, marks it done and acts on the code. A response with an unknown trace is logged and ignored. A response that arrives after the sender has given up is still processed carefully: if the code is an approval, the sale may need a reversal.

## Reversal in the teaching profile

When no answer arrives within the time limit:

1. Build a 0400 with the original's type-relevant fields: card, amount, trace number, terminal.
2. Send it. If no answer, send again.
3. A 0410 answer, with a code such as 00, says it is done.

A reversal repeated many times must have the same effect as one: after the first, the issuer has nothing more to reverse.

## Amounts and currencies

| Currency | Decimals | Minor-unit amount for "12.50 units" |
|---|---|---|
| Euro | 2 | 1250 |
| Japanese yen | 0 | 13 (whole units only) |
| A currency with 3 decimals | 3 | 12500 |

If a system assumes two decimals for every currency, a payment of 1,250 yen would be shown as 12.50. Always carry the currency, and look up its exponent.

### Worked example (invented)

The field-4 value 000000001250 with field 49 = 978 (euro, two decimals) is 12.50 EUR. With field 49 = 392 (yen, no decimals) the same field is 1,250 yen. The digits are identical. The currency decides the meaning.

## Common mistakes

- **Matching responses by amount.** Use the trace number.
- **Forgetting the exponent.**
- **Treating a reversal as a refund.**

## Check yourself

1. How does a sender match a response to its request? *Answer: by the trace number.*
2. What does 000000001250 mean with a currency of yen? *Answer: 1,250 yen, because yen has no minor unit.*
3. Why must reversals be safe to repeat? *Answer: the sender may need to send them several times.*
`,
    4: `Newer standards describe payments as structured documents with named, nested elements. They are longer but self-describing, can carry far more data (parties, references, remittance details) and are easier to validate against a schema. They are common in bank-to-bank and account-to-account payments.

The Show as XML button turns a valid teaching message into a simplified readable document so you can compare the two styles. Real documents have their own element names and many more fields.

## The same payment in both styles (invented, simplified)

Compact message fields:

| Field | Value |
|---|---|
| 3 | 000000 |
| 4 | 000000001250 |
| 11 | 000417 |
| 41 | TERM0001 |
| 49 | 978 |

A simplified XML-style version:

\`\`\`
<Payment>
  <Type>Purchase</Type>
  <Amount currency="EUR">12.50</Amount>
  <TraceNumber>000417</TraceNumber>
  <Terminal>TERM0001</Terminal>
</Payment>
\`\`\`

Differences to notice:

| | Compact | XML-style |
|---|---|---|
| Size | About 70 characters | Over 200 characters |
| Labels | None. Needs the field table | Names in the document |
| Amount | Minor units, currency separate | A decimal value with the currency attached |
| Validation | Check lengths and types by hand | Check against a schema automatically |
| Extra data | Hard to add | Add elements as the schema allows |

## When each is used

- **Compact:** card authorisation and terminal traffic, where speed and size matter and formats are settled.
- **XML-style:** bank-to-bank and account-to-account payments, where messages carry many parties and details, and clarity and validation matter.

## Reading XML-style messages

- Elements are nested. A payment may contain parties, each with a name and an account.
- Attributes (such as the currency) qualify a value.
- A **schema** lists which elements are allowed, which are required and what each type is.

## A trap

A longer, labelled message does not guarantee fewer mistakes. A wrong value in a clear label is still wrong. Validation helps by catching the wrong **shape**, not the wrong **content**.

## Common mistakes

- **Assuming XML means no agreement is needed.** Parties still agree on the schema and usage rules.
- **Dropping detail** when converting to a compact format.

## Check yourself

1. Name one advantage of XML-style messages. *Answer: they are self-describing and easy to validate against a schema.*
2. Why are compact messages still used for cards? *Answer: they are small and fast, and the formats are well settled.*
`,
    5: `Moving between formats is where meaning gets lost: truncated names, a currency exponent assumed rather than stated, a code mapped to two reasons. Good practice is to log both the raw message and its parsed form, mask card numbers in logs, keep a mapping table under version control and test every mapped field with sample messages.

When a counterpart reports a fault, ask for the raw message, parse it yourself and find the first anomaly before reading further.

## A mapping table

| Source | Target | Rule | Risk |
|---|---|---|---|
| Field 4 (12 digits) | Amount (decimal) | Divide by 10 to the power of the exponent | Wrong exponent |
| Field 49 (3 digits) | Currency code (3 letters) | Look up | Unknown code |
| Field 41 (8 chars) | Terminal | Copy, trim spaces | Truncation |
| Field 39 | Status | Map 00 to approved, others by table | Two codes to one reason |
| Free-text name (40 chars) | Name (35 chars) | Truncate | Lost characters |

Every row is a place where information can be lost or changed.

## Worked conversion errors (invented)

| Problem | What happens |
|---|---|
| Exponent assumed to be 2 for all currencies | A yen payment of 1,250 shows as 12.50 |
| A name of 40 characters mapped into a 35-character field | The last five characters vanish, and a screening system sees a different name |
| Codes 05 and 14 both mapped to "declined" | Support cannot tell "do not honour" from "invalid card" |
| A date in one time zone read in another | A cut-off is missed |

## Good practice

1. **Log the raw message and the parsed result**, with card numbers masked.
2. **Version the mapping** and review changes.
3. **Test each mapped field** with samples, including edge cases: maximum length, special characters, currencies with other exponents.
4. **Reject, do not guess,** when a value cannot be mapped.
5. **Round-trip test:** convert to the target and back. Where the result differs from the original, you lose information.
6. **Keep a record of what is lost,** and tell the counterparty.

## Handling a fault report

1. Ask for the **raw message**, not a screenshot.
2. Parse it yourself: type, bitmap, fields in order.
3. Find the **first anomaly**.
4. Decide whether the sender, the mapping or the receiver is at fault.
5. Reproduce in a test, fix, and add a sample to the test set.

## Using the lab

1. Build a valid message.
2. Build a reversal request.
3. Read a message field by field.
4. Break a message and see the fault.
5. Show a message as XML.
6. Pass the Find the fault panel.

## Common mistakes

- **Mapping many codes to one.**
- **Silent truncation.**
- **Debugging from screenshots.**

## Check yourself

1. What does a round-trip test reveal? *Answer: where information is lost in conversion.*
2. What should you ask for first when a counterpart reports a fault? *Answer: the raw message.*
`,
  },
  append: [
    { title: "Building messages by hand", md: `Practise building two messages and their bitmaps. Use the simplified field table from lesson 2.

## Exercise 1: build the bitmap

A message has fields 3, 4, 11 and 41. Which bitmap?

*Answer: byte 1 covers fields 1 to 8: fields 3 and 4 give 0011 0000 = 30. Byte 2 covers 9 to 16: field 11 is the third bit, 0010 0000 = 20. Byte 6 covers 41 to 48: field 41 is the first bit, 80. Bitmap: 3020000000800000.*

## Exercise 2: build a request

Purchase of 25.00 EUR, trace number 000501, terminal TERM0002, card 4111111111111111 (field 2 included).

*Answer: fields 2, 3, 4, 11, 41, 49. Bitmap 7020000000808000. Field 2 is 16 then the digits. Field 4 is 000000002500. Message: 0200 7020000000808000 16 4111111111111111 000000 000000002500 000501 TERM0002 978 (written without spaces).*

## Exercise 3: build a reversal request

Reverse the request above.

*Answer: type 0400, the same fields and values (same trace number 000501): 0400 7020000000808000 16 4111111111111111 000000 000000002500 000501 TERM0002 978.*

## Exercise 4: read a response

\`0210 3020000002808000 000000 000000002500 000501 51 TERM0002 978\`

Which fields, and what result?

*Answer: bitmap 3020000002808000 has fields 3, 4, 11, 39, 41, 49. Field 39 is 51, meaning insufficient funds (declined). The trace number 000501 matches the request.*

## Exercise 5: find the fault

\`020070200000008080001641111111111111111000000000000002500000501TERM0002978\`

*Answer: the card number has 17 digits (the extra 1 at the end) but the prefix says 16. The reader takes the extra 1 as the first digit of field 3, so the processing code reads 100000, the amount reads 000000000250 (2.50), the trace reads 000050, the terminal reads 1TERM000 and the currency reads 297. First anomaly: the extra digit in the card number.*

(Check by counting: the message after the bitmap should be 2 + 16 + 6 + 12 + 6 + 8 + 3 = 53 characters.)

## Exercise 6: amounts

How is 1,250 yen written in field 4, and what would a system that assumes two decimals show?

*Answer: 000000001250 with currency 392. A system that assumes two decimals shows 12.50.*

## The lab

1. Build a valid message.
2. Build a reversal request.
3. Read a message field by field.
4. Break a message and see the fault.

## Check yourself

1. How many characters should the fields of the request in exercise 2 take? *Answer: 53.*
2. What bit starts field 41's byte? *Answer: the first bit, giving 80.*
` },
    { title: "A conversion project checklist", md: `Use this checklist when you build or review a conversion between a compact card message and a newer structured format.

## Before building

1. **List both formats and versions.** Who owns each specification?
2. **Agree the scope.** Which message types and fields?
3. **Collect real samples.** Normal, edge and failing cases.
4. **Check the character sets.** ASCII, EBCDIC, UTF-8, and the maximum lengths.

## The mapping

5. **Map every source field.** For each: target element, rule, risk.
6. **Mark what is lost.** Fields with no target, fields truncated, codes merged.
7. **Mark what is invented.** Defaults you must supply, and who agreed them.
8. **Pick the exponent source.** Currency table, version controlled.

## Building

9. **Parse strictly.** Reject a message that does not fit rather than guess.
10. **Keep the raw message** with the parsed form, with card numbers masked.
11. **Validate the output** against the target schema.

## Testing

12. **Every field has a test sample.**
13. **Boundary values:** maximum lengths, zero and large amounts, special characters.
14. **Currencies:** zero, two and three decimals.
15. **Round trip:** compare original and result, list all differences.
16. **Failure cases:** a broken message produces a clear error, not a wrong payment.

## Running

17. **Monitor** rejected messages, and alert on spikes.
18. **Version the mapping**, and plan changes with the counterparties.
19. **Support:** a runbook for the first-anomaly method.

## Worked review (invented)

A review of a new converter finds:

| Finding | Severity | Fix |
|---|---|---|
| Exponent fixed at 2 | High | Look up per currency |
| Names truncated at 35 without a log | Medium | Log and flag truncation |
| Unknown response codes mapped to "approved" | Critical | Map unknown to "error", refuse |
| No round-trip tests | Medium | Add them |

The third is the dangerous one: guessing "approved" can ship goods that were never paid for. Always map unknown to the safe side.

## Check yourself

1. How should an unknown response code be mapped? *Answer: to an error or decline, never to approved.*
2. What does a round-trip test show? *Answer: where information is lost.*
` },
  ],
  quiz: [
    ["Which fields does the bitmap 3020000002808000 announce?", ["3, 4, 11, 39, 41, 49", "2, 3, 4, 11, 41, 49", "1 and 2", "3, 4 and 11 only"], 0, "The bytes 30, 20, 02, 80 and 80 set bits for 3 and 4, 11, 39, 41 and 49."],
    ["A field 4 value of 000000001250 with currency 392 (yen, no decimals) is:", ["12.50", "125.00", "1,250", "0.125"], 2, "Yen has no minor unit, so the digits are whole yen."],
    ["A length prefix of 17 is used for a 16-digit card number. What is the best way to find the fault?", ["Fix the last field", "Find the first anomaly and work forward", "Delete the message", "Ask for a screenshot"], 1, "Later errors are consequences of the first."],
    ["A converter maps every unknown response code to 'approved'. What is wrong?", ["Nothing", "It may treat failures as successes and ship unpaid goods", "It is too slow", "It uses too much memory"], 1, "Unknown values must map to the safe side."],
    ["The fields of a request take 2 + 16 + 6 + 12 + 6 + 8 + 3 characters. How many is that?", ["53", "47", "63", "43"], 0, "2+16=18, +6=24, +12=36, +6=42, +8=50, +3=53."],
  ],
};
