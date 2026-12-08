/* =========================================================
   Приложение: маршрутизация, главная, уровни, кандзи, предложения, тренировка
   Все надписи — через t('ключ') из locales/*.js
   ========================================================= */
const NAV = [
  ['dashboard','ホーム'],['levels','漢字'],['vocab','単語'],['sentences','例文'],['writing','書道'],['flashcards','カード'],
  ['review','復習'],['listen','聴解'],['game','ゲーム'],['radicals','部首'],['stats','統計']
];
const main = () => $('#main');
let cleanup = [], ROUTE_TOKEN = 0;

function go(h){ location.hash = h; }
function route(opts={}){
  cleanup.forEach(f=>{ try{ f(); }catch(e){} }); cleanup = []; ROUTE_TOKEN++;
  const parts = location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent);
  const [view, a, b] = parts; const v = view || 'dashboard';
  const navOf = {kanji:'levels', quiz:'levels', radical:'radicals'};
  $$('.nav a').forEach(x=>x.classList.toggle('active', x.dataset.v === (navOf[v]||v)));
  moveNavLine();
  const views = {dashboard:viewDashboard, levels:viewLevels, kanji:viewKanji, vocab:viewVocab, sentences:viewSentences, writing:viewWriting,
    flashcards:viewFlashcards, review:viewReview, listen:viewListen, game:viewGame, radicals:viewRadicals, radical:viewRadicals,
    stats:viewStats, search:viewSearch, quiz:viewQuiz};
  if (!opts.quiet) warp(v, a);
  (views[v] || viewDashboard)(a, b);
  if (!opts.quiet) window.scrollTo(0,0);
  $('#sidebar').classList.remove('open');
  updateLevelChip();
}
const loading = (txt) => `<div class="loading"><div class="spin"></div><p class="muted">${txt || t('load.data')}</p></div>`;
async function withCard(k, render){
  const token = ROUTE_TOKEN; const c = CARDS.get(k);
  if (!c) main().innerHTML = loading();
  const card = c || await getCard(k);
  if (token === ROUTE_TOKEN) render(card);
}

/* ---------- Переход между разделами ---------- */
const WARP_JP = {kanji:'漢字', quiz:'練習', search:'検索', radical:'部首'};
let warpT = 0, scrT = 0;
function scramble(el, text){
  const pool = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ01#$%&*<>/=+?';
  const arr = [...text], t0 = performance.now(); cancelAnimationFrame(scrT);
  const step = now => { const p = Math.min(1,(now-t0)/(380/FX.s.speed)), n = Math.floor(p*arr.length);
    el.textContent = arr.map((c,i)=> i<n ? c : pool[Math.floor(Math.random()*pool.length)]).join('');
    if (p<1) scrT = requestAnimationFrame(step); else el.textContent = text; };
  scrT = requestAnimationFrame(step);
}
function warp(v, a){
  const m = main(); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
  if (!FX.motion()) return;
  SND.nav();
  const nav = NAV.find(x=>x[0]===v);
  let jp = nav ? nav[1] : (WARP_JP[v] || 'ホーム'), en = nav ? t('nav.'+v) : t('warp.'+(WARP_JP[v]?v:'dashboard'));
  if ((v==='kanji'||v==='quiz'||v==='writing') && a && INDEX[a]) { jp = a; en = t('warp.'+(v==='kanji'?'kanji':v)) + ' // ' + catLabel(INDEX[a].lv); }
  if (v==='levels' && a) en = t('nav.levels') + ' // ' + catLabel(a);
  const w = $('#warp'), j = $('.warp-jp', w);
  w.classList.remove('run'); void w.offsetWidth;
  j.dataset.text = jp; scramble(j, jp); $('.warp-en', w).textContent = en;
  w.classList.add('run'); clearTimeout(warpT); warpT = setTimeout(()=>w.classList.remove('run'), 950/FX.s.speed);
}
function moveNavLine(){
  const a = $('.nav a.active'), line = $('#navLine'); if (!line) return;
  if (!a || innerWidth<=900){ line.style.opacity = 0; return; }
  const nav = $('.topnav .nav'), r = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
  line.style.opacity = 1; line.style.width = r.width+'px'; line.style.transform = `translateX(${r.left - n.left + nav.scrollLeft}px)`;
}

/* ---------- Переключатель языка ---------- */
const FLAG = {
  kk:'<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#00afca"/><circle cx="15" cy="9" r="4" fill="#fec50c"/><path d="M9 14.5q6 3 12 0" stroke="#fec50c" stroke-width="1.4" fill="none"/><rect x="2" y="2" width="1.6" height="16" fill="#fec50c" opacity=".85"/></svg>',
  en:'<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.6"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#C8102E" stroke-width="3.4"/></svg>',
  ru:'<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039a6"/><rect y="13.33" width="30" height="6.67" fill="#d52b1e"/></svg>'
};
function renderLangSwitch(){
  const cur = I18N.LANGS.find(x=>x.id===L());
  $('#langSw').innerHTML = `<button class="lang-btn" id="langBtn" aria-haspopup="listbox" aria-expanded="false" title="${esc(t('lang.choose'))}">${FLAG[cur.id]}<b>${cur.short}</b><i>▾</i></button>
    <div class="lang-menu" id="langMenu" role="listbox" hidden>${I18N.LANGS.map(x=>`<button role="option" aria-selected="${x.id===cur.id}" class="${x.id===cur.id?'on':''}" data-lang="${x.id}">${FLAG[x.id]}<span>${x.name}</span>${x.id===cur.id?'<i>✓</i>':''}</button>`).join('')}</div>`;
  const btn = $('#langBtn'), menu = $('#langMenu');
  btn.onclick = e=>{ e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; btn.setAttribute('aria-expanded', open); $('#langSw').classList.toggle('open', open); };
  $$('[data-lang]', menu).forEach(b=>b.onclick = ()=>{ menu.hidden = true; $('#langSw').classList.remove('open'); if (b.dataset.lang!==L()){ I18N.set(b.dataset.lang); SND.ok(); } });
}
document.addEventListener('click', e=>{ if (!e.target.closest('#langSw')){ const m=$('#langMenu'); if (m && !m.hidden){ m.hidden = true; $('#langSw').classList.remove('open'); } } });
function renderNav(){
  $('#nav').innerHTML = NAV.map(([v,jp],i)=>`<a href="#/${v}" data-v="${v}"><span class="nav-no">${String(i+1).padStart(2,'0')}</span><span class="nav-txt" data-text="${esc(t('nav.'+v))}">${esc(t('nav.'+v))}</span><span class="jp nav-jp">${jp}</span></a>`).join('') + '<span class="nav-line" id="navLine"></span>';
}
/* мгновенная смена языка без перезагрузки */
document.addEventListener('langchange', ()=>{
  I18N.applyStatic(); renderNav(); renderLangSwitch(); sideNote();
  document.body.classList.remove('lang-flip'); void document.body.offsetWidth; document.body.classList.add('lang-flip');
  closeModal(); route({quiet:true});
});
function sideNote(){ $('#sideNote').textContent = ONLINE_INDEX ? t('side.online',{n:allKanji().length}) : t('side.offline'); }

/* ---------- Текущий уровень ---------- */
function currentLevel(){
  const last = Store.data.last && INDEX[Store.data.last];
  if (last && LV_IDS.includes(last.lv)) return last.lv;
  return LV_IDS.find(lv=>lvStats(lv).pct < 80) || 'N1';
}
function updateLevelChip(){
  const el = $('#lvlChip'); if (!el || !Object.keys(INDEX).length) return;
  const lv = currentLevel(), s = lvStats(lv);
  el.innerHTML = `<span>LVL</span><b>${lv}</b><i style="--p:${s.pct}%"></i><small>${s.pct}%</small>`;
  el.href = '#/levels/'+lv; el.title = t('lvl.chip',{lv, a:s.learned, b:s.total});
}

/* ---------- Общие элементы ---------- */
function badge(st){ return `<span class="badge st-${st}">${statusName(st)}</span>`; }
function tile(k){
  const I = INDEX[k]; if (!I) return '';
  const st = SRS.status(k), r = Store.peek(k);
  return `<a class="tile ${KANJI[k]?'cur':''}" href="#/kanji/${k}"><span class="tile-k jp">${k}</span><span class="tile-m">${mKh(k)}</span>${st!=='new'?badge(st):`<span class="badge st-lv">${catLabel(I.lv)}</span>`}${r&&r.fav?'<span class="tile-fav">★</span>':''}${SRS.isHard(k)?'<span class="tile-hard">難</span>':''}</a>`;
}
function progressBar(p){ return `<div class="bar"><i style="width:${p}%"></i></div>`; }
function lvStats(lv){
  const list = LEVEL_KANJI[lv] || [];
  let learned=0, learning=0, review=0;
  list.forEach(k=>{ const r = Store.data.kanji[k]; if (!r) return; const s=SRS.status(k); if(s==='learned') learned++; else if(s==='learning') learning++; else if(s==='review') review++; });
  const words = Object.keys(Store.data.words).filter(w=>Store.data.words[w].learned && [...w].some(c=>INDEX[c]&&INDEX[c].lv===lv)).length;
  return {total:list.length, learned, learning, review, notLearned:list.length-learned, words, pct:list.length?Math.round(learned*100/list.length):0};
}
/* строки перевода предложения: сначала текущий язык, затем остальные */
function trRow(l, v, main){ return `<div class="sent-row tr-row ${main?'cur-lang':''}"><span class="lbl">${I18N.LANGS.find(x=>x.id===l).name}</span><span>${v?esc(v):`<i class="miss-tr">${t('tr.none')}</i>`}</span></div>`; }
function sentTrRows(s){
  const others = I18N.FALLBACK[L()], own = sentIn(s, L());
  /* перевод на текущем языке; если его нет — первый доступный с меткой языка */
  const fb = own ? null : others.find(l=>sentIn(s,l));
  const mainRow = own ? trRow(L(), own, true)
    : `<div class="sent-row tr-row cur-lang"><span class="lbl">${I18N.LANGS.find(x=>x.id===L()).name}</span><span>${fb?esc(sentIn(s,fb))+trMark(fb):`<i class="miss-tr">${t('tr.none')}</i>`}</span></div>`;
  return mainRow + `<details class="tr-more"><summary>${others.map(l=>LANG_TAG[l]).join(' · ')}</summary>${others.map(l=>trRow(l, sentIn(s,l))).join('')}</details>`;
}
function sentenceCard(s, hl=[]){
  const id = 'sd'+s.id;
  const gram = s.auto ? '' : cur(['sents',s.id,'g'], s.grammar);
  return `<article class="sent">
    <div class="sent-jp jp">${highlight(s.jp, hl)}</div>
    <div class="sent-row"><span class="lbl">ひらがな</span><span class="jp">${esc(s.kana)}</span></div>
    <div class="sent-row"><span class="lbl">Romaji</span><span>${esc(s.ro)}</span></div>
    ${sentTrRows(s)}
    <div class="sent-act">${audioBtns(s.jp, t('sent.sentence'))}<button class="btn sm ghost" data-toggle="${id}">${t('sent.breakdown')}</button>${s.src?`<span class="small muted">${esc(s.src)}</span>`:''}</div>
    <div class="sent-break" id="${id}" hidden>
      <table class="tbl"><tr><th>${s.auto?t('sent.kanjiWord'):t('sent.word')}</th><th>${t('col.reading')}</th><th>${t('col.translation')}</th><th></th></tr>
      ${s.words.map((w,i)=>{ const m = s.auto ? '' : cur(['sents',s.id,'m',i], w.m);
        return `<tr><td class="jp">${POOL[w.w]?`<a href="#" data-word="${esc(w.w)}">${esc(w.w)}</a>`:esc(w.w)}</td><td class="jp">${esc(w.r)} <small class="muted">${esc(kanaToRomaji(w.r))}</small></td><td>${m?esc(m):POOL[w.w]?wTh(POOL[w.w]):[...w.w].filter(c=>INDEX[c]).map(c=>c+' — '+mKh(c)).join('; ')}</td><td>${audioBtns(w.r)}</td></tr>`; }).join('')}</table>
      ${gram?`<p class="gram"><b>${t('sent.grammar')}:</b> ${esc(gram)}</p>`:''}
      ${s.auto?`<p class="small muted">${t('sent.autoNote')}</p>`:''}
    </div></article>`;
}
function wordRow(w){
  const W = typeof w==='string' ? POOL[w] : w; if (!W) return '';
  return `<tr class="click" data-word="${esc(W.w)}"><td class="jp big">${esc(W.w)}</td><td class="jp">${esc(W.kana)}</td><td>${esc(W.ro)}</td><td>${wTh(W)}</td><td>${audioBtns(W.kana)}</td><td>${Store.wordLearned(W.w)?'<span class="badge st-learned">✓</span>':''}</td></tr>`;
}
const wordHead = () => `<tr><th>${t('col.word')}</th><th>${t('col.kana')}</th><th>${t('col.romaji')}</th><th>${t('col.translation')}</th><th>${t('col.audio')}</th><th></th></tr>`;

/* ---------- Карточка слова ---------- */
function openWord(w){
  const W = POOL[w]; if (!W) return;
  const sents = SENTENCES.filter(s=>s.jp.includes(w)).concat([...CARDS.values()].flatMap(c=>c.sentences.filter(s=>s.auto && s.jp.includes(w)))).slice(0,3);
  const trCell = l => { const v = wordIn(W, l); return v ? esc(v.text) : `<i class="miss-tr">${t('tr.none')}</i>`; };
  const note = cur(['words',W.w,'note'], W.note||'');
  modal(`<div class="word-card">
    <div class="wc-head"><div class="wc-w jp">${esc(W.w)}</div><div>${audioBtns(W.kana)}</div></div>
    <div class="wc-grid">
      <div><span class="lbl">${t('col.kana')}</span><span class="jp">${esc(W.kana)}</span></div>
      <div><span class="lbl">${t('col.romaji')}</span><span>${esc(W.ro)}</span></div>
      <div class="cur-lang"><span class="lbl">${I18N.LANGS.find(x=>x.id===L()).name}</span><span>${wTh(W)}</span></div>
      <div><span class="lbl">${t('word.level')}</span><span>${W.auto?(W.lvl?t('word.common'):'—'):(W.lvl==='—'?t('word.proper'):t('word.lvlApprox',{lv:W.lvl}))}</span></div>
    </div>
    <h4>${t('word.parts')}</h4>
    <div class="parts">${[...W.w].filter(isKanji).map(c=>INDEX[c]?`<a class="part" href="#/kanji/${c}" data-close><b class="jp">${c}</b><span>${mKh(c)}<br><small>${catLabel(INDEX[c].lv)}</small></span></a>`:`<span class="part"><b class="jp">${c}</b><span>${esc(charGloss(c))}</span></span>`).join('')}</div>
    <details class="tr-more"><summary>${I18N.FALLBACK[L()].map(l=>LANG_TAG[l]).join(' · ')}</summary><div class="wc-grid">${I18N.FALLBACK[L()].map(l=>`<div><span class="lbl">${I18N.LANGS.find(x=>x.id===l).name}</span><span>${trCell(l)}</span></div>`).join('')}</div></details>
    ${note?`<p class="note">${esc(note)}</p>`:''}
    <h4>${t('word.example')}</h4>
    ${sents.length ? sents.map(s=>sentenceCard(s, [...W.w].filter(isKanji))).join('') : `<p class="muted">${t('word.noExample')}</p>`}
    <div class="row gap"><button class="btn ${Store.wordLearned(w)?'':'primary'}" data-learn="${esc(w)}">${Store.wordLearned(w)?t('word.learnedUndo'):t('word.markLearned')}</button></div>
  </div>`);
}
function modal(html, cls=''){
  closeModal();
  const m = document.createElement('div'); m.className='modal'; m.innerHTML = `<div class="modal-box holo-in ${cls}"><button class="modal-x" data-close aria-label="${esc(t('common.close'))}">✕</button>${html}</div>`;
  m.addEventListener('click', e=>{ if (e.target===m || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(m); document.body.classList.add('noscroll');
}
function closeModal(){ $$('.modal').forEach(m=>m.remove()); document.body.classList.remove('noscroll'); }

/* ---------- Главная ---------- */
const DAILY = [
  {id:'new5', goal:5, v:()=>todayLog().studied||0, go:'#/levels'},
  {id:'rev10', goal:10, v:()=>todayLog().reviews||0, go:'#/review'},
  {id:'ok20', goal:20, v:()=>todayLog().correct||0, go:'#/game'},
  {id:'game300', goal:300, v:()=>(Store.data.game.today && Store.data.game.today.d===todayKey()) ? Store.data.game.today.s : 0, go:'#/game'},
  {id:'time15', goal:15, v:()=>Math.floor((Store.data.time[todayKey()]||0)/60000), go:'#/flashcards/smart'},
];
function todayLog(){ return Store.data.log[todayKey()] || {}; }
function dailyTask(){ const d = new Date(); const i = (d.getFullYear()*372 + d.getMonth()*31 + d.getDate()) % DAILY.length; return DAILY[i]; }
function weakKanji(n=8){
  return Object.entries(Store.data.kanji).filter(([k,r])=>INDEX[k] && (r.wrong>0 || r.lapses>0 || r.hard))
    .sort((a,b)=>(b[1].wrong+b[1].lapses*2+(b[1].hard?2:0)-b[1].correct*.3)-(a[1].wrong+a[1].lapses*2+(a[1].hard?2:0)-a[1].correct*.3)).slice(0,n).map(x=>x[0]);
}
function nextNew(lv, n=6){ return (LEVEL_KANJI[lv]||[]).filter(k=>SRS.status(k)==='new').slice(0,n); }
function activityChart(days=14){
  const wd = t('cal.weekdays').split(',');
  const arr = []; for (let i=days-1;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const key=todayKey(d), l=Store.data.log[key]||{};
    arr.push({key, n:(l.reviews||0)+(l.correct||0)+(l.wrong||0)+(l.studied||0), m:Math.round((Store.data.time[key]||0)/60000), wd:wd[d.getDay()]}); }
  const max = Math.max(5, ...arr.map(x=>x.n)), W = 560, H = 150, bw = W/days;
  return `<svg class="chart" viewBox="0 0 ${W} ${H+26}" role="img" aria-label="${esc(t('chart.aria',{n:days}))}">
    <defs><linearGradient id="bargr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00E5FF"/><stop offset="1" stop-color="#9D4EDD"/></linearGradient></defs>
    ${[.25,.5,.75,1].map(f=>`<line x1="0" x2="${W}" y1="${H-H*f}" y2="${H-H*f}" class="gl"/>`).join('')}
    ${arr.map((x,i)=>{ const h = x.n ? Math.max(3, x.n/max*(H-10)) : 0; return `<g><rect x="${i*bw+bw*.18}" y="${H-h}" width="${bw*.64}" height="${h}" fill="url(#bargr)" class="bar-r" style="--d:${i*30}ms"><title>${esc(t('chart.tip',{d:x.key, n:x.n, m:x.m}))}</title></rect>
      <text x="${i*bw+bw/2}" y="${H+16}" class="ax">${x.wd}</text>${x.n?`<text x="${i*bw+bw/2}" y="${H-h-5}" class="vl">${x.n}</text>`:''}</g>`; }).join('')}
  </svg>`;
}
function ring(p, label, sub){
  const r = 52, c = 2*Math.PI*r;
  return `<div class="ring"><svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="${r}" class="ring-bg"/><circle cx="64" cy="64" r="${r}" class="ring-fg" style="stroke-dasharray:${c};--len:${c};stroke-dashoffset:${c*(1-p/100)}"/></svg><div class="ring-t"><b>${label}</b><small>${sub}</small></div></div>`;
}
function viewDashboard(){
  const tt = totals(), due = SRS.due(), last = Store.data.last, lv = currentLevel();
  const all = allKanji(), seen = Object.keys(Store.data.kanji).filter(k=>INDEX[k] && Store.data.kanji[k].seen).length;
  const learned = Object.keys(Store.data.kanji).filter(k=>INDEX[k] && SRS.status(k)==='learned').length;
  const jlptTotal = LV_IDS.reduce((n,l)=>n+(LEVEL_KANJI[l]||[]).length,0);
  const jlptLearned = LV_IDS.reduce((n,l)=>n+lvStats(l).learned,0);
  const jp = jlptTotal ? Math.round(jlptLearned*100/jlptTotal) : 0;
  const recent = Object.entries(Store.data.kanji).filter(([k,r])=>r.seen && INDEX[k]).sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,10).map(x=>x[0]);
  const rec = nextNew(lv, 6), weak = weakKanji(8), task = dailyTask(), tv = Math.min(task.goal, task.v()), tdone = tv>=task.goal;
  const cont = last || rec[0] || LEVEL_KANJI.N5[0] || '日';
  const heroSet = (recent.length?recent:(LEVEL_KANJI.N5||['日']).slice(0,10)).slice(0,10);
  const mins = Math.round((Store.data.time[todayKey()]||0)/60000), totalMin = Math.round(Object.values(Store.data.time).reduce((a,b)=>a+b,0)/60000);
  main().innerHTML = `
  ${ONLINE_INDEX?'':`<div class="warn">${t('dash.offline')}</div>`}
  <section class="dash-hero">
    <div class="dh-text">
      <p class="eyebrow">SYS://KANJI_LEARNING_SYSTEM v3</p>
      <h1 class="glitch dh-title" data-text="漢字 MASTER">漢字 MASTER</h1>
      <p class="muted">${t('dash.intro',{n:all.length})}</p>
      <div class="row gap"><a class="btn primary big" href="#/kanji/${cont}">▶ ${t('dash.continue')} <span class="jp">${cont}</span></a><a class="btn" href="#/review">今日の復習 · ${due.length}</a></div>
    </div>
    <div class="dh-sym"><div class="dh-ring"></div><div class="dh-ring r2"></div><div class="dh-k jp" id="heroK">${heroSet[0]}</div><div class="dh-cap" id="heroCap">${INDEX[heroSet[0]]?mKh(heroSet[0]):''}</div></div>
  </section>
  <section class="widgets">
    <div class="w w-ring">${ring(jp, jp+'%', t('dash.jlptProgress'))}<div class="w-sub">${t('dash.learnedSeen',{a:`<b>${learned}</b>`, b:`<b>${seen}</b>`, n:all.length})}</div></div>
    <a class="w w-num c-cy" href="#/levels"><span class="w-ic jp">学</span><b>${learned}</b><span>${t('dash.wLearned')}</span></a>
    <a class="w w-num c-mg" href="#/review"><span class="w-ic jp">復</span><b>${due.length}</b><span>${t('dash.wDue')}</span></a>
    <div class="w w-num c-vi"><span class="w-ic jp">炎</span><b>${streak()}</b><span>${t('dash.wStreak')}</span></div>
    <div class="w w-num c-gr"><span class="w-ic jp">的</span><b>${tt.accuracy===null?'—':tt.accuracy+'%'}</b><span>${t('dash.wAccuracy')}</span></div>
    <div class="w w-num c-yl"><span class="w-ic jp">時</span><b>${mins}<small> ${t('time.minShort')}</small></b><span>${t('dash.wTime',{n:totalMin})}</span></div>
  </section>
  <section class="dash-grid">
    <div class="card w-task ${tdone?'done':''}"><div class="card-h"><h2>${t('dash.task')}</h2><span class="badge ${tdone?'st-learned':'st-learning'}">${tdone?t('dash.taskDone'):t('dash.taskProgress')}</span></div>
      <p class="task-t">${esc(t('task.'+task.id))}</p>${progressBar(Math.round(tv*100/task.goal))}<div class="row between"><span class="muted small">${tv} / ${task.goal}</span>${tdone?`<span class="small" style="color:var(--green)">✓ ${t('dash.great')}</span>`:`<a class="btn sm primary" href="${task.go}">${t('dash.doIt')} →</a>`}</div></div>
    <div class="card"><div class="card-h"><h2>${t('dash.recs')}</h2><a href="#/levels/${lv}">${t('dash.level',{lv})} →</a></div>
      ${rec.length?`<p class="muted small">${t('dash.recsNote',{lv})}</p><div class="mini-tiles">${rec.map(k=>`<a href="#/kanji/${k}" class="mt"><b class="jp">${k}</b><small>${esc(mK(k))}</small></a>`).join('')}</div>`:`<p class="muted">${t('dash.recsDone')}</p>`}
      <div class="row gap" style="margin-top:12px">${due.length?`<a class="btn sm" href="#/review">${t('dash.reviewN',{n:due.length})}</a>`:''}<a class="btn sm" href="#/flashcards/smart">Smart Flashcards</a><a class="btn sm" href="#/game">${t('nav.game')}</a></div></div>
    <div class="card"><div class="card-h"><h2>${t('dash.weak')}</h2>${weak.length?`<a href="#/flashcards/hard">${t('dash.train')} →</a>`:''}</div>
      ${weak.length?`<div class="mini-tiles weak">${weak.map(k=>{ const r=Store.data.kanji[k]; return `<a href="#/kanji/${k}" class="mt"><b class="jp">${k}</b><small>✗${r.wrong} · ↺${r.lapses}</small></a>`; }).join('')}</div><p class="muted small">${t('dash.weakNote')}</p>`:`<p class="muted">${t('dash.weakEmpty')}</p>`}</div>
    <div class="card span2"><div class="card-h"><h2>${t('dash.activity14')}</h2><a href="#/stats">${t('nav.stats')} →</a></div>${activityChart()}</div>
    <div class="card"><div class="card-h"><h2>${t('dash.recent')}</h2></div>${recent.length?`<div class="mini-tiles">${recent.map(k=>`<a href="#/kanji/${k}" class="mt"><b class="jp">${k}</b><small>${esc(mK(k))}</small></a>`).join('')}</div>`:`<p class="muted">${t('dash.recentEmpty')}</p>`}</div>
  </section>
  <section class="card"><div class="card-h"><h2>${t('dash.levels')}</h2><a href="#/levels">${t('dash.allSections')} →</a></div>${levelsCards()}</section>`;
  let hi = 0; const hk = $('#heroK'), hc = $('#heroCap'); fxAssemble(hk);
  if (heroSet.length>1){ const iv = setInterval(()=>{ if (!hk.isConnected) return clearInterval(iv); hi=(hi+1)%heroSet.length; hk.textContent = heroSet[hi]; hc.innerHTML = INDEX[heroSet[hi]]?mKh(heroSet[hi]):''; fxAssemble(hk); }, 4200/FX.s.speed); cleanup.push(()=>clearInterval(iv)); }
}
function levelsCards(){
  return `<div class="levels">${CAT_IDS.map(lv=>{ const s=lvStats(lv), N=CAT_INFO[lv]; if (!s.total) return '';
    return `<a class="level ${lv[0]==='N'?'':'cat'}" href="#/levels/${lv}"><div class="lv-id">${catLabel(lv)}</div><div class="lv-n">${N.name}</div>${progressBar(s.pct)}<div class="small muted">${s.learned} / ${s.total} · ${s.pct}%</div></a>`; }).join('')}</div>`;
}
function calendar(weeks=18){
  const start = new Date(); start.setHours(0,0,0,0); const dow = (start.getDay()+6)%7; start.setDate(start.getDate()-dow-(weeks-1)*7);
  let cols = '';
  for (let w=0; w<weeks; w++){ let cells='';
    for (let i=0;i<7;i++){ const day = new Date(start.getTime()+(w*7+i)*DAY); const key = todayKey(day); const l = Store.data.log[key];
      const n = l ? (l.reviews||0)+(l.correct||0)+(l.wrong||0)+(l.studied||0) : 0;
      const lv = n===0?0:n<5?1:n<15?2:n<30?3:4;
      cells += `<i class="c${day>new Date()?' fut':''} l${lv}" title="${esc(t('cal.tip',{d:key, n}))}"></i>`; }
    cols += `<div class="cal-col">${cells}</div>`; }
  return `<div class="cal">${cols}</div><div class="cal-leg small muted">${t('cal.less')} <i class="c l0"></i><i class="c l1"></i><i class="c l2"></i><i class="c l3"></i><i class="c l4"></i> ${t('cal.more')}</div>`;
}

/* ---------- Уровни и категории ---------- */
const FILTERS = ['all','new','learned','review','hard','fav'];
const PAGE = 150;
function viewLevels(level='N5', filter='all'){
  const lv = CAT_IDS.includes(level) ? level : 'N5', s = lvStats(lv);
  const list = (LEVEL_KANJI[lv]||[]).filter(k=>{
    if (filter==='all') return true; const st = SRS.status(k), r = Store.peek(k);
    return filter==='hard' ? SRS.isHard(k) : filter==='fav' ? !!(r&&r.fav) : filter==='learned' ? st==='learned' : filter==='review' ? st==='review' : st==='new';
  });
  const note = t('lv.note.'+(lv[0]==='N'?'jlpt':lv));
  main().innerHTML = `<h1 class="glitch" data-text="Kanji Database">Kanji Database</h1>
    <div class="tabs">${CAT_IDS.map(x=>`<a class="tab ${x===lv?'on':''} ${x[0]==='N'?'':'cat'}" href="#/levels/${x}">${catLabel(x)} <small>${(LEVEL_KANJI[x]||[]).length}</small></a>`).join('')}</div>
    <p class="cat-desc"><b>${catLabel(lv)} — ${esc(catDesc(lv))}.</b> <span class="muted">${note}</span></p>
    <div class="lvl-stats">
      <div><b>${s.total}</b><span>${t('lv.inSection')}</span></div><div><b>${s.learned}</b><span>${t('lv.learned')}</span></div>
      <div><b>${s.notLearned}</b><span>${t('lv.notLearned')}</span></div><div><b>${s.words}</b><span>${t('lv.words')}</span></div><div><b>${s.pct}%</b><span>${t('lv.done')}</span></div></div>
    ${progressBar(s.pct)}
    <div class="chips">${FILTERS.map(id=>`<a class="chip ${id===filter?'on':''}" href="#/levels/${lv}/${id}">${t('filter.'+id)}</a>`).join('')}
      <a class="chip" href="#/flashcards/${lv}">▶ ${t('lv.cards',{lv:catLabel(lv)})}</a></div>
    <div class="tiles" id="lvTiles"></div><div class="center" id="lvMore"></div>
    <p class="muted small">${t('lv.sortNote')}</p>`;
  let shown = 0;
  const more = () => { $('#lvTiles').insertAdjacentHTML('beforeend', list.slice(shown, shown+PAGE).map(tile).join('')); shown += PAGE;
    $('#lvMore').innerHTML = shown < list.length ? `<button class="btn" id="moreBtn">${t('lv.more',{n:list.length-shown})}</button>` : (list.length?'':`<p class="empty">${t('lv.empty')}</p>`);
    $('#moreBtn') && ($('#moreBtn').onclick = more); };
  more();
}

/* ---------- Страница кандзи ---------- */
function readingBlock(title, sub, list, k, kind){
  if (!list.length) return `<div class="rd-group"><h3>${title} <small>${sub}</small></h3><p class="muted small">${t('k.noReadings')}</p></div>`;
  return `<div class="rd-group"><h3>${title} <small>${sub}</small></h3>${list.map((r,i)=>{ const ex = (r.ex||[]).filter(w=>POOL[w]);
    const m = KANJI[k] ? cur(['kanji',k,kind,i,'m'], r.m) : r.m;
    const note = r.noteKey ? t(r.noteKey) : (KANJI[k] ? cur(['kanji',k,kind,i,'note'], r.note) : r.note);
    return `<div class="rd"><div class="rd-h"><span class="rd-kana jp">${esc(r.h)}</span><span class="rd-ro">${esc(r.ro)}</span>
      ${audioBtns(r.h.replace(/[()]/g,'') + (ex.length ? '。' + ex.map(w=>POOL[w].kana).join('、') : ''))}</div>
      ${m?`<div class="rd-m">${esc(m)}</div>`:''}
      <div class="rd-ex">${ex.length ? ex.map(w=>`<a href="#" class="ex" data-word="${esc(w)}"><span class="jp">${highlight(w,[k])}</span><small>${esc(POOL[w].kana)}</small></a>`).join('') : `<span class="small muted">${t('k.noExample')}</span>`}</div>
      ${note?`<p class="small muted">${esc(note)}</p>`:''}</div>`; }).join('')}</div>`;
}
function viewKanji(k){
  if (!INDEX[k] && !KANJI[k]) return viewLevels();
  withCard(k, c => renderKanji(c));
}
function compsHtml(k, c){
  const rads = KANJI_RADS && KANJI_RADS[k] ? KANJI_RADS[k] : [];
  if (rads.length) return rads.map(x=>`<a class="comp jp" href="#/radical/${encodeURIComponent(x)}" title="${esc(radM(radInfo(x)))}">${esc(radForm(x))}</a>`).join(' ');
  return c.comps.length ? c.comps.map(x=>`<span class="jp">${esc(x.el)}</span>`).join(' + ') : '—';
}
function renderKanji(c){
  const k = c.k; Store.markSeen(k);
  const I = INDEX[k] || {}, r = Store.rec(k), st = SRS.status(k), list = LEVEL_KANJI[c.level] || [], i = list.indexOf(k);
  const prev = list[i-1], next = list[i+1];
  const firstWords = c.words.slice(0,2).map(w=>w.kana).join('、');
  const M = meaning(k), others = [...I18N.FALLBACK[L()]].map(l=>({l, m:meaningIn(k,l)})).filter(x=>x.m);
  const type = c.curated ? cur(['kanji',k,'type'], c.type) : '';
  const radName = c.curated ? cur(['kanji',k,'radName'], c.radName) : '';
  const origin = c.curated ? cur(['kanji',k,'origin'], c.origin) : '';
  const mnem = c.curated ? cur(['kanji',k,'mnem'], c.mnem) : '';
  main().innerHTML = `
  <div class="crumbs"><a href="#/levels/${c.level}">${catLabel(c.level)}</a> / ${k}</div>
  <section class="kanji-hero holo-in">
    <div class="kh-left"><div class="kh-k jp" id="khk">${k}</div>${firstWords?audioBtns(firstWords, t('k.words')):''}</div>
    <div class="kh-info">
      <div class="row between"><div>${badge(st)} ${SRS.isHard(k)?`<span class="badge st-hard">${t('k.hard')}</span>`:''} <span class="badge st-lv">${esc(statusOf(I))}</span></div>
        <div class="row gap"><button class="btn sm ${r.fav?'primary':''}" id="favBtn">${r.fav?'★ '+t('k.inFav'):'☆ '+t('k.toFav')}</button><button class="btn sm ${r.hard?'primary':''}" id="hardBtn">${r.hard?'難 '+t('k.hard'):t('k.markHard')}</button></div></div>
      <h1 class="kh-ru">${esc(M.text)}${M.lang!==L()?` <small class="muted">${t('tr.missingKanji',{lang:LANG_TAG[M.lang]})}</small>`:''}</h1>
      ${others.length?`<details class="tr-more kh-en"><summary>${others.map(x=>LANG_TAG[x.l]).join(' · ')}</summary>${others.map(x=>`<span><b>${LANG_TAG[x.l]}</b> ${esc(x.m.text)}</span>`).join(' · ')}</details>`:''}
      <dl class="facts">
        <div><dt>${t('k.on')} (音読み)</dt><dd class="jp">${c.on.map(x=>x.h).join('、')||'—'} <small>${c.on.map(x=>x.ro).join(', ')}</small></dd></div>
        <div><dt>${t('k.kun')} (訓読み)</dt><dd class="jp">${c.kun.map(x=>x.h).join('、')||'—'} <small>${c.kun.map(x=>x.ro).join(', ')}</small></dd></div>
        <div><dt>${t('k.strokes')}</dt><dd>${c.paths?c.paths.length:c.strokes}</dd></div><div><dt>${t('k.levelCat')}</dt><dd>${catLabel(c.level)} <small>${esc(catDesc(c.level))}</small></dd></div>
        <div><dt>${t('k.radical')}</dt><dd>${c.radical?`<a href="#/radical/${encodeURIComponent(radKeyOf(c.radical))}" class="jp">${esc(c.radical)}</a> <small>${esc(radName||'')}</small>`:'—'}</dd></div>
        <div><dt>${t('k.freq')}</dt><dd>${I.rank?t('k.freqRank',{n:I.rank}):`<small>${t('k.freqNone')}</small>`}</dd></div>
        ${type?`<div class="wide"><dt>${t('k.type')}</dt><dd>${esc(type)}</dd></div>`:''}
        <div class="wide"><dt>${t('k.comps')}</dt><dd id="compsDD">${compsHtml(k, c)}</dd></div>
      </dl>
      <div class="row gap"><a class="btn primary" href="#/quiz/${k}">${t('k.train')}</a><a class="btn" href="#/writing/${k}">${t('nav.writing')}</a></div>
    </div>
  </section>

  <section class="card"><div class="card-h"><h2>${t('k.readings')}</h2><span class="muted small">${t('k.readingsNote')}</span></div>
    <div class="rd-cols">${readingBlock('音読み', t('k.onSub'), c.on, k, 'on')}${readingBlock('訓読み', t('k.kunSub'), c.kun, k, 'kun')}</div>
    ${c.special&&c.special.length?`<div class="special"><h3>${t('k.special')}</h3>${c.special.map((s,j)=>`<a href="#" data-word="${esc(s.w)}" class="ex"><span class="jp">${esc(s.w)}</span><small>${esc(cur(['kanji',k,'special',j], s.t))}</small></a>`).join('')}</div>`:''}
  </section>

  <section class="card two">
    <div><h2>${t('k.strokeOrder')}</h2>${c.paths?`<div id="anim" class="anim-box"></div>
      ${animControls()}`:`<p class="muted">${t('k.noKvg')}</p>`}</div>
    <div><h2>${t('k.tryWrite')}</h2>${c.paths?`<div id="pad"></div>${padControls()}<div id="padRes"></div>`:''}</div>
  </section>

  <section class="card"><h2>${t('k.visual')}</h2>
    <div class="visual">${ILLU[k]?`<svg viewBox="0 0 100 100" class="illu">${ILLU[k]}</svg>`:`<div class="illu big-illu jp">${k}</div>`}
      <div>${origin?`<h4>${t('k.origin')} <small class="muted">(${t('k.originSrc')})</small></h4><p>${esc(origin)}</p>`:''}
      ${mnem?`<h4>${t('k.mnem')}</h4><p class="mnem">${esc(mnem)}</p><p class="small muted">${t('k.mnemNote')}</p>`:''}
      <h4>${t('k.structure')} <small class="muted">(KanjiVG)</small></h4>
      ${c.comps.length?`<div class="parts">${c.comps.map(x=>`<a class="part" href="#/search/${encodeURIComponent(x.el)}"><b class="jp">${esc(x.el)}</b><span>${INDEX[x.el]?mKh(x.el):(esc(charGloss(x.el))||t('k.component'))}${x.radical?`<br><small>${t('k.radKey')}</small>`:''}</span></a>`).join('')}</div>`:`<p class="muted small">${t('k.noComps')}</p>`}
      ${!origin?`<p class="small muted">${t('k.noOrigin')}</p>`:''}</div></div>
  </section>

  <section class="card"><div class="card-h"><h2>${t('k.dict')}</h2><span class="muted small">${c.curated?t('k.dictNoteCur'):t('k.dictNoteAuto')}</span></div>
    ${c.words.length?`<table class="tbl words">${wordHead()}${c.words.map(wordRow).join('')}</table>`:`<p class="muted">${t('k.noWords')}</p>`}</section>

  <section class="card"><div class="card-h"><h2>${t('k.sentences')}</h2>${c.curated?'':'<span class="muted small">Tatoeba · CC BY 2.0 FR</span>'}</div>
    ${c.sentences.length?c.sentences.slice(0,5).map(s=>sentenceCard(s,[k])).join(''):`<p class="muted">${t('k.noSentences')}</p>`}</section>

  <div class="row between pager">${prev?`<a class="btn" href="#/kanji/${prev}">← ${prev}</a>`:'<span></span>'}<a class="btn primary" href="#/quiz/${k}">${t('k.trainK',{k})}</a>${next?`<a class="btn" href="#/kanji/${next}">${next} →</a>`:'<span></span>'}</div>`;
  fxAssemble($('#khk'));
  $('#favBtn').onclick = ()=>{ Store.toggle(k,'fav'); renderKanji(c); };
  $('#hardBtn').onclick = ()=>{ Store.toggle(k,'hard'); renderKanji(c); };
  if (c.paths){ setupAnim(c.paths); setupPad(c.paths); }
  if (!RADK){ const token = ROUTE_TOKEN; loadRadicals().then(()=>{ if (token===ROUTE_TOKEN && $('#compsDD')) $('#compsDD').innerHTML = compsHtml(k, c); }); }
  if (next && !CARDS.has(next)) setTimeout(()=>getCard(next), 1500);
}
function radInfo(key){ return (RADK && RADK.find(x=>x.key===key)) || {key, form:key, ru:'', en:''}; }
function radForm(key){ return radInfo(key).form; }
function radKeyOf(ch){ if (!RADK) return ch; const r = RADK.find(x=>x.key===ch || x.form===ch); return r ? r.key : ch; }
/* значение радикала на текущем языке */
function radMIn(r, l){ return l==='kk' ? (KK_RAD[r.key] || KK_RAD[r.form] || (INDEX[r.key] && KK_MEANINGS[r.key]) || '') : l==='ru' ? (r.ru || '') : (r.en || (INDEX[r.key] && INDEX[r.key].en) || ''); }
function radM(r){ for (const l of [L(), ...I18N.FALLBACK[L()]]){ const v = radMIn(r, l); if (v) return v; } return t('rad.component'); }
function animControls(){ return `<div class="row gap center"><button class="btn primary" id="aPlay">「Stroke Order」</button><button class="btn" id="aStep">${t('anim.next')}</button><button class="btn" id="aAll">${t('anim.all')}</button><button class="btn ghost" id="aReset">${t('anim.reset')}</button></div>
  <label class="speed small">${t('anim.speed')} <input type="range" id="aSpeed" min="0.4" max="2.5" step="0.1" value="${FX.s.speed}"></label>`; }
function setupAnim(paths){
  const a = new StrokeAnim($('#anim'), paths); a.speed = FX.s.speed; a.showAll();
  $('#aPlay').onclick = ()=>a.play(); $('#aStep').onclick = ()=>a.step(); $('#aAll') && ($('#aAll').onclick = ()=>a.showAll()); $('#aReset').onclick = ()=>a.reset();
  $('#aSpeed').oninput = e=>a.speed = +e.target.value;
  cleanup.push(()=>a.reset());
  return a;
}
function padControls(){ return `<div class="row gap center"><button class="btn sm" id="pUndo">↶ ${t('pad.undo')}</button><button class="btn sm" id="pClear">${t('pad.clear')}</button><button class="btn sm" id="pModel">${t('pad.model')}</button><button class="btn sm" id="pCmp">${t('pad.compare')}</button><button class="btn sm primary" id="pCheck">${t('pad.check')}</button></div>`; }
function setupPad(paths, onResult){
  const pad = new WritingPad($('#pad'), paths, {onChange:n=>{ const r=$('#padRes'); if (r && n===0) r.innerHTML=''; }});
  $('#pUndo').onclick = ()=>pad.undo();
  $('#pClear').onclick = ()=>{ pad.clear(); pad.setMode('hidden'); };
  $('#pModel') && ($('#pModel').onclick = ()=>pad.setMode(pad.mode==='ghost'?'hidden':'ghost'));
  $('#pCmp') && ($('#pCmp').onclick = ()=>pad.setMode(pad.mode==='compare'?'hidden':'compare'));
  $('#pCheck').onclick = ()=>{ if (!pad.strokes.length) return toast(t('pad.writeFirst')); const res = pad.check(); pad.setMode('compare'); $('#padRes').innerHTML = checkReport(res);
    fxAnswer(res.score>=75, $('#pad .pad')); if (onResult) onResult(res); };
  cleanup.push(()=>pad._ro && pad._ro.disconnect());
  return pad;
}

/* ---------- Предложения ---------- */
function viewSentences(k=''){
  main().innerHTML = `<h1 class="glitch" data-text="Sentences">Sentences <small class="jp">例文</small></h1>
    <div class="row gap"><input class="input" id="sk" placeholder="${esc(t('sent.inputPh'))}" maxlength="1" value="${esc(k)}" style="width:280px"><button class="btn primary" id="skGo">${t('common.show')}</button></div>
    <div class="chips"><a class="chip ${!k?'on':''}" href="#/sentences">${t('sent.builtin')}</a>${KANJI_ORDER.map(x=>`<a class="chip jp ${x===k?'on':''}" href="#/sentences/${x}">${x}</a>`).join('')}</div><div id="sl"></div>`;
  $('#skGo').onclick = ()=>{ const v=$('#sk').value.trim(); if (v) go('#/sentences/'+encodeURIComponent(v)); };
  $('#sk').addEventListener('keydown', e=>{ if (e.key==='Enter') $('#skGo').click(); });
  if (!k){ $('#sl').innerHTML = `<p class="muted small">${t('sent.count',{n:SENTENCES.length})}</p>` + SENTENCES.map(s=>sentenceCard(s, KANJI_ORDER)).join(''); return; }
  if (!INDEX[k]){ $('#sl').innerHTML = `<p class="empty">${t('common.noKanji')}</p>`; return; }
  $('#sl').innerHTML = loading(); const token = ROUTE_TOKEN;
  getCard(k).then(c=>{ if (token!==ROUTE_TOKEN) return;
    $('#sl').innerHTML = `<p class="muted small">${t('sent.ofKanji',{k:`<a href="#/kanji/${k}" class="jp">${k}</a>`, m:mKh(k), n:c.sentences.length})}</p>` + (c.sentences.map(s=>sentenceCard(s,[k])).join('') || `<p class="empty">${t('sent.none')}</p>`); });
}

/* ---------- Поиск ---------- */
function viewSearch(q=''){
  const qq = q.trim().toLowerCase(); let html = '';
  if (qq){
    const lvl = qq.toUpperCase(), hira = toHira(qq);
    const catQ = CAT_IDS.find(c=>c===lvl || catLabel(c).toUpperCase()===lvl);
    const mm = k => [KK_MEANINGS[k], RU_MEANINGS[k], INDEX[k].en, KANJI[k]&&KANJI[k].ru].filter(Boolean).join(', ').toLowerCase();
    let kan = [];
    if (catQ) kan = LEVEL_KANJI[catQ].slice();
    else kan = allKanji().filter(k=>{ const I = INDEX[k];
      if ([...q].some(ch=>ch===k)) return true;
      const reads = [...I.on, ...I.kun].map(r=>r.replace(/[-.]/g,''));
      if (reads.some(r=>r===hira || (r.startsWith(hira) && hira.length>=2))) return true;
      if (/^[a-z]+$/.test(qq) && reads.some(r=>kanaToRomaji(r)===qq)) return true;
      if (qq.length>=3 && mm(k).split(/[,;]\s*/).some(m=>m.startsWith(qq) || m.includes(' '+qq))) return true;
      return false; });
    if (KANJI_RADS && [...q].length===1){ const key = radKeyOf(q); const R = RADK && RADK.find(x=>x.key===key);
      if (R) [...R.kanji].forEach(k=>{ if (INDEX[k] && !kan.includes(k)) kan.push(k); }); }
    kan.sort((a,b)=>(q.includes(b)?1:0)-(q.includes(a)?1:0) || INDEX[a].freq-INDEX[b].freq);
    const words = Object.values(POOL).filter(W=>W.w.includes(q) || W.kana===hira || W.ro.toLowerCase()===qq || (qq.length>=3 && [W.kk,W.ru,W.en].some(x=>(x||'').toLowerCase().includes(qq)))).slice(0,60);
    const rads = (RADK||[]).filter(r=>r.key===q || r.form===q || (qq.length>=3 && [radMIn(r,'kk'),r.ru,r.en].some(x=>(x||'').toLowerCase().includes(qq))) || (hira.length>=2 && r.name.includes(hira))).slice(0,20);
    html = `${kan.length?`<h2>${t('search.kanji')} <small>${kan.length}</small></h2><div class="srch">${kan.slice(0,90).map(k=>{ const I=INDEX[k]; return `<a class="srch-k" href="#/kanji/${k}"><span class="jp">${k}</span><div><b>${mKh(k)}</b><small class="jp">${[...I.on,...I.kun.map(kunFmt)].slice(0,6).join('、')}</small><small>${catLabel(I.lv)} · ${t('k.strokesN',{n:I.strokes})}${I.rank?' · №'+I.rank:''}</small></div></a>`; }).join('')}</div>${kan.length>90?`<p class="muted small">${t('search.first90')}</p>`:''}`:''}
      ${rads.length?`<h2>${t('search.radicals')}</h2><div class="tiles">${rads.map(x=>`<a class="tile" href="#/radical/${encodeURIComponent(x.key)}"><span class="tile-k jp">${esc(x.form)}</span><span class="tile-m">${esc(radM(x))}</span></a>`).join('')}</div>`:''}
      ${words.length?`<h2>${t('search.words')}</h2><table class="tbl words">${words.map(wordRow).join('')}</table>`:''}`;
    if (!kan.length && !words.length && !rads.length) html = `<p class="empty">${t('search.nothing',{q:esc(q)})}</p>`;
  }
  main().innerHTML = `<h1 class="glitch" data-text="Search">Search <small class="jp">検索</small></h1><input class="input wide" id="sq" placeholder="${esc(t('search.ph'))}" value="${esc(q)}"><p class="small muted">${t('search.examples')}</p><div id="sr">${html}</div>`;
  const inp = $('#sq'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  inp.addEventListener('keydown', e=>{ if (e.key==='Enter') go('#/search/'+encodeURIComponent(inp.value)); });
  if (!RADK && q){ const token = ROUTE_TOKEN; loadRadicals().then(r=>{ if (r && token===ROUTE_TOKEN) viewSearch(q); }); }
}

/* ---------- Тренировка по одному кандзи ---------- */
let QZ = null;
function viewQuiz(k){
  if (!INDEX[k]) return viewLevels();
  if (QZ && QZ.k===k && QZ.i<QZ.qs.length && QZ.lang===L()) return renderQuiz();
  withCard(k, c=>{ QZ = {k, c, qs:buildQuiz(c), i:0, ok:0, answered:false, lang:L()}; Store.markSeen(k); renderQuiz(); });
}
function renderQuiz(){
  const k = QZ.k, q = QZ.qs[QZ.i], n = QZ.qs.length;
  if (!q){
    const pct = Math.round(QZ.ok*100/n);
    if (!QZ.saved){ Store.data.results.push({date:Date.now(), k, score:QZ.ok, total:n}); Store.save(); QZ.saved = true; if (pct>=80) SND.win(); }
    const list = LEVEL_KANJI[QZ.c.level]||[], nx = list[list.indexOf(k)+1];
    main().innerHTML = `<div class="crumbs"><a href="#/kanji/${k}">${k}</a> / ${t('quiz.title')}</div><section class="card center holo-in">
      <div class="big-k jp">${k}</div><h2>${t('quiz.result',{a:QZ.ok, b:n, p:pct})}</h2>
      <p class="muted">${pct>=80?t('quiz.great'):pct>=50?t('quiz.good'):t('quiz.added')} ${t('quiz.howWell',{k})}</p>
      ${QZ.graded?`<p>${t('quiz.nextIn',{n:Store.peek(k).interval||'<1'})}</p><div class="row gap center"><a class="btn primary" href="#/review">${t('quiz.toReview')}</a><button class="btn" id="again">${t('common.again')}</button>${nx?`<a class="btn" href="#/kanji/${nx}">${t('quiz.nextKanji')} →</a>`:''}</div>`:`<div class="grades">${gradeBtns(k)}</div>`}</section>`;
    if (pct>=80 && !QZ.graded){ const r=$('.card').getBoundingClientRect(); fxBurst(r.left+r.width/2, r.top+80, '0,229,255', 34); }
    bindGrades(k, ()=>{ QZ.graded = true; renderQuiz(); });
    $('#again') && ($('#again').onclick = ()=>{ QZ.qs = buildQuiz(QZ.c); QZ.i=0; QZ.ok=0; QZ.saved=false; QZ.graded=false; QZ.answered=false; renderQuiz(); });
    return;
  }
  main().innerHTML = `<div class="crumbs"><a href="#/kanji/${k}">${k}</a> / ${t('quiz.title')}</div>
    <div class="quiz-top"><span>${QZ.i+1} / ${n}</span>${progressBar(Math.round(QZ.i*100/n))}<span>✓ ${QZ.ok}</span></div>
    <section class="card quiz q-in"><p class="eyebrow">${qType(q.type)}</p>${q.prompt}<div id="qbody"></div><div id="qfb"></div></section>`;
  const body = $('#qbody');
  const finish = (ok, extra='')=>{
    if (QZ.answered) return; QZ.answered = true; if (ok) QZ.ok++;
    Store.answer(k, ok, 'q'+q.type); fxAnswer(ok, $('.quiz'));
    $('#qfb').innerHTML = `<div class="fb ${ok?'ok':'no'}"><b>${ok?t('fb.ok'):t('fb.bad')}</b>${q.answer&&!ok?`<p>${t('fb.correctIs')} <b class="jp">${esc(q.answer)}</b></p>`:''}<p>${esc(q.explain)}</p><p class="small muted jp">${esc(q.reading)}</p>${extra}${!ok?`<p class="small">${t('fb.toReview')}</p>`:''}
      <div class="row gap">${q.sayAfter?audioBtns(q.sayAfter, t('sent.sentence')):''}<button class="btn primary" id="qNext">${t('common.next')} →</button></div></div>`;
    $('#qNext').onclick = ()=>{ QZ.i++; QZ.answered=false; renderQuiz(); }; $('#qNext').focus();
  };
  if (q.options){
    body.innerHTML = `<div class="opts">${q.options.map((o,i)=>`<button class="opt" data-i="${i}"><span class="jp">${esc(o.label)}</span>${o.sub&&q.type!==2?`<small>${esc(o.sub)}</small>`:''}</button>`).join('')}</div>`;
    $$('.opt', body).forEach(b=>b.onclick=()=>{ if (QZ.answered) return; const o=q.options[+b.dataset.i];
      $$('.opt', body).forEach((x,i)=>{ if (q.options[i].correct) x.classList.add('right'); }); if (!o.correct) b.classList.add('wrong'); finish(o.correct); });
    if (q.say) setTimeout(()=>Audio.speak(q.say), 300);
  } else if (q.type===4){
    const left = q.match, right = shuffle(q.match); let sel = null, done = 0, mistakes = 0;
    body.innerHTML = `<div class="match"><div>${left.map(x=>`<button class="opt m-l" data-k="${x}"><span class="jp big">${x}</span></button>`).join('')}</div><div>${right.map(x=>`<button class="opt m-r" data-k="${x}">${esc(mK(x))}</button>`).join('')}</div></div>`;
    $$('.m-l',body).forEach(b=>b.onclick=()=>{ if (b.disabled) return; $$('.m-l',body).forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); sel=b; });
    $$('.m-r',body).forEach(b=>b.onclick=()=>{ if (!sel || b.disabled) return;
      if (sel.dataset.k===b.dataset.k){ [sel,b].forEach(x=>{x.classList.add('right'); x.classList.remove('sel'); x.disabled=true;}); sel=null; done++; if (done===left.length) finish(mistakes===0, mistakes?`<p class="small">${t('fb.matchErrors',{n:mistakes})}</p>`:''); }
      else { mistakes++; b.classList.add('wrong'); SND.bad(); setTimeout(()=>b.classList.remove('wrong'),500); } });
  } else if (q.type===8){
    body.innerHTML = `<div id="pad"></div><div class="row gap center"><button class="btn sm" id="pUndo">↶ ${t('pad.undoShort')}</button><button class="btn sm" id="pClear">${t('pad.clear')}</button><button class="btn sm primary" id="pCheck">${t('pad.check')}</button><button class="btn sm ghost" id="pGive">${t('pad.giveUp')}</button></div><div id="padRes"></div>`;
    const pad = new WritingPad($('#pad'), QZ.c.paths); cleanup.push(()=>pad._ro.disconnect());
    $('#pUndo').onclick=()=>pad.undo(); $('#pClear').onclick=()=>pad.clear();
    $('#pCheck').onclick=()=>{ if (QZ.answered) return; if (!pad.strokes.length) return toast(t('pad.writeFirst')); const res=pad.check(); pad.setMode('compare'); $('#padRes').innerHTML=checkReport(res); finish(res.score>=70 && res.drawn===res.expected); };
    $('#pGive').onclick=()=>{ if (QZ.answered) return; pad.setMode('ghost'); finish(false); };
  }
}
function gradeBtns(k){
  return ['again','hard','good','easy']
    .map(g=>`<button class="grade g-${g}" data-grade="${g}"><b>${g[0].toUpperCase()+g.slice(1)}</b><span>${t('grade.'+g)}</span><small>${SRS.preview(k,g)}</small></button>`).join('');
}
function bindGrades(k, after){ $$('[data-grade]').forEach(b=>b.onclick=()=>{ const g=b.dataset.grade, r=SRS.grade(k, g); (g==='again'?SND.bad():SND.ok()); toast(t('grade.toast',{k, t: g==='again'?t('time.min10'):t('time.days',{n:r.interval})})); after(); }); }

/* ---------- Настройки эффектов ---------- */
function openSettings(){
  const s = FX.s;
  modal(`<h2>${t('set.title')} <small class="jp">設定</small></h2>
    <div class="set-list">
      <div class="set"><span><b>${t('set.lang')}</b><small>${t('set.langNote')}</small></span>
        <span class="seg" data-k="lang">${I18N.LANGS.map(x=>`<button class="${x.id===L()?'on':''}" data-lang="${x.id}">${x.name}</button>`).join('')}</span></div>
      <div class="set"><span><b>Glow Intensity</b><small>${t('set.glowNote')}</small></span>
        <span class="seg" data-k="glow">${['off','soft','normal','bright'].map((x,i)=>`<button class="${s.glow===i?'on':''}" data-v="${i}">${t('set.glow.'+x)}</button>`).join('')}</span></div>
      <div class="set"><span><b>Animation Speed</b><small>${t('set.speedNote')}</small></span>
        <span class="seg" data-k="speed">${[[.6,'slow'],[1,'normal'],[1.5,'fast'],[2.2,'turbo']].map(([v,x])=>`<button class="${Math.abs(s.speed-v)<.01?'on':''}" data-v="${v}">${t('set.speed.'+x)}</button>`).join('')}</span></div>
      <label class="set"><span><b>Background Effects</b><small>${t('set.bgNote')}</small></span><input type="checkbox" class="sw" data-k="bg" ${s.bg?'checked':''}></label>
      <label class="set"><span><b>Reduce Motion</b><small>${t('set.reduceNote')}</small></span><input type="checkbox" class="sw" data-k="reduce" ${s.reduce?'checked':''}></label>
      <label class="set"><span><b>Sound Effects</b><small>${t('set.soundNote')}</small></span><input type="checkbox" class="sw" data-k="sound" ${s.sound?'checked':''}></label>
      <label class="set"><span><b>${t('set.volume')}</b></span><input type="range" min="0" max="1" step="0.05" value="${s.vol}" class="vol"></label>
    </div>
    <p class="small muted">${t('set.note')}</p>`, 'settings');
  $$('.seg[data-k="lang"] button').forEach(b=>b.onclick=e=>{ e.preventDefault(); I18N.set(b.dataset.lang); setTimeout(openSettings, 30); });
  $$('.seg:not([data-k="lang"]) button').forEach(b=>b.onclick=e=>{ e.preventDefault(); const k = b.parentElement.dataset.k; FX.s[k] = +b.dataset.v; FX.save(); $$('button', b.parentElement).forEach(x=>x.classList.toggle('on', x===b)); });
  $$('.sw').forEach(i=>i.onchange=()=>{ FX.s[i.dataset.k] = i.checked; FX.save(); SND.click(); });
  $('.vol').oninput = e=>{ FX.s.vol = +e.target.value; FX.save(); }; $('.vol').onchange = ()=>SND.ok();
}

/* ---------- Глобальные обработчики ---------- */
document.addEventListener('click', e=>{
  const say = e.target.closest('[data-say]'); if (say){ e.preventDefault(); e.stopPropagation(); Audio.speak(say.dataset.say, !!say.dataset.slow); return; }
  const w = e.target.closest('[data-word]'); if (w){ e.preventDefault(); openWord(w.dataset.word); return; }
  const lt = e.target.closest('[data-learn]'); if (lt){ const on = Store.toggleWord(lt.dataset.learn); toast(on?t('word.toastLearned'):t('word.toastUnmarked')); openWord(lt.dataset.learn); return; }
  const tg = e.target.closest('[data-toggle]'); if (tg){ const el = document.getElementById(tg.dataset.toggle); el.hidden = !el.hidden; tg.classList.toggle('on', !el.hidden); return; }
  if (e.target.closest('.btn,.chip,.tab,.seg button')) SND.click();
});
document.addEventListener('keydown', e=>{ if (e.key==='Escape'){ closeModal(); const m=$('#langMenu'); if (m) m.hidden = true; } });

async function init(){
  Store.load(); I18N.load(); FX.load(); BG.init(); FX.apply(); Audio.init(); STUDY.init();
  I18N.applyStatic(); renderNav(); renderLangSwitch();
  $('#topSearch').addEventListener('keydown', e=>{ if (e.key==='Enter' && e.target.value.trim()){ go('#/search/'+encodeURIComponent(e.target.value.trim())); e.target.value=''; } });
  $('#repeat').onclick = ()=>Audio.repeat();
  $('#setBtn').onclick = ()=>openSettings();
  $('#burger').onclick = ()=>$('#sidebar').classList.toggle('open');
  addEventListener('resize', moveNavLine); $('.topnav .nav').addEventListener('scroll', moveNavLine, {passive:true});
  main().innerHTML = loading(t('load.index'));
  await loadIndex();
  sideNote();
  loadRadicals();
  window.addEventListener('hashchange', ()=>{ closeModal(); route(); });
  route();
}
document.addEventListener('DOMContentLoaded', init);
