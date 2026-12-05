"use strict";
// QR payments, deepened. Own wording. The payload, names and amounts are invented.
module.exports = {
  id: "qr-payments",
  minutes: 100,
  summary: "What is inside a QR payment code, static versus dynamic codes, how a payload is read field by field and checked with a checksum, how payments are matched and made once, who shows the code, and how to spot a swapped or tampered code.",
  replace: {
    0: `A QR code stores a short **payload** with built-in error correction. It has no security of its own: anyone can print any text. What matters is what the payment app does with it, and above all **who the code pays**.

## What the picture is

The square pattern is just a way of writing text that a camera can read. The error correction means a dirty or partly covered code can still be read. That is a feature for convenience and a weakness for safety: a sticker placed over part of a real code may still scan, and a forged code scans just as well as a real one.

## Four questions to ask of any code

| Question | Why |
|---|---|
| Who gets the money? | The account in the payload is the only thing that decides |
| How much? | A fixed amount, or does the payer type it? |
| For what? | Is there a reference that ties it to one order? |
| Can it be used again? | Once, or many times? |

## Worked example (invented)

A café prints a code on its counter. A criminal sticks a second code over it. Customers scan the sticker. The payment app shows a name that looks right, because the criminal chose a similar name. The customers pay. The café never receives the money, and discovers the problem when its takings fall.

- The code itself did nothing wrong. It simply pointed somewhere else.
- A check of the **account** (or a verified payee name shown by the app) would have caught it.

## Where QR payments are used

QR codes carry payments in many places: shop counters, parking meters, bills, invoices, person-to-person transfers, and tickets. The format and the way money moves differ between countries and schemes. This course teaches the shared ideas. Each scheme publishes its own format, and you should read it before building.

## Common mistakes

- **Trusting a code because it looks official.** Logos and colours are only printing.
- **Scanning without looking at the payee and amount the app shows.**
- **Treating a QR code as a secure channel.** It is text.

## Check yourself

1. What decides who gets the money? *Answer: the account in the payload.*
2. Why can a sticker over a code still scan? *Answer: error correction lets damaged or partly covered codes be read, and a new code is just another readable pattern.*
`,
    1: `Most merchant codes use **tag-length-value** fields: a two-digit tag, a two-digit length, then the value. They carry the payee name and **account**, the currency, the amount if any, a **reference**, and end with a **CRC-16 checksum**.

The checksum catches damage and careless edits. It is not a signature: a forger recalculates it. Take one apart in /labs/qr.

## Reading a payload by hand (invented example)

\`00020101021226320015com.example.pay0109ACC1234565303978540512.505802DE5917Blue Lantern Cafe6006Berlin62120508INV-104263041DC2\`

Read two digits for the tag, two for the length, then that many characters of value.

| Tag | Length | Value | Meaning |
|---|---|---|---|
| 00 | 02 | 01 | Format version |
| 01 | 02 | 12 | Dynamic code (11 would mean static) |
| 26 | 32 | (nested, below) | Payee account information |
| 53 | 03 | 978 | Currency: euro |
| 54 | 05 | 12.50 | Amount |
| 58 | 02 | DE | Country |
| 59 | 17 | Blue Lantern Cafe | Payee name |
| 60 | 06 | Berlin | City |
| 62 | 12 | (nested, below) | Additional data |
| 63 | 04 | 1DC2 | Checksum |

The nested value of tag 26 is \`0015com.example.pay0109ACC123456\`: a sub-tag 00 of length 15 (the scheme name) and a sub-tag 01 of length 09 (the account **ACC123456**). The value of tag 62 is \`0508INV-1042\`: sub-tag 05, length 08, the **reference** INV-1042.

The exact tags differ between schemes. The pattern is the same.

## The checksum

The last four characters are a **CRC-16** of everything before them, including the characters \`6304\`. The reader recalculates it. If it differs, the code is damaged or edited and must be rejected.

### Why it is not a signature

A forger who changes the account recalculates the checksum, and the code is valid again. In this example, changing the account to ACC999999 without fixing the checksum gives a mismatch (7227 instead of 1DC2), so a careless edit is caught. A careful forger fixes it.

## Where the lab helps

Open /labs/qr and take the code apart. Change a character and watch the checksum fail. Fix the checksum and see that the code is "valid" again, but pays someone else.

## Common mistakes

- **Counting lengths in bytes when the value has accented letters.** Check how the scheme counts.
- **Forgetting the nested fields.** Tags 26 and 62 contain their own tag-length-value pairs.
- **Believing the checksum protects against forgery.**

## Check yourself

1. In the table, what does tag 01 with value 12 mean? *Answer: a dynamic code.*
2. What is the reference in the example? *Answer: INV-1042.*
3. Does a valid checksum prove the code is genuine? *Answer: no, a forger recalculates it.*
`,
    2: `A **static** code is printed once; the payer types the amount, and nothing ties the payment to one order. A **dynamic** code is made for one invoice: amount and reference included, valid for a short time, and accepted **once**. Dynamic codes reconcile cleanly and give forgers little room.

## Side by side

| | Static | Dynamic |
|---|---|---|
| Made | Once, printed | For each invoice, on a screen or bill |
| Amount | The payer types it | Fixed in the code |
| Reference | Often none | Order or invoice number |
| Life | Years | Minutes to days |
| Uses | Small shops, tips, donations | Online checkout, invoices, tills with screens |
| Matching a payment to an order | Hard | Easy |
| Forgery risk | Stickers replace it quietly | Short life and one use limit damage |

## Worked example: reconciliation (invented)

A café has a static code. In an hour 20 payments of various amounts arrive, with no reference. Which customer paid for which order? The café must match by amount and time, and mistakes follow. Two customers who both paid 4.50 are indistinguishable.

With a dynamic code per order, each payment carries the invoice number, so matching is automatic.

## One use only

A dynamic code's reference is stored by the merchant's system as paid or unpaid. When a payment arrives for INV-1042, the system:

1. checks the invoice exists and is unpaid,
2. checks the amount matches,
3. marks it paid,
4. refuses any later payment for the same reference.

### What if two customers scan at the same time?

Both scan the same code. Both approve. The merchant must accept the first and refuse or refund the second. A good system makes step 3 an atomic action, so it cannot be done twice. The payer's app should also be told, so the second customer is not charged.

## Expiry

A dynamic code carries or is tied to an expiry time. A code that expired yesterday must not pay. Short lives help: a code shown at a till is useful for minutes, not days.

## Common mistakes

- **Using a static code for online orders.**
- **No expiry.** An old invoice code can be paid long after the goods are gone.
- **Accepting a second payment for the same reference.**

## Check yourself

1. Which code type makes reconciliation easy? *Answer: dynamic.*
2. What should happen to a second payment for the same dynamic invoice? *Answer: it is refused, or refunded.*
3. Why add an expiry? *Answer: so an old code cannot be used later and the damage of a stolen code is small.*
`,
    3: `**Merchant-presented** codes are scanned by the customer's app. **Consumer-presented** codes are shown by the customer and scanned by the terminal; they hold a **short-lived token**, never a card number.

Behind the code may be a card payment (with dispute rights), an instant bank transfer (usually final) or a wallet balance. The rights you have depend on which.

![Who shows the code](/diagrams/qr-presented.svg "Merchant-presented codes are scanned by the customer's app. Consumer-presented codes hold a short-lived token and are scanned by the terminal. The money may move as a card payment, an instant transfer or a wallet balance.")

## Merchant-presented

The merchant shows the code (on a screen, a printed sheet or a bill). The customer's app scans it, reads the payee, amount and reference, shows them, and the customer approves. The app sends the payment.

## Consumer-presented

The customer's app shows a code. The merchant's scanner reads it and sends the payment request. The code holds a **token**, valid for a short time, that the provider maps to the customer's account. The shop never sees a card number.

### Worked example (invented)

A customer opens a wallet app at a till. It shows a code that refreshes every 60 seconds. The cashier scans it. The scanner sends token T7 and the amount to the provider. The provider matches T7 to the customer, checks the balance, approves and marks T7 as used. If someone photographs the screen and scans the picture later, T7 has expired or been used.

## What actually moves the money

| Rail behind the code | Customer's protection | Speed | Typical risk |
|---|---|---|---|
| Card payment | Dispute rights (chargeback) | Normal card timing | Card fraud |
| Instant bank transfer | Usually final, limited recall | Seconds | Wrong payee, scams |
| Wallet balance | Depends on the wallet's terms | Instant | Wallet takeover |

Ask which one your payment uses. The code looks the same.

## Who carries the risk

- A **scam** where the customer is tricked into paying the wrong account: with instant transfers the customer usually bears it, unless a local rule or scheme says otherwise.
- A **forged merchant code** that diverts money: the merchant bears the loss of unpaid goods.
- A **stolen consumer code**: a short life and single use limit the harm.

## Common mistakes

- **Assuming card-like protection** on an instant transfer.
- **Letting a consumer code live for hours.**
- **Not telling the customer which rail is used.**

## Check yourself

1. Who scans in a consumer-presented payment? *Answer: the merchant's terminal.*
2. What does a consumer-presented code hold? *Answer: a short-lived token.*
3. Which rail usually gives the customer the least recourse? *Answer: an instant bank transfer.*
`,
    4: `Check the **payee and account**, not the logo, and compare the **amount** with the bill. Be wary of **urgency**, of codes in messages, and of stickers placed over printed codes. A code that opens a page asking for card details is a red flag.

Merchants prefer dynamic codes on a screen they control. Providers show a verified payee name, enforce expiry and single use, and warn on odd payees.

## A checklist for the payer

1. **Is the code in a place the merchant controls?** A screen at the till is safer than a sticker on a lamppost.
2. **Does the payee name shown by the app match?** Is it a verified name?
3. **Is the amount right?** Compare to the bill.
4. **Is there pressure?** "Pay now or lose access" is a scam signal.
5. **Where did the code come from?** A link in a message is not the same as a code at the till.
6. **Does it ask for more?** A page asking for a card number, PIN or login has left the payment flow.

## A checklist for the merchant

- Use dynamic codes on screens you control where you can.
- Check printed codes daily for stickers.
- Show the payee name customers should expect.
- Match every payment to an order.
- Tell customers how to report a problem.

## Seven scenarios (invented)

Decide for each: pay or not.

1. A parking meter code with a printed sticker that looks slightly raised. *Answer: do not pay. Check for an overlaid sticker and use another method.*
2. A café's screen shows a code, the app shows "Blue Lantern Cafe, verified", amount 12.50 matches the bill. *Answer: pay.*
3. A text says "Your parcel is held, pay 2.00 here" with a code. *Answer: do not pay. A message you did not expect is a scam signal.*
4. A restaurant bill code shows the right restaurant but the app shows a different payee name. *Answer: stop and ask staff. The account differs from the name.*
5. A friend sends a code for splitting a taxi, you know the friend and checked by call. *Answer: pay.*
6. A code scanned from a poster opens a page asking for your card number. *Answer: do not pay. A payment code should not ask for card data.*
7. A dynamic invoice code that expired yesterday shows an "expired" message. *Answer: do not pay. Ask for a new one.*

## Common mistakes

- **Trusting the printed name** over the app's verified name.
- **Rushing.**
- **Not reporting.** A reported fake sticker protects the next customer.

## Check yourself

1. What should you compare with the bill? *Answer: the amount.*
2. Name two scam signals. *Answer: for example urgency and an unexpected message with a code.*
`,
  },
  append: [
    { title: "Building and reading a code", md: `Practice the whole cycle: build a payload, check the checksum, and read it back.

## Steps to build a dynamic payload

1. Start with the format version: tag 00, value 01.
2. Set the method: tag 01, value 12 for dynamic.
3. Add the payee account in a nested tag (26 in the example): sub-tags for scheme name and account.
4. Add the currency (53) and amount (54).
5. Add country (58), name (59), city (60).
6. Add the reference in tag 62, sub-tag 05.
7. Add \`6304\` and calculate the CRC-16 over everything so far, including these four characters. Append the four-character result.

Each field is tag, length, value. Lengths are two digits and count characters.

## A static version (invented)

\`00020101021126320015com.example.pay0109ACC12345653039785802DE5917Blue Lantern Cafe6006Berlin63044664\`

Differences: tag 01 is 11 (static), there is no amount (54) and no reference (62). The payer types the amount.

## Checks a good reader makes

| Check | Reject if |
|---|---|
| Checksum | It does not match |
| Format version | Unknown |
| Lengths | A length runs past the end |
| Currency | Not supported |
| Amount | Not a valid number, or zero or negative |
| Expiry (if any) | In the past |
| Payee | Not on the allowed or verified list (where the app can check) |

## Mistakes in building

- **Length of the nested value counted wrongly.** The outer length includes the inner tags and lengths.
- **Checksum over the wrong span.** It covers everything up to and including the tag and length of the checksum itself.
- **Amount with a comma** or too many decimals.

## Using the lab

1. Build a static code.
2. Build a dynamic code.
3. Take a code apart.
4. Make the checksum fail.
5. Pay a dynamic invoice, then scan it again.
6. Let a dynamic invoice expire.

## Check yourself

1. What does the checksum cover? *Answer: all characters before the checksum value, including the tag and length 6304.*
2. Why is the length of tag 26 larger than the account's length? *Answer: it includes the nested tags and lengths as well.*
` },
    { title: "Fraud patterns and design defences", md: `Close the course by looking at how attackers use QR codes and how designs defend.

## Common patterns

| Pattern | What happens | Defence |
|---|---|---|
| Sticker swap | A code is covered by another | Dynamic codes on screens, daily checks, verified payee names |
| Phishing code | A code in a message or email | Do not pay for unexpected messages. Apps warn on unknown payees |
| Fake invoice | A bill with a forged code | Check the payee against known details |
| Overpayment trick | A "customer" pays too much and asks for a refund | Refund to the original source, wait for funds to clear |
| Replay | A used code is scanned again | Single use and expiry |
| Malicious link | The code opens a website that steals data | Apps preview the destination and open only payment flows |

## Worked example: overpayment (invented)

A seller of a 200.00 item receives a transfer of 2,000.00 "by mistake" and a request to refund 1,800.00 quickly. Next week the original transfer is recalled as fraud. The seller has lost 1,800.00 and the item.

- Defence: never refund before the money is final, and refund only to the account of origin.

## Design defences for providers

- **Verified payee names** shown before approval.
- **Warnings** for new or unusual payees, or high amounts.
- **Delays or confirmations** for first-time large payments.
- **Single use and expiry** for dynamic codes.
- **Reporting** that is quick and acts at once on a bad payee.
- **Rate limits** on code creation.

## Design defences for merchants

- Dynamic codes tied to orders.
- A clear receipt and a place to see the payment.
- Staff trained to check printed codes.

## What about the customer's rights?

Rights depend on the rail and the country. Card-based QR payments usually have dispute rights. Instant transfers are often final, though some places have rules that help in certain scam cases. Check what applies where you work, and tell customers plainly.

## Check yourself

1. Which defence stops replay of a used code? *Answer: single use and expiry.*
2. Why not refund an overpayment at once? *Answer: the original transfer may be recalled as fraud later.*
` },
  ],
  quiz: [
    ["A forger edits the account in a code and recalculates the checksum. What happens?", ["The checksum fails", "The code is valid but pays the forger", "The code expires", "The app refuses it"], 1, "A checksum is not a signature, so a careful forger can make it valid."],
    ["Which payload tag number holds the checksum in the example format?", ["00", "26", "54", "63"], 3, "Tag 63, with length 04, holds the CRC-16."],
    ["Two customers scan the same dynamic invoice code at the same time. What should the merchant do?", ["Accept both", "Accept the first and refuse or refund the second", "Cancel the invoice", "Ask them to retry"], 1, "A dynamic code is for one payment only."],
    ["A consumer-presented code refreshes every 60 seconds. Why?", ["To save battery", "So a photographed code cannot be used later", "To change the amount", "To reduce fees"], 1, "A short life and a single use limit what a stolen code can do."],
    ["A 'customer' overpays a seller by transfer and asks for a quick refund. What is wise?", ["Refund at once", "Wait until the original payment is final, and refund to the source", "Keep the money", "Send it to a new account"], 1, "The original transfer may be recalled as fraud after you have refunded."],
  ],
};
