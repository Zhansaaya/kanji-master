/* =========================================================
   Режимы обучения: Smart Flashcards, Review, Vocabulary,
   Listening, Game Mode, Writing Laboratory
   ========================================================= */
const DIFF = {
  easy:  {name:'Easy',   lv:['N5'],            opts:3, time:75, mult:1},
  normal:{name:'Normal', lv:['N4','N3'],       opts:4, time:60, mult:1.5},
  hard:  {name:'Hard',   lv:['N2','N1','JY'],  opts:5, time:45, mult:2}
};
const poolOf = lvs => lvs.flatMap(l=>LEVEL_KANJI[l]||[]).filter(k=>INDEX[k]);
async function preloadCards(list, onProgress){
  let done = 0; const queue = list.filter(k=>!CARDS.has(k)); const total = queue.length;
  const worker = async ()=>{ while (queue.length){ const k = queue.shift(); try { await getCard(k); } catch(e){} done++; onProgress && onProgress(done, total); } };
  await Promise.all([worker(),worker(),worker(),worker()]);
}
const withTimeout = (p, ms) => Promise.race([p, new Promise(r=>setTimeout(r, ms))]);
function wordsForKanji(list){ const set = new Set(list); return Object.values(POOL).filter(w=>w.kana && [...w.w].some(c=>set.has(c)) && [...w.w].every(c=>!isKanji(c) || INDEX[c])); }

/* ======================= SMART FLASHCARDS ======================= */
let FC = {deck:[], i:0, flip:false, name:''};
function buildDeck(name){
  if (name==='smart'){
    const due = SRS.due(), weak = weakKanji(15);
    const learning = Object.entries(Store.data.kanji).filter(([k,r])=>INDEX[k] && SRS.status(k)==='learning').sort((a,b)=>(a[1].lastSeen||0)-(b[1].lastSeen||0)).map(x=>x[0]);
    const fresh = nextNew(currentLevel(), 10);
    const deck = [...new Set([...due, ...weak, ...learning, ...fresh])].slice(0,25);
    return deck.length ? deck : (LEVEL_KANJI.N5||[]).slice(0,20);
  }
  if (name==='hard') return allKanji().filter(SRS.isHard);
  if (name==='fav') return allKanji().filter(k=>Store.peek(k)?.fav);
  if (name==='studying') return allKanji().filter(k=>['learning','review','learned'].includes(SRS.status(k)));
  if (CAT_IDS.includes(name)) return shuffle(LEVEL_KANJI[name]||[]);
  return (LEVEL_KANJI.N5||[]).slice();
}
function flashBack(k, c){
  const I = INDEX[k];
  const ws = c ? c.words.slice(0,3).map(w=>`<div><span class="jp">${esc(w.w)}</span> <span class="jp small">${esc(w.kana)}</span> <small>${esc(w.ro)}</small> — ${wTh(w)} ${audioBtns(w.kana)}</div>`).join('') : `<p class="muted small">${t('fc.loadingWords')}</p>`;
  const on = c ? c.on.map(x=>x.h) : I.on, kun = c ? c.kun.map(x=>x.h) : I.kun.map(kunFmt);
  return `<span class="fc-lvl">${catLabel(I.lv)}</span><div class="fc-k-s jp">${k}</div><h2>${mKh(k)}</h2>
    <p><b>On:</b> <span class="jp">${on.join('、')||'—'}</span> <small>${on.map(x=>kanaToRomaji(x.replace(/[()]/g,''))).join(', ')}</small></p>
    <p><b>Kun:</b> <span class="jp">${kun.join('、')||'—'}</span> <small>${kun.map(x=>kanaToRomaji(x.replace(/[()]/g,''))).join(', ')}</small></p>
    <div class="fc-words">${ws}</div>`;
}
function viewFlashcards(deck){
  if (deck || !FC.deck.length){ FC.name = deck || 'smart'; FC.deck = buildDeck(FC.name); FC.i = 0; FC.flip = false; }
  const decks = [['smart','⚡ Smart'],...CAT_IDS.map(x=>[x,catLabel(x)]),['studying',t('fc.studying')],['hard',t('fc.hard')],['fav',t('fc.fav')]];
  const head = `<h1 class="glitch" data-text="Smart Flashcards">Smart Flashcards <small class="jp">カード</small></h1>
    <div class="chips">${decks.map(([id,n])=>`<a class="chip ${FC.name===id?'on':''}" href="#/flashcards/${id}">${n}</a>`).join('')}</div>
    ${FC.name==='smart'?`<p class="muted small">${t('fc.smartNote')}</p>`:''}`;
  if (!FC.deck.length){ main().innerHTML = head + `<p class="empty">${t('fc.empty')}</p>`; return; }
  const k = FC.deck[FC.i], r = Store.rec(k);
  main().innerHTML = head + `
    <div class="fc-wrap"><div class="fc holo-in ${FC.flip?'flipped':''}" id="fc">
      <div class="fc-face fc-front"><span class="fc-lvl">${catLabel(INDEX[k].lv)}</span><div class="fc-k jp">${k}</div><p class="muted small">${t('fc.tapFlip')}</p></div>
      <div class="fc-face fc-back" id="fcBack">${flashBack(k, CARDS.get(k))}</div></div></div>
    <div class="row gap center fc-ctl"><button class="btn" id="fPrev" aria-label="${esc(t('common.prev'))}">←</button><span class="muted">${FC.i+1} / ${FC.deck.length}</span><button class="btn" id="fNext" aria-label="${esc(t('common.next'))}">→</button></div>
    <div class="row gap center"><button class="btn" id="fFlip">${t('fc.flip')}</button><button class="btn" id="fSay">▶ ${t('fc.say')}</button><button class="btn ${r.hard?'primary':''}" id="fHard">${r.hard?'難 '+t('k.hard'):t('k.markHard')}</button><a class="btn ghost" href="#/kanji/${k}">${t('fc.open')}</a></div>
    <div class="grades" id="fcGrades" ${FC.flip?'':'hidden'}>${gradeBtns(k)}</div>`;
  if (!CARDS.has(k)){ const token = ROUTE_TOKEN; getCard(k).then(c=>{ if (token===ROUTE_TOKEN && FC.deck[FC.i]===k && $('#fcBack')) $('#fcBack').innerHTML = flashBack(k,c); }); }
  const nxt = FC.deck[(FC.i+1)%FC.deck.length]; if (nxt && !CARDS.has(nxt)) setTimeout(()=>getCard(nxt), 800);
  const flip = ()=>{ FC.flip=!FC.flip; $('#fc').classList.toggle('flipped',FC.flip); $('#fcGrades').hidden=!FC.flip; SND.flip(); };
  $('#fc').onclick = e=>{ if (!e.target.closest('button')) flip(); };
  $('#fFlip').onclick = flip;
  $('#fSay').onclick = ()=>{ const c = CARDS.get(k); Audio.speak(c && c.words[0] ? c.words.slice(0,2).map(w=>w.kana).join('、') : (INDEX[k].kun[0]||INDEX[k].on[0]||k).replace(/[-.]/g,'')); };
  $('#fPrev').onclick = ()=>{ FC.i=(FC.i-1+FC.deck.length)%FC.deck.length; FC.flip=false; viewFlashcards(); };
  $('#fNext').onclick = ()=>{ FC.i=(FC.i+1)%FC.deck.length; FC.flip=false; viewFlashcards(); };
  $('#fHard').onclick = ()=>{ Store.toggle(k,'hard'); viewFlashcards(); };
  bindGrades(k, ()=>{ Store.typeStat('flash', true); FC.i=(FC.i+1)%FC.deck.length; FC.flip=false; viewFlashcards(); });
  if (!FC.keyBound){ FC.keyBound = true;
    document.addEventListener('keydown', e=>{ if (!location.hash.startsWith('#/flashcards') || e.target.closest('input,select,textarea') || $('.modal')) return;
      if (e.key==='ArrowRight') $('#fNext')?.click(); if (e.key==='ArrowLeft') $('#fPrev')?.click(); if (e.key===' '){ e.preventDefault(); $('#fFlip')?.click(); }
      if (FC.flip && '1234'.includes(e.key)) $$('[data-grade]')[+e.key-1]?.click(); }); }
}

/* ======================= DAILY REVIEW ======================= */
let RV = {queue:null, flip:false, done:0};
function viewReview(){
  if (!RV.queue) { RV.queue = SRS.due(); RV.done = 0; }
  const due = SRS.due(), tt = totals(), res = Store.data.results.slice(-8).reverse();
  const wordsDue = due.reduce((n,k)=>n+(CARDS.get(k)?CARDS.get(k).words.length:0),0);
  const k = RV.queue[0];
  let session;
  if (!k) session = `<div class="empty"><div class="big-k jp">完</div><p>${RV.done?t('rv.done',{n:RV.done}):t('rv.none')}</p><p class="muted small">${t('rv.hint')}</p><a class="btn primary" href="#/flashcards/smart">Smart Flashcards</a></div>`;
  else session = `<div class="fc-wrap"><div class="fc holo-in ${RV.flip?'flipped':''}" id="rc">
      <div class="fc-face fc-front"><span class="fc-lvl">${catLabel(INDEX[k].lv)}</span><div class="fc-k jp">${k}</div><p class="muted small">${t('rv.recall')}</p></div>
      <div class="fc-face fc-back" id="rcBack">${flashBack(k, CARDS.get(k))}</div></div></div>
      <div class="row gap center"><button class="btn primary" id="rFlip" ${RV.flip?'hidden':''}>${t('rv.show')}</button><a class="btn ghost" href="#/quiz/${k}">${t('k.trainK',{k})}</a></div>
      <div class="grades" id="rvGrades" ${RV.flip?'':'hidden'}>${gradeBtns(k)}</div><p class="center muted small">${t('rv.left',{n:RV.queue.length})}</p>`;
  main().innerHTML = `<h1 class="glitch" data-text="今日の復習">今日の復習 <small>${t('rv.title')}</small></h1>
    <div class="stats4"><div class="stat"><b>${due.length}</b><span>${t('rv.dueKanji')}</span></div><div class="stat"><b>${wordsDue}</b><span>${t('rv.dueWords')}</span></div>
    <div class="stat"><b>${tt.reviews}</b><span>${t('rv.total')}</span></div><div class="stat"><b>${tt.accuracy===null?'—':tt.accuracy+'%'}</b><span>${t('rv.acc')}</span></div></div>
    <section class="card">${session}</section>
    <section class="card"><h2>${t('rv.results')}</h2>${res.length?`<table class="tbl"><tr><th>${t('col.date')}</th><th>${t('col.kanji')}</th><th>${t('col.result')}</th></tr>${res.map(x=>`<tr><td>${new Date(x.date).toLocaleString(dateLocale(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td class="jp"><a href="#/kanji/${x.k}">${x.k}</a></td><td>${x.score} / ${x.total} (${Math.round(x.score*100/x.total)}%)</td></tr>`).join('')}</table>`:`<p class="muted">${t('rv.noResults')}</p>`}</section>`;
  if (k){
    if (!CARDS.has(k)){ const token = ROUTE_TOKEN; getCard(k).then(c=>{ if (token===ROUTE_TOKEN && RV.queue && RV.queue[0]===k && $('#rcBack')) $('#rcBack').innerHTML = flashBack(k,c); }); }
    const flip=()=>{ if (RV.flip) return; RV.flip=true; $('#rc').classList.add('flipped'); $('#rvGrades').hidden=false; $('#rFlip').hidden=true; SND.flip(); };
    $('#rc').onclick=flip; $('#rFlip').onclick=flip;
    bindGrades(k, ()=>{ RV.queue.shift(); if (SRS.status(k)==='review' && Store.peek(k).interval===0) RV.queue.push(k); RV.flip=false; RV.done++; viewReview(); });
  }
  cleanup.push(()=>{ RV.queue=null; RV.flip=false; });
}
const dateLocale = () => ({kk:'kk-KZ', en:'en-GB', ru:'ru-RU'})[L()];

/* ======================= VOCABULARY ======================= */
let VT = null;
function viewVocab(mode=''){
  const tabs = `<div class="tabs"><a class="tab ${mode!=='train'?'on':''}" href="#/vocab">${t('voc.dict')}</a><a class="tab ${mode==='train'?'on':''}" href="#/vocab/train">${t('voc.train')}</a></div>`;
  if (mode==='train') return vocabTrain(tabs);
  main().innerHTML = `<h1 class="glitch" data-text="Vocabulary">Vocabulary <small class="jp">単語</small></h1>${tabs}
    <p class="muted small">${t('voc.note')}</p>
    <div class="row gap"><input class="input" id="vq" placeholder="${esc(t('voc.searchPh'))}">
    <input class="input" id="vk" placeholder="${esc(t('voc.kanjiPh'))}" maxlength="1" style="width:170px">
    <select class="input" id="vs"><option value="">${t('voc.all')}</option><option value="learned">${t('voc.learned')}</option><option value="new">${t('voc.notLearned')}</option></select>
    <select class="input" id="vl">${LV_IDS.map(l=>`<option>${l}</option>`).join('')}</select><button class="btn" id="vLoad">${t('voc.loadLevel')}</button></div>
    <p class="muted small" id="vcount"></p><table class="tbl words" id="vt"></table>`;
  const draw = ()=>{
    const qq = $('#vq').value.trim().toLowerCase(), ss = $('#vs').value, kk = $('#vk').value.trim();
    const list = Object.values(POOL).filter(W=>{
      if (kk && !W.w.includes(kk)) return false;
      if (ss==='learned' && !Store.wordLearned(W.w)) return false; if (ss==='new' && Store.wordLearned(W.w)) return false;
      return !qq || [W.w,W.kana,W.ro.toLowerCase(),(W.kk||'').toLowerCase(),(W.ru||'').toLowerCase(),(W.en||'').toLowerCase()].some(x=>x.includes(qq)); });
    $('#vcount').textContent = t('voc.count',{n:list.length, l:Object.values(Store.data.words).filter(w=>w.learned).length}) + (list.length>400?' '+t('voc.first400'):'');
    $('#vt').innerHTML = wordHead() + list.slice(0,400).map(wordRow).join('');
  };
  $('#vq').addEventListener('input',draw); $('#vs').addEventListener('input',draw);
  $('#vk').addEventListener('input', async e=>{ const k = e.target.value.trim(); if (k && INDEX[k] && !CARDS.has(k)){ $('#vcount').textContent=t('voc.loading'); await getCard(k); } draw(); });
  $('#vLoad').onclick = async ()=>{ const lv = $('#vl').value, list = (LEVEL_KANJI[lv]||[]).slice(0,30); $('#vLoad').disabled = true;
    await preloadCards(list, (d,tt)=>{ $('#vcount').textContent = t('voc.loadingLv',{lv, d, n:tt}); }); $('#vLoad').disabled = false; draw(); toast(t('voc.loaded',{lv})); };
  draw();
}
async function vocabTrain(tabs){
  const lv = (VT && VT.lv) || currentLevel();
  main().innerHTML = `<h1 class="glitch" data-text="Vocabulary Training">Vocabulary Training <small class="jp">単語練習</small></h1>${tabs}${loading(t('voc.preparing'))}`;
  const token = ROUTE_TOKEN;
  await withTimeout(preloadCards((LEVEL_KANJI[lv]||[]).slice(0,16)), 8000);
  if (token!==ROUTE_TOKEN) return;
  let words = wordsForKanji(LEVEL_KANJI[lv]||[]); if (words.length < 6) words = Object.values(WORDS);
  VT = {lv, words, n:0, ok:0, streak:0};
  const render = ()=>{
    const W = pick(VT.words), tp = pick(['meaning','word','listen','reading']);
    const lang = wordOptLang(W), others = shuffle(Object.values(POOL).filter(x=>x.w!==W.w && x.kana!==W.kana && wordIn(x,lang)));
    const tr = x => wordIn(x,lang).text, fallbackNote = lang!==L() ? ` <small class="muted">(${t('tr.shownIn',{lang:LANG_TAG[lang]})})</small>` : '';
    let prompt, opts, answer;
    if (tp==='meaning'){ prompt = `<div class="q-word jp">${esc(W.w)}</div><p>${t('q.translateQ')}${fallbackNote}</p>`; opts = [tr(W), ...others.map(tr)]; answer = tr(W); }
    else if (tp==='word'){ prompt = `<div class="q-mean">${esc(tr(W))}</div><p>${t('voc.byMeaningQ')}</p>`; opts = [W.w, ...others.map(x=>x.w)]; answer = W.w; }
    else if (tp==='listen'){ prompt = `<p>${t('voc.listenQ')}</p><div class="q-audio">${audioBtns(W.kana)}</div>`; opts = [W.w, ...others.map(x=>x.w)]; answer = W.w; setTimeout(()=>Audio.speak(W.kana), 350); }
    else { prompt = `<div class="q-word jp">${esc(W.w)}</div><p>${t('q.wordReadingQ')}</p>`; opts = [W.kana, ...others.map(x=>x.kana)]; answer = W.kana; }
    opts = shuffle([...new Set(opts)].slice(0,4));
    const sent = SENTENCES.concat([...CARDS.values()].flatMap(c=>c.sentences)).find(s=>s.jp.includes(W.w));
    $('#vtBox').innerHTML = `<div class="quiz-top"><span>${t('voc.question',{n:VT.n+1})}</span><span>✓ ${VT.ok}</span><span>🔥 ${VT.streak}</span></div>
      <section class="card quiz q-in"><p class="eyebrow">${t('voc.t.'+tp)}</p>${prompt}
      <div class="opts">${opts.map(o=>`<button class="opt"><span class="jp">${esc(o)}</span></button>`).join('')}</div><div id="vtFb"></div></section>`;
    $$('#vtBox .opt').forEach(b=>b.onclick=()=>{ if ($('#vtFb').innerHTML) return; const ok = b.textContent===answer;
      $$('#vtBox .opt').forEach(x=>{ if (x.textContent===answer) x.classList.add('right'); }); if (!ok) b.classList.add('wrong');
      VT.n++; if (ok){ VT.ok++; VT.streak++; } else VT.streak = 0;
      Store.typeStat('v-'+tp, ok); Store.logToday(ok?'correct':'wrong'); fxAnswer(ok, $('#vtBox .quiz'));
      const o = Store.data.words[W.w] || (Store.data.words[W.w] = {}); o.c = ok ? (o.c||0)+1 : 0;
      if (o.c>=3 && !o.learned){ o.learned = true; toast(t('voc.learnedToast',{w:W.w})); }
      Store.save();
      $('#vtFb').innerHTML = `<div class="fb ${ok?'ok':'no'}"><b>${ok?t('fb.ok'):t('fb.bad')}</b>
        <p><span class="jp big-in">${esc(W.w)}</span> — <span class="jp">${esc(W.kana)}</span> (${esc(W.ro)}) ${audioBtns(W.kana)}</p>
        <p>${wTh(W)}</p><details class="tr-more"><summary>${I18N.FALLBACK[L()].map(l=>LANG_TAG[l]).join(' · ')}</summary>${I18N.FALLBACK[L()].map(l=>{ const v = wordIn(W,l); return `<b>${LANG_TAG[l]}:</b> ${v?esc(v.text):`<i class="miss-tr">${t('tr.none')}</i>`}`; }).join(' · ')}</details>
        ${sent?`<p class="small"><span class="jp">${highlight(sent.jp,[...W.w])}</span><br><span class="muted">${(()=>{ const own = sentIn(sent,L()); if (own) return esc(own); const fb = I18N.FALLBACK[L()].find(l=>sentIn(sent,l)); return fb ? esc(sentIn(sent,fb))+trMark(fb) : ''; })()}</span></p>`:''}
        <button class="btn primary" id="vtNext">${t('common.next')} →</button></div>`;
      $('#vtNext').onclick = render; $('#vtNext').focus(); });
  };
  main().innerHTML = `<h1 class="glitch" data-text="Vocabulary Training">Vocabulary Training <small class="jp">単語練習</small></h1>${tabs}
    <div class="chips">${LV_IDS.map(l=>`<button class="chip ${l===lv?'on':''}" data-lv="${l}">${l}</button>`).join('')}<span class="muted small">${t('voc.inTraining',{n:words.length})}</span></div>
    <p class="muted small">${t('voc.trainNote')}</p><div id="vtBox"></div>`;
  $$('[data-lv]').forEach(b=>b.onclick=()=>{ VT = {lv:b.dataset.lv}; vocabTrain(tabs); });
  render();
}

/* ======================= LISTENING TRAINING ======================= */
const LISTEN_LV = [null, {lv:['N5'],o:3}, {lv:['N5','N4'],o:4}, {lv:['N4','N3'],o:4}, {lv:['N3','N2'],o:5}, {lv:['N2','N1'],o:6}];
function confusables(kana){
  const out = new Set(), v = {か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'ぢ',て:'で',と:'ど',は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ'};
  const inv = Object.fromEntries(Object.entries(v).map(([a,b])=>[b,a]));
  const arr = [...kana];
  arr.forEach((c,i)=>{
    if (v[c]) out.add(kana.slice(0,i)+v[c]+kana.slice(i+1)); if (inv[c]) out.add(kana.slice(0,i)+inv[c]+kana.slice(i+1));
    if (c==='う' && i>0 && 'おこそとのほもよろごぞどぼぽょ'.includes(arr[i-1])) out.add(kana.slice(0,i)+kana.slice(i+1));
    if (c==='っ') out.add(kana.slice(0,i)+kana.slice(i+1));
    if ('ゃゅょ'.includes(c)) out.add(kana.slice(0,i)+{ゃ:'や',ゅ:'ゆ',ょ:'よ'}[c]+kana.slice(i+1));
    if (c==='ん' && i<arr.length-1) out.add(kana.slice(0,i)+kana.slice(i+1));
  });
  arr.forEach((c,i)=>{ if ('こそとのほもよろょごぞど'.includes(c) && arr[i+1]!=='う' && i===arr.length-1) out.add(kana+'う'); });
  if (arr.length>=2 && !kana.includes('っ')){ const i = arr.findIndex((c,j)=>j>0 && 'かきくけこさしすせそたちつてとぱぴぷぺぽ'.includes(c)); if (i>0) out.add(arr.slice(0,i).join('')+'っ'+arr.slice(i).join('')); }
  out.delete(kana); return [...out];
}
let LT = null;
async function viewListen(mode){
  mode = ['word','kanji','similar'].includes(mode) ? mode : 'word';
  const Ls = Store.data.listen; const cfg = LISTEN_LV[Ls.lvl] || LISTEN_LV[1];
  main().innerHTML = `<h1 class="glitch" data-text="Listening Training">Listening Training <small class="jp">聴解</small></h1>${loading(t('ls.preparing'))}`;
  const token = ROUTE_TOKEN, kanjiPool = poolOf(cfg.lv);
  await withTimeout(preloadCards(kanjiPool.slice(0, 14)), 8000);
  if (token!==ROUTE_TOKEN) return;
  let words = wordsForKanji(kanjiPool).filter(w=>w.w.length<=4); if (words.length < 8) words = Object.values(WORDS);
  if (!Audio.available()) toast(t('audio.noVoice'));
  LT = {mode, words, ok:0, n:0, wrongRow:0};
  const head = `<h1 class="glitch" data-text="Listening Training">Listening Training <small class="jp">聴解</small></h1>
    <div class="tabs">${['word','kanji','similar'].map(id=>`<a class="tab ${id===mode?'on':''}" href="#/listen/${id}">${t('ls.m.'+id)}</a>`).join('')}</div>
    <div class="listen-lv"><span>${t('ls.difficulty')}</span>${[1,2,3,4,5].map(i=>`<i class="${i<=Ls.lvl?'on':''}"></i>`).join('')}<b>${Ls.lvl}</b><small class="muted">· ${cfg.lv.join('–')} · ${t('ls.options',{n:cfg.o})} · ${t('ls.streak',{n:Ls.streak})} · ${t('ls.best',{n:Ls.best})}</small></div>
    <p class="muted small">${t('ls.note')}</p>`;
  const render = ()=>{
    const cfg2 = LISTEN_LV[Ls.lvl]; const W = pick(LT.words); let opts, answer, q;
    if (LT.mode==='word'){ q = t('ls.q.word'); answer = W.w; opts = [W.w, ...shuffle(LT.words.concat(Object.values(POOL)).filter(x=>x.kana!==W.kana).sort((a,b)=>Math.abs(a.kana.length-W.kana.length)-Math.abs(b.kana.length-W.kana.length)).slice(0,20)).map(x=>x.w)]; }
    else if (LT.mode==='kanji'){ const ks = [...W.w].filter(c=>INDEX[c]); const K = pick(ks); q = `${t('ls.q.kanji')} <small class="muted">(${t('ls.chars',{n:[...W.w].length})})</small>`; answer = K;
      const own = new Set([...W.w]); opts = [K, ...shuffle(kanjiPool.filter(x=>!own.has(x))).slice(0,10)]; }
    else { q = t('ls.q.similar'); answer = W.kana; const conf = shuffle(confusables(W.kana)); opts = [W.kana, ...conf]; if (opts.length<3) opts.push(...shuffle(LT.words.filter(x=>x.kana!==W.kana && x.kana.length===W.kana.length)).map(x=>x.kana)); }
    opts = shuffle([...new Set(opts)].slice(0, cfg2.o));
    $('#ltBox').innerHTML = `<section class="card quiz q-in listen-card"><p class="eyebrow">${q}</p>
      <div class="sound-orb" id="orb"><button class="orb-btn" data-say="${esc(W.kana)}" title="${esc(t('audio.play'))}">▶</button><button class="orb-slow" data-say="${esc(W.kana)}" data-slow="1" title="${esc(t('audio.slow'))}">🐢</button></div>
      <div class="opts ${LT.mode==='kanji'?'kanji-opts':''}">${opts.map(o=>`<button class="opt"><span class="jp">${esc(o)}</span></button>`).join('')}</div><div id="ltFb"></div></section>`;
    setTimeout(()=>{ Audio.speak(W.kana); $('#orb')?.classList.add('play'); setTimeout(()=>$('#orb')?.classList.remove('play'), 1400); }, 350);
    $$('#ltBox .opt').forEach(b=>b.onclick=()=>{ if ($('#ltFb').innerHTML) return; const ok = b.textContent===answer;
      $$('#ltBox .opt').forEach(x=>{ if (x.textContent===answer) x.classList.add('right'); }); if (!ok) b.classList.add('wrong');
      LT.n++; Store.typeStat('l-'+LT.mode, ok); Store.logToday(ok?'correct':'wrong'); fxAnswer(ok, $('#ltBox .quiz'));
      let lvMsg = '';
      if (ok){ LT.ok++; Ls.streak++; LT.wrongRow = 0; Ls.best = Math.max(Ls.best, Ls.streak); if (Ls.streak%5===0 && Ls.lvl<5){ Ls.lvl++; lvMsg = `<p class="lvup">▲ ${t('ls.up',{n:Ls.lvl})}</p>`; } }
      else { Ls.streak = 0; LT.wrongRow++; if (LT.wrongRow>=3 && Ls.lvl>1){ Ls.lvl--; LT.wrongRow = 0; lvMsg = `<p class="lvdown">▼ ${t('ls.down',{n:Ls.lvl})}</p>`; } }
      [...W.w].filter(c=>INDEX[c]).forEach(c=>Store.answer(c, ok));
      Store.save();
      $('#ltFb').innerHTML = `<div class="fb ${ok?'ok':'no'}"><b>${ok?t('fb.ok'):t('fb.bad')}</b>
        <p>${t('ls.heard')}: <span class="jp big-in">${esc(W.w)}</span> — <span class="jp">${esc(W.kana)}</span> (${esc(W.ro)}) — ${wTh(W)} ${audioBtns(W.kana)}</p>${lvMsg}
        <button class="btn primary" id="ltNext">${t('common.next')} →</button></div>`;
      $('#ltNext').onclick = ()=>{ if (lvMsg) viewListen(LT.mode); else render(); }; $('#ltNext').focus(); });
  };
  main().innerHTML = head + `<div id="ltBox"></div>`;
  render();
}

/* ======================= GAME MODE ======================= */
const GAME_MODES = [
  {id:'time', jp:'時間', name:'Time Attack'}, {id:'meaning', jp:'意味', name:'Meaning Rush'}, {id:'reading', jp:'読み', name:'Reading Hunter'},
  {id:'build', jp:'組立', name:'Word Builder'}, {id:'missing', jp:'欠片', name:'Missing Piece'}, {id:'write', jp:'筆', name:'Memory Brush'}
];
const ACH = [
  {id:'first', jp:'始', test:g=>g.played>=1},
  {id:'combo10', jp:'連', test:(g,r)=>r&&r.maxCombo>=10},
  {id:'combo25', jp:'雷', test:(g,r)=>r&&r.maxCombo>=25},
  {id:'score1k', jp:'千', test:(g,r)=>r&&r.score>=1000},
  {id:'score3k', jp:'万', test:(g,r)=>r&&r.score>=3000},
  {id:'perfect', jp:'完', test:(g,r)=>r&&r.mode!=='time'&&r.n>=12&&r.wrong===0},
  {id:'speed', jp:'速', test:(g,r)=>r&&r.mode==='time'&&r.ok>=15},
  {id:'builder', jp:'組', test:(g,r)=>r&&r.mode==='build'&&r.ok>=5},
  {id:'brush', jp:'筆', test:(g,r)=>r&&r.mode==='write'&&r.ok>=3},
  {id:'hard', jp:'鬼', test:(g,r)=>r&&r.diff==='hard'&&r.ok>=5},
  {id:'ten', jp:'十', test:g=>g.played>=10},
  {id:'total', jp:'王', test:g=>(g.totalScore||0)>=20000}
];
const achName = a => t('ach.'+a.id+'.n'), achDesc = a => t('ach.'+a.id+'.d');
let GM = null;
function viewGame(){
  const g = Store.data.game, diff = g.diff || 'easy';
  main().innerHTML = `<h1 class="glitch" data-text="GAME MODE">GAME MODE <small class="jp">ゲーム</small></h1>
    <div class="diff">${Object.entries(DIFF).map(([id,d])=>`<button class="dbtn ${id===diff?'on':''}" data-d="${id}"><b>${d.name}</b><small>${t('game.diff.'+id)} · ${d.lv.map(catLabel).join('–')} · ${t('game.opts',{n:d.opts})} · ×${d.mult}</small></button>`).join('')}</div>
    <div class="modes">${GAME_MODES.map(m=>`<button class="mode" data-m="${m.id}"><span class="mode-jp jp">${m.jp}</span><b>${m.name}</b><small>${t('game.m.'+m.id)}</small><span class="mode-best">${t('game.best',{n:(g.best[m.id+'-'+diff]||0)})}</span></button>`).join('')}</div>
    <section class="card"><div class="card-h"><h2>${t('game.ach')}</h2><span class="muted small">${t('game.achInfo',{a:Object.keys(g.ach).length, b:ACH.length, p:g.played, c:g.bestCombo||0})}</span></div>
      <div class="ach">${ACH.map(a=>`<div class="a ${g.ach[a.id]?'got':''}" title="${esc(achDesc(a))}"><span class="jp">${a.jp}</span><b>${achName(a)}</b><small>${g.ach[a.id]?new Date(g.ach[a.id]).toLocaleDateString(dateLocale()):esc(achDesc(a))}</small></div>`).join('')}</div></section>`;
  $$('.dbtn').forEach(b=>b.onclick=()=>{ g.diff = b.dataset.d; Store.save(); viewGame(); });
  $$('.mode').forEach(b=>b.onclick=()=>startGame(b.dataset.m, g.diff||'easy'));
}
async function startGame(mode, diff){
  const D = DIFF[diff], pool = poolOf(D.lv);
  main().innerHTML = loading(t('game.loading'));
  const token = ROUTE_TOKEN;
  if (['build','missing','time'].includes(mode)) await withTimeout(preloadCards(pool.slice(0,18)), 9000);
  if (token!==ROUTE_TOKEN) return;
  let words = wordsForKanji(pool).filter(w=>[...w.w].filter(isKanji).length>=2 && [...w.w].every(c=>isKanji(c)) && w.w.length<=4);
  if (words.length < 4) words = Object.values(WORDS).filter(w=>[...w.w].length>=2 && [...w.w].every(c=>isKanji(c)));
  GM = {mode, diff, D, pool, words, score:0, combo:0, maxCombo:0, ok:0, wrong:0, n:0, lives:3, end:0, timer:0, done:false};
  if (mode==='time'){ GM.end = Date.now() + D.time*1000; GM.timer = setInterval(tickGame, 200); cleanup.push(()=>clearInterval(GM.timer)); }
  gameQ();
}
function tickGame(){
  if (!GM || GM.done) return; const left = Math.max(0, GM.end - Date.now());
  const el = $('#gTime'); if (el){ el.textContent = (left/1000).toFixed(1)+t('time.secShort'); $('#gTimeBar').style.width = (left/(GM.D.time*10))+'%'; el.classList.toggle('low', left<10000); }
  if (left<=0) gameOver();
}
function gameHud(){
  return `<div class="hud"><div><small>SCORE</small><b id="gScore">${GM.score}</b></div><div><small>COMBO</small><b class="combo ${GM.combo>=5?'hot':''}">×${GM.combo}</b></div>
    ${GM.mode==='time'?`<div class="hud-time"><small>TIME</small><b id="gTime">${GM.D.time}${t('time.secShort')}</b><span class="tbar"><i id="gTimeBar"></i></span></div>`:`<div><small>LIVES</small><b class="lives">${'♥'.repeat(GM.lives)}<span>${'♥'.repeat(3-GM.lives)}</span></b></div><div><small>ROUND</small><b>${GM.n+1}/12</b></div>`}
    <button class="btn sm ghost" id="gQuit">${t('game.quit')}</button></div>`;
}
function gameKQ(k2){ const I = INDEX[k2]; return `<p class="q-mean">${mKh(k2)}</p><p class="muted jp">${[...I.on,...I.kun.map(kunFmt)].slice(0,4).join('、')} · ${t('k.strokesN',{n:I.strokes})}</p>`; }
function makeGameQ(type){
  const P = GM.pool, K = pick(P), I = INDEX[K];
  if (type==='meaning'){ const l = kanjiOptLang(K); return {type, prompt:`<div class="q-big jp">${K}</div>`, opts:[meaningIn(K,l).text, ...shuffle(P.filter(x=>x!==K)).slice(0,12).map(x=>(meaningIn(x,l)||{}).text)], answer:meaningIn(K,l).text, k:K, info:`${K} — ${mK(K)}`}; }
  if (type==='reading'){ const own = new Set([...I.on, ...I.kun].map(kunFmt)); if (!own.size) return makeGameQ('meaning'); const r = pick([...own]);
    return {type, prompt:`<div class="q-big jp">${K}</div><p class="muted">${mKh(K)}</p>`, opts:[r, ...shuffle(P).slice(0,30).flatMap(x=>[...INDEX[x].on,...INDEX[x].kun].map(kunFmt)).filter(x=>!own.has(x))], answer:r, k:K, info:`${K}: ${[...own].join('、')}`}; }
  if (type==='missing'){ const W = pick(GM.words); const ks = [...W.w]; const i = Math.floor(Math.random()*ks.length); const miss = ks[i];
    return {type, prompt:`<div class="q-word jp">${ks.map((c,j)=>j===i?'<span class="miss">？</span>':esc(c)).join('')}</div><p><span class="jp">${esc(W.kana)}</span> · ${wTh(W)}</p>`,
      opts:[miss, ...shuffle(P.filter(x=>!ks.includes(x))).slice(0,10)], answer:miss, k:miss, info:`${W.w} — ${W.kana} — ${wT(W)}`, say:W.kana}; }
  if (type==='build'){ const W = pick(GM.words); const ks = [...W.w];
    return {type, prompt:`<p class="q-mean">${wTh(W)}</p><p class="jp big-in">${esc(W.kana)}</p>`, build:ks, tiles:shuffle([...ks, ...shuffle(P.filter(x=>!ks.includes(x))).slice(0, GM.D.opts-1)]), answer:W.w, k:ks[0], info:`${W.w} — ${W.kana} (${W.ro})`, say:W.kana}; }
  if (type==='write'){ return {type, write:K, prompt:gameKQ(K), answer:K, k:K, info:`${K} — ${mK(K)}`}; }
}
async function gameQ(){
  if (!GM || GM.done) return;
  if (GM.mode!=='time' && (GM.n>=12 || GM.lives<=0)) return gameOver();
  const type = GM.mode==='time' ? pick(['meaning','reading','missing','build','meaning','reading']) : GM.mode;
  const q = makeGameQ(type); GM.q = q;
  if (q.write){ main().innerHTML = gameHud() + loading(t('game.loadingStrokes'));
    for (let tries=0; tries<4 && !q.paths; tries++){ if (tries){ const k2 = pick(GM.pool); q.write = q.answer = q.k = k2; q.info = `${k2} — ${mK(k2)}`; q.prompt = gameKQ(k2); }
      const c = await getCard(q.write); if (!GM || GM.q!==q) return; if (c.paths) q.paths = c.paths; }
    if (!q.paths){ toast(t('game.noKvg')); gameOver(true); return; } }
  main().innerHTML = gameHud() + `<section class="card quiz game-card q-in"><p class="eyebrow">${t('game.q.'+q.type)}</p>${q.prompt}<div id="gBody"></div><div id="gFb"></div></section>`;
  $('#gQuit').onclick = ()=>gameOver(true);
  const body = $('#gBody');
  if (q.opts){
    const opts = shuffle([...new Set(q.opts)].filter(Boolean).slice(0, GM.D.opts));
    body.innerHTML = `<div class="opts ${q.type==='missing'?'kanji-opts':''}">${opts.map(o=>`<button class="opt"><span class="jp">${esc(o)}</span></button>`).join('')}</div>`;
    $$('.opt', body).forEach(b=>b.onclick=()=>{ if (q.done) return; const ok = b.textContent===q.answer; $$('.opt', body).forEach(x=>{ if (x.textContent===q.answer) x.classList.add('right'); }); if (!ok) b.classList.add('wrong'); gameAnswer(ok, b); });
  } else if (q.build){
    let built = [];
    body.innerHTML = `<div class="build-slots">${q.build.map(()=>'<span class="slot"></span>').join('')}</div><div class="build-tiles">${q.tiles.map((x,i)=>`<button class="btile jp" data-i="${i}">${x}</button>`).join('')}</div><div class="row gap center"><button class="btn sm ghost" id="bUndo">↶ ${t('game.remove')}</button></div>`;
    const draw = ()=>{ $$('.slot', body).forEach((s,i)=>{ s.textContent = built[i] ? q.tiles[built[i].i] : ''; s.classList.toggle('fill', !!built[i]); }); $$('.btile', body).forEach(b=>b.disabled = built.some(x=>x.i===+b.dataset.i)); };
    $$('.btile', body).forEach(b=>b.onclick=()=>{ if (q.done) return; built.push({i:+b.dataset.i}); SND.click(); draw();
      if (built.length===q.build.length){ const word = built.map(x=>q.tiles[x.i]).join(''); gameAnswer(word===q.answer, $('.build-slots')); } });
    $('#bUndo').onclick = ()=>{ if (q.done) return; built.pop(); draw(); };
  } else if (q.write){
    body.innerHTML = `<div id="pad" class="game-pad"></div><div class="row gap center"><button class="btn sm" id="pUndo">↶</button><button class="btn sm" id="pClear">${t('pad.clear')}</button><button class="btn sm primary" id="pCheck">${t('pad.check')}</button><button class="btn sm ghost" id="pGive">${t('pad.giveUp')}</button></div><div id="padRes"></div>`;
    const pad = new WritingPad($('#pad'), q.paths); cleanup.push(()=>pad._ro && pad._ro.disconnect());
    $('#pUndo').onclick=()=>pad.undo(); $('#pClear').onclick=()=>pad.clear();
    $('#pCheck').onclick=()=>{ if (q.done) return; if (!pad.strokes.length) return toast(t('pad.writeFirst')); const res = pad.check(); pad.setMode('compare'); $('#padRes').innerHTML = checkReport(res); gameAnswer(res.score>=70 && res.drawn===res.expected, $('#pad .pad')); };
    $('#pGive').onclick=()=>{ if (q.done) return; pad.setMode('ghost'); gameAnswer(false, $('#pad .pad')); };
  }
  if (q.say && q.type==='build') setTimeout(()=>Audio.speak(q.say), 300);
}
function gameAnswer(ok, el){
  const q = GM.q; q.done = true; GM.n++;
  let pts = 0;
  if (ok){ GM.ok++; GM.combo++; GM.maxCombo = Math.max(GM.maxCombo, GM.combo);
    pts = Math.round((100 + GM.combo*10) * GM.D.mult); GM.score += pts;
    if (GM.mode==='time') GM.end += 1500;
    const r = el.getBoundingClientRect(); fxBurst(r.left+r.width/2, r.top+r.height/2, '0,229,255', 16+Math.min(GM.combo,20));
    floatPts('+'+pts, r);
  } else { GM.wrong++; GM.combo = 0; if (GM.mode!=='time') GM.lives--; document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
  Store.typeStat('g-'+q.type, ok); Store.answer(q.k, ok);
  fxAnswer(ok, $('.game-card'));
  $('#gScore') && ($('#gScore').textContent = GM.score);
  $('#gFb').innerHTML = `<div class="fb ${ok?'ok':'no'}"><b>${ok?t('fb.ok')+' +'+pts:t('fb.bad')}</b><p class="jp">${esc(q.info)}</p>${q.say?audioBtns(q.say):''}<button class="btn primary" id="gNext">${t('common.next')} →</button></div>`;
  $('#gNext').onclick = gameQ; $('#gNext').focus();
  if (GM.mode==='time') setTimeout(()=>{ if (GM && GM.q===q && !GM.done) gameQ(); }, ok?650:1400);
}
function floatPts(txt, r){ if (!FX.motion()) return; const d = document.createElement('div'); d.className='float-pts'; d.textContent=txt; d.style.left=(r.left+r.width/2)+'px'; d.style.top=(r.top)+'px'; document.body.appendChild(d); setTimeout(()=>d.remove(), 1000); }
function gameOver(quit){
  if (!GM || GM.done) return; GM.done = true; clearInterval(GM.timer);
  const g = Store.data.game, key = GM.mode+'-'+GM.diff, prevBest = g.best[key]||0;
  const res = {mode:GM.mode, diff:GM.diff, score:GM.score, ok:GM.ok, wrong:GM.wrong, n:GM.n, maxCombo:GM.maxCombo};
  if (!quit || GM.n>0){
    g.played++; g.totalScore = (g.totalScore||0) + GM.score; g.bestCombo = Math.max(g.bestCombo||0, GM.maxCombo);
    if (GM.score > prevBest) g.best[key] = GM.score;
    const td = todayKey(); if (!g.today || g.today.d!==td) g.today = {d:td, s:0}; g.today.s += GM.score;
  }
  const newAch = ACH.filter(a=>!g.ach[a.id] && a.test(g, res)); newAch.forEach(a=>g.ach[a.id] = Date.now());
  Store.save();
  const acc = GM.n ? Math.round(GM.ok*100/GM.n) : 0, win = GM.mode==='time' ? GM.ok>=8 : (GM.lives>0 && GM.n>=12);
  main().innerHTML = `<section class="card center game-over ${win?'win':'lose'} holo-in">
    <h1 class="glitch go-title" data-text="${win?'VICTORY':'GAME OVER'}">${win?'VICTORY':'GAME OVER'}</h1>
    <div class="go-score">${GM.score}<small>${t('game.points')}</small></div>
    ${GM.score>prevBest && GM.score>0?`<p class="lvup">★ ${t('game.record')}</p>`:`<p class="muted">${t('game.modeBest',{n:Math.max(prevBest, GM.score)})}</p>`}
    <div class="go-stats"><div><b>${GM.ok}</b><small>${t('game.correct')}</small></div><div><b>${GM.wrong}</b><small>${t('game.errors')}</small></div><div><b>${acc}%</b><small>${t('game.accuracy')}</small></div><div><b>×${GM.maxCombo}</b><small>${t('game.maxCombo')}</small></div></div>
    ${newAch.length?`<div class="ach new">${newAch.map(a=>`<div class="a got"><span class="jp">${a.jp}</span><b>${achName(a)}</b><small>${esc(achDesc(a))}</small></div>`).join('')}</div>`:''}
    <div class="row gap center"><button class="btn primary" id="gAgain">${t('common.again')}</button><a class="btn" href="#/game">${t('game.modes')}</a><a class="btn ghost" href="#/flashcards/hard">${t('game.reviewErrors')}</a></div></section>`;
  if (win || newAch.length){ SND.win(); const r = $('.go-score').getBoundingClientRect(); fxBurst(r.left+r.width/2, r.top+r.height/2, '0,229,255', 40); setTimeout(()=>fxBurst(r.left+r.width/2-120, r.top, '157,78,221', 30), 250); setTimeout(()=>fxBurst(r.left+r.width/2+120, r.top, '255,46,147', 30), 450); }
  else SND.bad();
  newAch.forEach((a,i)=>setTimeout(()=>toast(t('game.achToast',{n:achName(a)})), 600+i*900));
  $('#gAgain').onclick = ()=>startGame(GM.mode, GM.diff);
}

/* ======================= WRITING LABORATORY ======================= */
function viewWriting(k, mode){
  k = INDEX[k] ? k : (Store.data.last || LEVEL_KANJI.N5[0] || '日');
  mode = mode==='free' ? 'free' : 'step';
  const recent = Object.entries(Store.data.kanji).filter(([x,r])=>r.seen && INDEX[x]).sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,14).map(x=>x[0]);
  withCard(k, c=>{
    main().innerHTML = `<h1 class="glitch" data-text="Writing Laboratory">Writing Laboratory <small class="jp">書道ラボ</small></h1>
      <div class="row gap"><input class="input" id="wk" placeholder="${esc(t('wl.anyPh'))}" maxlength="1" style="width:190px"><button class="btn" id="wGo">${t('common.open')}</button><button class="btn ghost" id="wRnd">${t('wl.random',{lv:catLabel(c.level)})}</button>
        <span class="seg mode-seg"><a class="${mode==='step'?'on':''}" href="#/writing/${k}/step">${t('wl.step')}</a><a class="${mode==='free'?'on':''}" href="#/writing/${k}/free">${t('wl.free')}</a></span></div>
      <div class="chips">${[...new Set([k,...recent])].map(x=>`<a class="chip jp ${x===k?'on':''}" href="#/writing/${x}/${mode}">${x}</a>`).join('')}</div>
      ${c.paths?`<section class="lab">
        <div class="card lab-side"><h2><span class="jp">${k}</span> — ${mKh(k)}</h2><p class="muted small">${t('k.strokesN',{n:c.paths.length})} · ${catLabel(c.level)} · <span class="jp">${[...c.on.map(x=>x.h),...c.kun.map(x=>x.h)].slice(0,4).join('、')}</span></p>
          <div id="anim" class="anim-box"></div>
          <div class="row gap center"><button class="btn primary" id="aPlay">「Stroke Order」</button><button class="btn" id="aStep">${t('wl.stepBtn')}</button><button class="btn ghost" id="aReset">${t('anim.reset')}</button></div>
          <label class="speed small">${t('anim.speed')} <input type="range" id="aSpeed" min="0.4" max="2.5" step="0.1" value="${FX.s.speed}"></label>
          <p class="small muted">${t('wl.legend')}</p></div>
        <div class="card lab-main"><div class="card-h"><h2>${mode==='step'?t('wl.stepTitle'):t('wl.freeTitle')}</h2><span class="muted small" id="labInfo"></span></div>
          <div id="pad" class="lab-pad"></div>
          <div class="row gap center" id="labCtl"></div><div id="padRes"></div></div>
      </section>`:`<p class="empty">${t('k.noKvg')}</p>`}`;
    const open = ()=>{ const v=$('#wk').value.trim(); if (INDEX[v]) go('#/writing/'+encodeURIComponent(v)+'/'+mode); else toast(t('common.noKanji')); };
    $('#wGo').onclick = open; $('#wk').addEventListener('keydown', e=>{ if (e.key==='Enter') open(); });
    $('#wRnd').onclick = ()=>go('#/writing/'+pick(LEVEL_KANJI[c.level]||LEVEL_KANJI.N5)+'/'+mode);
    if (!c.paths) return;
    setupAnim(c.paths);
    if (mode==='free') return labFree(c);
    labStep(c);
  });
}
function labFree(c){
  $('#labCtl').innerHTML = `<button class="btn sm" id="pUndo">↶ ${t('pad.undo')}</button><button class="btn sm" id="pClear">${t('pad.clear')}</button><button class="btn sm" id="pModel">${t('pad.model')}</button><button class="btn sm" id="pCmp">${t('pad.compare')}</button><button class="btn sm primary" id="pCheck">${t('pad.check')}</button>`;
  $('#labInfo').textContent = t('wl.freeInfo');
  setupPad(c.paths, res=>{ Store.logToday('studied'); Store.typeStat('write-free', res.score>=75); Store.save(); });
}
function labStep(c){
  let i = 0, first = 0, tries = 0;
  const pad = new WritingPad($('#pad'), c.paths, {onStroke:(idx, pts)=>{
    if (i >= c.paths.length){ pad.popStroke(); return; }
    const st = pad.evalStroke(i, pts);
    if (st==='ok'){ if (!tries) first++; tries = 0; const cols = pad.colors || []; cols[i] = '#39ff9f'; pad.setColors(cols); i++; SND.ok(); next(); }
    else { tries++; pad.popStroke(); SND.bad(); fxGlitch($('#pad .pad'));
      $('#padRes').innerHTML = `<div class="check bad"><p>${t('check.stroke',{n:i+1})}: ${stateName(st)||t('wl.tryAgain')}. ${st==='reversed'?t('wl.hintRev'):st==='order'?t('wl.hintOrder'):t('wl.hintTrace')}</p></div>`; }
  }});
  cleanup.push(()=>pad._ro && pad._ro.disconnect());
  const next = ()=>{
    if (i < c.paths.length){ pad.hint(i); $('#labInfo').textContent = t('wl.strokeOf',{a:i+1, b:c.paths.length}); $('#padRes').innerHTML = ''; return; }
    pad.hint(-1); const acc = Math.round(first*100/c.paths.length);
    Store.logToday('studied'); Store.typeStat('write-step', acc>=75); Store.answer(c.k, acc>=75); Store.save();
    $('#labInfo').textContent = t('wl.done');
    $('#padRes').innerHTML = `<div class="check ${acc>=75?'good':acc>=40?'mid':'bad'}"><div class="check-score">${acc}%</div><p>${t('wl.result',{a:first, b:c.paths.length})}</p></div>`;
    fxAnswer(acc>=75, $('#pad .pad'));
  };
  $('#labCtl').innerHTML = `<button class="btn sm" id="sRestart">↺ ${t('wl.restart')}</button><button class="btn sm" id="sHint">${t('wl.showAll')}</button><a class="btn sm ghost" href="#/writing/${c.k}/free">${t('wl.toFree')} →</a>`;
  $('#sRestart').onclick = ()=>{ i = 0; first = 0; tries = 0; pad.clear(); next(); };
  $('#sHint').onclick = ()=>{ pad.setMode(pad.mode==='ghost'?'hidden':'ghost'); };
  next();
}
