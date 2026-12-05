"use strict";
// Bits, bytes and TLV, deepened. Own wording. All data is invented.
module.exports = {
  id: "bits-bytes-and-tlv",
  minutes: 90,
  summary: "Read payment data at the byte level: hex, binary, packed decimal, ASCII and EBCDIC, bitmaps and tag-length-value elements, with worked decodings, a debugging checklist and two hands-on labs.",
  replace: {
    0: `A payment message is a string of bytes. A **byte** is eight bits and is usually written as two hexadecimal digits, so one byte can be 00 to FF (0 to 255 in decimal). Engineers read hex because it lines up with bytes: each hex digit is exactly four bits.

## Why it matters

When two systems disagree, the cause is often how the same bytes are *interpreted*. The bytes are the same. One side reads them as text, the other as numbers, a third as packed digits. The first skill of a payment engineer is to stop looking at the screen's text and look at the bytes underneath.

## One set of bytes, four readings (invented)

Take the four bytes \`31 32 33 34\`.

| Reading | Result |
|---|---|
| ASCII text | the characters 1234 |
| Big-endian number | 825,373,492 |
| Packed decimal | the digits 31323334 (two digits per byte) |
| Bit flags | four groups of eight on/off flags |

Each reading is "right" for some field. A decoder needs to know *which field it is*.

The converter in the lab shows one set of bytes as binary, decimal, hex, text and packed digits side by side. Use it all through this course.

## Why hex and not decimal?

Decimal does not line up with bytes: 255 is one byte but 256 needs two. Hex does: FF is one byte, 0100 is two. Two hex digits always equal one byte, so you can count bytes by counting digits and halving.

- \`3F\` is one byte.
- \`3F A0 07\` is three bytes.
- \`3FA007\` is also three bytes, written without spaces.

## Common mistakes

- **Assuming text.** Many fields are numbers or packed digits, not text.
- **Counting digits instead of bytes.** Two hex digits make one byte.
- **Trusting a log that shows text.** The text view may be hiding what is really there.

## Check yourself

1. How many bytes is \`3FA007\`? *Answer: three.*
2. What is the largest value of one byte? *Answer: FF, which is 255.*
3. Why can one set of bytes be read in several ways? *Answer: the bytes do not carry their meaning. The field definition does.*
`,
    1: `Hex digit values run 0 to 9 then A to F (10 to 15). To convert one byte, treat each digit as four bits: \`5A\` is 0101 1010. In decimal that is 5 x 16 + 10 = 90.

## The four-bit table

| Hex | Binary | Decimal |
|---|---|---|
| 0 | 0000 | 0 |
| 1 | 0001 | 1 |
| 2 | 0010 | 2 |
| 3 | 0011 | 3 |
| 4 | 0100 | 4 |
| 5 | 0101 | 5 |
| 6 | 0110 | 6 |
| 7 | 0111 | 7 |
| 8 | 1000 | 8 |
| 9 | 1001 | 9 |
| A | 1010 | 10 |
| B | 1011 | 11 |
| C | 1100 | 12 |
| D | 1101 | 13 |
| E | 1110 | 14 |
| F | 1111 | 15 |

Learn this table and you can convert by eye.

## Worked conversions

- \`B6\` = 1011 0110 = 11 x 16 + 6 = **182**.
- \`FF\` = 1111 1111 = 15 x 16 + 15 = **255**.
- \`7F\` = 0111 1111 = **127**.
- \`1F4\` = 1 x 256 + 15 x 16 + 4 = **500**.

To go from decimal to hex, divide by 16. For 90: 90 / 16 = 5 remainder 10, so 5 and A, which is \`5A\`.

## Which byte comes first?

A number longer than one byte can be written most-significant byte first (**big-endian**) or last (**little-endian**). The number 500 is \`01 F4\` in big-endian and \`F4 01\` in little-endian. Most payment data writes the most significant byte first, but not all fields and not all systems. If a number looks wildly wrong, try reversing the bytes.

## Worked example (invented)

A two-byte length field reads \`01 2C\`.

- Big-endian: 1 x 256 + 2 x 16 + 12 = 300.
- Little-endian: \`2C 01\` would be 44 + 256 x 1... read the other way: 0x2C01 = 11,265.

300 is plausible for a length. 11,265 is not. Plausibility often decides.

## Common mistakes

- **Dropping leading zeros.** \`01 F4\` and \`1F4\` are not the same field length.
- **Mixing the two byte orders.**
- **Confusing hex \`10\` with decimal ten.** Hex \`10\` is sixteen.

## Check yourself

1. What is \`B6\` in decimal? *Answer: 182.*
2. How is 500 written in two bytes, big-endian? *Answer: 01 F4.*
3. What does hex \`10\` equal in decimal? *Answer: 16.*
`,
    2: `Amounts and card numbers are digits, so storing each digit in four bits halves the space: this is **packed decimal**, often called BCD. The bytes \`12 50\` mean the digits 1250. A packed field is only valid if no digit is above 9; a byte such as \`1A\` is not valid packed decimal.

A 16-digit number needs eight bytes. An odd count of digits needs a padding digit, usually a leading zero.

## Worked examples (invented)

- The digits 1250 are \`12 50\` (two bytes).
- The digits 12345 have an odd count, so pad: 012345, which is \`01 23 45\` (three bytes).
- A 16-digit test card number 4111 1111 1111 1111 is \`41 11 11 11 11 11 11 11\` (eight bytes).
- An amount of 12.50 in minor units is the digits 1250. In a six-byte amount field, padded: \`00 00 00 00 12 50\`.

## Amounts have no decimal point

A packed amount carries no decimal point. The amount **12.50** is stored as **1250**, and a separate rule (the currency's number of decimal places) says where the point goes. That is why the same digits can mean 12.50 in euros and 1250 in Japanese yen, which has no minor unit. Always check the currency exponent before showing an amount.

## Spotting a problem

| Bytes | Problem |
|---|---|
| \`12 5A\` | A is not a digit, so not valid packed decimal |
| \`00 00 12 50\` read as 12.50 for yen | The exponent is wrong. Yen has none, so this is 1250 yen |
| \`12 50\` read as binary | 4,688, not 1,250 |

The last row is common. Binary 0x1250 = 4,688. If an amount looks wrong by a strange factor, check the encoding first.

## Packed digits in signs and in the last nibble

Some older formats use the last four bits as a sign. A value such as \`12 3C\` means 123 positive, and \`12 3D\` means 123 negative. Always read the specification for the field you work with.

## Common mistakes

- **Treating packed digits as binary.** 12 50 is 1250, not 4,688.
- **Forgetting the padding digit.**
- **Ignoring the currency exponent.**

## Check yourself

1. How many bytes hold 12345 in packed decimal? *Answer: three, \`01 23 45\`.*
2. What does \`12 5A\` show? *Answer: invalid packed decimal, because A is not a digit.*
3. What is 0x1250 in decimal? *Answer: 4,688.*
`,
    3: `Characters are numbers too. In **ASCII** the digit 1 is \`31\`, the letter A is \`41\`. **EBCDIC** is an older character set still used by some large hosts: A is \`C1\` and the digit 1 is \`F1\`. The same bytes show as different text depending on which table you use.

When text looks garbled between systems, check which character set each side expects before anything else. Use the converter's ASCII and EBCDIC rows to see it.

## Two tables side by side

| Character | ASCII | EBCDIC |
|---|---|---|
| 0 to 9 | 30 to 39 | F0 to F9 |
| A to I | 41 to 49 | C1 to C9 |
| J to R | 4A to 52 | D1 to D9 |
| S to Z | 53 to 5A | E2 to E9 |
| a | 61 | 81 |
| space | 20 | 40 |

## Worked example (invented)

The word CAT:

- ASCII: \`43 41 54\`.
- EBCDIC: \`C3 C1 E3\`.

The digit 5: ASCII \`35\`, EBCDIC \`F5\`. A reference number sent as EBCDIC digits, but read as ASCII, shows odd symbols instead of numbers. The byte \`F5\` in ASCII-based tools often appears as a stray accented letter or a blank.

## A pattern worth remembering

In ASCII, digits sit at 30 to 39, so a digit's value is the low nibble. In EBCDIC, digits sit at F0 to F9, so again the low nibble is the value. The **high nibble** gives away the set: 3 means ASCII, F means EBCDIC.

## Character sets in practice

- Many modern interfaces use UTF-8, which matches ASCII for plain English letters and digits but takes more than one byte for other letters.
- A name with an accent, for example \`é\`, is two bytes in UTF-8 (\`C3 A9\`). A field limited to 20 **bytes** may hold fewer than 20 **characters**.
- Different tools show the same bytes differently, so compare the hex, not the screen.

## Common mistakes

- **Assuming ASCII.** Check each interface.
- **Counting characters when the limit is in bytes.**
- **Converting a packed field as text.** Packed digits are not characters.

## Check yourself

1. What is the ASCII byte for digit 5? *Answer: 35.*
2. What is the EBCDIC byte for letter A? *Answer: C1.*
3. Why can an accented name break a 20-byte field? *Answer: UTF-8 uses two or more bytes for accented letters, so the byte count exceeds the character count.*
`,
    4: `A **bitmap** is a row of bits where each bit says whether a numbered field is present. Reading \`C000000000000000\` gives two set bits, so two fields.

**Tag-length-value** data names each element with a tag, gives its length, then the value. Some elements contain others, so a decoder works through the bytes as a tree. Lengths over 127 use extra bytes: \`81\` followed by the length. Try the TLV decoder on the two samples and answer the exercises.

![Tag, length, value as a tree](/diagrams/tlv-tree.svg "An invented 13 byte example in hex showing a template tag containing two elements, each with a tag, a length and a value.")

## Reading a bitmap

Write the bitmap in binary, left to right. The leftmost bit is field 1.

- \`C0\` = 1100 0000. Bits 1 and 2 are set.
- \`72\` = 0111 0010. Bits 2, 3, 4 and 7 are set.
- \`80\` = 1000 0000. Only bit 1 is set.

In classic card message formats, bit 1 set often means a **second bitmap** follows, covering fields 65 to 128. Read the specification for the exact rule.

## Reading TLV, step by step

A TLV element has three parts.

1. **Tag** (one or more bytes). If the low five bits of the first byte are all 1 (as in \`9F\`), the tag continues into a second byte. If bit 6 (value 0x20) of the first byte is set, the element is **constructed**, which means its value contains more elements.
2. **Length.** If the first length byte is below \`80\`, it is the length. \`81 C8\` means a length of one following byte: 200. \`82 01 2C\` means two following bytes: 300.
3. **Value**, exactly that many bytes.

### Worked example (invented)

\`70 09 9F 02 06 00 00 00 00 12 50\`

- \`70\`: tag. 0111 0000, bit 0x20 set, so constructed (a template).
- \`09\`: length 9. The next nine bytes are inside.
- Inside: \`9F 02\`: a two-byte tag, because \`9F\` ends in five ones. Then \`06\`: length 6. Then the six value bytes \`00 00 00 00 12 50\`, packed digits 1250.

Total: 2 + 9 = 11 bytes. The decoder reads the template, then walks the elements inside it.

### Another example, with a long length

\`81 C8\` followed by 200 bytes: the length is 200, because the first byte \`81\` says "one length byte follows".

## Decoding method

1. Read the tag (continue if low five bits are all ones).
2. Read the length (extra bytes if the first is 81 or 82).
3. Take that many bytes as the value.
4. If the tag is constructed, repeat inside the value. Otherwise move to the next element.
5. Stop at the end. If you finish exactly at the last byte, the data is consistent.

## Common mistakes

- **Reading length as the whole element's size.** It covers the value only.
- **Forgetting multi-byte tags.**
- **Stopping early.** Padding bytes sometimes follow valid elements.

## Check yourself

1. What does \`72\` mean as a bitmap byte? *Answer: fields 2, 3, 4 and 7 are present.*
2. What does a length of \`81 C8\` mean? *Answer: 200 bytes follow.*
3. Why is \`9F 02\` one tag and not two? *Answer: 9F ends in five one-bits, which means the tag continues into a second byte.*
`,
  },
  append: [
    { title: "Decoding a message from scratch", md: `Put the four skills together on one invented message. Work on paper first and use the labs to check.

## The message

\`70 18 5A 08 41 11 11 11 11 11 11 11 9F 02 06 00 00 00 00 12 50 5F 2A 02 09 78\`

## Step 1: split the template

- \`70\` is the template tag (constructed, because 0111 0000 has the 0x20 bit).
- \`18\` is the length: 24 bytes follow (hex 18 = 1 x 16 + 8).

## Step 2: walk the elements inside

1. Tag \`5A\`, length \`08\`, value \`41 11 11 11 11 11 11 11\`. Packed digits: 4111111111111111. A 16-digit account number (a test number).
2. Tag \`9F 02\`, length \`06\`, value \`00 00 00 00 12 50\`. Packed digits: 1250, an amount in minor units.
3. Tag \`5F 2A\`, length \`02\`, value \`09 78\`. Packed digits: 0978. A currency code (978 is the code for the euro).

## Step 3: add meaning

With the euro's two decimal places, 1250 is **12.50**. The message carries an account number, an amount of 12.50 EUR and the currency.

## Step 4: check the bytes

| Element | Bytes used |
|---|---|
| 5A | 1 + 1 + 8 = 10 |
| 9F 02 | 2 + 1 + 6 = 9 |
| 5F 2A | 2 + 1 + 2 = 5 |
| Total inside | 24 |

24 matches the template length \`18\`, and the whole message is 2 + 24 = 26 bytes. If the numbers did not match, the data would be damaged or the length wrong. Always add up the inner lengths and compare them to the outer one.

## Try a fault

Change the template length to \`15\` (21 bytes). A decoder that trusts it stops three bytes early and cuts the last element. What would you see? *Answer: the currency element is incomplete or missing.*

## Check yourself

1. What does the length byte \`18\` mean? *Answer: 24 bytes follow.*
2. What is the amount? *Answer: 12.50, in euros.*
3. What goes wrong if a decoder trusts a length that is too short? *Answer: it ends early and cuts the last element.*
` },
    { title: "A debugging checklist", md: `When bytes do not match what you expected, go through these steps in order.

## The checklist

1. **Look at the hex, not the text.**
2. **Count bytes.** Does the length match what the field definition says?
3. **Check the character set.** High nibbles of 3 suggest ASCII, F suggests EBCDIC.
4. **Check packed digits.** Any digit above 9 means it is not packed decimal.
5. **Check byte order** for multi-byte numbers.
6. **Check the currency exponent** for amounts.
7. **Walk TLV** and add up the lengths.
8. **Check bitmaps** bit by bit.

## Ten exercises

1. \`F1 F2 F3\` in EBCDIC reads as which digits? *Answer: 123.*
2. \`31 32 33\` in ASCII reads as which digits? *Answer: 123.*
3. How many bytes does the packed number 98765 need? *Answer: three, \`09 87 65\`.*
4. Is \`45 6B\` valid packed decimal? *Answer: no, B is not a digit.*
5. \`00 64\` big-endian is what decimal number? *Answer: 100.*
6. \`64 00\` read as little-endian is what? *Answer: 100.*
7. Which fields does bitmap \`A0\` announce? *Answer: fields 1 and 3, because 1010 0000 has the first and third bits set.*
8. A TLV length byte is \`82\`. How many length bytes follow? *Answer: two.*
9. Is the tag byte \`61\` primitive or constructed? *Answer: constructed, because 0110 0001 has the 0x20 bit set.*
10. The amount bytes \`00 00 00 01 00 00\` are packed digits for a yen payment. What is the amount? *Answer: 10,000 yen, because yen has no minor unit.*

## Make it a habit

Write your own checklist on a card and keep it by the labs. In real work the quickest fix is nearly always one of the first four steps.
` },
  ],
  quiz: [
    ["How many bytes is the hex string 3FA007?", ["2", "3", "6", "7"], 1, "Two hex digits make one byte, so six digits are three bytes."],
    ["What is hex 1F4 in decimal?", ["300", "400", "500", "600"], 2, "1 x 256 + 15 x 16 + 4 = 500."],
    ["Which bytes show the word CAT in EBCDIC?", ["43 41 54", "C3 C1 E3", "63 61 74", "F3 F1 F4"], 1, "In EBCDIC C is C3, A is C1 and T is E3. The first option is ASCII."],
    ["How many bytes does the packed decimal number 12345 need?", ["2", "3", "5", "6"], 1, "Five digits need a padding digit: 012345, which is three bytes."],
    ["In a TLV element, the length bytes are 82 01 2C. What is the value length?", ["44", "300", "512", "11,265"], 1, "82 means two length bytes follow, and 01 2C is 300 in big-endian."],
    ["Which bitmap byte announces fields 1 and 3?", ["C0", "A0", "50", "30"], 1, "A0 is 1010 0000, so the first and third bits are set."],
  ],
};
