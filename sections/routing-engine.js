"use strict";
// Routing engine for the routing lab. Everything here is invented teaching data: four fictional routes with made-up fees, approval,
// fraud and dispute figures. It shows how a router can weigh acceptance cost against approvals, fraud exposure and dispute economics.
// Merchant settles in EUR. Money is in the payment's currency and the maths treats the sale amount as the merchant's revenue.
const ROUTES = {
  alpha: { id: "alpha", name: "Route Alpha (local debit network)", fee_pct: 0.2, flat: 0.03, approval: 0.955, fraud_bp: 18, dispute_rate: 0.003, dispute_fee: 15, win_rate: 0.3, fx_bp: 0 },
  beta: { id: "beta", name: "Route Beta (global credit network)", fee_pct: 1.6, flat: 0.1, approval: 0.965, fraud_bp: 6, dispute_rate: 0.0035, dispute_fee: 20, win_rate: 0.55, fx_bp: 90 },
  gamma: { id: "gamma", name: "Route Gamma (pay by bank)", fee_pct: 0.3, flat: 0.2, approval: 0.95, fraud_bp: 1, dispute_rate: 0.0002, dispute_fee: 5, win_rate: 0.9, fx_bp: 120 },
  delta: { id: "delta", name: "Route Delta (regional network)", fee_pct: 0.9, flat: 0.05, approval: 0.945, fraud_bp: 10, dispute_rate: 0.0025, dispute_fee: 18, win_rate: 0.45, fx_bp: 60 },
};
const CURRENCIES = ["EUR", "USD", "GBP", "PLN", "JPY"], CARD_TYPES = ["debit", "credit", "prepaid"];
const STRATEGIES = ["least_cost", "max_approval", "risk_adjusted", "weighted"];
const MIXES = {
  everyday_domestic: { title: "Everyday domestic", median: 28, sigma: 0.8, cap: 400, debit: 0.7, credit: 0.25, cross: 0.05, tds: 0.2, ccy: [["EUR", 0.93], ["PLN", 0.07]], fraud_mult: 1 },
  cross_border_heavy: { title: "Cross-border heavy", median: 70, sigma: 0.8, cap: 1500, debit: 0.45, credit: 0.5, cross: 0.55, tds: 0.35, ccy: [["EUR", 0.45], ["USD", 0.25], ["GBP", 0.15], ["PLN", 0.1], ["JPY", 0.05]], fraud_mult: 1.3 },
  high_ticket: { title: "High ticket", median: 600, sigma: 0.6, cap: 5000, debit: 0.3, credit: 0.65, cross: 0.2, tds: 0.5, ccy: [["EUR", 0.85], ["USD", 0.1], ["GBP", 0.05]], fraud_mult: 1.5 },
  risky_digital_goods: { title: "Risky digital goods", median: 15, sigma: 0.7, cap: 200, debit: 0.5, credit: 0.4, cross: 0.4, tds: 0.1, ccy: [["EUR", 0.7], ["USD", 0.2], ["PLN", 0.1]], fraud_mult: 3 },
};
const DEFAULT_POLICY = () => ({ strategy: "risk_adjusted", weights: { cost: 1, lost: 1, fraud: 1, dispute: 1 }, excluded: [], min_approval: 0, cascade: true });
const r4 = (x) => Math.round(x * 1e4) / 1e4, r2 = (x) => Math.round(x * 100) / 100;

function normalize(c) {
  const amount = Number(c.amount), currency = String(c.currency || "EUR").toUpperCase(), card_type = c.card_type || "debit";
  if (!(amount > 0) || amount > 50000) throw new Error("amount must be above 0 and up to 50000");
  if (!CURRENCIES.includes(currency)) throw new Error("currency must be one of " + CURRENCIES.join(", "));
  if (!CARD_TYPES.includes(card_type)) throw new Error("card_type must be one of " + CARD_TYPES.join(", "));
  const fm = c.fraud_mult === undefined ? 1 : Number(c.fraud_mult); if (!(fm >= 0.1 && fm <= 10)) throw new Error("fraud_mult must be 0.1 to 10");
  return { amount: Math.round(amount * 100) / 100, currency, card_type, cross_border: c.cross_border === true, three_ds: c.three_ds === true, fraud_mult: fm };
}

// Expected economics of one route for one payment. Every figure is "leakage" from the sale amount, so
// expected_net = amount - cost - lost sales - fraud - disputes.
function evaluate(ctxIn) {
  const c = normalize(ctxIn), A = c.amount;
  return Object.values(ROUTES).map((R) => {
    let why = null;
    if (R.id === "alpha" && (c.cross_border || c.card_type !== "debit")) why = c.cross_border ? "A local network does not take cross-border cards" : "This route takes debit cards only";
    if (R.id === "gamma" && !["EUR", "PLN"].includes(c.currency)) why = "Pay by bank works for EUR and PLN only";
    if (R.id === "gamma" && A > 5000) why = "Pay by bank is limited to 5,000 per payment";
    const isCard = R.id !== "gamma";
    let pts = 0;
    if (c.cross_border && R.id === "beta") pts -= 1.5; if (c.cross_border && R.id === "delta") pts -= 2;
    if (c.three_ds && isCard) pts -= 1;
    if (A > 500) pts += { alpha: -2, beta: -0.5, gamma: -3, delta: -1.5 }[R.id]; if (A > 2000) pts -= 1;
    if (c.card_type === "credit" && R.id === "beta") pts += 0.5; if (c.card_type === "prepaid" && R.id === "delta") pts -= 1;
    const appr = Math.min(0.995, Math.max(0.5, R.approval + pts / 100));
    const fee = (A * R.fee_pct) / 100 + R.flat, fx = c.currency !== "EUR" ? (A * R.fx_bp) / 1e4 : 0;
    const fraudRate = (R.fraud_bp / 1e4) * c.fraud_mult * (c.cross_border ? 2 : 1) * (A > 500 ? 1.5 : 1) * (c.three_ds && isCard ? 0.4 : 1);
    const shift = c.three_ds && isCard ? 0.8 : 0;
    const dispRate = R.dispute_rate * Math.min(c.fraud_mult, 2);
    const leak = { cost: appr * (fee + fx), lost: (1 - appr) * A, fraud: appr * fraudRate * (1 - shift) * A, dispute: appr * dispRate * (R.dispute_fee + (1 - R.win_rate) * A) };
    const total = leak.cost + leak.lost + leak.fraud + leak.dispute;
    return { id: R.id, name: R.name, eligible: !why, reason_ineligible: why, approval_pct: r2(appr * 100), fee: r4(fee), fx_cost: r4(fx), accept_cost: r4(fee + fx), fraud_rate_bp: r2(fraudRate * 1e4), liability_shifted: shift > 0,
      leakage: { cost: r4(leak.cost), lost_sales: r4(leak.lost), fraud: r4(leak.fraud), disputes: r4(leak.dispute) }, expected_net: r4(A - total), leakage_pct: r2((total / A) * 100), _raw: { leak, appr } };
  });
}

function pick(routes, strategy, policy) {
  const P = policy || DEFAULT_POLICY();
  let el = routes.filter((r) => r.eligible && !P.excluded.includes(r.id)), note = null;
  const floor = el.filter((r) => r.approval_pct >= P.min_approval);
  if (P.min_approval > 0 && floor.length && floor.length < el.length) note = "min_approval removed " + (el.length - floor.length) + " route(s)";
  if (floor.length) el = floor; else if (P.min_approval > 0 && el.length) note = "no route met min_approval, so the best approval is used";
  if (!el.length) return { route: null, ranked: [], note: "No route is allowed for this payment" };
  const W = P.weights, score = {
    least_cost: (r) => r.accept_cost - r.approval_pct * 1e-6, max_approval: (r) => -r.approval_pct + r.accept_cost * 1e-6,
    risk_adjusted: (r) => -r.expected_net,
    weighted: (r) => W.cost * r._raw.leak.cost + W.lost * r._raw.leak.lost + W.fraud * r._raw.leak.fraud + W.dispute * r._raw.leak.dispute,
  }[strategy];
  const ranked = (strategy === "max_approval" && P.min_approval > 0 && !floor.length ? el : el).slice().sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id));
  return { route: ranked[0], ranked, note };
}

function explain(routes, strategy, chosen, runner) {
  if (!chosen) return "No route is allowed for this payment.";
  const base = `${strategy.replace("_", "-")} picks ${chosen.name}: expected net ${chosen.expected_net.toFixed(2)}.`;
  if (!runner) return base + " It is the only route allowed.";
  const dCost = chosen.accept_cost - runner.accept_cost, dAppr = chosen.approval_pct - runner.approval_pct, dNet = chosen.expected_net - runner.expected_net;
  return `${base} Against ${runner.name} it costs ${dCost >= 0 ? dCost.toFixed(3) + " more" : (-dCost).toFixed(3) + " less"} to accept, approves ${Math.abs(dAppr).toFixed(1)} points ${dAppr >= 0 ? "more" : "less"} often, and its expected net is ${dNet >= 0 ? "+" : ""}${dNet.toFixed(2)} ${dNet >= 0 ? "higher" : "lower"}.`;
}

function quote(ctxIn, policy) {
  const P = policy || DEFAULT_POLICY(), c = normalize(ctxIn), routes = evaluate(c), by = {};
  for (const s of STRATEGIES) { const p = pick(routes, s, s === P.strategy ? P : { ...P, strategy: s }); by[s] = p.route ? p.route.id : null; }
  const main = pick(routes, P.strategy, P), free = pick(routes, P.strategy, { ...DEFAULT_POLICY(), weights: P.weights });
  return { context: c, policy: { strategy: P.strategy }, routes: routes.map(({ _raw, ...r }) => r), chosen: main.route ? main.route.id : null, ranking: main.ranked.map((r) => r.id), by_strategy: by,
    guardrail_effect: !!(main.route && free.route && main.route.id !== free.route.id), guardrail_note: main.note,
    why: explain(routes, P.strategy, main.route, main.ranked[1]) };
}

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function genPayment(R, mix) {
  const u1 = Math.max(R(), 1e-9), u2 = R(), z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const amount = Math.min(mix.cap, Math.max(1, Math.round(mix.median * Math.exp(mix.sigma * z) * 100) / 100));
  const t = R(), card_type = t < mix.debit ? "debit" : t < mix.debit + mix.credit ? "credit" : "prepaid";
  let cc = R(), currency = mix.ccy[mix.ccy.length - 1][0]; for (const [k, p] of mix.ccy) { if (cc < p) { currency = k; break; } cc -= p; }
  return { amount, currency, card_type, cross_border: R() < mix.cross, three_ds: R() < mix.tds, fraud_mult: mix.fraud_mult };
}
function simulate(mixId, n, seed, policy) {
  const mix = MIXES[mixId]; if (!mix) throw new Error("mix must be one of " + Object.keys(MIXES).join(", "));
  const R = rng(seed), P = policy || DEFAULT_POLICY(), pays = Array.from({ length: n }, () => genPayment(R, mix)), evals = pays.map((p) => evaluate(p));
  const volume = pays.reduce((s, p) => s + p.amount, 0), out = {};
  for (const s of STRATEGIES) {
    const t = { payments: 0, expected_net: 0, cost: 0, lost_sales: 0, fraud: 0, disputes: 0, approved: 0, share: {} };
    evals.forEach((ev) => { const pk = pick(ev, s, s === P.strategy ? P : { ...P, strategy: s }); const r = pk.route; if (!r) return; const L = r._raw.leak;
      t.payments++; t.expected_net += r.expected_net; t.cost += L.cost; t.lost_sales += L.lost; t.fraud += L.fraud; t.disputes += L.dispute; t.approved += r._raw.appr; t.share[r.id] = (t.share[r.id] || 0) + 1; });
    out[s] = { payments: t.payments, expected_net: r2(t.expected_net), net_pct_of_volume: r2((t.expected_net / volume) * 100), expected_approvals: Math.round(t.approved), approval_rate_pct: r2((t.approved / Math.max(1, t.payments)) * 100),
      leakage: { cost: r2(t.cost), lost_sales: r2(t.lost_sales), fraud: r2(t.fraud), disputes: r2(t.disputes) }, route_share: Object.fromEntries(Object.entries(t.share).map(([k, v]) => [k, r2((v / t.payments) * 100)])) };
  }
  const base = out.least_cost.expected_net; for (const s of STRATEGIES) out[s].vs_least_cost = r2(out[s].expected_net - base);
  return { mix: mixId, title: mix.title, n, seed, volume: r2(volume), strategies: out };
}
module.exports = { ROUTES, MIXES, STRATEGIES, CURRENCIES, CARD_TYPES, DEFAULT_POLICY, normalize, evaluate, pick, quote, simulate, rng };
