"use strict";
// PIN journey lab: a TOY model of how a PIN block travels and how an offset is used to verify a PIN.
// Everything here (block layout, scrambling, key schedule, hash) is invented for teaching and is NOT a real or safe scheme.
// The maths runs in the browser; the server only grades the quiz and records progress. Nothing typed in the lab is sent.

function toyLib() {
  var HEX = "0123456789ABCDEF";
  function nib(c) { return HEX.indexOf(c); }
  function panPart(pan) { return pan.slice(-13, -1); }
  function clearBlock(pin, pan) {
    var b = HEX[pin.length] + pin; while (b.length < 16) b += "F";
    var f = "0000" + panPart(pan), o = "";
    for (var i = 0; i < 16; i++) o += HEX[nib(b[i]) ^ nib(f[i])];
    return o;
  }
  function unclear(block, pan) {
    var f = "0000" + panPart(pan), b = "";
    for (var i = 0; i < 16; i++) b += HEX[nib(block[i]) ^ nib(f[i])];
    var len = nib(b[0]); return b.slice(1, 1 + len);
  }
  function rot(s, n) { n = n % 16; return s.slice(n) + s.slice(0, n); }
  function ksum(k) { var t = 0; for (var i = 0; i < k.length; i++) t += nib(k[i]); return t % 16; }
  function enc(b, k) { var o = ""; for (var i = 0; i < 16; i++) o += HEX[(nib(b[i]) + nib(k[i % k.length]) + i) % 16]; return rot(o, ksum(k)); }
  function dec(b, k) { var s = rot(b, 16 - ksum(k)), o = ""; for (var i = 0; i < 16; i++) o += HEX[(nib(s[i]) - nib(k[i % k.length]) - i + 32) % 16]; return o; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 10007; return h; }
  function natural(pan, pvk) { return String((hash(panPart(pan) + pvk) * 7919 + 1234) % 10000).padStart(4, "0"); }
  function diff(a, b) { var o = ""; for (var i = 0; i < 4; i++) o += String((Number(a[i]) - Number(b[i]) + 10) % 10); return o; }
  function add(a, b) { var o = ""; for (var i = 0; i < 4; i++) o += String((Number(a[i]) + Number(b[i])) % 10); return o; }
  return { clearBlock: clearBlock, unclear: unclear, enc: enc, dec: dec, natural: natural, offsetOf: diff, apply: add };
}

module.exports = function ({ html, ctx, UI }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.pinlab = acc.pinlab || { did: {} });

  const QS = [
    ["In this toy model, where is the PIN compared with the stored offset?", "Inside the secure hardware module, never in ordinary application code", ["In the terminal's screen software", "In the web server that receives the message", "In the log file, so it can be audited"]],
    ["What does a PIN offset hold?", "The difference between the PIN the customer chose and a PIN worked out from the card number and a secret key", ["The customer's PIN, encrypted", "The last four digits of the card number", "A copy of the PIN block"]],
    ["A thief copies the whole offset table but has no keys. What can they learn?", "Very little, because offsets alone do not reveal the PINs", ["Every customer's PIN", "Every PIN that starts with 0", "The secret key"]],
    ["A thief copies the table and can also use the hardware module freely to test guesses. What is the risk?", "They can try many guesses quickly, so limits on tries and on module commands matter", ["None, because offsets cannot be used", "They can read the keys directly", "They can only change the offsets"]],
    ["Why is the PIN block decrypted and re-encrypted at the switch?", "Each hop uses its own key, so a leaked key for one link does not expose the others", ["To make the block shorter", "Because the PIN changes at each hop", "To count the digits"]],
    ["A natural PIN is 5555 and the customer chose 1234. Digit by digit (no carry), what is the offset?", "6789", ["4321", "1234", "6666"]],
    ["After three wrong PIN tries in the lab, what happens?", "The PIN is blocked and needs the issuer to unblock it", ["The terminal tries again by itself", "The offset is shown on screen", "The PIN is reset to 0000"]],
    ["How do the PIN block and the PIN offset relate?", "They protect different stages (transit and storage) and are used together", ["You choose one or the other", "The offset replaces the block", "The block is the stored copy of the offset"]],
  ].map((q, i) => { const pos = (i * 3 + 1) % 4, o = q[2].slice(); o.splice(pos, 0, q[1]); return { q: q[0], o, a: pos, right: q[1] }; });

  const css = `<style>.mono{font-family:ui-monospace,Menlo,monospace;overflow-wrap:anywhere}.step{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:10px;margin:10px 0}.hop{background:#14122b;color:#e9e6ff;padding:8px;border-radius:8px;margin:6px 0;font-size:13px}.good{color:#1b7a3d}.bad{color:#b3261e}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}.warn{border-left:4px solid #b3261e;padding:6px 10px;background:#fdf1f0;margin:10px 0}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / PIN journey</div><h1>PIN journey</h1>
<p class="lede">Follow a test PIN from the keypad to the bank. You will see the PIN mixed with the card number into a <em>block</em>, scrambled under a different key at every hop, and finally checked against a stored <em>offset</em> by a pretend security module.</p>
<div class="warn"><strong>This is a toy.</strong> The layout, scrambling and key handling are invented for teaching and are not a real or safe scheme. Use test numbers only. Everything is calculated in your browser and nothing you type is sent.</div>
<div class="step"><strong>1. The bank issues the card</strong><p class="hint">Pick a test card number and the PIN the customer chooses. The bank's module works out a <em>natural PIN</em> from the card number and a secret key, then stores only the <em>offset</em>: the difference between the two PINs.</p>
<label for="pan">Test card number</label> <input id="pan" class="mono" value="4111111111111111" maxlength="19" style="max-width:240px"> <label for="pin">Chosen PIN (4 digits)</label> <input id="pin" class="mono" value="2580" maxlength="4" style="max-width:90px"> <button type="button" id="iss">Issue card</button><div id="i1" class="hint"></div></div>
<div class="step"><strong>2. A transaction</strong><p class="hint">Type a PIN at the pretend terminal. Three wrong tries block the PIN.</p>
<label for="try">PIN typed</label> <input id="try" class="mono" value="2580" maxlength="4" style="max-width:90px"> <button type="button" id="go1" class="primary">Enter PIN</button> <button type="button" id="rs">Unblock (issuer)</button> <span id="tr" class="hint"></span><div id="hops"></div></div>
<div class="step"><strong>Keys in this toy</strong><div class="mono hint">Terminal key TK = 3A7C19E5 &nbsp; Switch key SK = B2046D8F &nbsp; Issuer key IK = 5E91C3A0 &nbsp; Verification key PVK = A1B2C3D4</div></div>
<div class="step"><strong>Quiz</strong> <span class="hint">8 questions, 6 right passes.</span><div id="qs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p></div>
<p class="hint">Related: <a href="/intelligence/pin-safety-explained-the-sealed-envelope-and-the-locker-list">PIN safety explained simply</a>, <a href="/labs/casebook">Casebook</a>, <a href="/labs/builder">Request builder</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var T=(${toyLib.toString()})();
var TK='3A7C19E5',SK='B2046D8F',IK='5E91C3A0',PVK='A1B2C3D4',card=null,tries=0,sentB=false,sentV=false,sentL=false;
function mark(s){if(Z.hasKey())Z.api('POST','/v1/pinlab/used',{step:s});}
function digits(v,n){return new RegExp('^[0-9]{'+n+'}$').test(v);}
$('iss').onclick=function(){var pan=$('pan').value.replace(/[^0-9]/g,''),pin=$('pin').value;if(pan.length<13||pan.length>19||!digits(pin,4)){$('i1').textContent='Use a card number of 13 to 19 digits and a 4 digit PIN.';return;}
var nat=T.natural(pan,PVK),off=T.offsetOf(pin,nat);card={pan:pan,off:off};tries=0;$('tr').textContent='';$('hops').innerHTML='';
$('i1').innerHTML='Natural PIN worked out by the module: <b class="mono">'+nat+'</b>. Stored offset: <b class="mono">'+off+'</b>. The bank keeps the offset, <em>not</em> the PIN and not the natural PIN.';};
$('rs').onclick=function(){tries=0;$('tr').textContent='Unblocked.';};
$('go1').onclick=function(){if(!card){$('tr').textContent='Issue a card first.';return;}if(tries>=3){$('tr').textContent='PIN blocked. The issuer must unblock it.';return;}
var t=$('try').value;if(!digits(t,4)){$('tr').textContent='Type 4 digits.';return;}
var clear=T.clearBlock(t,card.pan),b1=T.enc(clear,TK),b2=T.enc(T.dec(b1,TK),SK),b3=T.enc(T.dec(b2,SK),IK);
var back=T.unclear(T.dec(b3,IK),card.pan),nat=T.natural(card.pan,PVK),calc=T.apply(nat,card.off),ok=(calc===back);
var h=function(n,x){return '<div class="hop"><b>'+Z.esc(n)+'</b><br><span class="mono">'+Z.esc(x)+'</span></div>';};
$('hops').innerHTML=h('Keypad: PIN mixed with card number (clear block)',clear)+h('Terminal: scrambled under TK',b1)+h('Switch: unscrambled with TK, scrambled under SK',b2)+h('Issuer: unscrambled with SK, scrambled under IK',b3)+h('Module: unscrambled with IK, PIN pulled out (never leaves the module)','PIN '+back.replace(/./g,'*')+' (hidden)')+h('Module: natural PIN '+nat+' plus offset '+card.off+' gives '+calc+'; typed PIN is '+back,ok?'Match: approved':'No match: declined');
if(!sentB){sentB=true;mark('built');}
if(ok){tries=0;$('tr').innerHTML='<span class="good">Approved.</span>';if(!sentV){sentV=true;mark('verified');}}else{tries++;$('tr').innerHTML='<span class="bad">Wrong PIN. Tries used: '+tries+' of 3.</span>'+(tries>=3?' PIN blocked.':'');if(tries>=3&&!sentL){sentL=true;mark('locked');}}};
var Q=[];async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
async function load(){var r=await call('GET','/v1/pinlab/questions');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div class="case"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div>'+q.options.map(function(o,j){return '<label class="opt"><input type="radio" name="q'+(i+1)+'" value="'+j+'"> '+Z.esc(o)+'</label>';}).join('')+'<div id="w'+(i+1)+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=Q.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e)a[i]=Number(e.value);}var r=await call('POST','/v1/pinlab/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (6 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why):'';});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start the quiz.';`;
    return UI.shell({ title: "PIN journey – Zanboxx", description: "Follow a test PIN through a toy PIN block, hop by hop, and see how a stored offset verifies it. A teaching toy, not a real scheme.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/pin") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/pinlab/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/pinlab/questions") { send(res, 200, { questions: QS.map((x) => ({ q: x.q, options: x.o })) }); return true; }
      if (m === "POST" && path === "/v1/pinlab/used") {
        const b = await readBody(req); if (!["built", "verified", "locked"].includes(b.step)) throw bad(400, "invalid_request", "step must be built, verified or locked");
        t.did[b.step] = true; save(acc); send(res, 200, { ok: true }); return true;
      }
      if (m === "POST" && path === "/v1/pinlab/check") {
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
module.exports.toyLib = toyLib;
