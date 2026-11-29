"use strict";
// Request builder lab: the reverse of the TLV decoder. Tags are the invented ones used in the TLV lab. Encoding in the
// free-form builder runs in the browser; the server only grades typed answers and records progress.

module.exports = function ({ html, ctx, UI }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.chipbits = acc.chipbits || { did: {} });
  const TAGS = { E1: "Payment data (constructed)", DF01: "Amount (6 bytes, packed decimal)", DF02: "Currency (2 bytes)", DF03: "Date YYMMDD (3 bytes)", DF04: "Terminal id (8 characters)", DF05: "Counter (2 bytes)", DF06: "Cryptogram (8 bytes)", DF07: "Note (any length)" };
  const hexLen = (n) => (n < 128 ? n.toString(16).padStart(2, "0") : n < 256 ? "81" + n.toString(16).padStart(2, "0") : "82" + n.toString(16).padStart(4, "0"));
  const el = (tag, hex) => tag + hexLen(hex.length / 2) + hex;
  const pad = (n, w) => String(n).padStart(w, "0");
  const ascii = (s) => Buffer.from(s, "latin1").toString("hex");
  const EX = [
    { q: "Encode the currency 0978 as tag DF02. Type the full element in hex.", a: el("DF02", "0978"), h: "Tag, one length byte, then the value." },
    { q: "Encode the counter 23 (decimal) as tag DF05. The value is 2 bytes. Type the full element in hex.", a: el("DF05", (23).toString(16).padStart(4, "0")), h: "23 in decimal is 17 in hex; pad to 2 bytes." },
    { q: "Encode the terminal id TERM0042 as tag DF04 (ASCII characters). Type the full element in hex.", a: el("DF04", ascii("TERM0042")), h: "Each character is one byte. T is 54." },
    { q: "Encode the amount 12.50 as tag DF01: 6 bytes of packed decimal holding the cents (1250). Type the full element in hex.", a: el("DF01", pad(1250, 12)), h: "Twelve digits, two per byte: 000000001250." },
    { q: "Encode the date 28 November 2026 as tag DF03 (YYMMDD, packed). Type the full element in hex.", a: el("DF03", "261128"), h: "Digits are written as they are, two per byte." },
    { q: "A note value is 130 bytes long. Type just the length field in hex.", a: hexLen(130), h: "130 is above 127, so the length needs a prefix byte saying how many length bytes follow." },
    { q: "Wrap amount 25.00 (DF01) and currency 0978 (DF02), in that order, inside tag E1. Type the whole element in hex.", a: el("E1", el("DF01", pad(2500, 12)) + el("DF02", "0978")), h: "Build the two inner elements first, add up their lengths, then add E1 and its length." },
    { q: "Wrap amount 3.10 (DF01), currency 0978 (DF02) and counter 5 (DF05, 2 bytes), in that order, inside tag E1. Type the whole element in hex.", a: el("E1", el("DF01", pad(310, 12)) + el("DF02", "0978") + el("DF05", "0005")), h: "Inner lengths: 9 + 5 + 5 bytes." },
  ];
  const norm = (s) => String(s || "").replace(/[^0-9a-fA-F]/g, "").toUpperCase();

  const css = `<style>.mono{font-family:ui-monospace,Menlo,monospace}.row2{display:grid;grid-template-columns:1fr 2fr auto;gap:6px;margin:6px 0}.row2 input,.row2 select{max-width:100%;min-width:0}.out{background:#14122b;color:#e9e6ff;padding:10px;border-radius:8px;overflow-wrap:anywhere;margin:8px 0}.good{color:#1b7a3d}.bad{color:#b3261e}@media(max-width:600px){.row2{grid-template-columns:1fr}}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Request builder</div><h1>Request builder</h1>
<p class="lede">The <a href="/labs/tlv">TLV decoder</a> reads tag, length, value data. This lab goes the other way: you build it. Pick tags, type values in hex or text, and watch the length bytes appear. Encoding happens in your browser; nothing you type here is sent. All tags are invented.</p>
<div class="panel"><strong>Free-form builder</strong><div id="rows"></div><p><button type="button" id="add">Add element</button> <label><input type="checkbox" id="wrap" style="width:auto"> Wrap everything in E1</label></p><div class="hint">Output (hex)</div><div class="out mono" id="out">(empty)</div><div class="hint" id="lenmsg"></div></div>
<div class="panel"><strong>Exercises</strong> <span class="hint">8 exercises, 6 right passes. Spaces and case do not matter.</span><div id="qs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p></div>
<p class="hint">Related: <a href="/labs/statusbits">Status bits</a>, <a href="/labs/tlv">TLV decoder</a>, <a href="/labs/encoding">Bits, bytes and hex</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var TAGS=${JSON.stringify(TAGS)};var sent=false;
function hl(n){return n<128?('0'+n.toString(16)).slice(-2):(n<256?'81'+('0'+n.toString(16)).slice(-2):'82'+('000'+n.toString(16)).slice(-4));}
function ascii(s){var o='';for(var i=0;i<s.length;i++)o+=('0'+(s.charCodeAt(i)&255).toString(16)).slice(-2);return o;}
var rows=[{tag:'DF02',val:'0978'}];
function drawRows(){$('rows').innerHTML=rows.map(function(r,i){return '<div class="row2"><select data-i="'+i+'" class="ts">'+Object.keys(TAGS).filter(function(t){return t!=='E1';}).map(function(t){return '<option value="'+t+'"'+(t===r.tag?' selected':'')+'>'+t+' '+Z.esc(TAGS[t])+'</option>';}).join('')+'</select><input data-i="'+i+'" class="vs mono" value="'+Z.esc(r.val)+'" placeholder="hex value, or text:ABC" autocomplete="off"><button type="button" data-i="'+i+'" class="rm">Remove</button></div>';}).join('');
[].slice.call(document.querySelectorAll('.ts')).forEach(function(e){e.onchange=function(){rows[e.getAttribute('data-i')].tag=e.value;build();};});
[].slice.call(document.querySelectorAll('.vs')).forEach(function(e){e.oninput=function(){rows[e.getAttribute('data-i')].val=e.value;build();};});
[].slice.call(document.querySelectorAll('.rm')).forEach(function(e){e.onclick=function(){rows.splice(Number(e.getAttribute('data-i')),1);drawRows();build();};});}
function build(){var msg=[],out='';rows.forEach(function(r){var v=r.val.trim(),hex=v.indexOf('text:')===0?ascii(v.slice(5)):v.replace(/[^0-9a-fA-F]/g,'');if(hex.length%2){msg.push(r.tag+': odd number of hex digits');hex=hex+'0';}out+=r.tag+hl(hex.length/2)+hex;});
if($('wrap').checked&&out)out='E1'+hl(out.length/2)+out;$('out').textContent=(out||'(empty)').toUpperCase();$('lenmsg').textContent=msg.join(' ')||(out?(out.length/2)+' bytes in total.':'');
if(!sent&&out&&Z.hasKey()){sent=true;Z.api('POST','/v1/chipbits/used',{lab:'builder'});}}
$('add').onclick=function(){rows.push({tag:'DF05',val:'0001'});drawRows();build();};$('wrap').onchange=build;drawRows();build();
var Q=[];async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
async function load(){var r=await call('GET','/v1/chipbits/builder/questions');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div class="case"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div><input class="mono" id="a'+(i+1)+'" autocomplete="off" style="width:100%;max-width:100%"><div class="hint">Hint: '+Z.esc(q.hint)+'</div><div id="w'+(i+1)+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=Q.length;i++){var e=$('a'+i);if(e&&e.value.trim())a[i]=e.value;}var r=await call('POST','/v1/chipbits/builder/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (6 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right.':'Not quite. Expected: <span class="mono">'+Z.esc(w.expected)+'</span>')+'</span>':'';});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start the exercises.';`;
    return UI.shell({ title: "Request builder – Zanboxx", description: "Build tag, length, value data by hand: the reverse of the TLV decoder. Invented tags, test data only.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/builder") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/chipbits/builder/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/chipbits/builder/questions") { send(res, 200, { questions: EX.map((x) => ({ q: x.q, hint: x.h })) }); return true; }
      if (m === "POST" && path === "/v1/chipbits/builder/check") {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = EX.map((x, i) => { const v = b.answers[String(i + 1)], answered = typeof v === "string" && v.trim().length > 0, ok = answered && norm(v) === x.a.toUpperCase(); if (ok) correct++; return { answered, correct: ok, expected: answered && !ok ? x.a.toUpperCase() : undefined }; });
        const passed = correct >= 6; t.did.builder_checked = true; if (passed) t.did.builder_pass = true; save(acc);
        send(res, 200, { correct, total: EX.length, passed, rows }); return true;
      }
      return false;
    },
  };
};
