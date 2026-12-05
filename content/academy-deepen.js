"use strict";
// Deepening of standalone and companion courses (wave 1, December 2026). Each spec keeps the lesson ids,
// order, lab tasks and quiz positions of the original course. Existing lessons are rewritten longer, new
// lessons are appended at the end, and extra quiz questions are appended.
const SPECS = ["transaction-types", "payments-capstone", "payouts-for-platforms", "bits-bytes-and-tlv", "api-security", "payment-requirements", "recurring", "tokenization", "card-present", "qr-payments", "ussd-mobile-money", "chip-data-bits-and-requests", "terminal-messaging", "pos-acquiring", "pin-security-journey", "payment-cryptography", "messaging-formats", "card-account-lifecycle", "buy-now-pay-later", "mobile-wallets-hce", "merchant-risk", "ai-in-payments", "api-testing", "troubleshooting-casebook", "fees-clearing-reconciliation", "3ds-assurance", "chargeback-journey"];
module.exports = function (courses) {
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]));
  for (const name of SPECS) {
    const s = require("./deepen/" + name);
    const c = byId[s.id];
    if (!c) throw new Error("deepen: unknown course " + s.id);
    for (const [i, md] of Object.entries(s.replace || {})) { if (!c.lessons[+i]) throw new Error("deepen: no lesson " + i + " in " + s.id); c.lessons[+i].md = md; }
    for (const l of s.append || []) c.lessons.push({ title: l.title, md: l.md });
    for (const q of s.quiz || []) {
      // Spread the correct answer across positions (deterministic), so the right option is not usually the second one.
      const opts = q[1].slice(), n = opts.length;
      let h = 0; for (const ch of s.id + "|" + q[0]) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const to = h % n, from = q[2];
      [opts[from], opts[to]] = [opts[to], opts[from]];
      c.quiz.push({ q: q[0], options: opts, answer: to, why: q[3] });
    }
    if (s.minutes) c.minutes = s.minutes;
    if (s.summary) c.summary = s.summary;
  }
};
