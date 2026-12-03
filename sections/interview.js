"use strict";
// Interview preparation: flashcards from a question bank, glossary cards and a five-question mock interview with a self-check
// of key points. Public and stateless on the server; the browser only remembers which cards you marked as known.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send } = ctx;
  const BANK = require("../content/interview");
  const CARDS = BANK.cards.map((c, i) => ({ id: i + 1, category: c[0], question: c[1], answer: c[2], points: c[3] }));
  const GO = { "Card basics": "/academy/card-payments", "Risk and disputes": "/academy/disputes", "APIs and engineering": "/academy/api-security", "Rails and messages": "/academy/payment-rails", "Analyst and product": "/academy/payment-requirements", Scenarios: "/labs/casebook" };

  const css = `<style>.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:14px;margin:12px 0}.tabs,.chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tabs button.on,.chips button.on{background:#6b5fd6;color:#fff}.big{font-size:19px;line-height:1.4;margin:8px 0}.ans{margin-top:10px;padding:10px 12px;border-left:4px solid #6b5fd6;background:rgba(107,95,214,.08);border-radius:0 8px 8px 0}.pts label{display:block;margin:4px 0;cursor:pointer}.pts input{width:auto;margin-right:6px}.bar{height:8px;background:#e8eaf3;border-radius:4px;overflow:hidden;margin:4px 0}.bar i{display:block;height:100%;background:#6b5fd6}.good{color:#1b7a3d}.bad{color:#b3261e}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Interview prep</div><h1>Interview prep</h1>
<p class="lede">Practise the questions that come up in payments interviews, for analysts, product owners, engineers and risk roles. Read the question, say your answer out loud, then reveal a model answer and its key points. No account needed.</p>
<div class="tabs" id="ivt"><button type="button" data-m="cards" class="on">Question cards</button><button type="button" data-m="gloss">Glossary cards</button><button type="button" data-m="mock">Mock interview</button></div>
<div id="ivc" class="chips"></div>
<div class="card2" id="ivb"></div>
<p class="hint">Model answers are starting points in our own words. Interviewers want your own experience, so add a real example from your work. Rules differ by region, network and bank. See the <a href="/knowledge/payments-interview-preparation">interview guide</a>, the <a href="/academy/paths">learning paths</a> and the <a href="/knowledge/glossary">glossary</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}
var CATS=${JSON.stringify(BANK.categories)},GO=${JSON.stringify(GO)},ALL=[],GL=null,MODE='cards',CAT='All',DECK=[],POS=0,SHOWN=false,MOCK=null;
var KEY='zx_interview_known';function known(){try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch(e){return [];}}
function mark(id,on){try{var k=known().filter(function(x){return x!==id;});if(on)k.push(id);localStorage.setItem(KEY,JSON.stringify(k));}catch(e){}}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function chips(){if(MODE==='gloss'){$('ivc').innerHTML='';return;}$('ivc').innerHTML=['All'].concat(CATS).map(function(c){return '<button type="button" data-c="'+Z.esc(c)+'" class="'+(c===CAT?'on':'')+'">'+Z.esc(c)+'</button>';}).join('');[].slice.call($('ivc').querySelectorAll('button')).forEach(function(b){b.onclick=function(){CAT=b.getAttribute('data-c');start();};});}
function tabs(){[].slice.call($('ivt').querySelectorAll('button')).forEach(function(b){b.className=b.getAttribute('data-m')===MODE?'on':'';b.onclick=function(){MODE=b.getAttribute('data-m');start();};});}
function pool(){return ALL.filter(function(c){return CAT==='All'||c.category===CAT;});}
function start(){tabs();chips();SHOWN=false;POS=0;MOCK=null;if(MODE==='cards'){DECK=shuffle(pool());drawCard();}else if(MODE==='gloss'){loadGloss();}else{drawMockIntro();}}
function drawCard(){if(!DECK.length){$('ivb').innerHTML='<p>No cards here.</p>';return;}var c=DECK[POS],k=known(),kn=k.indexOf(c.id)>=0;
var h='<div class="hint">Card '+(POS+1)+' of '+DECK.length+' · '+Z.esc(c.category)+' · '+k.filter(function(id){return DECK.some(function(d){return d.id===id;});}).length+' marked known'+(kn?' · you marked this one known':'')+'</div><div class="big">'+Z.esc(c.question)+'</div>';
if(!SHOWN)h+='<p><button class="primary" type="button" id="rv">Show model answer</button> <button type="button" id="nx">Skip</button></p>';
else{h+='<div class="ans">'+Z.esc(c.answer)+'<ul>'+c.points.map(function(p){return '<li>'+Z.esc(p)+'</li>';}).join('')+'</ul></div><p><button class="primary" type="button" id="kw">I knew it</button> <button type="button" id="rr">Review again</button> <button type="button" id="nx">Next</button></p>';}
$('ivb').innerHTML=h;if($('rv'))$('rv').onclick=function(){SHOWN=true;drawCard();};if($('nx'))$('nx').onclick=next;if($('kw'))$('kw').onclick=function(){mark(c.id,true);next();};if($('rr'))$('rr').onclick=function(){mark(c.id,false);next();};}
function next(){SHOWN=false;POS++;if(POS>=DECK.length){DECK=shuffle(pool());POS=0;}drawCard();}
function loadGloss(){if(GL){drawGloss();return;}$('ivb').textContent='Loading the glossary...';fetch('/v1/glossary').then(function(r){return r.json();}).then(function(b){GL=shuffle(b.terms);drawGloss();}).catch(function(){$('ivb').textContent='Could not load the glossary.';});}
function drawGloss(){var t=GL[POS%GL.length];var h='<div class="hint">Term '+(POS+1)+' of '+GL.length+'</div><div class="big">What is: '+Z.esc(t.term)+'?</div>';
if(!SHOWN)h+='<p><button class="primary" type="button" id="rv">Show definition</button></p>';else h+='<div class="ans">'+Z.esc(t.definition)+'</div><p><button class="primary" type="button" id="nx">Next term</button></p>';
$('ivb').innerHTML=h;if($('rv'))$('rv').onclick=function(){SHOWN=true;drawGloss();};if($('nx'))$('nx').onclick=function(){SHOWN=false;POS++;drawGloss();};}
function drawMockIntro(){$('ivb').innerHTML='<h3 style="margin-top:0">Mock interview</h3><p>Five questions'+(CAT==='All'?' from every category':' from '+Z.esc(CAT))+'. For each one, answer out loud first. Then reveal the model answer and tick the key points you covered. You get a score and a suggestion of what to study.</p><p><button class="primary" type="button" id="go">Start the mock interview</button></p>';$('go').onclick=function(){MOCK={q:shuffle(pool()).slice(0,5),i:0,hit:0,tot:0,miss:{},shown:false};drawMock();};}
function drawMock(){if(MOCK.i>=MOCK.q.length){return endMock();}var c=MOCK.q[MOCK.i];var h='<div class="hint">Question '+(MOCK.i+1)+' of '+MOCK.q.length+' · '+Z.esc(c.category)+'</div><div class="big">'+Z.esc(c.question)+'</div>';
if(!MOCK.shown)h+='<p><button class="primary" type="button" id="rv">Reveal model answer</button></p>';
else h+='<div class="ans">'+Z.esc(c.answer)+'</div><p><strong>Which key points did you cover?</strong></p><div class="pts">'+c.points.map(function(p,j){return '<label><input type="checkbox" data-p="'+j+'"> '+Z.esc(p)+'</label>';}).join('')+'</div><p><button class="primary" type="button" id="nx">'+(MOCK.i===MOCK.q.length-1?'Finish':'Next question')+'</button></p>';
$('ivb').innerHTML=h;if($('rv'))$('rv').onclick=function(){MOCK.shown=true;drawMock();};if($('nx'))$('nx').onclick=function(){var n=$('ivb').querySelectorAll('input:checked').length;MOCK.hit+=n;MOCK.tot+=c.points.length;if(n<c.points.length)MOCK.miss[c.category]=(MOCK.miss[c.category]||0)+(c.points.length-n);MOCK.i++;MOCK.shown=false;drawMock();};}
function endMock(){var pc=MOCK.tot?Math.round(100*MOCK.hit/MOCK.tot):0;var cats=Object.keys(MOCK.miss).sort(function(a,b){return MOCK.miss[b]-MOCK.miss[a];}).slice(0,2);
var msg=pc>=80?'Strong. Polish the wording and add real examples.':pc>=50?'A decent base. Practise the weaker areas below.':'Plenty to build on. Start with the courses suggested below.';
$('ivb').innerHTML='<h3 style="margin-top:0">You covered '+MOCK.hit+' of '+MOCK.tot+' key points ('+pc+'%)</h3><div class="bar"><i style="width:'+pc+'%"></i></div><p>'+msg+'</p>'+(cats.length?'<p><strong>Study next:</strong> '+cats.map(function(c){return '<a href="'+Z.esc(GO[c])+'">'+Z.esc(c)+'</a>';}).join(', ')+'</p>':'')+'<p><button class="primary" type="button" id="again">Try another five</button></p>';$('again').onclick=function(){start();};}
fetch('/v1/interview/questions').then(function(r){return r.json();}).then(function(b){ALL=b.cards;start();}).catch(function(){$('ivb').textContent='Could not load the questions.';});`;
    return UI.shell({ title: "Interview prep – Zanboxx", description: "Flashcards, glossary cards and a mock interview for payments roles. Model answers in plain words.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/interview-prep") { html(res, 200, page()); return true; }
      if (m === "GET" && path === "/v1/interview/questions") { send(res, 200, { categories: BANK.categories, cards: CARDS }); return true; }
      return false;
    },
  };
};
