"use strict";
// Saved scenarios: a short list of API calls with expected results, saved per account and run with your own test key.
// The runner is one piece of plain JavaScript that runs in the browser on the page and as a command-line script for CI.

// RUNNER_SRC is shared text. It uses only single-quoted strings and no backslashes so it survives being embedded in a page script.
const RUNNER_SRC = `function zbGet(o,p){var a=String(p).split('.');for(var i=0;i<a.length;i++){if(o===null||o===undefined)return undefined;o=o[a[i]];}return o;}
function zbSub(s,v){var k=Object.keys(v);for(var i=0;i<k.length;i++){s=s.split('{{'+k[i]+'}}').join(String(v[k[i]]));}return s;}
async function zbRun(call,sc,uniq){var vars={uniq:uniq};var out={name:sc.name,passed:true,steps:[]};
for(var i=0;i<sc.steps.length;i++){var s=sc.steps[i];var path=zbSub(s.path,vars);var body=s.body?JSON.parse(zbSub(JSON.stringify(s.body),vars)):undefined;
var r;try{r=await call(s.method,path,body);}catch(e){r={status:0,body:{error:{message:String(e&&e.message||e)}}};}
var res={n:i+1,label:s.label||(s.method+' '+path),status:r.status,checks:[]};var ex=s.expect||{};
if(ex.status!==undefined)res.checks.push({path:'status',want:ex.status,got:r.status,ok:String(ex.status)===String(r.status)});
var js=ex.json||{};Object.keys(js).forEach(function(k){var g=zbGet(r.body,k);res.checks.push({path:k,want:js[k],got:g===undefined?null:g,ok:String(js[k])===String(g)});});
var sv=s.save||{};Object.keys(sv).forEach(function(k){vars[k]=zbGet(r.body,sv[k]);});
res.passed=res.checks.every(function(c){return c.ok;});if(!res.passed)out.passed=false;out.steps.push(res);if(!res.passed)break;}
return out;}`;

const CLI_SRC = `'use strict';
// Runs your saved Zanboxx scenarios. Usage: ZANBOXX_KEY=sk_test_... node scenario-runner.js https://zanboxx.com
${RUNNER_SRC}
(async function(){
  var base=(process.argv[2]||'').replace(/[/]$/,''),key=process.env.ZANBOXX_KEY;
  if(!base||!key){console.error('Usage: ZANBOXX_KEY=<test key> node scenario-runner.js <site url>');process.exit(2);}
  async function call(m,p,b){var r=await fetch(base+p,{method:m,headers:{'content-type':'application/json',authorization:'Bearer '+key},body:b?JSON.stringify(b):undefined});var t=await r.text();var j;try{j=JSON.parse(t);}catch(e){j={};}return {status:r.status,body:j};}
  var list=await call('GET','/v1/scenarios');
  if(list.status!==200){console.error('Could not load scenarios: '+list.status);process.exit(2);}
  var failed=0,uniq='ci'+Date.now().toString(36);
  for(var i=0;i<list.body.scenarios.length;i++){var sc=list.body.scenarios[i];var r=await zbRun(call,sc,uniq+i);
    console.log((r.passed?'PASS ':'FAIL ')+sc.name);
    r.steps.forEach(function(s){s.checks.filter(function(c){return !c.ok;}).forEach(function(c){console.log('   step '+s.n+' '+s.label+': '+c.path+' expected '+c.want+' got '+c.got);});});
    await call('POST','/v1/scenarios/'+sc.id+'/result',{passed:r.passed,steps_passed:r.steps.filter(function(s){return s.passed;}).length,steps_total:sc.steps.length});
    if(!r.passed)failed++;}
  console.log(failed?failed+' scenario(s) failed':'All scenarios passed');process.exit(failed?1:0);
})();
`;

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save, rnd } = ctx;
  const MAX_SCN = 10, MAX_STEPS = 12;
  const st = (acc) => (acc.apitest = acc.apitest || { did: {}, scenarios: [] });
  const PATH_RE = /^\/v1\/(payments|disputes|settlements|agreements|reports|usage)(\/[A-Za-z0-9_.{}-]*)*$/;
  const DOT = /^[A-Za-z0-9_.-]{1,60}$/;

  function cleanSteps(steps) {
    if (!Array.isArray(steps) || !steps.length || steps.length > MAX_STEPS) throw bad(400, "invalid_request", `steps must be a list of 1 to ${MAX_STEPS} steps`);
    return steps.map((s, i) => {
      const at = `step ${i + 1}: `;
      if (!s || typeof s !== "object") throw bad(400, "invalid_request", at + "must be an object");
      if (!["GET", "POST"].includes(s.method)) throw bad(400, "invalid_request", at + "method must be GET or POST");
      if (typeof s.path !== "string" || s.path.length > 120 || s.path.includes("..") || !PATH_RE.test(s.path)) throw bad(400, "invalid_request", at + "path must start with /v1/payments, /v1/disputes, /v1/settlements, /v1/agreements, /v1/reports or /v1/usage");
      const o = { method: s.method, path: s.path };
      if (s.label !== undefined) o.label = String(s.label).slice(0, 80);
      if (s.body !== undefined) { if (!s.body || typeof s.body !== "object" || Array.isArray(s.body) || JSON.stringify(s.body).length > 4000) throw bad(400, "invalid_request", at + "body must be an object under 4000 characters"); o.body = s.body; }
      if (s.expect !== undefined) {
        const e = s.expect; if (!e || typeof e !== "object") throw bad(400, "invalid_request", at + "expect must be an object");
        o.expect = {}; if (e.status !== undefined) { if (!Number.isInteger(e.status) || e.status < 100 || e.status > 599) throw bad(400, "invalid_request", at + "expect.status must be an HTTP status number"); o.expect.status = e.status; }
        if (e.json !== undefined) { const ks = Object.keys(e.json || {}); if (!e.json || typeof e.json !== "object" || ks.length > 8 || ks.some((k) => !DOT.test(k) || !["string", "number", "boolean"].includes(typeof e.json[k]))) throw bad(400, "invalid_request", at + "expect.json must map up to 8 dotted paths to text, number or true/false values"); o.expect.json = e.json; }
      }
      if (s.save !== undefined) { const ks = Object.keys(s.save || {}); if (!s.save || typeof s.save !== "object" || ks.length > 4 || ks.some((k) => !/^[a-z][a-z0-9_]{0,15}$/.test(k) || typeof s.save[k] !== "string" || !DOT.test(s.save[k]))) throw bad(400, "invalid_request", at + "save must map up to 4 variable names (lowercase) to dotted response paths"); o.save = s.save; }
      return o;
    });
  }
  const STARTERS = [
    { name: "Card purchase then partial refund", steps: [
      { label: "Purchase", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-p", method: "card", transaction_type: "purchase", amount: 25, currency: "EUR", card_number: "4111111111111111" }, expect: { status: 201, json: { "status.code": "SBX-2000", transaction_state: "success" } }, save: { tx: "id" } },
      { label: "Refund 5", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-r", method: "card", transaction_type: "refund", amount: 5, currency: "EUR", parent_transaction_id: "{{tx}}" }, expect: { status: 201, json: { "status.code": "SBX-2000" } } },
      { label: "Read the purchase back", method: "GET", path: "/v1/payments/{{tx}}", expect: { status: 200, json: { refunded_amount: 5 } } },
    ] },
    { name: "Insufficient funds by magic amount", steps: [
      { label: "Amount ending .51", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-n", method: "card", transaction_type: "purchase", amount: 10.51, currency: "EUR", scenario: "amount" }, expect: { status: 201, json: { "status.code": "SBX-4051", transaction_state: "failed" } } },
    ] },
    { name: "Over-refund is rejected", steps: [
      { label: "Purchase 10", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-p", method: "card", transaction_type: "purchase", amount: 10, currency: "EUR", scenario: "approve" }, expect: { status: 201 }, save: { tx: "id" } },
      { label: "Refund 20", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-r", method: "card", transaction_type: "refund", amount: 20, currency: "EUR", parent_transaction_id: "{{tx}}" }, expect: { status: 422, json: { "error.code": "SBX-4225" } } },
    ] },
  ];

  function page() {
    const sample = JSON.stringify(STARTERS[1].steps, null, 1);
    const body = `<style>textarea,input{width:auto}textarea{width:100%!important;font-family:ui-monospace,Menlo,monospace;min-height:150px}.t td,.t th{white-space:normal;overflow-wrap:anywhere;padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top}.good{color:#1b7a3d}.bad{color:#b3261e}.mono{font-family:ui-monospace,Menlo,monospace;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f6fb;padding:10px;border-radius:8px}.sc{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:10px 12px;margin:8px 0}</style>
<div class="crumbs"><a href="/labs">Payment Labs</a> / Saved scenarios</div><h1>Saved scenarios</h1>
<p class="lede">A scenario is a short list of API calls with the results you expect. Save a few, run them with one click, and see exactly which step failed and why. The same scenarios run from the command line, so you can check your integration after every change.</p>
<div class="panel"><strong>Your scenarios</strong> <span id="cnt" class="hint"></span><p><button type="button" id="seed">Add the three starter scenarios</button> <button class="primary" type="button" id="runall">Run all</button> <span id="gm" class="hint"></span></p><div id="list" class="hint">Create a test key to start.</div></div>
<div class="panel"><strong>New scenario</strong><p>Name <input id="nm" size="28" value="Insufficient funds check"></p><p class="hint">Steps are JSON. Each step has method, path, optional body, expect (status and json paths) and save (keep a value for later steps). Use {{uniq}} in request_id so reruns do not clash.</p><textarea id="st" spellcheck="false">${esc(sample)}</textarea><p><button class="primary" type="button" id="sv">Save scenario</button> <span id="sm" class="hint"></span></p></div>
<div class="panel"><strong>Report</strong><div id="rep" class="hint">Run a scenario to see its report.</div></div>
<div class="panel"><strong>Run in CI</strong><p class="hint">Download the runner, set your test key as a secret, and run it. It exits with a failure code if any scenario fails.</p><pre>curl -O ${"<span class=\"base\"></span>"}/scenario-runner.js
ZANBOXX_KEY=sk_test_... node scenario-runner.js ${"<span class=\"base\"></span>"}</pre><p class="hint">In a GitHub Actions workflow, add a step that runs the two lines above with <span class="mono">ZANBOXX_KEY</span> taken from a repository secret.</p></div>
<p class="hint">Related: <a href="/academy/api-testing">Testing a payments API course</a>, <a href="/decline-codes">Decline and status codes</a>, <a href="/openapi.json">OpenAPI file</a>, <a href="/labs">Payment Labs</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
${RUNNER_SRC}
[].slice.call(document.querySelectorAll('.base')).forEach(function(e){e.textContent=location.origin;});
var SC=[];
function showRep(r){var h='<p><strong>'+Z.esc(r.name)+'</strong> '+(r.passed?'<span class="good">passed</span>':'<span class="bad">failed</span>')+'</p><table class="t"><tr><th>Step</th><th>HTTP</th><th>Result</th></tr>'+r.steps.map(function(s){var bad=s.checks.filter(function(c){return !c.ok;});return '<tr><td>'+s.n+'. '+Z.esc(s.label)+'</td><td>'+s.status+'</td><td>'+(s.passed?'<span class="good">all checks passed</span>':bad.map(function(c){return '<span class="bad">'+Z.esc(c.path)+': expected '+Z.esc(String(c.want))+', got '+Z.esc(String(c.got))+'</span>';}).join('<br>'))+'</td></tr>';}).join('')+'</table>';$('rep').innerHTML=h;}
async function runOne(sc){var r=await zbRun(call,sc,'w'+Date.now().toString(36));await call('POST','/v1/scenarios/'+sc.id+'/result',{passed:r.passed,steps_passed:r.steps.filter(function(s){return s.passed;}).length,steps_total:sc.steps.length});showRep(r);return r;}
async function load(){var r=await call('GET','/v1/scenarios');if(r.status!==200){$('list').textContent=Z.msg(r)||'Create a test key to start.';return;}SC=r.body.scenarios;$('cnt').textContent=SC.length+' of '+r.body.max+' saved';
$('list').innerHTML=SC.length?SC.map(function(s,i){var l=s.last;return '<div class="sc"><strong>'+Z.esc(s.name)+'</strong> <span class="hint">'+s.steps.length+' step'+(s.steps.length>1?'s':'')+(l?' · last run: '+(l.passed?'<span class="good">passed</span>':'<span class="bad">failed</span>')+' ('+l.steps_passed+'/'+l.steps_total+')':' · not run yet')+'</span> <button type="button" data-run="'+i+'">Run</button> <button type="button" data-del="'+i+'">Delete</button></div>';}).join(''):'No scenarios yet. Add the starters or save your own.';
[].slice.call(document.querySelectorAll('[data-run]')).forEach(function(b){b.onclick=async function(){await runOne(SC[Number(b.getAttribute('data-run'))]);load();};});
[].slice.call(document.querySelectorAll('[data-del]')).forEach(function(b){b.onclick=async function(){await call('DELETE','/v1/scenarios/'+SC[Number(b.getAttribute('data-del'))].id);load();};});}
$('sv').onclick=async function(){var steps;try{steps=JSON.parse($('st').value);}catch(e){$('sm').textContent='The steps are not valid JSON: '+e.message;return;}var r=await call('POST','/v1/scenarios',{name:$('nm').value,steps:steps});$('sm').textContent=r.status===201?'Saved.':Z.msg(r);if(r.status===201)load();};
$('seed').onclick=async function(){var r=await call('POST','/v1/scenarios/starters');$('gm').textContent=r.status===200?'Added '+r.body.added+'.':Z.msg(r);load();};
$('runall').onclick=async function(){$('gm').textContent='Running...';var f=0;for(var i=0;i<SC.length;i++){var r=await runOne(SC[i]);if(!r.passed)f++;}$('gm').textContent=SC.length?(f?f+' failed':'All passed'):'Nothing to run';load();};
if(Z.hasKey())load();`;
    return UI.shell({ title: "Saved scenarios – Zanboxx", description: "Save API test scenarios with expected results, run them with one click, and run the same checks from the command line in CI.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/scenarios") { html(res, 200, page()); return true; }
      if (m === "GET" && path === "/scenario-runner.js") { const b = Buffer.from(CLI_SRC); res.writeHead(200, { "content-type": "application/javascript; charset=utf-8", "content-length": b.length, "cache-control": "public, max-age=300", "x-content-type-options": "nosniff", "content-disposition": 'attachment; filename="scenario-runner.js"' }); res.end(b); return true; }
      if (!path.startsWith("/v1/scenarios")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/scenarios") { send(res, 200, { max: MAX_SCN, scenarios: t.scenarios }); return true; }
      if (m === "POST" && path === "/v1/scenarios/starters") {
        let added = 0; for (const s of STARTERS) if (t.scenarios.length < MAX_SCN && !t.scenarios.some((x) => x.name === s.name)) { t.scenarios.push({ id: "scn_" + rnd(6), name: s.name, steps: s.steps }); added++; }
        save(acc); send(res, 200, { added, scenarios: t.scenarios }); return true;
      }
      if (m === "POST" && path === "/v1/scenarios") {
        const b = await readBody(req); const name = String(b.name || "").trim();
        if (!name || name.length > 60) throw bad(400, "invalid_request", "name is required (up to 60 characters)");
        if (t.scenarios.length >= MAX_SCN) throw bad(409, "too_many_scenarios", `At most ${MAX_SCN} scenarios; delete one first`);
        const sc = { id: "scn_" + rnd(6), name, steps: cleanSteps(b.steps) }; t.scenarios.push(sc); t.did.saved = true; save(acc); send(res, 201, sc); return true;
      }
      let mt;
      if ((mt = path.match(/^\/v1\/scenarios\/(scn_[a-f0-9]+)$/)) && m === "DELETE") { const i = t.scenarios.findIndex((x) => x.id === mt[1]); if (i < 0) throw bad(404, "not_found", "No such scenario"); t.scenarios.splice(i, 1); save(acc); send(res, 200, { deleted: true }); return true; }
      if ((mt = path.match(/^\/v1\/scenarios\/(scn_[a-f0-9]+)\/result$/)) && m === "POST") {
        const sc = t.scenarios.find((x) => x.id === mt[1]); if (!sc) throw bad(404, "not_found", "No such scenario");
        const b = await readBody(req), tot = Number(b.steps_total), ok = Number(b.steps_passed);
        if (!Number.isInteger(tot) || !Number.isInteger(ok) || tot !== sc.steps.length || ok < 0 || ok > tot) throw bad(400, "invalid_request", "steps_passed and steps_total must match the scenario");
        const passed = ok === tot; sc.last = { passed, steps_passed: ok, steps_total: tot, at: new Date().toISOString() };
        t.did.ran = true; if (passed) t.did.passed = true; else t.did.failed_seen = true; save(acc); send(res, 200, sc.last); return true;
      }
      return false;
    },
  };
};
module.exports.RUNNER_SRC = RUNNER_SRC;
