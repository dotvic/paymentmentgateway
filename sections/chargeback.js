"use strict";
// Chargeback journey lab and chargeback cost calculator. Text is written in our own words. Scheme facts were checked against public
// acquirer and scheme-facing documentation on 2026-12-01 and are shown with a "last checked" date. Teaching figures are invented.
// Calculators and the stepper run in the browser; the server only grades the quiz and records progress.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.cbj = acc.cbj || { did: {} });
  const CHECKED = "1 December 2026";
  const NOTICE = `Independent explainer, not affiliated with any card scheme. Scheme rules, thresholds and deadlines change, and acquirers often set stricter limits, so check your acquirer's current rules. Last checked: ${CHECKED}.`;

  const STEPS = [
    { cycle: "First cycle: the chargeback", from: "Cardholder", to: "Issuer", title: "The cardholder disputes the charge", what: "The cardholder tells their bank that a payment was not theirs, never arrived, was not as described, or was charged twice. Many start because the name on the statement was not recognised.", moves: "No money yet", time: "Usually within about 120 days of the payment; longer for some goods or services still to be delivered.", tip: "A clear name on the statement prevents many disputes.", scheme: "Both of the large card schemes use a window of around 120 days as the normal starting point." },
    { cycle: "First cycle: the chargeback", from: "Issuer", to: "Card scheme", title: "The issuer files the chargeback", what: "The bank picks a reason, which tells everyone what kind of claim it is, and sends the dispute into the scheme's system. The cardholder may get a temporary credit.", moves: "Dispute data moves", time: "Within days.", tip: "The reason decides which evidence will count later.", scheme: "Each scheme has its own dispute system and its own names for the steps." },
    { cycle: "First cycle: the chargeback", from: "Card scheme", to: "Acquirer", title: "The scheme passes it on and the money is pulled back", what: "The scheme routes the dispute to the merchant's bank. The disputed amount is taken back through the normal settlement flow between the banks.", moves: "Money moves back toward the issuer", time: "Within days.", tip: "The debit usually happens before any evidence is looked at.", scheme: "" },
    { cycle: "First cycle: the chargeback", from: "Acquirer", to: "Merchant", title: "The acquirer debits the merchant and tells them", what: "The merchant's account is debited and a notice arrives with a reason and a deadline. A dispute fee is usually charged, often even if the merchant wins.", moves: "Money leaves the merchant", time: "The scheme gives the acquirer a few weeks; acquirers keep part for their own work, so merchants often see one to three weeks.", tip: "Put the due date in a calendar the day it arrives.", scheme: "Schemes allow the acquirer roughly a month to six weeks, depending on the scheme." },
    { cycle: "First cycle: the chargeback", from: "Merchant", to: "Merchant", title: "The merchant decides: accept or respond", what: "Accepting ends the case and the money stays with the cardholder. Responding means gathering evidence that fits the claim.", moves: "Nothing moves", time: "Inside the merchant's deadline.", tip: "A low-value case may cost more to fight than to accept.", scheme: "" },
    { cycle: "Second cycle: the merchant responds", from: "Merchant", to: "Acquirer", title: "The merchant sends evidence", what: "Delivery proof, the order record, the terms the customer accepted, messages, usage logs. The evidence has to answer the actual claim.", moves: "Evidence moves", time: "Well before the deadline.", tip: "Delivery proof does not answer a claim that the customer never made the purchase.", scheme: "" },
    { cycle: "Second cycle: the merchant responds", from: "Acquirer", to: "Issuer", title: "The acquirer sends the response (representment)", what: "The acquirer packages the evidence and sends it through the scheme to the issuer. This step is called representment, or second presentment by one of the schemes.", moves: "Evidence moves", time: "A few days.", tip: "", scheme: "The step is named differently by different schemes, but the idea is the same." },
    { cycle: "Second cycle: the merchant responds", from: "Issuer", to: "Issuer", title: "The issuer reviews", what: "If the issuer accepts the evidence, the money goes back to the merchant. If not, the dispute stays lost for now.", moves: "Money returns only if the merchant wins", time: "Days to a few weeks.", tip: "Track win rates by reason to see where evidence works.", scheme: "" },
    { cycle: "Escalation: only if contested", from: "Issuer", to: "Acquirer", title: "Pre-arbitration", what: "The issuer can challenge the merchant's response and ask for more. The merchant and acquirer decide whether to push on.", moves: "Case data moves", time: "A short window set by the scheme.", tip: "Escalating costs money, so it is mostly for larger amounts.", scheme: "" },
    { cycle: "Escalation: only if contested", from: "Card scheme", to: "Both banks", title: "Scheme arbitration", what: "The scheme itself decides, and the loser pays a fee. This is why the issuer does not have the last word.", moves: "Money follows the ruling", time: "Weeks.", tip: "Few cases reach this step.", scheme: "" },
  ];

  const REF = [
    ["Cardholder dispute window", "Usually about 120 days from the payment (the large schemes), with longer limits for some non-delivery cases."],
    ["Time the scheme gives the acquirer", "Roughly a month to six weeks, depending on the scheme. Acquirers keep part of it, so merchants often see less."],
    ["Mastercard excessive chargeback programme", "Starts at 100 chargebacks in a month together with a ratio of 1.5 percent, calculated on the previous month's sales. A higher tier starts at 300 chargebacks and 3 percent."],
    ["Visa monitoring programme (VAMP)", "Counts fraud reports and disputes together. Thresholds differ by region and date, and the ratio is only calculated above a minimum monthly volume. For Europe the published warning level moved from 2.2 percent to 1.5 percent on 1 April 2026."],
    ["Visa Compelling Evidence 3.0", "For fraud-type disputes (reason 10.4), lets a merchant show at least two earlier, undisputed payments with the same card, made between 120 and 364 days earlier, whose device or network data match the disputed one."],
  ];

  const QS = [
    ["Who starts a chargeback?", "The cardholder's bank, at the cardholder's request", ["The merchant", "The card scheme on its own", "The merchant's bank"]],
    ["Who takes the money from the merchant's account?", "The merchant's bank (the acquirer), after the dispute has come through the scheme", ["The cardholder", "The issuer, directly", "The scheme, directly"]],
    ["What is representment?", "The merchant's evidence-based response, sent through its bank to the issuer", ["The first dispute from the cardholder", "A refund the merchant chooses to give", "The final scheme ruling"]],
    ["A customer says they never made the purchase. Which evidence helps most?", "A completed 3-D Secure authentication, or matching earlier undisputed purchases", ["A tracking number", "The returns policy", "A screenshot of the product page"]],
    ["The issuer rejects the merchant's evidence. Is that final?", "No, it can go to pre-arbitration and then scheme arbitration, where the loser pays a fee", ["Yes, the issuer always decides", "Only if the amount is small", "Only for debit cards"]],
    ["Why does a merchant often have less time than the scheme allows?", "The acquirer keeps part of the time for its own handling", ["Merchants are punished for late replies", "The cardholder's window overlaps", "The scheme shortens it for large amounts"]],
    ["A shop has 8000 payments and 104 chargebacks in a month. What is the ratio?", "About 1.3 percent", ["About 0.13 percent", "About 13 percent", "About 0.8 percent"]],
    ["Why is a quick refund often cheaper than letting a complaint become a chargeback?", "A refund usually avoids the dispute fee and does not add to the chargeback ratio", ["Refunds cannot be reversed", "Banks require refunds first", "Refunds are free for the customer only"]],
  ].map((q, i) => { const pos = (i * 3 + 2) % 4, o = q[2].slice(); o.splice(pos, 0, q[1]); return { q: q[0], o, a: pos, right: q[1] }; });

  const css = `<style>.mono{font-family:ui-monospace,Menlo,monospace}.parties{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.pty{border:1px solid var(--line,#e3e7ef);border-radius:8px;padding:6px 10px;font-size:13px}.pty.on{background:#6b5fd6;color:#fff}.dots{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.dot{width:30px;height:30px;border-radius:50%;border:1px solid var(--line,#e3e7ef);background:transparent;cursor:pointer;padding:0}.dot.on{background:#6b5fd6;color:#fff}.dot.done{background:#e6e2fb}.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:12px;margin:10px 0}.cyc{font-size:12px;text-transform:uppercase;letter-spacing:.04em}.note{border-left:4px solid #6b5fd6;padding:6px 10px;margin:10px 0}.bar{height:20px;border-radius:5px;margin:4px 0;background:#6b5fd6;color:#fff;font-size:12px;padding:0 6px;line-height:20px;overflow:hidden;white-space:nowrap}.good{color:#1b7a3d}.bad{color:#b3261e}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}.t td,.t th{white-space:normal;overflow-wrap:anywhere;padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top}.gauge{height:18px;border-radius:9px;background:linear-gradient(90deg,#2e9e5b 0,#2e9e5b 25%,#e0b020 25%,#e0b020 50%,#e07a20 50%,#e07a20 75%,#c0392b 75%);position:relative;margin:8px 0}.gauge i{position:absolute;top:-4px;width:4px;height:26px;background:#111;border-radius:2px}label.n{display:block;margin-top:8px}</style>`;

  function journeyPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Chargeback journey</div><h1>Chargeback journey</h1>
<p class="lede">A chargeback runs across five parties in three stages. Step through it to see who acts, what moves and when. Then run a real one in the sandbox and watch it move.</p>
<div class="note hint">${NOTICE}</div>
<div class="parties" id="pt"></div><div class="dots" id="dots"></div>
<div class="card2" id="st"></div><p><button type="button" id="pv">Previous</button> <button type="button" id="nx" class="primary">Next</button> <label><input type="checkbox" id="sv" style="width:auto"> Scheme view</label></p>
<div class="card2"><strong>Run it for real in the sandbox</strong><p class="hint">This makes a test payment and a test dispute with a short response window. The sandbox covers the first round only: the merchant responds and the issuer decides. Escalation is explained, not simulated.</p>
<button type="button" id="mk">Create a sandbox dispute</button> <button type="button" id="ev">Send evidence</button> <button type="button" id="ck">Advance the test clock 1 day</button> <button type="button" id="rf">Refresh</button> <span id="rm" class="hint"></span><div id="rs" class="hint"></div></div>
<div class="card2"><strong>Who has how long? (illustrative)</strong><p class="hint">Example numbers to show the idea. The real limits come from the scheme and your acquirer.</p><div class="bar" style="width:100%">Cardholder can dispute: about 120 days</div><div class="bar" style="width:30%;background:#c0872b">Scheme gives acquirer: about 35 days</div><div class="bar" style="width:18%;background:#2e9e5b">Merchant sees: about 21 days</div></div>
<div class="card2"><strong>Reference figures</strong><table class="t"><tbody>${REF.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</tbody></table><p class="hint">${NOTICE}</p></div>
<div class="card2"><strong>Quiz</strong> <span class="hint">8 questions, 6 right passes.</span><div id="qs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p></div>
<p class="hint">Related: <a href="/labs/chargeback-cost">Cost calculator</a>, <a href="/labs/clock">Test clock</a>, <a href="/labs/evidence">Evidence pack lab</a>, <a href="/knowledge/chargeback-journey-and-costs">Guide</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var S=${JSON.stringify(STEPS)},cur=0,seen={},sent=false,dsp=null;
var P=['Cardholder','Issuer','Card scheme','Acquirer','Merchant'];
function draw(){var s=S[cur];seen[cur]=1;$('pt').innerHTML=P.map(function(p){var on=(s.from===p||s.to===p||(s.to==='Both banks'&&(p==='Issuer'||p==='Acquirer')));return '<span class="pty'+(on?' on':'')+'">'+p+'</span>';}).join('');
$('dots').innerHTML=S.map(function(x,i){return '<button type="button" class="dot'+(i===cur?' on':(seen[i]?' done':''))+'" data-i="'+i+'" aria-label="Step '+(i+1)+'">'+(i+1)+'</button>';}).join('');
[].slice.call($('dots').querySelectorAll('.dot')).forEach(function(b){b.onclick=function(){cur=Number(b.getAttribute('data-i'));draw();};});
$('st').innerHTML='<div class="cyc hint">'+Z.esc(s.cycle)+' - step '+(cur+1)+' of '+S.length+'</div><h3>'+Z.esc(s.title)+'</h3><p><b>'+Z.esc(s.from)+(s.to!==s.from?' to '+Z.esc(s.to):'')+'</b></p><p>'+Z.esc(s.what)+'</p><p class="hint"><b>What moves:</b> '+Z.esc(s.moves)+'<br><b>Timing:</b> '+Z.esc(s.time)+(s.tip?'<br><b>Tip:</b> '+Z.esc(s.tip):'')+'</p>'+($('sv').checked&&s.scheme?'<p class="note hint"><b>Scheme view:</b> '+Z.esc(s.scheme)+'</p>':'');
$('pv').disabled=cur===0;$('nx').disabled=cur===S.length-1;if(cur===S.length-1&&!sent&&Z.hasKey()){sent=true;Z.api('POST','/v1/chargeback/used',{step:'stepped'});}}
$('pv').onclick=function(){if(cur>0){cur--;draw();}};$('nx').onclick=function(){if(cur<S.length-1){cur++;draw();}};$('sv').onchange=draw;draw();
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
var MAP={needs_response:4,under_review:7,won:7,lost:7};
function show(d){dsp=d;var msg='Dispute '+d.id+': '+d.state.replace('_',' ');if(d.due_by&&d.state==='needs_response')msg+=', respond by '+d.due_by;if(d.review_at&&d.state==='under_review')msg+=', review ends '+d.review_at;$('rs').textContent=msg;if(MAP[d.state]!==undefined){cur=MAP[d.state];draw();}}
$('mk').onclick=async function(){var u=Math.random().toString(36).slice(2,10),p=await call('POST','/v1/payments',{request_id:'cbj-'+u,method:'card',transaction_type:'purchase',amount:45,currency:'EUR',card_number:'4111111111111111',expiry_month:12,expiry_year:2030,cvv:'123'});if(p.status!==201){$('rm').textContent=Z.msg(p)||'Could not create the payment.';return;}var d=await call('POST','/v1/payments/'+p.body.id+'/dispute',{response_window_seconds:7200});$('rm').textContent=d.status===201?'Dispute created.':(Z.msg(d)||'Could not create the dispute.');if(d.status===201)show(d.body);};
$('ev').onclick=async function(){if(!dsp){$('rm').textContent='Create a dispute first.';return;}var f=(dsp.evidence_requirements&&dsp.evidence_requirements.accepted||[])[0];if(!f){$('rm').textContent='No evidence field found.';return;}var b={};b[f]='Order record and proof that the goods were delivered to the customer.';var r=await call('POST','/v1/disputes/'+dsp.id+'/evidence',b);$('rm').textContent=r.status===200?'Evidence sent.':(Z.msg(r)||'Could not send evidence.');if(r.status===200)show(r.body);};
$('ck').onclick=async function(){var r=await call('POST','/v1/clock/advance',{days:1});$('rm').textContent=r.status===200?'Test clock moved one day.':(Z.msg(r)||'');if(r.status===200)$('rf').onclick();};
$('rf').onclick=async function(){if(!dsp)return;var r=await call('GET','/v1/disputes/'+dsp.id);if(r.status===200)show(r.body);};
var Q=[];async function load(){var r=await call('GET','/v1/chargeback/questions');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div class="case"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div>'+q.options.map(function(o,j){return '<label class="opt"><input type="radio" name="q'+(i+1)+'" value="'+j+'"> '+Z.esc(o)+'</label>';}).join('')+'<div id="w'+(i+1)+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=Q.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e)a[i]=Number(e.value);}var r=await call('POST','/v1/chargeback/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (6 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why):'';});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start the quiz.';`;
    return UI.shell({ title: "Chargeback journey – Zanboxx", description: "Step through a chargeback across five parties, run a sandbox dispute and see deadlines in layers.", active: "labs", body, script });
  }

  function costPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Chargeback cost</div><h1>Chargeback cost</h1>
<p class="lede">What do chargebacks really cost a shop? Change the sample numbers to match a business. Everything is calculated in your browser.</p>
<div class="note hint">${NOTICE}</div>
<div class="card2"><label class="n" for="tx">Card payments per month</label><input id="tx" type="number" value="8000" min="1"><label class="n" for="cb">Chargebacks per month</label><input id="cb" type="number" value="104" min="0"><label class="n" for="av">Average sale (EUR)</label><input id="av" type="number" value="65" min="0"><label class="n" for="fe">Fee per chargeback (EUR)</label><input id="fe" type="number" value="25" min="0"><label class="n" for="hc">Handling cost per case (EUR)</label><input id="hc" type="number" value="15" min="0"><label class="n" for="wn">Cases won (%)</label><input id="wn" type="number" value="30" min="0" max="100"></div>
<div class="card2"><div id="o1"></div><div class="gauge"><i id="gp"></i></div><p class="hint">Zones are our own teaching bands: under 0.5 percent calm, 0.5 to 1 watch, 1 to 1.5 warning, above 1.5 high. Real programmes use their own limits, shown below.</p></div>
<div class="card2"><strong>Published programme limits (check before relying on them)</strong><table class="t"><tbody>${REF.slice(2, 4).map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</tbody></table><p class="hint">${NOTICE}</p></div>
<div class="card2"><strong>Refund or chargeback: which costs less?</strong><p class="hint">For one disputed sale, using the numbers above. A refund gives the sale back. A chargeback costs the fee and handling, and loses the sale unless you win.</p><div id="o2"></div></div>
<div class="card2"><table class="t"><thead><tr><th></th><th>Refund</th><th>Chargeback</th></tr></thead><tbody><tr><th>Who starts it</th><td>The merchant, by choice</td><td>The issuer, for the cardholder</td></tr><tr><th>Fee</th><td>Usually none, or a small processing cost</td><td>A dispute fee, often charged even if you win</td></tr><tr><th>Counts toward the ratio</th><td>No</td><td>Yes</td></tr><tr><th>Merchant control</th><td>Full</td><td>Bound by scheme rules, reasons and deadlines</td></tr><tr><th>Goods</th><td>Usually returned first</td><td>Often never returned</td></tr></tbody></table></div>
<p class="hint">Related: <a href="/labs/chargeback-journey">Chargeback journey</a>, <a href="/knowledge/chargeback-journey-and-costs">Guide</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var sent=false;
function n(id){var v=Number($(id).value);return isFinite(v)&&v>=0?v:0;}
function eur(x){return '\\u20ac'+Math.round(x).toLocaleString('en-GB');}
function calc(){var tx=Math.max(1,n('tx')),cb=n('cb'),av=n('av'),fe=n('fe'),hc=n('hc'),wn=Math.min(100,n('wn'))/100;
var ratio=cb/tx*100,lost=cb*(1-wn)*av,fees=cb*(fe+hc),total=lost+fees,per=cb?total/cb:0;
var zone=ratio<0.5?'calm':(ratio<1?'watch':(ratio<1.5?'warning':'high'));
$('o1').innerHTML='<table class="t"><tr><th>Chargeback ratio</th><td><b>'+ratio.toFixed(2)+'%</b> ('+zone+')</td></tr><tr><th>Fees and handling</th><td>'+eur(fees)+'</td></tr><tr><th>Sales lost (cases not won)</th><td>'+eur(lost)+'</td></tr><tr><th>Monthly cost</th><td><b>'+eur(total)+'</b></td></tr><tr><th>Per chargeback</th><td>'+eur(per)+(av?' ('+(per/av).toFixed(1)+' times the sale)':'')+'</td></tr></table>';
$('gp').style.left=Math.min(98,ratio/2*100)+'%';
var cbCost=fe+hc+(1-wn)*av,be=wn>0?(fe+hc)/wn:Infinity;
$('o2').innerHTML='<table class="t"><tr><th>Refund now</th><td>'+eur(av)+'</td></tr><tr><th>Expected cost of a chargeback</th><td>'+eur(cbCost)+'</td></tr><tr><th>Cheaper</th><td><b>'+(av<=cbCost?'Refund':'Fight the chargeback')+'</b>'+(isFinite(be)?'. Fighting only pays when the sale is above about '+eur(be)+'.':'.')+'</td></tr></table><p class="hint">This leaves out the ratio effect, which makes refunds look even better.</p>';
if(!sent&&Z.hasKey()){sent=true;Z.api('POST','/v1/chargeback/used',{step:'calc'});}}
[].slice.call(document.querySelectorAll('input')).forEach(function(e){e.oninput=calc;});calc();`;
    return UI.shell({ title: "Chargeback cost – Zanboxx", description: "Work out what chargebacks cost a shop, see the ratio on a gauge and compare a refund with fighting a chargeback.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/chargeback-journey") { html(res, 200, journeyPage()); return true; }
      if (m === "GET" && path === "/labs/chargeback-cost") { html(res, 200, costPage()); return true; }
      if (!path.startsWith("/v1/chargeback/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/chargeback/questions") { send(res, 200, { questions: QS.map((x) => ({ q: x.q, options: x.o })) }); return true; }
      if (m === "POST" && path === "/v1/chargeback/used") {
        const b = await readBody(req); if (!["stepped", "calc", "checklist"].includes(b.step)) throw bad(400, "invalid_request", "step must be stepped, calc or checklist");
        t.did[b.step] = true; save(acc); send(res, 200, { ok: true }); return true;
      }
      if (m === "POST" && path === "/v1/chargeback/check") {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = QS.map((x, i) => { const v = b.answers[String(i + 1)], answered = Number.isInteger(v) && v >= 0 && v < 4, ok = answered && v === x.a; if (ok) correct++; return { answered, correct: ok, why: answered ? "Correct answer: " + x.right + "." : undefined }; });
        const passed = correct >= 6; t.did.checked = true; if (passed) t.did.pass = true; save(acc);
        send(res, 200, { correct, total: QS.length, passed, rows }); return true;
      }
      return false;
    },
  };
};
module.exports.NOTICE = "Independent explainer, not affiliated with any card scheme.";
