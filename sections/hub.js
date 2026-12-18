"use strict";
// Labs hub: one page that lists every lab with its topic, level and the course and guide that go with it.
module.exports = function ({ html, UI, esc }) {
  const G = [
    { h: "Flagship", items: [
      ["/labs/3ds", "3DS Assurance", "Intermediate", "Explore every 3-D Secure flow, play the issuer, tune a merchant strategy and check your readiness.", "3ds-assurance", "how-emv-3d-secure-works"],
    ] },
    { h: "Core sandbox", items: [
      ["/labs", "Payment Labs", "Beginner", "A sandbox gateway with a real API: payments, declines, 3-D Secure, webhooks, disputes, settlement.", "card-payments", "getting-started"],
      ["/labs/controls", "Card controls and idempotency", "Intermediate", "Spending controls, retries and duplicate protection.", "api-security", "idempotency-and-retries"],
      ["/labs/tokens", "Tokenization", "Intermediate", "Swap card numbers for tokens and see what each one can do.", "tokenization", "tokenization"],
      ["/labs/multicurrency", "Multi-currency card", "Intermediate", "Shop for a currency conversion, then spend from a card with five balances and watch it hunt for the cheapest one.", "smart-routing-multicurrency", null],
      ["/labs/routing", "Intelligent routing", "Advanced", "Compare least-cost and risk-adjusted routing across four fictional routes: cost, approval, fraud and disputes.", "smart-routing-multicurrency", null],
      ["/labs/hce", "Cloud payments (HCE)", "Intermediate", "Simulate a phone wallet with limited-use keys, replay and clone checks, key refills and suspension.", "mobile-wallets-hce", "hce-wallets-limited-use-keys"],
    ] },
    { h: "Risk and fraud", items: [
      ["/labs/risk", "Risk engine", "Intermediate", "Score payments, set thresholds and weigh approvals against fraud.", "fraud-and-risk", "risk-and-fraud"],
      ["/labs/evidence", "Dispute evidence pack", "Intermediate", "Build an evidence pack for a chargeback, get it scored and see the ruling.", "disputes", "chargeback-defence-and-evidence"],
      ["/labs/kpis", "Payment KPIs", "Intermediate", "Authorisation rate, fraud rate, chargeback ratio and what moves them.", "ecommerce-risk-ops", "ecommerce-fraud-schemes"],
    ] },
    { h: "Cards in the real world", items: [
      ["/labs/types", "Transaction types", "Beginner", "Every card transaction type on a debit side and a credit side, with ledgers and a sequence runner.", "transaction-types", "debit-and-credit-transaction-types"],
      ["/labs/acquiring", "POS acquiring and certification", "Advanced", "Terminals, chip decisions and certification tests.", "pos-acquiring", "pos-acquiring-and-certification"],
      ["/labs/terminal", "Terminal messaging", "Advanced", "Authorisation, reversal, void, tip adjustment and batch close.", "terminal-messaging", "terminal-messages-and-batches"],
      ["/labs/scenarios", "Saved scenarios", "Intermediate", "Save API test scenarios with expected results, run them, and run the same checks in CI.", "api-testing", "testing-a-payments-api-with-saved-scenarios"],
      ["/decline-codes", "Decline and status codes", "Beginner", "Every code the test API returns, with magic amounts and ways to trigger each one.", "api-testing", "testing-a-payments-api-with-saved-scenarios"],
      ["/labs/encoding", "Bits, bytes and hex", "Beginner", "Convert between text, hex, binary, packed decimal, ASCII and EBCDIC.", "bits-bytes-and-tlv", "bits-bytes-and-hex-for-payments"],
      ["/labs/clock", "Test clock", "Intermediate", "Move your test account forward in time to see dispute deadlines, reviews and settlement days arrive.", "disputes", "chargeback-defence-and-evidence"],
      ["/labs/statusbits", "Status bits", "Intermediate", "Read an invented two byte check word flag by flag and see what a simple rule decides.", "chip-data-bits-and-requests", "reading-status-bits-and-building-requests"],
      ["/labs/builder", "Request builder", "Intermediate", "Build tag, length, value data by hand, the reverse of the TLV decoder.", "chip-data-bits-and-requests", "reading-status-bits-and-building-requests"],
      ["/labs/pin", "PIN journey", "Intermediate", "Follow a test PIN through a toy PIN block, hop by hop, and verify it with a stored offset.", "pin-security-journey", "pin-block-and-pin-offset-explained"],
      ["/labs/chargeback-journey", "Chargeback journey", "Intermediate", "Step through a chargeback across five parties, run a sandbox dispute and see layered deadlines.", "chargeback-journey", "chargeback-journey-and-costs"],
      ["/labs/chargeback-cost", "Chargeback cost", "Beginner", "Work out what chargebacks cost, see the ratio on a gauge and compare a refund with fighting.", "chargeback-journey", "chargeback-journey-and-costs"],
      ["/labs/evidence-match", "Evidence matcher", "Intermediate", "Pick the evidence that answers each chargeback claim and leave out what does not.", "chargeback-journey", "chargeback-journey-and-costs"],
      ["/labs/chargeback-myths", "Chargeback myths", "Beginner", "Ten true-or-false beliefs about chargebacks, with the real answers.", "chargeback-journey", "chargeback-journey-and-costs"],
      ["/labs/chargeback-checklist", "Prevention checklist", "Beginner", "A one-page checklist of what prevents chargebacks at four stages, with a download.", "chargeback-journey", "chargeback-journey-and-costs"],
      ["/labs/iso20022", "ISO 20022", "Intermediate", "Explore a simplified credit transfer with real element names, map old fields and find faults.", "iso20022-basics", "iso-20022-for-beginners"],
      ["/labs/rails", "Payment rails atlas", "Beginner", "Compare eleven payment rails around the world and pick the right one for ten real cases.", "payment-rails", "payment-rails-compared"],
      ["/labs/spec-starter", "Spec starter", "Beginner", "Turn a few choices into a requirements skeleton with Given/When/Then criteria, and save matching test scenarios.", "payment-requirements", "writing-payment-requirements"],
      ["/labs/interview-prep", "Interview prep", "Beginner", "Question cards, glossary cards and a mock interview for payments roles, with model answers and key points.", "card-payments", "payments-interview-preparation"],
      ["/labs/casebook", "Troubleshooting casebook", "Intermediate", "Read invented traces, work out what went wrong, and download a troubleshooting flowchart.", "troubleshooting-casebook", "troubleshooting-a-payment-step-by-step"],
      ["/labs/tlv", "TLV decoder", "Beginner", "Decode tag-length-value data into a tree and practise reading tags and lengths.", "bits-bytes-and-tlv", "bits-bytes-and-hex-for-payments"],
      ["/labs/messages", "Messaging explorer", "Intermediate", "Build and read card messages field by field, compare with XML-style documents and find the fault in broken messages.", "messaging-formats", "reading-card-messages-bitmaps-and-fields"],
      ["/labs/issuer", "Wallet provisioning, issuer view", "Advanced", "How an issuer decides whether to add a card to a phone.", "tokenization", "wallet-provisioning-issuer-view"],
      ["/labs/agents", "Agent payments", "Advanced", "Let an AI agent pay within mandates and limits.", "ai-in-payments", "agentic-payments"],
    ] },
    { h: "Money movement", items: [
      ["/labs/fees", "Fees", "Intermediate", "Build an interchange fee and compare pricing models.", "fees-clearing-reconciliation", "how-interchange-and-fees-work"],
      ["/labs/payouts", "Payouts", "Intermediate", "Pay marketplace sellers: balances, delays, reserves, chargebacks and negative balances.", "payouts-for-platforms", "how-marketplace-payouts-work"],
      ["/labs/clearing", "Clearing and reconciliation", "Intermediate", "Send clearing files, read the settlement advice and reconcile it.", "fees-clearing-reconciliation", "clearing-settlement-advice-and-reconciliation"],
    ] },
    { h: "Issuing and credit", items: [
      ["/labs/account", "Card account lifecycle", "Intermediate", "Run a credit card account through monthly cycles: interest, grace, minimum payments, fees, delinquency and open-to-buy.", "card-account-lifecycle", "credit-card-account-lifecycle"],
      ["/labs/bnpl", "Buy now, pay later", "Intermediate", "Build instalment plans, miss payments, return goods and test affordability and stacking.", "buy-now-pay-later", "how-buy-now-pay-later-works"],
    ] },
    { h: "Risk and operations", items: [
      ["/labs/merchant-risk", "Merchant risk", "Advanced", "Score a merchant at onboarding, apply a policy, monitor day by day, tune thresholds and check model drift.", "merchant-risk", "merchant-risk-onboarding-and-monitoring"],
      ["/labs/data", "Practice datasets", "Intermediate", "Download invented merchant, transaction and chargeback data and answer ten analysis questions.", "ecommerce-risk-ops", "analysing-payment-data-first-questions"],
    ] },
    { h: "Security and keys", items: [
      ["/labs/crypto", "Cryptography", "Advanced", "Run card verification value, PIN verification value, PIN block and chip cryptogram operations, and compare offline authentication methods.", "payment-cryptography", "how-card-verification-values-work"],
    ] },
    { h: "Beyond cards", items: [
      ["/labs/qr", "QR payments", "Beginner", "Build and take apart a QR payment code and judge seven scans.", "qr-payments", "how-qr-payments-work"],
      ["/labs/transfers", "Account-to-account transfers", "Intermediate", "Batch and instant bank transfers, direct debit and transfer scams.", "account-to-account-payments", "account-to-account-payments"],
      ["/labs/ussd", "USSD mobile money", "Beginner", "A feature-phone menu, agents, lost replies and SIM swap.", "ussd-mobile-money", "ussd-and-mobile-money"],
    ] },
  ];
  const card = (x) => `<a class="panel lab" href="${x[0]}"><span class="lvl">${esc(x[2])}</span><strong>${esc(x[1])}</strong><span class="d">${esc(x[3])}</span><span class="rel">Course: <u>${esc(x[4].replace(/-/g, " "))}</u></span></a>`;
  function page() {
    const body = `<style>.lab{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:inherit}.lab:hover{border-color:var(--accent,#3b6cff)}.lab .lvl{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--mute,#5b6478)}.lab .d{color:var(--mute,#5b6478);font-size:15px}.lab .rel{font-size:13px;color:var(--mute,#5b6478)}.lab strong{font-size:18px}.lab .rel u{display:inline-block;text-decoration:none}.lab .rel u::first-letter{text-transform:uppercase}</style><div class="wrap"><h1>All labs</h1>
<p class="lede">Every lab on Zanboxx in one place. Each is a safe simulation with test data only, and each has a course and a guide that explain what you are seeing. New here? Start with the core sandbox, then follow the topic you care about.</p>
${G.map((g) => `<h2>${esc(g.h)}</h2><div class="grid">${g.items.map(card).join("")}</div>`).join("")}
<p class="hint">Courses are on the <a href="/academy">Academy</a> and guides in the <a href="/knowledge">Knowledge Centre</a>. Every lab links to its own course and guide at the bottom of the page.</p></div>`;
    return UI.shell({ title: "All labs – Zanboxx", description: "Every Zanboxx lab in one place, with its level and the course and guide that go with it.", active: "labs", body });
  }
  return { async handle(req, res, path, m) { if (m === "GET" && path === "/labs/all") { html(res, 200, page()); return true; } return false; } };
};
