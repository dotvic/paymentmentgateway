"use strict";
// Status bits lab: a two byte "check word" with invented flags and an invented decision rule. Decoding happens in the browser;
// the server only grades the quiz and records progress. Nothing here is taken from a real specification.

module.exports = function ({ html, ctx, UI }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.chipbits = acc.chipbits || { did: {} });

  const B1 = [[0x80, "Offline data not checked"], [0x40, "Card record missing"], [0x20, "Card on the stop list"], [0x10, "Amount over the offline limit"], [0x08, "Counter above its limit"], [0x04, "New card"], [0x02, "Key version unknown"], [0x01, "Proof check failed"]];
  const B2 = [[0x80, "Cardholder check skipped"], [0x40, "Wrong PIN entered"], [0x20, "PIN tries used up"], [0x10, "Signature needed"], [0x08, "Online check not possible"], [0x04, "Random selection hit"], [0x02, "Amount forced online"], [0x01, "Merchant forced online"]];
  function decide(w) {
    const a = (w >> 8) & 255, b = w & 255;
    if (a & 0x21 || b & 0x20) return "decline";
    if (a & 0xda || b & 0x47) return "online";
    return "approve";
  }
  const names = (w) => [].concat(B1.filter((x) => (w >> 8) & x[0]).map((x) => x[1]), B2.filter((x) => w & x[0]).map((x) => x[1]));
  const DEC = ["Approve offline", "Go online", "Decline", "Cannot tell"], KEY = { approve: 0, online: 1, decline: 2 };
  const Q = [];
  for (const w of [0x0000, 0x8000, 0x2000, 0x0040, 0x0804, 0x0480, 0x9101]) Q.push({ q: "The check word is " + w.toString(16).toUpperCase().padStart(4, "0") + ". What does the rule decide?", o: DEC.slice(), a: KEY[decide(w)] });
  { const w = 0x0840, right = names(w).join(", "), opts = [right, "New card, Merchant forced online", "Card record missing, PIN tries used up", "Offline data not checked, Signature needed"]; Q.push({ q: "Which list shows exactly the flags set in check word 0840?", o: opts, a: 0 }); }
  Q.forEach((x, i) => { const rot = (i * 3 + 1) % 4, n = x.o.length, o2 = x.o.map((_, j) => x.o[(j + n - rot) % n]); x.a = (x.a + rot) % n; x.o = o2; });

  const css = `<style>.bits{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin:8px 0}.bit{border:1px solid var(--line,#e3e7ef);border-radius:6px;padding:4px;font-size:12px;text-align:center;overflow-wrap:anywhere}.bit.on{background:#6b5fd6;color:#fff}.dec{font-size:20px;font-weight:bold;margin:8px 0}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}.good{color:#1b7a3d}.bad{color:#b3261e}@media(max-width:600px){.bits{grid-template-columns:repeat(4,1fr)}}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Status bits</div><h1>Status bits</h1>
<p class="lede">Chip systems pack many yes or no facts into a few bytes, one fact per bit. This lab uses an invented two byte <em>check word</em>. Type four hex digits, see which flags are set, and see what a simple rule decides. Decoding happens in your browser; nothing you type here is sent.</p>
<div class="panel"><label for="w">Check word (4 hex digits)</label> <input id="w" value="0000" maxlength="4" autocomplete="off" style="max-width:110px;font-family:ui-monospace,monospace"> <button type="button" id="rnd">Random word</button>
<div class="hint">Byte 1</div><div class="bits" id="b1"></div><div class="hint">Byte 2</div><div class="bits" id="b2"></div><div class="dec" id="dc"></div><div class="hint" id="ex"></div></div>
<div class="panel"><strong>The rule</strong><ol class="hint"><li>If the stop list flag, the proof failed flag or the PIN tries used up flag is set: <b>decline</b>.</li><li>Otherwise, if any of these is set: offline data not checked, card record missing, amount over limit, counter above limit, key version unknown, wrong PIN, random selection, amount forced online, merchant forced online: <b>go online</b>.</li><li>Otherwise: <b>approve offline</b>. The other flags (new card, cardholder check skipped, signature needed, online check not possible) are notes only.</li></ol></div>
<div class="panel"><strong>Quiz</strong> <span class="hint">8 questions, 6 right passes.</span><div id="qs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p></div>
<p class="hint">Related: <a href="/labs/builder">Request builder</a>, <a href="/labs/tlv">TLV decoder</a>, <a href="/labs/casebook">Casebook</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}
var B1=${JSON.stringify(B1)},B2=${JSON.stringify(B2)};
function rule(w){var a=(w>>8)&255,b=w&255;if((a&33)||(b&32))return 'Decline';if((a&218)||(b&71))return 'Go online';return 'Approve offline';}
var sent=false;
function draw(){var v=$('w').value.replace(/[^0-9a-fA-F]/g,'').toUpperCase();if(v.length!==4){$('dc').textContent='Type exactly 4 hex digits.';$('b1').innerHTML='';$('b2').innerHTML='';$('ex').textContent='';return;}
var w=parseInt(v,16);function cells(t,x){return t.map(function(f,i){var on=(x&f[0])?1:0;return '<div class="bit'+(on?' on':'')+'"><b>'+(on?1:0)+'</b><br>'+Z.esc(f[1])+'</div>';}).join('');}
$('b1').innerHTML=cells(B1,w>>8);$('b2').innerHTML=cells(B2,w&255);$('dc').textContent='Rule says: '+rule(w);var on=B1.filter(function(f){return (w>>8)&f[0];}).concat(B2.filter(function(f){return w&f[0];}));$('ex').textContent=on.length?'Set: '+on.map(function(f){return f[1];}).join(', ')+'.':'No flags set.';
if(!sent&&Z.hasKey()){sent=true;Z.api('POST','/v1/chipbits/used',{lab:'status'});}}
$('w').oninput=draw;$('rnd').onclick=function(){$('w').value=('0000'+Math.floor(Math.random()*65536).toString(16)).slice(-4).toUpperCase();draw();};draw();
var Q=[];
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
async function load(){var r=await call('GET','/v1/chipbits/status/questions');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div class="case"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div>'+q.options.map(function(o,j){return '<label class="opt"><input type="radio" name="q'+(i+1)+'" value="'+j+'"> '+Z.esc(o)+'</label>';}).join('')+'<div id="w'+(i+1)+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=Q.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e)a[i]=Number(e.value);}var r=await call('POST','/v1/chipbits/status/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (6 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why):'';});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start the quiz.';`;
    return UI.shell({ title: "Status bits – Zanboxx", description: "Decode an invented two byte check word, see which flags are set and what a simple rule decides.", active: "labs", body, script });
  }

  const why = (i) => "Correct answer: " + Q[i].o[Q[i].a] + ". Work through the rule in order: decline flags first, then go-online flags, then approve.";
  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/statusbits") { html(res, 200, page()); return true; }
      if (path !== "/v1/chipbits/used" && !path.startsWith("/v1/chipbits/status/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "POST" && path === "/v1/chipbits/used") { const b = await readBody(req); if (b.lab === "status") t.did.status_used = true; else if (b.lab === "builder") t.did.builder_used = true; else throw bad(400, "invalid_request", "lab must be status or builder"); save(acc); send(res, 200, { ok: true }); return true; }
      if (m === "GET" && path === "/v1/chipbits/status/questions") { send(res, 200, { questions: Q.map((x) => ({ q: x.q, options: x.o })) }); return true; }
      if (m === "POST" && path === "/v1/chipbits/status/check") {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = Q.map((x, i) => { const v = b.answers[String(i + 1)], answered = Number.isInteger(v) && v >= 0 && v < x.o.length, ok = answered && v === x.a; if (ok) correct++; return { answered, correct: ok, why: answered ? why(i) : undefined }; });
        const passed = correct >= 6; t.did.status_checked = true; if (passed) t.did.status_pass = true; save(acc);
        send(res, 200, { correct, total: Q.length, passed, rows }); return true;
      }
      return false;
    },
  };
};
