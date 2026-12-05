"use strict";
// Chip data: bits and requests, deepened. Own wording. The bit tables and messages are invented teaching examples;
// the lab's own table is the reference for the exercises.
module.exports = {
  id: "chip-data-bits-and-requests",
  minutes: 90,
  summary: "How chip systems pack many facts into a few bytes, how to read a status word bit by bit, how flags become a decision, and how to build a tag, length, value request by hand, with worked decodings and builds.",
  replace: {
    0: `A byte has eight bits, and each bit can carry one yes or no fact. Two bytes carry sixteen facts. Systems use this to report results compactly: *was the data checked, was the counter too high, did the proof fail*. To read such a word, write it in binary, then name each set bit from a table.

## Why pack facts into bits

A chip and a terminal exchange a few dozen bytes. Sending the sentence "the data was not checked" takes 24 bytes. A single bit says the same in one eighth of a byte, and a table at both ends gives the meaning. The cost is that a human must decode it.

## An invented status table

To practise, use this made-up two-byte word. (The lab has its own table, which you should use for its exercises. The idea is the same.)

| Byte | Bit value | Fact when the bit is 1 |
|---|---|---|
| 1 | 80 | The card data was not checked |
| 1 | 40 | The check failed |
| 1 | 20 | Required card data is missing |
| 1 | 10 | The transaction counter is too high |
| 1 | 08 | The proof (cryptogram) did not verify |
| 1 | 04 | This is a new card (notes only) |
| 1 | 02 | Reserved |
| 1 | 01 | Reserved |
| 2 | 80 | The card has expired |
| 2 | 40 | The card is not yet valid |
| 2 | 20 | The amount is above the limit |
| 2 | 10 to 01 | Reserved in this table |

## Reading a word, step by step

Take the word \`84 20\`.

1. Split into bytes: 84 and 20.
2. Write byte 1 in binary: 84 = 1000 0100. The set bits are 80 and 04.
3. Write byte 2 in binary: 20 = 0010 0000. The set bit is 20.
4. Look up each set bit: byte 1 bit 80 *card data not checked*; byte 1 bit 04 *new card (note)*; byte 2 bit 20 *amount above the limit*.

Three facts are true. Whether any of them means decline depends on the rule, which is the next lesson.

## A quick way to find the bits

Each hex digit is four bits: 8 4 2 1.

- 8 = 1000 (bit value 8)
- 4 = 0100
- C = 12 = 8 + 4 = 1100, so the 8 and 4 are set
- A = 10 = 8 + 2 = 1010

So \`84\` means high digit 8 (the 80 bit) and low digit 4 (the 04 bit).

## Common mistakes

- **Reading the bits right to left.** Bit values go 80, 40, 20, 10, 08, 04, 02, 01 from left to right.
- **Mixing bytes.** The same bit value in byte 1 and byte 2 means different facts.
- **Treating "reserved" as a mistake.** Reserved bits stay at zero until a later version uses them.

## Check yourself

1. In the invented table, what does \`10 00\` mean? *Answer: the transaction counter is too high.*
2. Which bits are set in \`C0\`? *Answer: 80 and 40.*
3. What does \`00 80\` say? *Answer: the card has expired.*
`,
    1: `A flag by itself decides nothing. A rule reads the flags in a fixed order: **decline flags first**, then flags that require an online check, then approval. Order matters: a word with an online flag and a decline flag must decline. Notes-only flags change nothing but help people understand what happened.

![From flags to a decision](/diagrams/flag-decision.svg "Decline flags are read first, then online-check flags, otherwise approve. Notes-only flags change nothing.")

## Sorting the flags into groups

Using the invented table from the last lesson, the rule might group them like this.

| Group | Flags in it | Meaning |
|---|---|---|
| Decline | check failed (byte 1, 40); proof did not verify (byte 1, 08); expired (byte 2, 80) | Stop. Do not approve |
| Online | not checked (byte 1, 80); counter too high (byte 1, 10); amount above limit (byte 2, 20) | Ask the issuer |
| Note | new card (byte 1, 04); not yet valid (byte 2, 40) | Record only |

Different rule sets put flags in different groups. The point is that the **groups exist and are checked in order**.

## The order

1. If any **decline** flag is set: decline.
2. Otherwise, if any **online** flag is set: go online.
3. Otherwise: approve.

Notes never change the result.

## Worked decisions (invented)

| Word | Set flags | Decision | Why |
|---|---|---|---|
| \`00 00\` | none | Approve | Nothing set |
| \`84 20\` | not checked, new card, amount above limit | Go online | Online flags, no decline flags |
| \`48 00\` | check failed, proof failed | Decline | Decline flags |
| \`90 80\` | not checked, counter too high, expired | Decline | Expired is a decline flag, which beats the online flags |
| \`04 00\` | new card only | Approve | A note only |

The fourth row shows why order matters. An approach that stopped at the first online flag it met would go online and miss the decline.

## Why decline first

A decline is final and safe. An online check is a question to the issuer. If the terminal already knows the card is expired, there is no point asking. It also avoids a terminal approving something that must not be approved because an online flag came first in the word.

## Common mistakes

- **Checking in byte order rather than group order.**
- **Treating notes as warnings.**
- **Putting a new flag in the wrong group** and silently changing results.

## Check yourself

1. Which group is read first? *Answer: decline flags.*
2. A word has an online flag and a decline flag. What is the decision? *Answer: decline.*
3. Does a note flag change the result? *Answer: no.*
`,
    2: `Each element is a tag naming it, a length saying how many value bytes follow, then the value. Lengths up to 127 take one byte. Longer values start the length with a prefix byte (81 for one more byte, 82 for two) so the reader knows how many length bytes to read.

## Single and constructed elements

- A **primitive** element holds a plain value: an amount, a date, a currency.
- A **constructed** element holds other elements. Its value is itself a run of tag, length, value.

The first byte of a tag shows which kind: if the 20 bit is set, the element is constructed.

## Length rules

| First length byte | Meaning | Example |
|---|---|---|
| 00 to 7F | That is the length | \`06\` is 6 bytes |
| 81 | One more byte holds the length | \`81 C8\` is 200 |
| 82 | Two more bytes hold the length | \`82 01 2C\` is 300 |

The prefix 81 is used for values of 128 to 255 bytes. Values over 255 use 82.

### Worked lengths (invented)

| Value size | Encoded length |
|---|---|
| 6 bytes | \`06\` |
| 127 bytes | \`7F\` |
| 128 bytes | \`81 80\` |
| 200 bytes | \`81 C8\` |
| 255 bytes | \`81 FF\` |
| 256 bytes | \`82 01 00\` |
| 300 bytes | \`82 01 2C\` |

A common error is writing \`80\` for 128. The first byte 80 alone is not a valid single-byte length. 128 needs \`81 80\`.

## Two-byte tags

If the low five bits of the first tag byte are all ones, the tag has another byte. \`9F 02\` is a two-byte tag. \`5A\` is a one-byte tag.

## Reading a short message

\`E1 0E 9F 02 06 00 00 00 00 12 50 5F 2A 02 09 78\`

- \`E1\`: tag, constructed (the 20 bit is set).
- \`0E\`: length 14.
- Inside, \`9F 02\`, length \`06\`, value \`00 00 00 00 12 50\` (amount 1250 in minor units).
- Then \`5F 2A\`, length \`02\`, value \`09 78\` (currency code 978).

Sizes inside: 3 + 6 = 9 and 3 + 2 = 5, total 14 = 0E. ✔

## Common mistakes

- **Length of the whole element** instead of the value.
- **Wrong prefix** for lengths of 128 and above.
- **Forgetting the second tag byte.**

## Check yourself

1. How is a 200-byte value's length written? *Answer: 81 C8.*
2. How is 128 written? *Answer: 81 80.*
3. What does \`82 01 2C\` say? *Answer: a value of 300 bytes.*
`,
    3: `To build a constructed element, encode the inner elements first, add up their full sizes (tag bytes, length bytes and value bytes), then write the outer tag, its length and the inner bytes. Most mistakes are wrong lengths, wrong order or a value that is not the fixed size the field needs.

## A recipe

1. Decide the elements and their order.
2. Encode each inner element: tag, length, value.
3. Count the bytes of all inner elements together.
4. Write the outer tag.
5. Write the outer length for that count (one byte, or 81 or 82 form).
6. Write the inner elements.
7. Check by decoding your own result.

## Fixed-size fields

Some values must be an exact size. For example, an amount might be six bytes of packed digits.

| Amount | Digits (12) | Bytes |
|---|---|---|
| 12.50 | 000000001250 | \`00 00 00 00 12 50\` |
| 1,000.00 | 000000100000 | \`00 00 00 10 00 00\` |
| 0.99 | 000000000099 | \`00 00 00 00 00 99\` |

A shorter value breaks the fixed size and shifts everything after it.

## Worked build 1 (invented)

Build a template \`E1\` with an amount of 12.50 and the currency euro.

1. Amount element: tag \`9F 02\`, length \`06\`, value \`00 00 00 00 12 50\`. Size: 2 + 1 + 6 = 9.
2. Currency element: tag \`5F 2A\`, length \`02\`, value \`09 78\`. Size: 2 + 1 + 2 = 5.
3. Inner total: 14 bytes = \`0E\`.
4. Result: \`E1 0E 9F 02 06 00 00 00 00 12 50 5F 2A 02 09 78\`.

## Worked build 2: a bigger template (invented)

Inside the template, put the two elements above and a 120-byte block (tag \`DF 01\`).

- The 120-byte block: tag 2 bytes, length 1 byte (\`78\` = 120), value 120. Size: 123.
- Inner total: 14 + 123 = 137 bytes.
- 137 is above 127, so the outer length is \`81 89\` (0x89 = 137).

Result begins \`E1 81 89 9F 02 06 ...\`. Note that the length took two bytes, which does not count in the 137.

## Worked build 3: a mistake to spot

Someone writes \`E1 0C 9F 02 06 00 00 00 00 12 50 5F 2A 02 09 78\`. The length says 12 but the inner bytes number 14. A decoder reads 12 bytes and stops in the middle of the currency element, which is cut short. Always recount.

## Checking

After building, decode your own message: read the tag, the length, then each inner element, and compare sizes. If the inner elements end exactly on the last byte, it is consistent.

## Common mistakes

- **Counting the outer tag and length** in the outer length.
- **Wrong order** of elements when the specification fixes it.
- **Value of the wrong size** for a fixed field.

## Check yourself

1. What does the outer length count? *Answer: the inner elements in full, tags, lengths and values.*
2. How is 137 written as a length? *Answer: 81 89.*
3. Why decode your own build? *Answer: to catch wrong lengths.*
`,
  },
  append: [
    { title: "Worked decodings", md: `Practise reading words and deciding. Use the invented table and the group rule from the lessons.

## Table reminder

Decline: byte 1 bits 40 and 08, byte 2 bit 80. Online: byte 1 bits 80 and 10, byte 2 bit 20. Notes: byte 1 bit 04, byte 2 bit 40.

## Ten words

For each: list the facts, name the group, give the decision. Answers are behind the links.

1. \`80 00\` *Answer: not checked. Online flag. Go online.*
2. \`40 00\` *Answer: check failed. Decline flag. Decline.*
3. \`10 20\` *Answer: counter too high, amount above limit. Both online flags. Go online.*
4. \`08 00\` *Answer: proof did not verify. Decline.*
5. \`04 40\` *Answer: new card and not yet valid. Both notes. Approve.*
6. \`80 80\` *Answer: not checked (online) and expired (decline). Decline.*
7. \`00 20\` *Answer: amount above limit. Online flag. Go online.*
8. \`C0 00\` *Answer: not checked (80, online) and check failed (40, decline). Decline.*
9. \`14 00\` *Answer: counter too high (10) and new card (04). Online flag and a note. Go online.*
10. \`00 00\` *Answer: nothing set. Approve.*

## A trap

Word 8, \`C0 00\`, is the pattern that catches people: C = 8 + 4, so the 80 and 40 bits are both set. One is online, one is decline. Decline wins.

## Using the lab

1. Decode a check word in the Status bits lab.
2. Pass the Status bits quiz.

Use the lab's own table. Write the binary first, then the facts, then the group.

## Check yourself

1. How would you find the bits of \`B4\`? *Answer: B = 1011, so 80, 20 and 10; 4 = 0100, so 04. That is 80, 20, 10 and 04.*
2. Why does \`80 80\` decline? *Answer: the expired flag is a decline flag, which is read before online flags.*
` },
    { title: "Building requests: exercises", md: `Practise building and checking elements by hand.

## Exercise 1: a simple element

Build tag \`5F 2A\` (currency) with the value 840 (US dollar) as two packed bytes.

*Answer: \`5F 2A 02 08 40\`. The digits 0840 are the two bytes 08 40.*

## Exercise 2: an amount

Build tag \`9F 02\` with the amount 250.00 in six bytes.

*Answer: the digits are 25000, padded to 12: 000000025000. Bytes: \`00 00 00 02 50 00\`. Element: \`9F 02 06 00 00 00 02 50 00\`.*

## Exercise 3: a template

Put the two elements from exercises 1 and 2 inside template \`E1\`.

*Answer: sizes 5 + 9 = 14, which is 0E. Result: \`E1 0E 5F 2A 02 08 40 9F 02 06 00 00 00 02 50 00\`.*

## Exercise 4: a long value

A value is 150 bytes long. How is its length written?

*Answer: 150 is above 127, so \`81 96\` (0x96 = 150).*

## Exercise 5: a very long value

A value is 520 bytes. How is the length written?

*Answer: 520 = 0x0208, so \`82 02 08\`.*

## Exercise 6: find the mistake

\`E1 0A 9F 02 06 00 00 00 02 50 00 5F 2A 02 08 40\`

*Answer: the inner bytes number 14 but the length says 10 (0A). It should be 0E.*

## Exercise 7: a wrong fixed size

An amount field needs six bytes, but a developer sends \`9F 02 05 02 50 00 00 00\`. What goes wrong?

*Answer: the field is five bytes, not six. A reader that expects six reads one byte of the next element, and everything after is misread. Pad to six bytes with leading zeros.*

## Exercise 8: the nesting rule

A template holds a smaller template of 10 bytes inside (tag, length, value) plus a 6-byte element. What is the outer length?

*Answer: the inner template's full size is 1 + 1 + 10 = 12 if its tag is one byte. Adding the 6-byte element's full size (say 2 + 1 + 6 = 9) gives 21. Outer length 15 hex.*

## The lab

1. Build an element in the Request builder.
2. Pass the Request builder exercises.

## Check yourself

1. What is 0x96 in decimal? *Answer: 150.*
2. Why pad amounts to a fixed size? *Answer: so every later field starts where the reader expects.*
` },
  ],
  quiz: [
    ["Which bits are set in the byte \`B4\`?", ["80, 20, 10 and 04", "80, 40 and 04", "A0 and 40", "10 and 04"], 0, "B is 1011 (80, 20, 10) and 4 is 0100 (04)."],
    ["A word has the 'not checked' online flag, the 'expired' decline flag and a note. What is the decision?", ["Go online", "Decline", "Approve", "Ask again"], 1, "Decline flags are read first and win over online flags."],
    ["How is a value length of 150 bytes written?", ["96", "81 96", "82 96", "80 96"], 1, "150 is above 127, so it needs the 81 prefix and one length byte, 0x96."],
    ["Inner elements are 9 and 5 bytes long in full. What is the outer length byte?", ["09", "0E", "14", "05"], 1, "9 + 5 = 14, which is 0E in hex."],
    ["A fixed six-byte amount field is sent as five bytes. What happens to the following fields?", ["Nothing", "They are shifted and misread", "They are skipped", "They are deleted"], 1, "The reader takes one byte from the next field, so everything after is misaligned."],
  ],
};
