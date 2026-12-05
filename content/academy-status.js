"use strict";
// Course status after the depth review (5 December 2026).
// superseded: a short early course whose topic is now covered in depth by a flagship course.
//   The old course stays reachable, keeps progress and certificates, but is hidden from the main lists and paths.
// companion: a short course tied to a lab; it stays listed as a practice guide next to a flagship.
const SUPERSEDED = {
  "card-payments": "card-payment-deep-dive",
  "settlement": "card-payment-deep-dive",
  "three-d-secure": "card-payment-deep-dive",
  "payment-rails": "bank-payments-deep-dive",
  "account-to-account-payments": "bank-payments-deep-dive",
  "iso20022-basics": "bank-payments-deep-dive",
  "disputes": "disputes-fraud-risk",
  "fraud-and-risk": "disputes-fraud-risk",
  "ecommerce-risk-ops": "disputes-fraud-risk",
};
const COMPANION = {
  "chargeback-journey": "disputes-fraud-risk",
  "fees-clearing-reconciliation": "settlement-reconciliation-finance",
  "merchant-risk": "acquiring-operations",
  "3ds-assurance": "card-payment-deep-dive",
  "transaction-types": "card-payment-deep-dive",
};
const FLAGSHIPS = ["card-payment-deep-dive", "bank-payments-deep-dive", "acquiring-operations", "disputes-fraud-risk", "settlement-reconciliation-finance", "instant-payments-open-banking"];
module.exports = function (courses) {
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]));
  for (const [id, to] of Object.entries(SUPERSEDED)) { if (!byId[id] || !byId[to]) throw new Error("academy-status: unknown course " + id + " or " + to); byId[id].status = "superseded"; byId[id].replacedBy = to; (byId[to].supersedes = byId[to].supersedes || []).push(id); }
  for (const [id, to] of Object.entries(COMPANION)) { if (!byId[id] || !byId[to]) throw new Error("academy-status: unknown course " + id + " or " + to); byId[id].status = "companion"; byId[id].companionOf = to; }
  for (const id of FLAGSHIPS) { if (!byId[id]) throw new Error("academy-status: missing flagship " + id); byId[id].status = "flagship"; }
  for (const c of courses) if (!c.status) c.status = "standalone";
};
