"use strict";
// ISO 20022 lab: a SIMPLIFIED credit-transfer message (real element names, an invented and much smaller subset), an old-style to XML
// mapping exercise, find-the-fault snippets and a paste-and-check box. All values are invented. Viewing and checking run in the
// browser; the server only grades the two quizzes and records progress. Not a complete or official schema.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.isolab = acc.isolab || { did: {} });

  const SAMPLE = `<Document>
  <FIToFICstmrCdtTrf>
    <GrpHdr>
      <MsgId>ZNB-2026-000417</MsgId>
      <CreDtTm>2026-12-03T09:15:00</CreDtTm>
      <NbOfTxs>1</NbOfTxs>
      <SttlmInf>
        <SttlmMtd>INDA</SttlmMtd>
      </SttlmInf>
    </GrpHdr>
    <CdtTrfTxInf>
      <PmtId>
        <EndToEndId>INV-88041</EndToEndId>
        <TxId>TX-00091</TxId>
      </PmtId>
      <IntrBkSttlmAmt Ccy="EUR">1250.00</IntrBkSttlmAmt>
      <IntrBkSttlmDt>2026-12-03</IntrBkSttlmDt>
      <ChrgBr>SHAR</ChrgBr>
      <Dbtr>
        <Nm>Example Trading Ltd</Nm>
      </Dbtr>
      <DbtrAcct>
        <Id>
          <IBAN>XX00TEST000000000001</IBAN>
        </Id>
      </DbtrAcct>
      <DbtrAgt>
        <FinInstnId>
          <BICFI>TESTAAA1XXX</BICFI>
        </FinInstnId>
      </DbtrAgt>
      <CdtrAgt>
        <FinInstnId>
          <BICFI>TESTBBB2XXX</BICFI>
        </FinInstnId>
      </CdtrAgt>
      <Cdtr>
        <Nm>Sample Supplies SA</Nm>
      </Cdtr>
      <CdtrAcct>
        <Id>
          <IBAN>XX00TEST000000000002</IBAN>
        </Id>
      </CdtrAcct>
      <RmtInf>
        <Ustrd>Invoice 88041 for November</Ustrd>
      </RmtInf>
    </CdtTrfTxInf>
  </FIToFICstmrCdtTrf>
</Document>`;
  const OLD = [":20:ZNB000417", ":32A:261203EUR1250,00", ":50K:/XX00TEST000000000001", "Example Trading Ltd", ":52A:TESTAAA1", ":57A:TESTBBB2", ":59:/XX00TEST000000000002", "Sample Supplies SA", ":70:Invoice 88041 for November", ":71A:SHA"].join("\n");

  // element -> [plain label, what it means, example]
  const DICT = {
    Document: ["Document", "The outer wrapper that holds one message.", "(container)"],
    FIToFICstmrCdtTrf: ["Financial institution credit transfer", "The message type: one bank asks another to pay a customer's money onward. This is the pacs.008 kind of message.", "(container)"],
    GrpHdr: ["Group header", "Details about the message as a whole, not about one payment.", "(container)"],
    MsgId: ["Message identification", "A reference the sender gives to this message so it can be found later.", "ZNB-2026-000417"],
    CreDtTm: ["Creation date and time", "When the message was created.", "2026-12-03T09:15:00"],
    NbOfTxs: ["Number of transactions", "How many payments are inside. Receivers check it matches what they find.", "1"],
    SttlmInf: ["Settlement information", "How the banks settle the money between them.", "(container)"],
    SttlmMtd: ["Settlement method", "A short code for the way the banks settle. INDA means the receiving bank is credited by an account held with the instructed bank.", "INDA"],
    CdtTrfTxInf: ["Credit transfer transaction information", "One payment. A message can hold many of these.", "(container)"],
    PmtId: ["Payment identification", "The references that follow this payment from start to finish.", "(container)"],
    EndToEndId: ["End-to-end identification", "A reference chosen by the payer that stays unchanged all the way to the receiver.", "INV-88041"],
    TxId: ["Transaction identification", "A reference given by the first bank, used between banks.", "TX-00091"],
    IntrBkSttlmAmt: ["Interbank settlement amount", "The amount the banks settle. The currency is an attribute, not part of the number.", "1250.00 EUR"],
    IntrBkSttlmDt: ["Interbank settlement date", "The day the banks settle. Written as year-month-day.", "2026-12-03"],
    ChrgBr: ["Charge bearer", "Who pays the bank fees. SHAR means they are shared between payer and payee.", "SHAR"],
    Dbtr: ["Debtor", "The party that pays.", "(container)"],
    DbtrAcct: ["Debtor account", "The paying party's account.", "(container)"],
    DbtrAgt: ["Debtor agent", "The paying party's bank.", "(container)"],
    CdtrAgt: ["Creditor agent", "The receiving party's bank.", "(container)"],
    Cdtr: ["Creditor", "The party that is paid.", "(container)"],
    CdtrAcct: ["Creditor account", "The receiving party's account.", "(container)"],
    Nm: ["Name", "A party's name.", "Example Trading Ltd"],
    Id: ["Identification", "A wrapper for an identifier, here the account number.", "(container)"],
    IBAN: ["International bank account number", "The account number in the international format. Invented here.", "XX00TEST000000000001"],
    FinInstnId: ["Financial institution identification", "A wrapper that identifies a bank.", "(container)"],
    BICFI: ["Bank identifier code", "The code that identifies a bank. Invented here.", "TESTAAA1XXX"],
    RmtInf: ["Remittance information", "What the payment is for, shown to the receiver.", "(container)"],
    Ustrd: ["Unstructured remittance", "Free text. A structured version exists for invoice numbers that machines can read.", "Invoice 88041 for November"],
  };

  const MAPQ = [
    [":59: first line (the beneficiary's account)", "Cdtr / CdtrAcct / Id / IBAN", ["Dbtr / DbtrAcct / Id / IBAN", "Cdtr / Nm", "GrpHdr / MsgId"]],
    [":59: second line (the beneficiary's name)", "Cdtr / Nm", ["Dbtr / Nm", "CdtrAcct / Id / IBAN", "RmtInf / Ustrd"]],
    [":50K: name line (the ordering customer's name)", "Dbtr / Nm", ["Cdtr / Nm", "DbtrAgt / FinInstnId / BICFI", "PmtId / EndToEndId"]],
    [":32A: the amount and currency", "IntrBkSttlmAmt (with its Ccy attribute)", ["IntrBkSttlmDt", "ChrgBr", "NbOfTxs"]],
    [":32A: the date", "IntrBkSttlmDt", ["CreDtTm", "IntrBkSttlmAmt", "SttlmMtd"]],
    [":70: remittance information", "RmtInf / Ustrd", ["PmtId / TxId", "Cdtr / Nm", "ChrgBr"]],
    [":71A: details of charges", "ChrgBr", ["SttlmMtd", "IntrBkSttlmAmt", "NbOfTxs"]],
    [":57A: the beneficiary's bank", "CdtrAgt / FinInstnId / BICFI", ["DbtrAgt / FinInstnId / BICFI", "Cdtr / Nm", "CdtrAcct / Id / IBAN"]],
  ].map((q, i) => { const pos = (i * 3 + 1) % 4, o = q[2].slice(); o.splice(pos, 0, q[1]); return { q: "Where does " + q[0] + " go in the XML message?", o, a: pos, right: q[1] }; });

  const FAULTS = [
    ["<Cdtr>\n  <Nm>Sample Supplies SA</Dbtr>\n</Cdtr>", "What is wrong?", "A tag is closed with the wrong name, so the XML is not well formed", ["The name is too long", "Cdtr should hold an IBAN", "A date is missing"], "Every opening tag needs its own matching closing tag, in the right order."],
    ["<IntrBkSttlmAmt>1250.00</IntrBkSttlmAmt>", "What is wrong?", "The currency attribute is missing", ["The amount has too many digits", "The element name is misspelled", "The amount must be negative"], "An amount needs its currency as the Ccy attribute, for example Ccy=\"EUR\"."],
    ["<IntrBkSttlmAmt Ccy=\"EUR\">1250.005</IntrBkSttlmAmt>", "What is wrong?", "Euro amounts allow two decimals, and this has three", ["The currency is not allowed", "The number is too small", "The tag is closed too early"], "The number of decimals depends on the currency. Euro uses two."],
    ["<IntrBkSttlmDt>03/12/2026</IntrBkSttlmDt>", "What is wrong?", "The date is not written as year-month-day", ["The year is too late", "The tag should be CreDtTm", "Dates must include a time"], "This kind of date is written 2026-12-03, which also avoids day and month confusion."],
    ["<CdtTrfTxInf>\n  <PmtId><EndToEndId>INV-1</EndToEndId></PmtId>\n  <IntrBkSttlmAmt Ccy=\"EUR\">10.00</IntrBkSttlmAmt>\n  <Cdtr><Nm>Sample Supplies SA</Nm></Cdtr>\n</CdtTrfTxInf>", "What is missing?", "The creditor account, so the bank cannot tell where to send the money", ["The debtor's phone number", "A second currency", "A group header inside the payment"], "A name alone does not tell the receiving bank which account to credit."],
    ["<GrpHdr>\n  <MsgId>A1</MsgId>\n  <NbOfTxs>2</NbOfTxs>\n</GrpHdr>\n... only one CdtTrfTxInf follows ...", "What is wrong?", "The header says two payments but only one is present", ["The message id is too short", "NbOfTxs must always be 1", "The group header must come last"], "Counts in headers are checked against the content. A mismatch makes the receiver reject or investigate the message."],
    ["<BICFI>XX00TEST000000000001</BICFI>", "What is wrong?", "An account number has been put where a bank code belongs", ["The bank code is too short", "BICFI must be a date", "The element should be Nm"], "A BIC identifies a bank. An IBAN identifies an account. Putting one where the other belongs is a classic mapping mistake."],
    ["<Nm>Smith & Sons</Nm>", "What is wrong?", "The ampersand must be written as &amp; in XML", ["Names cannot contain spaces", "The name is too long", "Names must be in capitals"], "A few characters, such as &, < and >, have a special meaning in XML and must be escaped."],
  ].map((x, i) => { const pos = (i * 3 + 2) % 4, o = x[3].slice(); o.splice(pos, 0, x[2]); return { snippet: x[0], q: x[1], o, a: pos, right: x[2], why: x[4] }; });

  const css = `<style>.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:12px;margin:12px 0}.note{border-left:4px solid #6b5fd6;padding:6px 10px;margin:10px 0}.mono{font-family:ui-monospace,Menlo,monospace}.tree{font-family:ui-monospace,Menlo,monospace;font-size:13px;overflow-wrap:anywhere}.tree ul{list-style:none;margin:0;padding-left:16px}.tree li{margin:2px 0}.tree .el{cursor:pointer;color:#4b3fb8}.tree .el:hover{text-decoration:underline}.tree .val{color:#555}.pane{background:#14122b;color:#e9e6ff;padding:10px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font-family:ui-monospace,Menlo,monospace;font-size:13px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}.good{color:#1b7a3d}.bad{color:#b3261e}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}textarea{width:100%;max-width:100%;min-height:200px;font-family:ui-monospace,Menlo,monospace;font-size:13px}@media(max-width:760px){.cols{grid-template-columns:1fr}}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / ISO 20022</div><h1>ISO 20022 message lab</h1>
<p class="lede">ISO 20022 is a standard for payment messages built from named, nested elements instead of fixed-size fields. This lab uses real element names and a much smaller, invented subset so you can see the shape of a credit transfer. Everything runs in your browser; nothing you paste is sent.</p>
<div class="note hint"><b>Simplified for learning.</b> This is not a complete or official schema, and the values are invented. Real messages have many more elements and strict rules. Always work from the official message definitions at work.</div>
<div class="card2"><strong>1. Explore a credit transfer</strong><p class="hint">Click an element name to see what it means.</p><div class="cols"><div class="tree" id="tr"></div><div><div class="pane" id="ex">Click an element on the left.</div></div></div></div>
<div class="card2"><strong>2. The old-style version of the same payment</strong><p class="hint">An old fixed-format message carries the same facts in tagged lines. Compare it with the tree above.</p><div class="pane" id="old"></div></div>
<div class="card2"><strong>3. Map the old fields</strong> <span class="hint">8 questions, 6 right passes.</span><div id="mq"></div><p><button class="primary" type="button" id="mg">Check answers</button> <span id="mm" class="hint"></span></p></div>
<div class="card2"><strong>4. Find the fault</strong> <span class="hint">8 snippets, 6 right passes.</span><div id="fq"></div><p><button class="primary" type="button" id="fg">Check answers</button> <span id="fm" class="hint"></span></p></div>
<div class="card2"><strong>5. Paste and check</strong><p class="hint">Paste a message in this simplified shape and get friendly checks. Nothing is sent anywhere.</p><textarea id="pa" aria-label="XML message"></textarea><p><button type="button" id="ld">Load the sample</button> <button type="button" id="br">Break it a little</button> <button class="primary" type="button" id="pk">Check</button></p><div id="pr"></div></div>
<div class="card2"><strong>Why it matters</strong><p>Old formats gave each fact a fixed slot, so names and addresses were squeezed and cut. ISO 20022 lets each fact have its own named element, with room for structured names, addresses and invoice details. That helps screening, reconciliation and automation, and it makes migration hard because every system has to map old fields to new elements. See the <a href="/knowledge/iso-20022-for-beginners">beginner guide</a> and the <a href="/academy/iso20022-basics">course</a>. Related: <a href="/labs/messages">Messaging explorer</a>, <a href="/labs/tlv">TLV decoder</a>, <a href="/labs/rails">Rails atlas</a>.</p></div>`;
    const script = `function $(i){return document.getElementById(i);}var SAMPLE=${JSON.stringify(SAMPLE)},OLD=${JSON.stringify(OLD)},DICT=${JSON.stringify(DICT)},sentV=false,sentP=false;
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
function kids(n){return [].slice.call(n.childNodes).filter(function(c){return c.nodeType===1;});}
function render(n,d){var k=kids(n),name=n.localName||n.nodeName;var h='<li><span class="el" data-n="'+Z.esc(name)+'">'+Z.esc(name)+'</span>';var at=n.attributes&&n.attributes.length?' <span class="val">'+[].slice.call(n.attributes).map(function(a){return Z.esc(a.name+'="'+a.value+'"');}).join(' ')+'</span>':'';h+=at;if(k.length){h+='<ul>'+k.map(function(c){return render(c,d+1);}).join('')+'</ul>';}else{h+=' <span class="val">'+Z.esc(n.textContent)+'</span>';}return h+'</li>';}
var doc=new DOMParser().parseFromString(SAMPLE,'application/xml');$('tr').innerHTML='<ul>'+render(doc.documentElement,0)+'</ul>';$('old').textContent=OLD;
[].slice.call(document.querySelectorAll('.el')).forEach(function(e){e.onclick=function(){var d=DICT[e.getAttribute('data-n')];if(!d)return;$('ex').textContent=e.getAttribute('data-n')+'\\n'+d[0]+'\\n\\n'+d[1]+(d[2]!=='(container)'?'\\n\\nExample: '+d[2]:'');if(!sentV&&Z.hasKey()){sentV=true;Z.api('POST','/v1/iso/used',{step:'viewed'});}};});
var MQ=[],FQ=[];
function opts(q,i,p){return q.options.map(function(o,j){return '<label class="opt"><input type="radio" name="'+p+(i+1)+'" value="'+j+'"> <span class="mono">'+Z.esc(o)+'</span></label>';}).join('');}
async function load(){var r=await call('GET','/v1/iso/mapping/questions');if(r.status===200){MQ=r.body.questions;$('mq').innerHTML=MQ.map(function(q,i){return '<div class="case"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div>'+opts(q,i,'m')+'<div id="mw'+(i+1)+'" class="hint"></div></div>';}).join('');}else{$('mm').textContent=Z.msg(r)||'Create a test key to start.';}
var f=await call('GET','/v1/iso/faults/questions');if(f.status===200){FQ=f.body.questions;$('fq').innerHTML=FQ.map(function(q,i){return '<div class="case"><div class="pane">'+Z.esc(q.snippet)+'</div><div>'+(i+1)+'. '+Z.esc(q.q)+'</div>'+opts(q,i,'f')+'<div id="fw'+(i+1)+'" class="hint"></div></div>';}).join('');}}
async function grade(path,list,prefix,msgId,wprefix,need){var a={};for(var i=1;i<=list.length;i++){var e=document.querySelector('input[name='+prefix+i+']:checked');if(e)a[i]=Number(e.value);}var r=await call('POST',path,{answers:a});if(r.status!==200){$(msgId).textContent=Z.msg(r);return;}$(msgId).textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going ('+need+' needed)');r.body.rows.forEach(function(w,i){var el=$(wprefix+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why):'';});}
$('mg').onclick=function(){grade('/v1/iso/mapping/check',MQ,'m','mm','mw',6);};$('fg').onclick=function(){grade('/v1/iso/faults/check',FQ,'f','fm','fw',6);};
function q1(n,p){var parts=p.split('/'),cur=[n];parts.forEach(function(s){var nx=[];cur.forEach(function(c){kids(c).forEach(function(k){if((k.localName||k.nodeName)===s)nx.push(k);});});cur=nx;});return cur;}
function check(){var out=[],t=$('pa').value;if(!t.trim()){return ['Paste or load a message first.'];}var d=new DOMParser().parseFromString(t,'application/xml');if(d.getElementsByTagName('parsererror').length){return ['The XML is not well formed: check that every tag is closed in the right order and that special characters such as & are escaped.'];}
var r=d.documentElement;if((r.localName||r.nodeName)!=='Document')out.push('The outer element should be Document.');
function need(p,label){var f=q1(r,p);if(!f.length){out.push('Missing: '+label+' ('+p+').');return null;}return f[0];}
var m=need('FIToFICstmrCdtTrf/GrpHdr/MsgId','message identification');var cd=need('FIToFICstmrCdtTrf/GrpHdr/CreDtTm','creation date and time');var nb=need('FIToFICstmrCdtTrf/GrpHdr/NbOfTxs','number of transactions');
var txs=q1(r,'FIToFICstmrCdtTrf/CdtTrfTxInf');if(!txs.length)out.push('Missing: at least one CdtTrfTxInf (a payment).');if(nb&&txs.length&&Number(nb.textContent)!==txs.length)out.push('NbOfTxs says '+nb.textContent+' but there are '+txs.length+' payments.');
txs.forEach(function(x,i){var L='Payment '+(i+1)+': ';function nd(p,l){var f=q1(x,p);if(!f.length){out.push(L+'missing '+l+' ('+p+').');return null;}return f[0];}
nd('PmtId/EndToEndId','end-to-end identification');var a=nd('IntrBkSttlmAmt','settlement amount');if(a){if(!a.getAttribute('Ccy'))out.push(L+'the amount has no Ccy attribute.');var v=a.textContent.trim();if(!/^[0-9]+([.][0-9]+)?$/.test(v))out.push(L+'the amount is not a plain positive number.');else if((v.split('.')[1]||'').length>2&&(a.getAttribute('Ccy')||'')==='EUR')out.push(L+'euro amounts allow at most two decimals.');}
var dt=nd('IntrBkSttlmDt','settlement date');if(dt&&!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dt.textContent.trim()))out.push(L+'the date should look like 2026-12-03.');
nd('Dbtr/Nm','debtor name');nd('Cdtr/Nm','creditor name');nd('CdtrAcct/Id/IBAN','creditor account');var b=q1(x,'CdtrAgt/FinInstnId/BICFI');if(b.length&&!/^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(b[0].textContent.trim()))out.push(L+'the bank code does not look like a bank code (8 or 11 letters and digits).');});
if(!out.length)out.push('No problems found against this simplified rule set.');return out;}
$('ld').onclick=function(){$('pa').value=SAMPLE;};$('br').onclick=function(){$('pa').value=($('pa').value||SAMPLE).replace('<NbOfTxs>1</NbOfTxs>','<NbOfTxs>2</NbOfTxs>').replace('2026-12-03</IntrBkSttlmDt>','03/12/2026</IntrBkSttlmDt>');};
$('pk').onclick=function(){var o=check();$('pr').innerHTML='<ul>'+o.map(function(x){return '<li>'+Z.esc(x)+'</li>';}).join('')+'</ul>';if(!sentP&&Z.hasKey()){sentP=true;Z.api('POST','/v1/iso/used',{step:'pasted'});}};
$('pa').value=SAMPLE;if(Z.hasKey())load();else{$('mm').textContent='Create a test key to start the quizzes.';$('fm').textContent='Create a test key to start the quizzes.';}`;
    return UI.shell({ title: "ISO 20022 – Zanboxx", description: "Explore a simplified ISO 20022 credit transfer, map old-style fields to XML elements and find faults. Real element names, invented data.", active: "labs", body, script });
  }

  const mk = (list) => list.map((x) => ({ q: x.q, snippet: x.snippet, options: x.o }));
  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/iso20022") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/iso/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "POST" && path === "/v1/iso/used") { const b = await readBody(req); if (!["viewed", "pasted"].includes(b.step)) throw bad(400, "invalid_request", "step must be viewed or pasted"); t.did[b.step] = true; save(acc); send(res, 200, { ok: true }); return true; }
      const grade = (list, passKey, checkedKey, whyOf) => async () => {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = list.map((x, i) => { const v = b.answers[String(i + 1)], answered = Number.isInteger(v) && v >= 0 && v < 4, ok = answered && v === x.a; if (ok) correct++; return { answered, correct: ok, why: answered ? whyOf(x) : undefined }; });
        const passed = correct >= 6; t.did[checkedKey] = true; if (passed) t.did[passKey] = true; save(acc);
        send(res, 200, { correct, total: list.length, passed, rows });
      };
      if (m === "GET" && path === "/v1/iso/mapping/questions") { send(res, 200, { questions: mk(MAPQ) }); return true; }
      if (m === "POST" && path === "/v1/iso/mapping/check") { await grade(MAPQ, "mapping_pass", "mapping_checked", (x) => "Correct answer: " + x.right + ".")(); return true; }
      if (m === "GET" && path === "/v1/iso/faults/questions") { send(res, 200, { questions: mk(FAULTS) }); return true; }
      if (m === "POST" && path === "/v1/iso/faults/check") { await grade(FAULTS, "faults_pass", "faults_checked", (x) => x.right + ". " + x.why)(); return true; }
      return false;
    },
  };
};
