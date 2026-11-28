"use strict";
// Every status and error code the test API can return, with how to trigger each one.
// Entries with "try" are real payment requests: the smoke test sends each one and checks that the code comes back.
const P = (extra) => Object.assign({ method: "card", transaction_type: "purchase", currency: "EUR", amount: 10 }, extra);
const CODES = [
  { code: "SBX-2000", kind: "success", http: "201", meaning: "Approved.", how: "Use test card 4111 1111 1111 1111, scenario approve, or any amount with scenario amount that is not a trigger.", try: P({ scenario: "approve" }) },
  { code: "SBX-2002", kind: "success", http: "201", meaning: "Approved without liability shift: the authentication service was unavailable.", how: "Scenario amount with cents .36, or the 3-D Secure test card for an unavailable result.", try: P({ amount: 10.36, scenario: "amount" }) },
  { code: "SBX-2010", kind: "state", http: "-", meaning: "Processing. A short-lived state while the outcome is being decided.", how: "Seen on a payment that is still pending; poll GET /v1/payments/{id}." },
  { code: "SBX-2020", kind: "pending", http: "202", meaning: "Waiting for 3-D Secure. Confirm the challenge at the returned URL.", how: "Scenario 3ds, scenario amount with cents .33, or a 3-D Secure challenge test card.", try: P({ amount: 10.33, scenario: "amount" }) },
  { code: "SBX-4002", kind: "decline", http: "201", meaning: "Declined by the issuer.", how: "Test card 4000 0000 0000 0002, scenario decline, or scenario amount with cents .02.", try: P({ amount: 10.02, scenario: "amount" }) },
  { code: "SBX-4014", kind: "decline", http: "201", meaning: "Invalid card number.", how: "Scenario amount with cents .14.", try: P({ amount: 10.14, scenario: "amount" }) },
  { code: "SBX-4030", kind: "decline", http: "201", meaning: "3-D Secure authentication failed.", how: "Scenario amount with cents .32, or the 3-D Secure test card for a failed authentication.", try: P({ amount: 10.32, scenario: "amount" }) },
  { code: "SBX-4032", kind: "decline", http: "201", meaning: "Authentication rejected by the issuer. Do not retry with this card.", how: "Scenario amount with cents .37, or the matching 3-D Secure test card.", try: P({ amount: 10.37, scenario: "amount" }) },
  { code: "SBX-4051", kind: "decline", http: "201", meaning: "Insufficient funds.", how: "Test card 4000 0000 0000 9995, or scenario amount with cents .51.", try: P({ amount: 10.51, scenario: "amount" }) },
  { code: "SBX-4054", kind: "decline", http: "201", meaning: "Card expired.", how: "Test card 4000 0000 0000 0069, or scenario amount with cents .54.", try: P({ amount: 10.54, scenario: "amount" }) },
  { code: "SBX-4220", kind: "request", http: "422", meaning: "The parent transaction did not succeed, so it cannot be captured, refunded or voided.", how: "Send a refund whose parent_transaction_id is a declined payment." },
  { code: "SBX-4221", kind: "request", http: "422", meaning: "The parent transaction is already voided.", how: "Void a payment, then try to refund or capture it." },
  { code: "SBX-4222", kind: "request", http: "422", meaning: "capture-authorization needs an authorization as its parent.", how: "Capture against a purchase." },
  { code: "SBX-4223", kind: "request", http: "422", meaning: "The capture is more than the uncaptured balance.", how: "Capture more than the authorised amount." },
  { code: "SBX-4224", kind: "request", http: "422", meaning: "A refund needs a purchase, debit or capture as its parent.", how: "Refund an authorization directly." },
  { code: "SBX-4225", kind: "request", http: "422", meaning: "The refund is more than the refundable balance.", how: "Refund more than the payment, or more than what is left after earlier refunds and disputes." },
  { code: "SBX-4226", kind: "request", http: "422", meaning: "Refunds and voids cannot be voided.", how: "Void a refund." },
  { code: "SBX-4227", kind: "request", http: "422", meaning: "The authorization was already captured, so refund the capture instead.", how: "Void an authorization after capturing it." },
  { code: "SBX-4228", kind: "request", http: "422", meaning: "The transaction was already refunded, so it can no longer be voided.", how: "Void a purchase after refunding part of it." },
  { code: "SBX-4229", kind: "request", http: "422", meaning: "The parent used a different payment method.", how: "Refund a card payment with method paypal." },
  { code: "SBX-4230", kind: "request", http: "422", meaning: "Disputes are available for card payments only.", how: "Open a dispute on a non-card payment." },
  { code: "SBX-4231", kind: "request", http: "422", meaning: "Only a successful purchase or capture can be disputed.", how: "Open a dispute on a declined payment." },
  { code: "SBX-4232", kind: "request", http: "422", meaning: "The dispute amount is more than the disputable balance.", how: "Dispute more than the payment minus refunds." },
  { code: "SBX-4233", kind: "request", http: "422", meaning: "The transaction is disputed, so it can no longer be voided.", how: "Void a payment after opening a dispute on it." },
  { code: "SBX-4234", kind: "request", http: "422", meaning: "The transaction was already cleared in a settlement, so refund it instead.", how: "Void a payment after it was included in a settlement." },
  { code: "SBX-4240", kind: "request", http: "422", meaning: "The agreement is not active, so no more merchant-initiated payments are allowed.", how: "Charge an agreement after cancelling it." },
  { code: "SBX-4242", kind: "request", http: "422", meaning: "All instalments have been collected.", how: "Charge an instalment agreement more times than its count." },
  { code: "SBX-5000", kind: "injected", http: "your choice", meaning: "A gateway error injected by your failure script. No payment is created.", how: "Add a rule with http_error to your script (Script tab)." },
  { code: "SBX-5040", kind: "timeout", http: "504", meaning: "Gateway timeout: the outcome is unknown. Wait for the webhook or poll before retrying.", how: "Test card 4000 0000 0000 0408, scenario timeout, or scenario amount with cents .40.", try: P({ amount: 10.4, scenario: "amount" }) },
];
const AMOUNT_TABLE = [[".02", "decline", "SBX-4002"], [".14", "invalid card", "SBX-4014"], [".31", "3-D Secure frictionless success", "SBX-2000"], [".32", "3-D Secure authentication failed", "SBX-4030"], [".33", "3-D Secure challenge", "SBX-2020"], [".34", "authentication attempted", "SBX-2000"], [".36", "authentication unavailable", "SBX-2002"], [".37", "authentication rejected", "SBX-4032"], [".40", "gateway timeout", "SBX-5040"], [".51", "insufficient funds", "SBX-4051"], [".54", "card expired", "SBX-4054"]];
module.exports = { CODES, AMOUNT_TABLE };
