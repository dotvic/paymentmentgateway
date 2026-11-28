"use strict";
// Bits, bytes and TLV: an encoding converter (hex, binary, decimal, BCD, ASCII, EBCDIC) and a tag-length-value decoder, each with
// checkable exercises. Tag numbers used in the samples are invented lab tags. No card data is involved.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.bits = acc.bits || { did: {} });

  // ---- encoding ----
  const EB = { " ": 0x40, ".": 0x4b, "<": 0x4c, "(": 0x4d, "+": 0x4e, "&": 0x50, "!": 0x5a, "$": 0x5b, "*": 0x5c, ")": 0x5d, ";": 0x5e, "-": 0x60, "/": 0x61, ",": 0x6b, "%": 0x6c, "_": 0x6d, ">": 0x6e, "?": 0x6f, ":": 0x7a, "#": 0x7b, "@": 0x7c, "'": 0x7d, "=": 0x7e, '"': 0x7f };
  const rng = (s, e, base) => { for (let i = 0; i <= e.charCodeAt(0) - s.charCodeAt(0); i++) EB[String.fromCharCode(s.charCodeAt(0) + i)] = base + i; };
  rng("a", "i", 0x81); rng("j", "r", 0x91); rng("s", "z", 0xa2); rng("A", "I", 0xc1); rng("J", "R", 0xd1); rng("S", "Z", 0xe2); rng("0", "9", 0xf0);
  const FROM_EB = {}; for (const k of Object.keys(EB)) FROM_EB[EB[k]] = k;
  const H = (buf) => [...buf].map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
  const cleanHex = (v) => { const s = String(v || "").replace(/^0x/i, "").replace(/[\s:,-]/g, ""); if (!s || s.length % 2 || !/^[0-9a-fA-F]+$/.test(s) || s.length > 512) throw bad(400, "invalid_input", "Give an even number of hex digits (0-9, A-F), up to 256 bytes"); return Buffer.from(s, "hex"); };
  function toBytes(mode, value) {
    value = String(value === undefined ? "" : value);
    if (mode === "hex") return cleanHex(value);
    if (mode === "text") { if (!value || value.length > 64 || !/^[\x20-\x7e]+$/.test(value)) throw bad(400, "invalid_input", "Text must be 1 to 64 printable ASCII characters"); return Buffer.from(value, "latin1"); }
    if (mode === "binary") { const s = value.replace(/\s+/g, ""); if (!s || s.length % 8 || !/^[01]+$/.test(s) || s.length > 512) throw bad(400, "invalid_input", "Give bits in groups of 8 (0 and 1 only)"); return Buffer.from(s.match(/.{8}/g).map((b) => parseInt(b, 2))); }
    if (mode === "decimal") { if (!/^[0-9]{1,15}$/.test(value.trim())) throw bad(400, "invalid_input", "Give a whole number up to 15 digits"); let n = BigInt(value.trim()); const out = []; do { out.unshift(Number(n & 255n)); n >>= 8n; } while (n > 0n); return Buffer.from(out); }
    throw bad(400, "invalid_input", "mode must be text, hex, binary or decimal");
  }
  function convert(mode, value) {
    const b = toBytes(mode, value), nib = H(b).replace(/ /g, "");
    const bcd = /^[0-9]+$/.test(nib) ? nib : null;
    const asc = [...b].map((x) => (x >= 0x20 && x < 0x7f ? String.fromCharCode(x) : ".")).join("");
    const ebc = [...b].map((x) => FROM_EB[x] || ".").join("");
    const out = { bytes: b.length, hex: H(b), binary: [...b].map((x) => x.toString(2).padStart(8, "0")).join(" "), decimal: b.length <= 6 ? String(b.readUIntBE(0, b.length)) : null, bcd_digits: bcd, as_ascii: asc, as_ebcdic: ebc };
    if (mode === "text") { const e = [...String(value)].map((c) => EB[c]); out.text_as_ebcdic_hex = e.every((x) => x !== undefined) ? H(Buffer.from(e)) : null; }
    return out;
  }
  const ENC_Q = [
    { q: "Write the text AB12 as ASCII hex (no spaces).", a: "41423132", h: "Look up each character: A is 41, B is 42, 1 is 31, 2 is 32." },
    { q: "What is the decimal value of the hex byte 7F?", a: "127", h: "7 x 16 + 15." },
    { q: "Write the hex byte 5A in binary (8 bits, no spaces).", a: "01011010", h: "5 is 0101 and A is 1010." },
    { q: "The bytes 12 50 hold packed decimal digits. Which digits are they?", a: "1250", h: "Each hex digit of a packed decimal byte is one decimal digit." },
    { q: "What is the EBCDIC hex code for the capital letter A?", a: "C1", h: "Use the converter: type A as text and read the EBCDIC hex." },
    { q: "How many bytes does a 16-digit number need when stored as packed decimal (two digits per byte)?", a: "8", h: "16 digits divided by 2." },
    { q: "A bitmap is 8000000000000000 in hex. Which field number does its single set bit announce?", a: "1", h: "The leftmost bit is field 1." },
    { q: "A bitmap is C000000000000000. How many fields does it announce?", a: "2", h: "C is 1100 in binary, so two bits are set in the first digit." },
    { q: "What is the ASCII hex code for the digit character 9?", a: "39", h: "ASCII digits start at 30 for 0." },
    { q: "The EBCDIC hex byte F5 is which digit?", a: "5", h: "EBCDIC digits run from F0 to F9." },
  ];

  // ---- TLV ----
  const TAGS = { E1: "Payment data (constructed)", E2: "Terminal data (constructed)", DF01: "Amount (packed decimal)", DF02: "Currency", DF03: "Date YYMMDD", DF04: "Terminal id", DF05: "Counter", DF06: "Cryptogram", DF07: "Note" };
  function tlvEncode(tag, val) {
    const t = Buffer.from(tag, "hex"), L = val.length < 128 ? Buffer.from([val.length]) : val.length < 256 ? Buffer.from([0x81, val.length]) : Buffer.from([0x82, val.length >> 8, val.length & 255]);
    return Buffer.concat([t, L, val]);
  }
  const SAMPLE_A = tlvEncode("E1", Buffer.concat([tlvEncode("DF01", Buffer.from("000000001250", "hex")), tlvEncode("DF02", Buffer.from("0978", "hex")), tlvEncode("DF05", Buffer.from("0017", "hex")), tlvEncode("DF06", Buffer.from("A1B2C3D4E5F60718", "hex"))]));
  const SAMPLE_B = tlvEncode("E2", Buffer.concat([tlvEncode("DF04", Buffer.from("TERM0001", "latin1")), tlvEncode("DF03", Buffer.from("261128", "hex")), tlvEncode("DF07", Buffer.alloc(130, 0x41))]));
  function tlvParse(buf, off, end, depth, out, budget) {
    while (off < end) {
      if (budget.n-- <= 0) throw bad(400, "invalid_input", "Too many elements");
      const start = off, first = buf[off++]; let tag = first.toString(16).toUpperCase().padStart(2, "0");
      if ((first & 0x1f) === 0x1f) { for (;;) { if (off >= end) throw bad(400, "invalid_tlv", "Tag runs past the end of the data at byte " + start); const nb = buf[off++]; tag += nb.toString(16).toUpperCase().padStart(2, "0"); if (!(nb & 0x80)) break; } }
      if (off >= end) throw bad(400, "invalid_tlv", "No length byte after tag " + tag + " at byte " + start);
      let len = buf[off++], lenBytes = 1;
      if (len & 0x80) { const n = len & 0x7f; if (n < 1 || n > 2) throw bad(400, "invalid_tlv", "Length form 0x" + len.toString(16) + " is not supported (use 1 or 2 length bytes)"); if (off + n > end) throw bad(400, "invalid_tlv", "Length bytes run past the end at byte " + start); len = n === 1 ? buf[off] : (buf[off] << 8) | buf[off + 1]; off += n; lenBytes = 1 + n; }
      if (off + len > end) throw bad(400, "invalid_tlv", "Tag " + tag + " says " + len + " bytes but only " + (end - off) + " remain");
      const constructed = !!(first & 0x20), node = { tag, name: TAGS[tag] || "unknown tag", offset: start, tag_bytes: tag.length / 2, length_bytes: lenBytes, length: len, constructed, depth };
      if (constructed) { node.children = []; tlvParse(buf, off, off + len, depth + 1, node.children, budget); } else node.value = H(buf.subarray(off, off + len)).replace(/ /g, "");
      out.push(node); off += len;
    }
  }
  const tlvQuestions = () => {
    const a = tlvDecodeHex(SAMPLE_A.toString("hex")), b = tlvDecodeHex(SAMPLE_B.toString("hex"));
    const e1 = a[0], df = (n, t) => n.children.find((c) => c.tag === t);
    return [
      { q: "In sample A, what is the length of the outer E1 element's value, in decimal?", a: String(e1.length), h: "Read the byte after tag E1 (it is hex)." },
      { q: "In sample A, what is the value of tag DF02 (hex digits)?", a: df(e1, "DF02").value, h: "Find DF02 inside E1." },
      { q: "How many elements sit directly inside E1 in sample A?", a: String(e1.children.length), h: "Count the children, not the nested bytes." },
      { q: "In sample B, the element DF07 holds 130 bytes. How many bytes does its length field take?", a: "2", h: "A first length byte of 81 means one more byte follows." },
      { q: "How many bytes long is the tag DF01 itself?", a: "2", h: "Tags that start with DF are written with two bytes." },
      { q: "In sample A, what is the value of tag DF05 as a decimal number?", a: String(parseInt(df(e1, "DF05").value, 16)), h: "Convert the hex value to decimal." },
      { q: "Is tag E1 constructed (does it contain other elements)? Answer yes or no.", a: "yes", h: "Look at the nested view in the decoder." },
      { q: "How many bytes is sample A in total?", a: String(SAMPLE_A.length), h: "Count the hex pairs, or use the converter." },
    ];
  };
  function tlvDecodeHex(hex) { const buf = cleanHex(hex), out = []; tlvParse(buf, 0, buf.length, 0, out, { n: 200 }); return out; }

  const norm = (s) => String(s === undefined || s === null ? "" : s).trim().replace(/[\s,]/g, "").toLowerCase();
  const grade = (qs, ans) => {
    let ok = 0; const rows = qs.map((x, i) => { const v = ans[i + 1] !== undefined ? ans[i + 1] : ans[String(i + 1)]; const c = v !== undefined && norm(v) === norm(x.a); if (c) ok++; return { n: i + 1, correct: c, answered: v !== undefined && String(v).trim() !== "", hint: c ? "" : x.h }; });
    return { correct: ok, total: qs.length, rows };
  };

  // ---- pages ----
  const css = `<style>textarea,select,input{width:auto}textarea{width:100%!important;font-family:ui-monospace,Menlo,monospace;min-height:70px}.t td,.t th{white-space:normal;overflow-wrap:anywhere;padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top}.mono{font-family:ui-monospace,Menlo,monospace;overflow-wrap:anywhere}.good{color:#1b7a3d}.bad{color:#b3261e}.tl{margin:2px 0;padding-left:14px;border-left:2px solid #c9c2f0;overflow-wrap:anywhere}select{max-width:100%}</style>`;
  const qBlock = (id) => `<div class="panel"><strong>Exercises</strong><p class="hint">Answer what you can, then check. Hints appear for wrong answers. Six right passes.</p><div id="${id}"></div><p><button class="primary" type="button" id="${id}go">Check answers</button> <span id="${id}m" class="hint"></span></p></div>`;
  const common = `function $(i){return document.getElementById(i);}async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
async function loadQ(path,id){var r=await call('GET',path);if(r.status!==200){$(id+'m').textContent=Z.msg(r)||'Create a test key to start.';return;}$(id).innerHTML=r.body.questions.map(function(q,i){return '<div style="margin:8px 0"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div><input data-n="'+(i+1)+'" size="22" autocomplete="off"></div>';}).join('');}
async function checkQ(path,id){var a={};[].slice.call(document.querySelectorAll('#'+id+' [data-n]')).forEach(function(e){if(e.value!=='')a[e.getAttribute('data-n')]=e.value;});var r=await call('POST',path,{answers:a});if(r.status!==200){$(id+'m').textContent=Z.msg(r);return;}$(id+'m').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going');[].slice.call(document.querySelectorAll('#'+id+' [data-n]')).forEach(function(e){var row=r.body.rows[Number(e.getAttribute('data-n'))-1];e.style.borderColor=row.correct?'#1b7a3d':(row.answered?'#b3261e':'');var p=e.parentNode;var h=p.querySelector('.hint');if(h)h.remove();if(!row.correct&&row.answered&&row.hint){var s=document.createElement('div');s.className='hint';s.textContent='Hint: '+row.hint;p.appendChild(s);}});}`;
  function encPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Bits, bytes and hex</div><h1>Bits, bytes and hex</h1>
<p class="lede">Payment messages are bytes. This lab converts between text, hex, binary and decimal, and shows what the same bytes look like as packed decimal (BCD), ASCII and EBCDIC, the older character set many card hosts still use.</p>
<div class="panel"><strong>Convert</strong><p>Input type <select id="md"><option value="text">Text</option><option value="hex">Hex</option><option value="binary">Binary</option><option value="decimal">Decimal</option></select> <input id="vl" size="26" value="AB12"> <button class="primary" type="button" id="go">Convert</button> <span id="cm" class="hint"></span></p><div id="cr"></div></div>
${qBlock("eq")}<p class="hint">Related: <a href="/academy/bits-bytes-and-tlv">Bits, bytes and TLV course</a>, <a href="/labs/tlv">TLV decoder</a>, <a href="/labs/messages">Messaging explorer</a>.</p>`;
    const script = common + `$('go').onclick=async function(){var r=await call('POST','/v1/encoding/convert',{mode:$('md').value,value:$('vl').value});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent='';var b=r.body;var rows=[['Bytes',b.bytes],['Hex',b.hex],['Binary',b.binary],['Decimal',b.decimal===null?'(too long to show)':b.decimal],['As packed decimal digits',b.bcd_digits===null?'not valid (a hex digit above 9)':b.bcd_digits],['As ASCII text',b.as_ascii],['As EBCDIC text',b.as_ebcdic]];if(b.text_as_ebcdic_hex!==undefined)rows.push(['Your text in EBCDIC hex',b.text_as_ebcdic_hex===null?'(a character has no code in this table)':b.text_as_ebcdic_hex]);$('cr').innerHTML='<table class="t">'+rows.map(function(x){return '<tr><th>'+Z.esc(x[0])+'</th><td class="mono">'+Z.esc(String(x[1]))+'</td></tr>';}).join('')+'</table>';};
$('eqgo').onclick=function(){checkQ('/v1/encoding/check','eq');};if(Z.hasKey())loadQ('/v1/encoding/questions','eq');else $('eqm').textContent='Create a test key to start.';`;
    return UI.shell({ title: "Bits, bytes and hex – Zanboxx", description: "Convert between text, hex, binary, decimal, packed decimal, ASCII and EBCDIC, with exercises.", active: "labs", body, script });
  }
  function tlvPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / TLV decoder</div><h1>TLV decoder</h1>
<p class="lede">Chip and terminal data is often sent as <strong>tag-length-value</strong> elements: a tag that names the data, a length, then the value. Some elements contain other elements. Paste hex to see it as a tree. The tags in the samples are invented lab tags.</p>
<div class="panel"><strong>Decode</strong><p><button type="button" id="sa">Sample A</button> <button type="button" id="sb">Sample B</button> <button class="primary" type="button" id="go">Decode</button> <span id="cm" class="hint"></span></p><textarea id="hx" spellcheck="false" placeholder="Paste hex here"></textarea><div id="tr"></div></div>
${qBlock("tq")}<p class="hint">Related: <a href="/academy/bits-bytes-and-tlv">Bits, bytes and TLV course</a>, <a href="/labs/encoding">Bits, bytes and hex</a>, <a href="/labs/messages">Messaging explorer</a>.</p>`;
    const script = common + `var SAMPLES=null;
function draw(n){var pad='<div class="tl" style="margin-left:'+(n.depth*10)+'px"><strong class="mono">'+Z.esc(n.tag)+'</strong> '+Z.esc(n.name)+' · at byte '+n.offset+' · length '+n.length+' ('+n.length_bytes+' length byte'+(n.length_bytes>1?'s':'')+')'+(n.value!==undefined?' · <span class="mono">'+Z.esc(n.value.length>60?n.value.slice(0,60)+'...':n.value)+'</span>':'')+'</div>';return pad+(n.children||[]).map(draw).join('');}
async function init(){var r=await call('GET','/v1/tlv/samples');if(r.status===200)SAMPLES=r.body;}
$('sa').onclick=function(){if(SAMPLES)$('hx').value=SAMPLES.a;};$('sb').onclick=function(){if(SAMPLES)$('hx').value=SAMPLES.b;};
$('go').onclick=async function(){var r=await call('POST','/v1/tlv/decode',{hex:$('hx').value});if(r.status!==200){$('cm').textContent=Z.msg(r);$('tr').innerHTML='';return;}$('cm').textContent='';$('tr').innerHTML=r.body.elements.map(draw).join('');};
$('tqgo').onclick=function(){checkQ('/v1/tlv/check','tq');};if(Z.hasKey()){init();loadQ('/v1/tlv/questions','tq');}else $('tqm').textContent='Create a test key to start.';`;
    return UI.shell({ title: "TLV decoder – Zanboxx", description: "Decode tag-length-value data into a tree and practise reading tags, lengths and nested elements.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/encoding") { html(res, 200, encPage()); return true; }
      if (m === "GET" && path === "/labs/tlv") { html(res, 200, tlvPage()); return true; }
      if (!path.startsWith("/v1/encoding") && !path.startsWith("/v1/tlv")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "POST" && path === "/v1/encoding/convert") { const b = await readBody(req), r = convert(String(b.mode), b.value); t.did.enc_converted = true; if (r.text_as_ebcdic_hex) t.did.enc_ebcdic = true; save(acc); send(res, 200, r); return true; }
      if (m === "GET" && path === "/v1/encoding/questions") { send(res, 200, { questions: ENC_Q.map((x) => ({ q: x.q })) }); return true; }
      if (m === "POST" && path === "/v1/encoding/check") { const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object"); const g = grade(ENC_Q, b.answers); g.passed = g.correct >= 6; t.did.enc_checked = true; if (g.passed) t.did.enc_pass = true; save(acc); send(res, 200, g); return true; }
      if (m === "GET" && path === "/v1/tlv/samples") { send(res, 200, { a: SAMPLE_A.toString("hex").toUpperCase(), b: SAMPLE_B.toString("hex").toUpperCase(), tags: TAGS }); return true; }
      if (m === "POST" && path === "/v1/tlv/decode") { const b = await readBody(req), els = tlvDecodeHex(b.hex); t.did.tlv_decoded = true; if (els.some((e) => e.children && e.children.length)) t.did.tlv_nested = true; save(acc); send(res, 200, { elements: els }); return true; }
      if (m === "GET" && path === "/v1/tlv/questions") { send(res, 200, { questions: tlvQuestions().map((x) => ({ q: x.q })) }); return true; }
      if (m === "POST" && path === "/v1/tlv/check") { const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object"); const g = grade(tlvQuestions(), b.answers); g.passed = g.correct >= 6; t.did.tlv_checked = true; if (g.passed) t.did.tlv_pass = true; save(acc); send(res, 200, g); return true; }
      return false;
    },
  };
};
