"use strict";
// Intelligent routing lab: ranks four fictional routes by acceptance cost, approval rate, fraud exposure and dispute economics.
// All fees, rates and routes are invented teaching numbers. They do not describe any real network or provider.
module.exports = function ({ html, ctx, UI, esc }) {
  const E = require("./routing-engine");
  const { send, bad, readBody, save } = ctx;
  const MAX_LOG = 12;
  const st = (acc) => (acc.route = acc.route || { policy: E.DEFAULT_POLICY(), did: {}, log: [], pays: 0 });
  const logr = (t, ev, detail) => { t.log.unshift({ at: new Date().toISOString().slice(11, 19), ev, detail }); if (t.log.length > MAX_LOG) t.log.length = MAX_LOG; };
  const guard = (fn) => { try { return fn(); } catch (e) { if (e && e.status) throw e; throw bad(400, "invalid_request", e.message); } };
  function parsePolicy(b, base) {
    const P = JSON.parse(JSON.stringify(base)), ids = Object.keys(E.ROUTES);
    if (b.strategy !== undefined) { if (!E.STRATEGIES.includes(b.strategy)) throw bad(400, "invalid_request", "strategy must be one of " + E.STRATEGIES.join(", ")); P.strategy = b.strategy; }
    if (b.weights !== undefined) { if (!b.weights || typeof b.weights !== "object") throw bad(400, "invalid_request", "weights must be an object"); for (const k of ["cost", "lost", "fraud", "dispute"]) if (b.weights[k] !== undefined) { const v = Number(b.weights[k]); if (!(v >= 0 && v <= 10)) throw bad(400, "invalid_request", `weights.${k} must be 0 to 10`); P.weights[k] = v; } }
    if (b.excluded !== undefined) { if (!Array.isArray(b.excluded) || b.excluded.some((x) => !ids.includes(x))) throw bad(400, "invalid_request", "excluded must list route ids: " + ids.join(", ")); P.excluded = [...new Set(b.excluded)]; }
    if (b.min_approval !== undefined) { const v = Number(b.min_approval); if (!(v >= 0 && v <= 99)) throw bad(400, "invalid_request", "min_approval must be 0 to 99"); P.min_approval = v; }
    if (b.cascade !== undefined) P.cascade = b.cascade !== false;
    return P;
  }
  const flags = (t, q, P) => {
    t.did.quoted = true; if (q.by_strategy.least_cost && q.by_strategy.risk_adjusted && q.by_strategy.least_cost !== q.by_strategy.risk_adjusted) t.did.disagree = true;
    if (q.context.cross_border) t.did.cross_border = true; if (q.context.three_ds) t.did.three_ds = true; if (q.guardrail_effect) t.did.guardrail = true;
  };

  function page() {
    const ro = Object.values(E.ROUTES).map((r) => `<tr><td>${esc(r.name)}</td><td>${r.fee_pct}% + ${r.flat}</td><td>${(r.approval * 100).toFixed(1)}%</td><td>${r.fraud_bp} bp</td><td>${(r.dispute_rate * 100).toFixed(2)}%</td></tr>`).join("");
    const mixes = Object.entries(E.MIXES).map(([k, v]) => `<option value="${k}">${esc(v.title)}</option>`).join("");
    const body = `<style>.k select,.k input{width:auto;display:inline-block}.t td,.t th{padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top}.good{color:#1b7a3d}.bad{color:#b3261e}.mono{font-family:ui-monospace,Menlo,monospace}.best{background:rgba(61,220,151,.14)}.dim{opacity:.55}</style>
<div class="crumbs"><a href="/labs">Payment Labs</a> / Intelligent routing</div><h1>Intelligent routing lab</h1>
<p class="lede">A payment can often travel over more than one route. The cheapest route is not always the best one: a route that declines more, lets more fraud through or loses more disputes can cost you more than its low fee saves. This lab compares <strong>least cost</strong> with <strong>risk-adjusted</strong> routing. The four routes are <strong>fictional</strong> and every figure is <strong>invented</strong>.</p>
<div class="panel"><strong>The four routes (invented base figures)</strong><table class="t"><tr><th>Route</th><th>Fee (percent + flat)</th><th>Base approval</th><th>Fraud</th><th>Dispute rate</th></tr>${ro}</table></div>
<div class="panel k"><strong>1. Route one payment</strong><p>Amount <input id="am" size="7" value="80"> <select id="cu"><option>EUR</option><option>USD</option><option>GBP</option><option>PLN</option><option>JPY</option></select> <select id="ct"><option>debit</option><option>credit</option><option>prepaid</option></select> <label><input type="checkbox" id="cb"> cross-border card</label> <label><input type="checkbox" id="td"> 3-D Secure</label> Fraud pressure <select id="fm"><option value="1">normal</option><option value="3">high</option><option value="0.3">low</option></select></p>
<p>Strategy <select id="sg"><option value="risk_adjusted">risk-adjusted</option><option value="least_cost">least cost</option><option value="max_approval">max approval</option><option value="weighted">weighted</option></select> Weights cost <input id="wc" size="3" value="1"> lost sales <input id="wl" size="3" value="1"> fraud <input id="wf" size="3" value="1"> disputes <input id="wd" size="3" value="1"></p>
<p>Guardrails: min approval % <input id="ma" size="3" value="0"> exclude <select id="ex"><option value="">nothing</option><option value="alpha">Alpha</option><option value="beta">Beta</option><option value="gamma">Gamma</option><option value="delta">Delta</option></select> <button type="button" id="sv">Save policy</button> <button class="primary" type="button" id="qt">Rank the routes</button> <span id="pm" class="hint"></span></p><div id="qr" class="hint">Press Rank the routes.</div></div>
<div class="panel k"><strong>2. Pay with fallback</strong><p>If the first route declines softly, retry on the next ranked route. <label><input type="checkbox" id="ff"> force the first route to decline</label> <button class="primary" type="button" id="py">Pay</button></p><div id="pr" class="hint"></div></div>
<div class="panel k"><strong>3. Simulate a month of traffic</strong><p>Traffic <select id="mx">${mixes}</select> <input id="nn" size="5" value="1000"> payments, seed <input id="sd" size="4" value="1"> <button class="primary" type="button" id="sm">Simulate all strategies</button></p><div id="sr" class="hint"></div></div>
<div class="panel"><strong>4. Log</strong><div id="lg" class="hint">Nothing yet.</div></div>
<p class="hint">Related: <a href="/academy/courses/smart-routing-multicurrency">Smart routing and multi-currency cards course</a>, <a href="/labs/multicurrency">Multi-currency card lab</a>, <a href="/labs">Payment Labs</a>. Teaching model only: nothing here is a real network, fee schedule or advice.</p>`;
    const script = `function $(i){return document.getElementById(i);}async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
function ctxv(){return {amount:Number($('am').value),currency:$('cu').value,card_type:$('ct').value,cross_border:$('cb').checked,three_ds:$('td').checked,fraud_mult:Number($('fm').value)};}
function polv(){return {strategy:$('sg').value,weights:{cost:Number($('wc').value),lost:Number($('wl').value),fraud:Number($('wf').value),dispute:Number($('wd').value)},min_approval:Number($('ma').value),excluded:$('ex').value?[$('ex').value]:[]};}
function nm(id){return {alpha:'Alpha',beta:'Beta',gamma:'Gamma',delta:'Delta'}[id]||id;}
$('sv').onclick=async function(){var r=await call('PUT','/v1/routing/policy',polv());$('pm').textContent=r.status===200?'Saved.':Z.msg(r);refresh();};
$('qt').onclick=async function(){var b=ctxv();b.policy=polv();var r=await call('POST','/v1/routing/quote',b);if(r.status!==200){$('qr').textContent=Z.msg(r);return;}var q=r.body;
var rows=q.routes.slice().sort(function(a,b){var ia=q.ranking.indexOf(a.id),ib=q.ranking.indexOf(b.id);return (ia<0?9:ia)-(ib<0?9:ib);}).map(function(x){var ok=q.ranking.indexOf(x.id)>=0;
return '<tr class="'+(x.id===q.chosen?'best':(ok?'':'dim'))+'"><td>'+Z.esc(x.name)+(x.id===q.chosen?' <strong>(chosen)</strong>':'')+(x.eligible?'':'<br><span class="hint">'+Z.esc(x.reason_ineligible)+'</span>')+'</td><td class="mono">'+x.accept_cost.toFixed(3)+'</td><td>'+x.approval_pct+'%</td><td class="mono">'+x.leakage.lost_sales.toFixed(2)+'</td><td class="mono">'+x.leakage.fraud.toFixed(3)+'</td><td class="mono">'+x.leakage.disputes.toFixed(3)+'</td><td class="mono"><strong>'+x.expected_net.toFixed(2)+'</strong></td></tr>';}).join("");
$('qr').innerHTML='<table class="t"><tr><th>Route</th><th>Accept cost</th><th>Approval</th><th>Lost sales</th><th>Fraud</th><th>Disputes</th><th>Expected net</th></tr>'+rows+'</table><p>'+Z.esc(q.why)+'</p><p class="hint">Least cost would pick <strong>'+nm(q.by_strategy.least_cost)+'</strong>, max approval <strong>'+nm(q.by_strategy.max_approval)+'</strong>, risk-adjusted <strong>'+nm(q.by_strategy.risk_adjusted)+'</strong>.'+(q.by_strategy.least_cost!==q.by_strategy.risk_adjusted?' <span class="bad">They disagree here.</span>':'')+(q.guardrail_note?' '+Z.esc(q.guardrail_note)+'.':'')+'</p>';refresh();};
$('py').onclick=async function(){var b=ctxv();b.force_first_decline=$('ff').checked;var r=await call('POST','/v1/routing/pay',b);if(r.status!==200){$('pr').textContent=Z.msg(r);return;}var p=r.body;
$('pr').innerHTML='<p>'+(p.approved?'<span class="good">Approved on '+nm(p.final_route)+'</span>':'<span class="bad">Declined</span>')+' after '+p.attempts.length+' attempt'+(p.attempts.length===1?'':'s')+'.</p><ul>'+p.attempts.map(function(a){return '<li>'+nm(a.route)+': '+Z.esc(a.result)+' (approval chance '+a.approval_pct+'%)</li>';}).join("")+'</ul>';refresh();};
function pct(n){return n.toFixed(2);}
$('sm').onclick=async function(){var b={mix:$('mx').value,n:Number($('nn').value),seed:Number($('sd').value),policy:polv()};var r=await call('POST','/v1/routing/simulate',b);if(r.status!==200){$('sr').textContent=Z.msg(r);return;}var s=r.body;
var rows=['least_cost','max_approval','risk_adjusted','weighted'].map(function(k){var x=s.strategies[k];return '<tr><td>'+k.replace('_',' ')+'</td><td class="mono">'+x.expected_net.toFixed(0)+'</td><td>'+pct(x.net_pct_of_volume)+'%</td><td>'+pct(x.approval_rate_pct)+'%</td><td class="mono">'+x.vs_least_cost.toFixed(0)+'</td><td class="hint">'+Object.keys(x.route_share).map(function(id){return nm(id)+' '+Math.round(x.route_share[id])+'%';}).join(', ')+'</td></tr>';}).join("");
$('sr').innerHTML='<p>'+Z.esc(s.title)+': '+s.n+' payments, volume '+s.volume.toFixed(0)+'.</p><table class="t"><tr><th>Strategy</th><th>Expected net</th><th>Net / volume</th><th>Approval</th><th>Versus least cost</th><th>Routes used</th></tr>'+rows+'</table><p class="hint">Expected values from one seeded sample. Change the seed to see the spread.</p>';refresh();};
async function refresh(){var r=await call('GET','/v1/routing');if(r.status!==200)return;var b=r.body;$('sg').value=b.policy.strategy;$('wc').value=b.policy.weights.cost;$('wl').value=b.policy.weights.lost;$('wf').value=b.policy.weights.fraud;$('wd').value=b.policy.weights.dispute;$('ma').value=b.policy.min_approval;
$('lg').innerHTML=b.log.length?b.log.map(function(x){return '<div>'+Z.esc(x.at)+' · <strong>'+Z.esc(x.ev)+'</strong> '+Z.esc(x.detail)+'</div>';}).join(""):'Nothing yet.';}
if(Z.hasKey())refresh();`;
    return UI.shell({ title: "Intelligent routing lab – Zanboxx", description: "Compare least-cost routing with risk-adjusted routing on four fictional routes: acceptance cost, approval, fraud and dispute economics.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/routing") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/routing")) return false;
      const acc = ctx.authed(req), t = st(acc), NOTE = "All routes, fees and rates are invented teaching numbers.";
      if (m === "GET" && path === "/v1/routing") { send(res, 200, { policy: t.policy, routes: Object.values(E.ROUTES), mixes: Object.keys(E.MIXES), strategies: E.STRATEGIES, log: t.log, did: t.did, note: NOTE }); return true; }
      if (m === "PUT" && path === "/v1/routing/policy") {
        const b = await readBody(req); t.policy = parsePolicy(b, t.policy); t.did.policy_saved = true;
        if (t.policy.excluded.length || t.policy.min_approval > 0) t.did.guardrail_set = true; if (t.policy.strategy === "weighted") t.did.weighted = true;
        logr(t, "policy", `${t.policy.strategy}, min approval ${t.policy.min_approval}, excluded ${t.policy.excluded.join("/") || "none"}`); save(acc); send(res, 200, t.policy); return true;
      }
      if (m === "POST" && path === "/v1/routing/quote") {
        const b = await readBody(req), P = b.policy ? parsePolicy(b.policy, t.policy) : t.policy, q = guard(() => E.quote(b, P));
        flags(t, q, P); logr(t, "quote", `${q.context.amount} ${q.context.currency} -> ${q.chosen || "none"} (${P.strategy})`); save(acc); send(res, 200, { ...q, note: NOTE }); return true;
      }
      if (m === "POST" && path === "/v1/routing/simulate") {
        const b = await readBody(req), n = b.n === undefined ? 1000 : Number(b.n), seed = b.seed === undefined ? 1 : Number(b.seed);
        if (!Number.isInteger(n) || n < 10 || n > 2000) throw bad(400, "invalid_request", "n must be a whole number from 10 to 2000");
        if (!Number.isInteger(seed) || seed < 0 || seed > 1e9) throw bad(400, "invalid_request", "seed must be a whole number from 0 to 1000000000");
        const P = b.policy ? parsePolicy(b.policy, t.policy) : t.policy, s = guard(() => E.simulate(b.mix || "everyday_domestic", n, seed, P));
        t.did.simulated = true; if (s.strategies.risk_adjusted.vs_least_cost > 0) t.did.risk_wins = true; logr(t, "simulate", `${s.title}, ${n} payments`); save(acc); send(res, 200, { ...s, note: NOTE }); return true;
      }
      if (m === "POST" && path === "/v1/routing/pay") {
        const b = await readBody(req), q = guard(() => E.quote(b, t.policy)); if (!q.ranking.length) throw bad(422, "no_route", "No route is allowed for this payment");
        const R = E.rng(t.pays * 7919 + 17), attempts = []; t.pays++;
        const order = t.policy.cascade ? q.ranking : q.ranking.slice(0, 1); let ok = false, final = null;
        for (let i = 0; i < order.length; i++) {
          const r = q.routes.find((x) => x.id === order[i]), forced = i === 0 && b.force_first_decline === true, p = R(), approved = !forced && p < r.approval_pct / 100;
          attempts.push({ route: r.id, approval_pct: r.approval_pct, result: approved ? "approved" : forced ? "soft decline (forced for the test)" : "soft decline" });
          if (approved) { ok = true; final = r.id; break; }
        }
        if (attempts.length > 1) t.did.cascaded = true; if (ok && attempts.length > 1) t.did.recovered = true;
        flags(t, q, t.policy); logr(t, "pay", `${ok ? "approved on " + final : "declined"} after ${attempts.length}`); save(acc);
        send(res, 200, { approved: ok, final_route: final, attempts, quote_chosen: q.chosen, cascade: t.policy.cascade, note: NOTE }); return true;
      }
      return false;
    },
  };
};
