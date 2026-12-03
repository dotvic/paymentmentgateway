"use strict";
// Payment rails atlas: a comparison of eleven payment rails around the world plus ten "which rail?" scenarios. Text is in our own
// words. Facts marked "checked" were read against public sources on 3 December 2026; the rest are well known general descriptions.
// Rules, limits and hours change, so the page carries a last-checked date and a notice. Quiz answers are graded on the server.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.rails = acc.rails || { did: {} });
  const CHECKED = "3 December 2026";
  const NOTICE = `Independent overview. Rules, limits and operating hours change, and banks often set their own limits, so check the current rules of the scheme and your bank. Facts marked with a tick were read against public sources on ${CHECKED}; the others are general descriptions.`;

  // name, region, model, speed, hours, reversal, use, checked
  const RAILS = [
    ["SEPA Credit Transfer", "Euro area and wider SEPA", "Push, in batches", "By the next business day", "Business days", "A recall needs the receiving side's agreement", "Everyday euro payments, salaries, bills", false],
    ["SEPA Instant Credit Transfer", "Euro area and wider SEPA", "Push", "Under 10 seconds from the payer's bank's instruction", "All hours, every day", "Designed to be final once credited; there is no scheme-wide maximum, so banks set limits", "Urgent and everyday euro payments", true],
    ["T2 (euro large-value system)", "Euro area", "Push, one by one (gross)", "Immediate finality, in central bank money", "Business days; closed at weekends and on listed euro holidays", "Final; no minimum or maximum value", "Large payments between banks and for market settlement", true],
    ["UK Faster Payments", "United Kingdom", "Push", "Usually within seconds", "All hours, every day", "Treated as final; mistaken payments go through a bank process", "Everyday UK payments", false],
    ["US ACH", "United States", "Push credits and pull debits, in batches", "Next banking day, with a same-day option", "Banking days, in set windows", "Returns allowed in set windows; for unauthorised consumer debits up to 60 days from settlement", "Payroll, bills, subscriptions", true],
    ["Fedwire", "United States", "Push, one by one (gross)", "Real time", "Banking-day hours", "Final", "Large-value dollar payments", false],
    ["FedNow", "United States", "Push", "Seconds", "All hours, every day", "Recipient gets immediate access to funds; limit raised to 10 million dollars from November 2025, banks may set lower", "Instant dollar payments, including payroll and treasury", true],
    ["UPI", "India", "Push, and collect requests the payer can approve", "Instant", "All hours, every day", "Not covered in the sources I read; use the scheme's dispute process", "Phone and QR payments between any participating banks", true],
    ["Pix", "Brazil", "Push, with QR codes and keys", "Seconds", "All hours, every day", "Designed to be final; a special return mechanism lets banks reverse funds for strong evidence of scam or error", "Everyday payments, from person to shop", true],
    ["Card payments", "Worldwide", "Pull: the merchant asks, the card issuer approves", "Approval in seconds, money moves a day or two later", "All hours for approval", "Disputes and chargebacks are possible", "Shops and online checkouts", false],
    ["Cross-border bank transfer over a messaging network", "Worldwide", "Push through a chain of banks", "Hours to several days", "Business days at each bank", "Depends on each bank in the chain", "International payments between businesses", false],
  ];

  const QS = [
    ["A German company pays 500 monthly salaries in euro. Speed does not matter, low cost does.", "SEPA Credit Transfer", ["Card payments", "Pix", "Fedwire"]],
    ["You must pay rent in euro at 2 am on a Sunday and it must arrive now.", "SEPA Instant Credit Transfer", ["SEPA Credit Transfer", "T2 (euro large-value system)", "US ACH"]],
    ["A bank moves 400 million euro to another bank today.", "T2 (euro large-value system)", ["SEPA Instant Credit Transfer", "Card payments", "UPI"]],
    ["A US gym collects monthly fees by pulling from members' accounts with their permission.", "US ACH", ["Pix", "SEPA Instant Credit Transfer", "Fedwire"]],
    ["A shopper in Brazil pays a market stall by scanning a QR code.", "Pix", ["US ACH", "T2 (euro large-value system)", "Card payments"]],
    ["A US company wants to pay a supplier 2 million dollars right now on a Saturday.", "FedNow", ["Fedwire", "US ACH", "Card payments"]],
    ["A web shop wants to take payment from a customer anywhere in the world and be able to handle disputes.", "Card payments", ["UPI", "Pix", "T2 (euro large-value system)"]],
    ["A Polish exporter sends dollars to a supplier in Vietnam through banks in different countries.", "Cross-border bank transfer over a messaging network", ["Pix", "UK Faster Payments", "US ACH"]],
    ["A traveller in India pays a market stall by scanning a code with a phone, whichever bank the stall uses.", "UPI", ["Fedwire", "SEPA Credit Transfer", "Card payments"]],
    ["You send 50 pounds to a friend in the UK on a Saturday and it should arrive in seconds.", "UK Faster Payments", ["US ACH", "T2 (euro large-value system)", "SEPA Credit Transfer"]],
  ].map((q, i) => { const pos = (i * 3 + 1) % 4, o = q[2].slice(); o.splice(pos, 0, q[1]); return { q: q[0], o, a: pos, right: q[1] }; });
  const WHY = {
    "SEPA Credit Transfer": "A batch push payment that arrives by the next business day is the cheap, normal choice when speed does not matter.",
    "SEPA Instant Credit Transfer": "It runs at all hours and completes in seconds.",
    "T2 (euro large-value system)": "It settles large euro payments one by one with immediate finality, on business days.",
    "US ACH": "ACH supports permissioned pull debits in batches, which suits recurring fees.",
    Pix: "Pix is a push system built around QR codes and keys, available at all hours.",
    FedNow: "FedNow runs at all hours and its limit was raised to 10 million dollars in November 2025, so a 2 million dollar weekend payment fits. Fedwire does not run at weekends and ACH is batch.",
    "Card payments": "Cards are pull payments that work worldwide and come with a dispute process.",
    "Cross-border bank transfer over a messaging network": "International payments between banks in different countries usually travel through a chain of banks, and take longer.",
    UPI: "UPI links participating banks through one interface with instant QR and phone payments.",
    "UK Faster Payments": "It is a UK push system that works at all hours and usually completes within seconds.",
  };

  const css = `<style>.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:12px;margin:12px 0}.note{border-left:4px solid #6b5fd6;padding:6px 10px;margin:10px 0}.t td,.t th{white-space:normal;overflow-wrap:anywhere;padding:6px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top;font-size:13px}.wrap{overflow-x:auto}.chk{color:#1b7a3d}.good{color:#1b7a3d}.bad{color:#b3261e}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}.chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.chips button.on{background:#6b5fd6;color:#fff}.rules{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}@media(max-width:700px){.rules{grid-template-columns:1fr}}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Rails atlas</div><h1>Payment rails atlas</h1>
<p class="lede">A payment <em>rail</em> is the route money and its instructions take between banks. Different rails suit different jobs. Compare eleven of them around the world, then test yourself on ten real-life cases.</p>
<div class="note hint">${esc(NOTICE)} Last checked: ${CHECKED}.</div>
<div class="chips" id="ch"></div><div class="wrap"><table class="t" id="tb"></table></div>
<div class="rules"><div class="card2"><strong>Push or pull</strong><p class="hint">In a push payment the payer sends the money. In a pull payment the payee asks for it. The risks differ: pull payments need the payer's permission and often come with a return period.</p></div><div class="card2"><strong>Instant is not reversible</strong><p class="hint">Instant rails are usually designed to be final, so a payment sent to the wrong person is hard to undo. Fast and final go together.</p></div><div class="card2"><strong>Gross or batch</strong><p class="hint">Gross systems settle each payment on its own, in real time. Batch systems collect payments and settle them together later, which is cheaper but slower.</p></div></div>
<div class="card2"><strong>Which rail?</strong> <span class="hint">10 scenarios, 7 right passes.</span><div id="qs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p></div>
<p class="hint">Related: <a href="/labs/iso20022">ISO 20022 lab</a>, <a href="/knowledge/payment-rails-compared">Guide</a>, <a href="/academy/payment-rails">Course</a>, <a href="/labs/chargeback-journey">Chargeback journey</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var R=${JSON.stringify(RAILS)},sent=false,F='all';
var G=[['all','All'],['instant','Instant'],['push','Push only'],['pull','Pull possible'],['checked','Checked']];
function inst(r){return /second|Instant|Real time|Immediate/.test(r[3]);}
function show(){var rows=R.filter(function(r){if(F==='instant')return inst(r);if(F==='push')return r[2].indexOf('Push')===0&&r[2].indexOf('pull')<0&&r[2].indexOf('collect')<0;if(F==='pull')return /pull|collect|Pull/.test(r[2]);if(F==='checked')return r[7];return true;});
$('ch').innerHTML=G.map(function(g){return '<button type="button" data-f="'+g[0]+'" class="'+(g[0]===F?'on':'')+'">'+g[1]+'</button>';}).join('');[].slice.call($('ch').querySelectorAll('button')).forEach(function(b){b.onclick=function(){F=b.getAttribute('data-f');show();};});
$('tb').innerHTML='<thead><tr><th>Rail</th><th>Where</th><th>Model</th><th>Speed</th><th>Hours</th><th>Reversal</th><th>Typical use</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><th>'+Z.esc(r[0])+(r[7]?' <span class="chk" title="Checked against public sources">&#10003;</span>':'')+'</th><td>'+Z.esc(r[1])+'</td><td>'+Z.esc(r[2])+'</td><td>'+Z.esc(r[3])+'</td><td>'+Z.esc(r[4])+'</td><td>'+Z.esc(r[5])+'</td><td>'+Z.esc(r[6])+'</td></tr>';}).join('')+'</tbody>';
if(!sent&&Z.hasKey()){sent=true;Z.api('POST','/v1/rails/used',{step:'viewed'});}}
show();
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
var Q=[];async function load(){var r=await call('GET','/v1/rails/questions');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div class="case"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div>'+q.options.map(function(o,j){return '<label class="opt"><input type="radio" name="q'+(i+1)+'" value="'+j+'"> '+Z.esc(o)+'</label>';}).join('')+'<div id="w'+(i+1)+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=Q.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e)a[i]=Number(e.value);}var r=await call('POST','/v1/rails/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (7 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why):'';});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start the scenarios.';`;
    return UI.shell({ title: "Payment rails atlas – Zanboxx", description: "Compare eleven payment rails around the world and test which one fits ten real-life cases.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/rails") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/rails/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/rails/questions") { send(res, 200, { questions: QS.map((x) => ({ q: x.q, options: x.o })) }); return true; }
      if (m === "POST" && path === "/v1/rails/used") { const b = await readBody(req); if (b.step !== "viewed") throw bad(400, "invalid_request", "step must be viewed"); t.did.viewed = true; save(acc); send(res, 200, { ok: true }); return true; }
      if (m === "POST" && path === "/v1/rails/check") {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = QS.map((x, i) => { const v = b.answers[String(i + 1)], answered = Number.isInteger(v) && v >= 0 && v < 4, ok = answered && v === x.a; if (ok) correct++; return { answered, correct: ok, why: answered ? "Correct answer: " + x.right + ". " + (WHY[x.right] || "") : undefined }; });
        const passed = correct >= 7; t.did.checked = true; if (passed) t.did.pass = true; save(acc);
        send(res, 200, { correct, total: QS.length, passed, rows }); return true;
      }
      return false;
    },
  };
};
