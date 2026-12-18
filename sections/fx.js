"use strict";
// Multi-currency card lab: a rate board with several (invented) conversion desks, quote locks, and a card with balances in five
// currencies that "hunts" for the cheapest balance to spend when the shop's currency is short. All rates, fees and balances are invented
// teaching numbers; there is no live market data and no real money.
module.exports = function ({ html, ctx, UI, esc }) {
  const crypto = require("crypto");
  const { send, bad, readBody, save } = ctx;
  const CUR = ["EUR", "USD", "GBP", "PLN", "JPY"];
  const BASE = { EUR: 1, USD: 1.1, GBP: 0.85, PLN: 4.3, JPY: 160 }; // units of each currency per 1 EUR (invented)
  const TIER_BP = { EUR: 35, USD: 35, GBP: 40, PLN: 60, JPY: 80 }; // wallet conversion markup by currency; a pair uses the larger of the two
  const DESKS = [{ id: "desk-one", name: "Rate Desk One", bp: 60, flat_eur: 0 }, { id: "desk-two", name: "Rate Desk Two", bp: 25, flat_eur: 0.4 }, { id: "desk-three", name: "Rate Desk Three", bp: 110, flat_eur: 0 }];
  const DCC_BP = 350; // the shop's own "pay in your currency" conversion markup (invented)
  const START = () => ({ EUR: 400, USD: 250, GBP: 0, PLN: 800, JPY: 0 });
  const MAX_AMT = 1e6, MAX_LOG = 12, MAX_LOCKS = 20;
  const dec = (c) => (c === "JPY" ? 0 : 2), pw = (c) => 10 ** dec(c);
  const roundC = (x, c) => Math.round(x * pw(c) + 1e-9) / pw(c), floorC = (x, c) => Math.floor(x * pw(c) + 1e-9) / pw(c), ceilC = (x, c) => Math.ceil(x * pw(c) - 1e-9) / pw(c);
  const fx = (acc) => (acc.fx = acc.fx || { tick: 0, quotes: {}, did: {} });
  const mw = (acc) => (acc.mcw = acc.mcw || { balances: START(), policy: { strategy: "cheapest", order: CUR.slice(), allow_conversion: true, home_currency: "EUR" }, did: {}, log: [] });
  const rate = (acc, c) => (c === "EUR" ? 1 : BASE[c] * (1 + 0.012 * Math.sin(fx(acc).tick * 1.7 + CUR.indexOf(c) * 2.1)));
  const mid = (acc, from, to) => rate(acc, to) / rate(acc, from); // units of `to` per 1 `from`
  const cur = (v, name) => { const c = String(v || "").toUpperCase(); if (!CUR.includes(c)) throw bad(400, "invalid_request", `${name} must be one of ${CUR.join(", ")}`); return c; };
  const amt = (v, c, name) => { const n = Number(v); if (!Number.isFinite(n) || n <= 0 || n > MAX_AMT) throw bad(400, "invalid_request", `${name} must be a number above 0 and up to ${MAX_AMT}`); const r = roundC(n, c); if (r <= 0) throw bad(400, "invalid_request", `${name} is too small for ${c}`); return r; };
  const pairBp = (a, b) => Math.max(TIER_BP[a], TIER_BP[b]);
  const eur = (acc, n, c) => n / rate(acc, c);

  function deskQuote(acc, d, from, to, amount) {
    const m = mid(acc, from, to), fee = roundC(d.flat_eur * rate(acc, from), from), net = amount - fee;
    if (net <= 0) return null;
    const got = floorC(net * m * (1 - d.bp / 1e4), to), costFrom = amount - got / m;
    return { desk: d.id, name: d.name, markup_bp: d.bp, flat_fee: fee, receive: got, rate_mid: Number(m.toFixed(6)), rate_offered: Number((got / amount).toFixed(6)), cost: Number(costFrom.toFixed(4)), cost_pct: Number(((costFrom / amount) * 100).toFixed(3)) };
  }
  const board = (acc, from, to, amount) => DESKS.map((d) => deskQuote(acc, d, from, to, amount)).filter(Boolean).sort((a, b) => b.receive - a.receive);

  // The currency hunt: how to cover a charge of `m` in currency `c` from the card's balances.
  function plan(acc, c, m, presentment) {
    const w = mw(acc), P = w.policy, bal = { ...w.balances }, out = { charge_currency: c, charge_amount: m, presentment: "local", dcc: null, legs: [], remaining: 0, ok: false, reason: null, total_cost_eur: 0 };
    let chargeC = c, chargeAmt = m;
    if (presentment === "dcc" && c !== P.home_currency) {
      const H = P.home_currency, fair = m * mid(acc, c, H), billed = ceilC(fair * (1 + DCC_BP / 1e4), H);
      chargeC = H; chargeAmt = billed; out.presentment = "dcc"; out.charge_currency = H; out.charge_amount = billed;
      out.dcc = { shop_amount: m, shop_currency: c, markup_bp: DCC_BP, fair_amount: roundC(fair, H), extra: roundC(billed - fair, H), extra_eur: Number(eur(acc, billed - fair, H).toFixed(4)) };
      out.total_cost_eur += out.dcc.extra_eur;
    }
    let rest = chargeAmt;
    const own = Math.min(bal[chargeC], rest);
    if (own > 0) { out.legs.push({ type: "native", currency: chargeC, debited: roundC(own, chargeC), covers: roundC(own, chargeC), markup_bp: 0, cost_eur: 0 }); rest = roundC(rest - own, chargeC); bal[chargeC] = roundC(bal[chargeC] - own, chargeC); }
    if (rest > 0 && !P.allow_conversion) { out.remaining = rest; out.reason = "conversion_disabled"; return out; }
    if (rest > 0) {
      let cands = CUR.filter((x) => x !== chargeC && bal[x] > 0);
      if (P.strategy === "cheapest") cands.sort((a, b) => pairBp(a, chargeC) - pairBp(b, chargeC) || eur(acc, bal[b], b) - eur(acc, bal[a], a));
      else if (P.strategy === "largest_balance") cands.sort((a, b) => eur(acc, bal[b], b) - eur(acc, bal[a], a));
      else cands.sort((a, b) => P.order.indexOf(a) - P.order.indexOf(b));
      for (const x of cands) {
        if (rest <= 0) break;
        const bp = pairBp(x, chargeC), xPerC = mid(acc, chargeC, x), canCover = floorC((bal[x] * (1 - bp / 1e4)) / xPerC, chargeC), legC = Math.min(rest, canCover);
        if (legC <= 0) continue;
        const debit = Math.min(bal[x], ceilC((legC * xPerC) / (1 - bp / 1e4), x)), costC = debit / xPerC - legC, costE = Number(eur(acc, costC, chargeC).toFixed(4));
        out.legs.push({ type: "converted", currency: x, debited: debit, covers: roundC(legC, chargeC), rate_mid: Number((1 / xPerC).toFixed(6)), markup_bp: bp, cost_eur: costE });
        out.total_cost_eur += costE; rest = roundC(rest - legC, chargeC); bal[x] = roundC(bal[x] - debit, x);
      }
    }
    out.remaining = rest; out.total_cost_eur = Number(out.total_cost_eur.toFixed(4));
    if (rest > 0) { out.reason = "insufficient_funds"; return out; }
    out.ok = true; return out;
  }
  const bals = (acc) => { const w = mw(acc); return CUR.map((c) => ({ currency: c, balance: w.balances[c], eur: Number(eur(acc, w.balances[c], c).toFixed(2)) })); };
  const logw = (w, ev, detail) => { w.log.unshift({ at: new Date().toISOString().slice(11, 19), ev, detail }); if (w.log.length > MAX_LOG) w.log.length = MAX_LOG; };
  const f = (n, c) => Number(n).toFixed(dec(c));

  function page() {
    const opts = CUR.map((c) => `<option>${c}</option>`).join("");
    const body = `<style>.k select,.k input{width:auto;display:inline-block}.t td,.t th{padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top}.good{color:#1b7a3d}.bad{color:#b3261e}.mono{font-family:ui-monospace,Menlo,monospace}.best{background:rgba(61,220,151,.14)}</style>
<div class="crumbs"><a href="/labs">Payment Labs</a> / Multi-currency card</div><h1>Multi-currency card lab</h1>
<p class="lede">One card, several currency balances. When you pay in a currency you hold, nothing is converted. When you do not, the card <strong>hunts</strong> through your other balances for the cheapest way to cover the bill. All rates, fees and balances here are <strong>invented</strong>: there is no live market and no real money.</p>
<div class="panel k"><strong>1. Rate board: shop around for a conversion</strong><p>Convert <input id="fa" size="7" value="1000"> <select id="ff">${opts}</select> to <select id="ft"><option>USD</option><option>EUR</option><option>GBP</option><option>PLN</option><option>JPY</option></select> <button class="primary" type="button" id="qt">Get quotes</button> <button type="button" id="mv">Move the market</button></p>
<div id="bd" class="hint">Press Get quotes. Each desk charges a markup on the middle rate and sometimes a flat fee.</div><p><label>Lock for <input id="ttl" size="3" value="30"> seconds</label> <button type="button" id="ac">Accept the best quote</button> <span id="qm" class="hint"></span></p></div>
<div class="panel k"><strong>2. Your card balances</strong><div id="bl" class="hint">Loading…</div>
<p>Top up <select id="tc">${opts}</select> <input id="tm" size="7" value="100"> <button type="button" id="tu">Top up</button> <button type="button" id="rs">Reset to the starting balances</button></p>
<p>When the shop's currency is short, spend from <select id="st"><option value="cheapest">the cheapest balance to convert</option><option value="order">my own order</option><option value="largest_balance">the largest balance</option></select> <label><input type="checkbox" id="al" checked> allow conversion</label> Home currency <select id="hm">${opts}</select> <button type="button" id="sp">Save the card settings</button> <span id="pm" class="hint"></span></p></div>
<div class="panel k"><strong>3. Pay at a shop abroad</strong><p>Shop bills <input id="am" size="8" value="120"> <select id="sc"><option>USD</option><option>EUR</option><option>GBP</option><option>PLN</option><option>JPY</option></select> The till offers <select id="pr"><option value="local">to charge in the shop's currency</option><option value="dcc">to charge in your home currency (shop converts)</option></select> <button type="button" id="pv">Preview the hunt</button> <button class="primary" type="button" id="pay">Pay</button></p><div id="res" class="hint"></div></div>
<div class="panel"><strong>4. Card log</strong><div id="lg" class="hint">Nothing yet.</div></div>
<p class="hint">Related: <a href="/academy/courses/smart-routing-multicurrency">Smart routing and multi-currency cards course</a>, <a href="/labs/routing">Routing lab</a>, <a href="/labs">Payment Labs</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var DEC={JPY:0};function fm(n,c){return Number(n).toFixed(c==="JPY"?0:2);}
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
var lastQ=null;
function showBoard(b){var rows=b.quotes.map(function(q,i){return '<tr'+(i===0?' class="best"':'')+'><td>'+Z.esc(q.name)+'</td><td class="mono">'+fm(q.receive,b.to)+' '+b.to+'</td><td>'+q.markup_bp/100+'% + fee '+fm(q.flat_fee,b.from)+'</td><td>'+q.cost_pct+'%</td></tr>';}).join("");
$('bd').innerHTML='<table class="t"><tr><th>Desk</th><th>You receive</th><th>Markup and fee</th><th>Real cost</th></tr>'+rows+'</table><p class="hint">Middle rate '+b.quotes[0].rate_mid+' · market tick '+b.tick+' · '+Z.esc(b.note)+'</p>';}
$('qt').onclick=async function(){var r=await call('POST','/v1/fx/quote',{from:$('ff').value,to:$('ft').value,amount:Number($('fa').value),ttl_seconds:Number($('ttl').value)});if(r.status!==201){$('bd').textContent=Z.msg(r);return;}lastQ=r.body;showBoard(r.body);$('qm').textContent='Best quote locked until '+r.body.valid_until.slice(11,19)+' UTC.';};
$('mv').onclick=async function(){var r=await call('POST','/v1/fx/market/move');$('qm').textContent=r.status===200?'Market moved to tick '+r.body.tick+'. Quote again to see the new rates.':Z.msg(r);};
$('ac').onclick=async function(){if(!lastQ){$('qm').textContent='Get quotes first.';return;}var r=await call('POST','/v1/fx/quotes/'+lastQ.quote_id+'/accept');$('qm').innerHTML=r.status===200?'<span class="good">Converted '+fm(r.body.from_amount,r.body.from)+' '+r.body.from+' to '+fm(r.body.to_amount,r.body.to)+' '+r.body.to+' at '+Z.esc(r.body.desk)+'.</span>':'<span class="bad">'+Z.esc(Z.msg(r))+'</span>';};
async function refresh(){var r=await call('GET','/v1/multicurrency');if(r.status!==200)return;var b=r.body;
$('bl').innerHTML='<table class="t"><tr><th>Currency</th><th>Balance</th><th>About in EUR</th></tr>'+b.balances.map(function(x){return '<tr><td>'+x.currency+'</td><td class="mono">'+fm(x.balance,x.currency)+'</td><td class="mono">'+x.eur.toFixed(2)+'</td></tr>';}).join("")+'</table>';
$('st').value=b.policy.strategy;$('al').checked=b.policy.allow_conversion;$('hm').value=b.policy.home_currency;
$('lg').innerHTML=b.log.length?b.log.map(function(x){return '<div>'+Z.esc(x.at)+' · <strong>'+Z.esc(x.ev)+'</strong> '+Z.esc(x.detail)+'</div>';}).join(""):'Nothing yet.';}
function show(r,done){if(r.status!==200){$('res').textContent=Z.msg(r);return;}var p=r.body;var h='<p>'+(p.ok?'<span class="good">'+(done?'Approved':'Would be approved')+'</span>':'<span class="bad">'+(done?'Declined':'Would be declined')+': '+Z.esc(p.reason)+'</span>')+' · charged in <strong>'+p.charge_currency+'</strong> '+fm(p.charge_amount,p.charge_currency)+(p.presentment==="dcc"?' (the shop converted for you)':'')+'</p>';
if(p.dcc)h+='<p class="hint">Shop conversion markup '+(p.dcc.markup_bp/100)+'%: you pay '+fm(p.dcc.extra,p.charge_currency)+' '+p.charge_currency+' (about '+p.dcc.extra_eur.toFixed(2)+' EUR) more than the middle rate.</p>';
h+='<table class="t"><tr><th>Leg</th><th>Balance used</th><th>Covers</th><th>Markup</th><th>Cost (EUR)</th></tr>'+p.legs.map(function(l){return '<tr><td>'+(l.type==='native'?'Same currency':'Converted')+'</td><td class="mono">'+fm(l.debited,l.currency)+' '+l.currency+'</td><td class="mono">'+fm(l.covers,p.charge_currency)+' '+p.charge_currency+'</td><td>'+(l.markup_bp/100)+'%</td><td class="mono">'+l.cost_eur.toFixed(4)+'</td></tr>';}).join("")+'</table><p><strong>Total cost: '+p.total_cost_eur.toFixed(4)+' EUR</strong></p>';
if(p.advice)h+='<p class="hint">'+Z.esc(p.advice)+'</p>';$('res').innerHTML=h;}
function body(){return {currency:$('sc').value,amount:Number($('am').value),presentment:$('pr').value,merchant:'shop-abroad'};}
$('pv').onclick=async function(){show(await call('POST','/v1/multicurrency/preview',body()),false);};
$('pay').onclick=async function(){show(await call('POST','/v1/multicurrency/spend',body()),true);refresh();};
$('tu').onclick=async function(){var r=await call('POST','/v1/multicurrency/topup',{currency:$('tc').value,amount:Number($('tm').value)});$('pm').textContent=r.status===200?'Topped up.':Z.msg(r);refresh();};
$('rs').onclick=async function(){await call('POST','/v1/multicurrency/reset');$('pm').textContent='Reset.';refresh();};
$('sp').onclick=async function(){var r=await call('PUT','/v1/multicurrency/policy',{strategy:$('st').value,allow_conversion:$('al').checked,home_currency:$('hm').value});$('pm').textContent=r.status===200?'Saved.':Z.msg(r);refresh();};
if(Z.hasKey())refresh();`;
    return UI.shell({ title: "Multi-currency card lab – Zanboxx", description: "Shop for a currency conversion, then spend from a card with several currency balances and watch it hunt for the cheapest balance.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/multicurrency") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/fx") && !path.startsWith("/v1/multicurrency")) return false;
      const acc = ctx.authed(req), F = fx(acc), W = mw(acc); let mt;
      const NOTE = "All rates, fees and balances are invented teaching numbers.";
      // ---- rate board ----
      if (m === "GET" && path === "/v1/fx") { send(res, 200, { tick: F.tick, did: F.did, currencies: CUR, desks: DESKS, note: NOTE }); return true; }
      if (m === "GET" && path === "/v1/fx/rates") { send(res, 200, { base: "EUR", tick: F.tick, rates: CUR.map((c) => ({ currency: c, per_eur: Number(rate(acc, c).toFixed(6)) })), note: NOTE }); return true; }
      if (m === "POST" && path === "/v1/fx/market/move") { F.tick++; F.did.moved = true; save(acc); send(res, 200, { tick: F.tick }); return true; }
      if (m === "POST" && path === "/v1/fx/quote") {
        const b = await readBody(req), from = cur(b.from, "from"), to = cur(b.to, "to"); if (from === to) throw bad(400, "invalid_request", "from and to must differ");
        const amount = amt(b.amount, from, "amount"), ttl = b.ttl_seconds == null ? 30 : Number(b.ttl_seconds); if (!(ttl >= 1 && ttl <= 120)) throw bad(400, "invalid_request", "ttl_seconds must be 1 to 120");
        const quotes = board(acc, from, to, amount); if (!quotes.length) throw bad(400, "invalid_request", "The amount is too small to cover the fees");
        const id = "fxq_" + crypto.randomBytes(5).toString("hex"), valid = new Date(Date.now() + ttl * 1000).toISOString();
        F.quotes[id] = { from, to, amount, desk: quotes[0].desk, name: quotes[0].name, receive: quotes[0].receive, expires: Date.parse(valid), used: false };
        const ids = Object.keys(F.quotes); while (ids.length > MAX_LOCKS) delete F.quotes[ids.shift()];
        F.did.quoted = true; if (quotes.length > 1 && quotes[0].receive > quotes[quotes.length - 1].receive) F.did.shopped = true; save(acc);
        send(res, 201, { quote_id: id, from, to, amount, tick: F.tick, quotes, best: quotes[0].desk, valid_until: valid, note: NOTE }); return true;
      }
      if (m === "POST" && (mt = path.match(/^\/v1\/fx\/quotes\/(fxq_[a-f0-9]+)\/accept$/))) {
        const q = F.quotes[mt[1]]; if (!q) throw bad(404, "not_found", "No such quote");
        if (q.used) throw bad(409, "already_used", "This quote was already accepted");
        if (Date.now() > q.expires) { F.did.lock_expired = true; save(acc); throw bad(410, "quote_expired", "The rate lock expired. Ask for a new quote."); }
        q.used = true; F.did.accepted = true; save(acc); send(res, 200, { from: q.from, to: q.to, from_amount: q.amount, to_amount: q.receive, desk: q.name }); return true;
      }
      // ---- multi-currency card ----
      if (m === "GET" && path === "/v1/multicurrency") { send(res, 200, { balances: bals(acc), policy: W.policy, log: W.log, did: W.did, eur_total: Number(bals(acc).reduce((s, x) => s + x.eur, 0).toFixed(2)), note: NOTE }); return true; }
      if (m === "POST" && path === "/v1/multicurrency/reset") { W.balances = START(); logw(W, "reset", "starting balances restored"); save(acc); send(res, 200, { reset: true }); return true; }
      if (m === "POST" && path === "/v1/multicurrency/topup") {
        const b = await readBody(req), c = cur(b.currency, "currency"), a = amt(b.amount, c, "amount"); if (W.balances[c] + a > MAX_AMT) throw bad(400, "invalid_request", "That would pass the sandbox balance limit");
        W.balances[c] = roundC(W.balances[c] + a, c); W.did.topped_up = true; logw(W, "topup", `${f(a, c)} ${c}`); save(acc); send(res, 200, { balances: bals(acc) }); return true;
      }
      if (m === "PUT" && path === "/v1/multicurrency/policy") {
        const b = await readBody(req); const strat = b.strategy || W.policy.strategy; if (!["cheapest", "order", "largest_balance"].includes(strat)) throw bad(400, "invalid_request", "strategy must be cheapest, order or largest_balance");
        let order = b.order || W.policy.order; if (!Array.isArray(order) || new Set(order).size !== order.length || order.some((x) => !CUR.includes(x))) throw bad(400, "invalid_request", "order must list distinct supported currencies");
        order = [...order, ...CUR.filter((x) => !order.includes(x))];
        W.policy = { strategy: strat, order, allow_conversion: b.allow_conversion === undefined ? W.policy.allow_conversion : b.allow_conversion !== false, home_currency: b.home_currency ? cur(b.home_currency, "home_currency") : W.policy.home_currency };
        W.did.policy_saved = true; if (strat !== "cheapest") W.did.other_strategy = true; logw(W, "policy", `${strat}, conversion ${W.policy.allow_conversion ? "on" : "off"}, home ${W.policy.home_currency}`); save(acc); send(res, 200, W.policy); return true;
      }
      if (m === "POST" && (path === "/v1/multicurrency/preview" || path === "/v1/multicurrency/spend")) {
        const b = await readBody(req), c = cur(b.currency, "currency"), a = amt(b.amount, c, "amount"), pres = b.presentment === "dcc" ? "dcc" : "local";
        if (b.presentment !== undefined && !["local", "dcc"].includes(b.presentment)) throw bad(400, "invalid_request", "presentment must be local or dcc");
        const p = plan(acc, c, a, pres);
        if (pres === "dcc") { const local = plan(acc, c, a, "local"); p.advice = local.ok ? (local.total_cost_eur < p.total_cost_eur ? `Paying in ${c} would have cost ${(p.total_cost_eur - local.total_cost_eur).toFixed(4)} EUR less than letting the shop convert.` : "Here the shop's conversion was not more expensive than paying in the shop's currency.") : undefined; W.did.dcc_compared = true; }
        if (path.endsWith("/preview")) { W.did.previewed = true; save(acc); send(res, 200, { ...p, preview: true }); return true; }
        if (!p.ok) { if (p.reason === "conversion_disabled") W.did.blocked = true; if (p.reason === "insufficient_funds") W.did.insufficient = true; logw(W, "declined", `${f(a, c)} ${c}: ${p.reason}`); save(acc); send(res, 200, { ...p, approved: false }); return true; }
        for (const l of p.legs) W.balances[l.currency] = roundC(W.balances[l.currency] - l.debited, l.currency);
        const conv = p.legs.some((l) => l.type === "converted"), nat = p.legs.some((l) => l.type === "native");
        if (nat && !conv) W.did.spent_native = true; if (conv) { W.did.converted = true; if (W.policy.strategy === "cheapest") W.did.cheapest_used = true; } if (nat && conv) W.did.split = true;
        logw(W, "approved", `${f(a, c)} ${c}, cost ${p.total_cost_eur.toFixed(4)} EUR, ${p.legs.length} leg${p.legs.length === 1 ? "" : "s"}`); save(acc); send(res, 200, { ...p, approved: true, balances: bals(acc) }); return true;
      }
      return false;
    },
  };
};
