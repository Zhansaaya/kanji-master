/* =========================================================
   Лаборатория радикалов, персональная статистика,
   список материалов без перевода (для проверки)
   ========================================================= */

/* ======================= RADICAL LAB ======================= */
let RL = {sel:[], strokes:0, q:'', kStroke:[1,30], cat:'all'};
async function viewRadicals(key){
  main().innerHTML = `<h1 class="glitch" data-text="Radical Lab">Radical Lab <small class="jp">部首ラボ</small></h1>${loading(t('rl.loading'))}`;
  const token = ROUTE_TOKEN; const R = await loadRadicals(); if (token!==ROUTE_TOKEN) return;
  if (!R){ main().innerHTML = `<h1>Radical Lab</h1><p class="empty">${t('rl.offline')}</p>
    <h2>${t('rl.builtin')}</h2><div class="tiles">${RADICALS.map(x=>`<div class="tile"><span class="tile-k jp">${x.r}</span><span class="tile-m">${esc((RADICALS_I18N[L()]||{})[x.r] || x.ru)}</span></div>`).join('')}</div>`; return; }
  if (key){ const k = radKeyOf(key); if (R.find(x=>x.key===k)) RL.sel = [k]; }
  renderRadLab();
}
function renderRadLab(){
  const R = RADK, groups = {};
  const q = RL.q.trim().toLowerCase();
  R.filter(r=>(!RL.strokes || r.strokes===RL.strokes) && (!q || r.form===RL.q.trim() || r.key===RL.q.trim() || [radMIn(r,'kk'), r.ru, r.en].some(x=>(x||'').toLowerCase().includes(q)) || (r.name||'').includes(toHira(q)) || (r.ro||'').includes(q)))
    .forEach(r=>(groups[r.strokes] || (groups[r.strokes]=[])).push(r));
  const strokesList = [...new Set(R.map(r=>r.strokes))].sort((a,b)=>a-b);
  let result = [];
  if (RL.sel.length){ const sets = RL.sel.map(k=>new Set(R.find(x=>x.key===k).kanji)); result = [...sets[0]].filter(k=>sets.every(s=>s.has(k))); }
  const total = result.length;
  const inDb = result.filter(k=>INDEX[k] && INDEX[k].strokes>=RL.kStroke[0] && INDEX[k].strokes<=RL.kStroke[1] && (RL.cat==='all' || INDEX[k].lv===RL.cat)).sort((a,b)=>INDEX[a].freq-INDEX[b].freq);
  const one = RL.sel.length===1 ? R.find(x=>x.key===RL.sel[0]) : null;
  const oneOther = one ? [...I18N.FALLBACK[L()]].map(l=>({l, v:radMIn(one,l)})).filter(x=>x.v) : [];
  main().innerHTML = `<h1 class="glitch" data-text="Radical Lab">Radical Lab <small class="jp">部首ラボ</small></h1>
    <p class="muted small">${t('rl.intro',{n:R.length})}</p>
    <section class="radlab">
      <div class="card rl-cat">
        <div class="row gap"><input class="input" id="rlq" placeholder="${esc(t('rl.searchPh'))}" value="${esc(RL.q)}" style="flex:1">${RL.sel.length?`<button class="btn sm" id="rlClear">${t('rl.clear')}</button>`:''}</div>
        <div class="chips sm"><button class="chip ${!RL.strokes?'on':''}" data-s="0">${t('rl.all')}</button>${strokesList.map(s=>`<button class="chip ${RL.strokes===s?'on':''}" data-s="${s}">${s}</button>`).join('')}<span class="muted small">${t('rl.strokesInRad')}</span></div>
        <div class="rl-grid">${Object.keys(groups).sort((a,b)=>a-b).map(s=>`<div class="rl-sn">${s}</div>${groups[s].map(r=>`<button class="rad ${RL.sel.includes(r.key)?'on':''}" data-k="${esc(r.key)}" title="${esc(radM(r)+(r.name?' · '+r.name:''))}"><span class="jp">${esc(r.form)}</span></button>`).join('')}`).join('') || `<p class="muted">${t('common.nothing')}</p>`}</div>
      </div>
      <div class="rl-side">
        ${one?`<div class="card rl-info holo-in"><div class="rl-head"><div class="rl-big jp">${esc(one.form)}</div><div><h2>${esc(radM(one))}${radMIn(one,L())?'':trMark(oneOther[0]&&oneOther[0].l)}</h2>
          <p>${one.name?`<span class="jp">${esc(one.name)}</span> · ${esc(one.ro)} · `:''}${t('k.strokesN',{n:one.strokes})}${one.kx?` · ${t('rl.kangxi',{n:one.kx})}`:''}</p>
          ${one.form!==one.key?`<p class="small muted">${t('rl.keyForm',{k:`<span class="jp">${esc(one.key)}</span>`})}</p>`:''}
          ${oneOther.length?`<p class="small muted">${oneOther.map(x=>`${LANG_TAG[x.l]}: ${esc(x.v)}`).join(' · ')}</p>`:''}</div></div>
          <div id="rlAnim" class="anim-box small-anim"></div><div class="row gap center" id="rlAnimCtl"></div></div>`:''}
        <div class="card rl-res"><div class="card-h"><h2>${RL.sel.length?t('rl.withRad',{r:RL.sel.map(k=>`<span class="jp">${esc(radForm(k))}</span>`).join(' + ')}):t('rl.choose')}</h2>${RL.sel.length?`<span class="muted small">${t('rl.counts',{a:inDb.length, b:total})}</span>`:''}</div>
          ${RL.sel.length?`<div class="row gap rl-filt"><label class="small">${t('rl.kStrokes')}: <input type="number" class="input num" id="kmin" min="1" max="30" value="${RL.kStroke[0]}"> – <input type="number" class="input num" id="kmax" min="1" max="30" value="${RL.kStroke[1]}"></label>
            <select class="input" id="kcat"><option value="all">${t('rl.allSections')}</option>${CAT_IDS.map(c=>`<option value="${c}" ${RL.cat===c?'selected':''}>${catLabel(c)}</option>`).join('')}</select></div>
            ${inDb.length?`<div class="tiles">${inDb.slice(0,240).map(tile).join('')}</div>${inDb.length>240?`<p class="muted small">${t('rl.first240')}</p>`:''}`:`<p class="muted">${t('rl.noneInDb')}</p>`}
            ${total>inDb.length && RL.cat==='all' && RL.kStroke[0]===1 && RL.kStroke[1]===30?`<p class="small muted">${t('rl.rare',{n:total-inDb.length})}</p>`:''}`
          :`<p class="muted">${t('rl.hint',{a:'<span class="jp">氵</span>', b:'<span class="jp">木</span>'})}</p>
            <h3>${t('rl.popular')}</h3><div class="row gap">${['氵','亻','口','木','扌','艹','日','言','糸','女','心','金'].map(f=>{ const r = R.find(x=>x.form===f||x.key===f); return r?`<button class="rad big" data-k="${esc(r.key)}"><span class="jp">${esc(r.form)}</span><small>${esc(radM(r))}</small></button>`:''; }).join('')}</div>`}
        </div>
      </div>
    </section>`;
  $$('.rad').forEach(b=>b.onclick=()=>{ const k = b.dataset.k; RL.sel = RL.sel.includes(k) ? RL.sel.filter(x=>x!==k) : [...RL.sel, k]; SND.click(); renderRadLab(); });
  $$('[data-s]').forEach(b=>b.onclick=()=>{ RL.strokes = +b.dataset.s; renderRadLab(); });
  const q2 = $('#rlq'); q2.oninput = ()=>{ RL.q = q2.value; const pos = q2.selectionStart; renderRadLab(); const n = $('#rlq'); n.focus(); n.setSelectionRange(pos,pos); };
  $('#rlClear') && ($('#rlClear').onclick = ()=>{ RL.sel = []; renderRadLab(); });
  const upd = ()=>{ RL.kStroke = [Math.max(1,+$('#kmin').value||1), Math.min(30,+$('#kmax').value||30)]; RL.cat = $('#kcat').value; renderRadLab(); };
  $('#kmin') && ['kmin','kmax','kcat'].forEach(id=>$('#'+id).onchange = upd);
  if (one){ const token = ROUTE_TOKEN;
    fetchStrokes(one.form).then(sv=>{ if (token!==ROUTE_TOKEN || !$('#rlAnim')) return;
      if (!sv){ $('#rlAnim').innerHTML = `<p class="muted small center">${t('rl.noKvg')}</p>`; return; }
      const a = new StrokeAnim($('#rlAnim'), sv.paths); a.speed = FX.s.speed; a.showAll(); cleanup.push(()=>a.reset());
      $('#rlAnimCtl').innerHTML = `<button class="btn sm primary" id="rlPlay">「Stroke Order」</button><span class="muted small">${t('k.strokesN',{n:sv.paths.length})} · KanjiVG</span>`;
      $('#rlPlay').onclick = ()=>a.play(); }); }
}

/* ======================= МАТЕРИАЛЫ БЕЗ ПЕРЕВОДА ======================= */
/* Не придумываем переводы: всё, чего нет на языке, собирается в список для проверки */
function missingMaterials(){
  const rows = [];
  allKanji().forEach(k=>{ ['kk','en','ru'].forEach(l=>{ if (!meaningIn(k,l)) rows.push({type:'kanji', item:k, lang:l, level:catLabel(INDEX[k].lv)}); }); });
  Object.values(POOL).forEach(W=>{ ['kk','en','ru'].forEach(l=>{ if (!wordIn(W,l)) rows.push({type:'word', item:W.w, lang:l, level:W.auto?'JMdict':'—'}); }); });
  const sents = SENTENCES.concat([...CARDS.values()].flatMap(c=>c.sentences.filter(s=>s.auto)));
  const seen = new Set(); sents.forEach(s=>{ if (seen.has(s.jp)) return; seen.add(s.jp); ['kk','en','ru'].forEach(l=>{ if (!sentIn(s,l)) rows.push({type:'sentence', item:s.jp, lang:l, level:s.src||'—'}); }); });
  (RADK||[]).forEach(r=>{ ['kk','en','ru'].forEach(l=>{ if (!radMIn(r,l)) rows.push({type:'radical', item:r.form, lang:l, level:'RADKFILE'}); }); });
  return rows;
}
function missingSummary(rows){
  const s = {}; rows.forEach(r=>{ const k = r.type+'.'+r.lang; s[k] = (s[k]||0)+1; }); return s;
}
function exportMissing(){
  const rows = missingMaterials(), q = v => '"'+String(v).replace(/"/g,'""')+'"';
  const csv = '﻿' + ['type,item,missing_lang,source'].concat(rows.map(r=>[r.type,r.item,r.lang,r.level].map(q).join(','))).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); a.download = `kanji-missing-translations-${todayKey()}.csv`; a.click();
  toast(t('miss.exported',{n:rows.length}));
}

/* ======================= STATISTICS ======================= */
const typeName = k => { const v = t('type.'+k); return v==='type.'+k ? k : v; };
function donut(parts){
  const total = parts.reduce((a,p)=>a+p.v,0) || 1, r = 54, c = 2*Math.PI*r; let off = 0;
  return `<svg viewBox="0 0 140 140" class="donut">${parts.map(p=>{ const len = p.v/total*c; const s = `<circle cx="70" cy="70" r="${r}" stroke="${p.c}" stroke-dasharray="${len} ${c-len}" stroke-dashoffset="${-off}"/>`; off += len; return s; }).join('')}<text x="70" y="68" class="dn-t">${parts.reduce((a,p)=>a+p.v,0)}</text><text x="70" y="86" class="dn-s">${t('st.kanjiWord')}</text></svg>`;
}
function viewStats(){
  const tt = totals(), all = allKanji();
  const rec = Object.entries(Store.data.kanji).filter(([k])=>INDEX[k]);
  const seen = rec.filter(([,r])=>r.seen).length, st = {new:0,learning:0,review:0,learned:0};
  rec.forEach(([k])=>st[SRS.status(k)]++); st.new = all.length - rec.length + st.new;
  const words = Object.values(Store.data.words).filter(w=>w.learned).length;
  const totalMs = Object.values(Store.data.time).reduce((a,b)=>a+b,0), todayMs = Store.data.time[todayKey()]||0;
  const fmtT = ms => { const m = Math.round(ms/60000); return m>=60 ? t('time.hm',{h:Math.floor(m/60), m:m%60}) : `${m} ${t('time.minShort')}`; };
  const types = Object.entries(Store.data.types).map(([k,v])=>({k, name:typeName(k), n:v.c+v.w, acc:Math.round(v.c*100/Math.max(1,v.c+v.w))})).filter(x=>x.n>0).sort((a,b)=>b.acc-a.acc || b.n-a.n);
  const hard = weakKanji(10), g = Store.data.game;
  const ms = missingSummary(missingMaterials()), au = I18N.audit();
  const missRow = (type) => `<tr><td>${t('miss.t.'+type)}</td>${['kk','en','ru'].map(l=>{ const n = ms[type+'.'+l]||0; return `<td class="${n?'miss-n':'ok-n'}">${n||'✓'}</td>`; }).join('')}</tr>`;
  main().innerHTML = `<h1 class="glitch" data-text="Statistics">Statistics <small class="jp">統計</small></h1>
    <section class="widgets">
      <div class="w w-num c-cy"><span class="w-ic jp">学</span><b>${st.learned}</b><span>${t('st.learned')}</span></div>
      <div class="w w-num c-vi"><span class="w-ic jp">見</span><b>${seen}</b><span>${t('st.seenOf',{n:all.length})}</span></div>
      <div class="w w-num c-gr"><span class="w-ic jp">正</span><b>${tt.correct}</b><span>${t('st.correct')}</span></div>
      <div class="w w-num c-mg"><span class="w-ic jp">誤</span><b>${tt.wrong}</b><span>${t('st.wrong')}</span></div>
      <div class="w w-num c-yl"><span class="w-ic jp">的</span><b>${tt.accuracy===null?'—':tt.accuracy+'%'}</b><span>${t('st.accuracy')}</span></div>
      <div class="w w-num c-cy"><span class="w-ic jp">時</span><b>${fmtT(totalMs)}</b><span>${t('st.time',{t:fmtT(todayMs)})}</span></div>
      <div class="w w-num c-vi"><span class="w-ic jp">炎</span><b>${streak()}</b><span>${t('st.streak')}</span></div>
      <div class="w w-num c-gr"><span class="w-ic jp">語</span><b>${words}</b><span>${t('st.words')}</span></div>
    </section>
    <section class="dash-grid">
      <div class="card span2"><div class="card-h"><h2>${t('st.activity30')}</h2><span class="muted small">${t('st.activityNote')}</span></div>${activityChart(30)}</div>
      <div class="card center"><h2>${t('st.statuses')}</h2>${donut([{v:st.learned,c:'#39ff9f'},{v:st.learning,c:'#ffd23d'},{v:st.review,c:'#FF2E93'},{v:st.new,c:'#2a3045'}])}
        <div class="legend"><span><i style="background:#39ff9f"></i>${statusName('learned')} ${st.learned}</span><span><i style="background:#ffd23d"></i>${statusName('learning')} ${st.learning}</span><span><i style="background:#FF2E93"></i>${statusName('review')} ${st.review}</span><span><i style="background:#2a3045"></i>${statusName('new')} ${st.new}</span></div></div>
    </section>
    <section class="card"><h2>${t('st.byLevel')}</h2><div class="lv-bars">${CAT_IDS.map(lv=>{ const s = lvStats(lv); if (!s.total) return '';
      const w1 = s.learned/s.total*100, w2 = s.learning/s.total*100, w3 = s.review/s.total*100;
      return `<a class="lvb" href="#/levels/${lv}"><b>${catLabel(lv)}</b><span class="lvb-bar"><i class="g" style="width:${w1}%"></i><i class="y" style="width:${w2}%"></i><i class="m" style="width:${w3}%"></i></span><small>${s.learned}/${s.total} · ${s.pct}%</small></a>`; }).join('')}</div></section>
    <section class="dash-grid">
      <div class="card span2"><h2>${t('st.bestEx')}</h2>${types.length?`<div class="ex-bars">${types.map(x=>`<div class="exb"><span>${esc(x.name)}</span><span class="exb-bar"><i style="width:${x.acc}%"></i></span><b>${x.acc}%</b><small>${t('st.answersN',{n:x.n})}</small></div>`).join('')}</div>`:`<p class="muted">${t('st.bestExEmpty')}</p>`}</div>
      <div class="card"><h2>${t('st.hardest')}</h2>${hard.length?`<table class="tbl">${hard.map(k=>{ const r=Store.data.kanji[k]; return `<tr class="click" onclick="go('#/kanji/${k}')"><td class="jp big">${k}</td><td>${mKh(k)}</td><td><small>✓${r.correct} ✗${r.wrong} ↺${r.lapses}</small></td></tr>`; }).join('')}</table>`:`<p class="muted">${t('st.noData')}</p>`}</div>
    </section>
    <section class="dash-grid">
      <div class="card"><h2>${t('st.games')}</h2><p>${t('st.gamesLine',{p:`<b>${g.played}</b>`, s:`<b>${g.totalScore||0}</b>`, c:`<b>×${g.bestCombo||0}</b>`})}</p>
        <p>${t('st.achLine',{a:`<b>${Object.keys(g.ach).length} / ${ACH.length}</b>`})}</p>${Object.keys(g.best).length?`<table class="tbl">${Object.entries(g.best).map(([k,v])=>{ const [m,d] = k.split('-'); return `<tr><td>${(GAME_MODES.find(x=>x.id===m)||{name:m}).name}</td><td>${DIFF[d]?DIFF[d].name:d}</td><td><b>${v}</b></td></tr>`; }).join('')}</table>`:''}<a class="btn sm" href="#/game">${t('st.toGames')} →</a></div>
      <div class="card"><h2>${t('nav.listen')}</h2><p>${t('st.listenLvl',{n:`<b>${Store.data.listen.lvl}</b>`})}</p><p>${t('st.listenBest',{n:`<b>${Store.data.listen.best}</b>`})}</p><a class="btn sm" href="#/listen">${t('st.toListen')} →</a></div>
      <div class="card"><h2>${t('st.reviews')}</h2><p>${t('st.reviewsTotal',{n:`<b>${tt.reviews}</b>`})}</p><p>${t('st.reviewsToday',{n:`<b>${SRS.due().length}</b>`})}</p><a class="btn sm" href="#/review">${t('st.toReview')} →</a></div>
    </section>
    <section class="card"><h2>${t('st.calendar')}</h2>${calendar(26)}</section>
    <section class="card" id="missCard"><div class="card-h"><h2>${t('miss.title')}</h2><button class="btn sm" id="missExp">⬇ ${t('miss.export')}</button></div>
      <p class="small muted">${t('miss.note')}</p>
      <table class="tbl miss-tbl"><tr><th></th>${I18N.LANGS.map(x=>`<th>${LANG_TAG[x.id]}</th>`).join('')}</tr>${['kanji','word','sentence','radical'].map(missRow).join('')}</table>
      <p class="small muted">${t('miss.ui',{n:au.total, kk:au.kk.length, en:au.en.length, ru:au.ru.length})}${I18N.missing.size?' '+t('miss.uiRuntime',{n:I18N.missing.size}):''}</p></section>
    <section class="card"><h2>${t('st.settings')}</h2>
      <p><b>${t('st.voice')}:</b> ${Audio.available()?`${t('st.voiceFound',{v:esc(Audio.voice.name)})} ${audioBtns('こんにちは。漢字を勉強しましょう。')}`:t('st.voiceNone')}</p>
      ${Audio.available()?'':`<p class="small">${t('st.voiceHelp')}</p>`}
      <div class="row gap"><button class="btn primary" id="openSet">⚙ ${t('st.fxBtn')}</button><button class="btn" id="exp">${t('st.export')}</button><label class="btn">${t('st.import')}<input type="file" id="imp" accept=".json" hidden></label><button class="btn ghost" id="clr">${t('st.clearCache')}</button><button class="btn ghost danger" id="rst">${t('st.reset')}</button></div>
      <p class="small muted">${t('st.storageNote')}</p>
      <h3>${t('st.db')}</h3><p class="small muted">${t('st.dbNote',{n:all.length, list:CAT_IDS.map(c=>`${catLabel(c)} — ${(LEVEL_KANJI[c]||[]).length}`).join(' · ')})}</p>
      <h3>${t('st.sources')}</h3><p class="small muted">${t('st.sourcesText')}</p></section>`;
  $('#openSet').onclick = openSettings;
  $('#missExp').onclick = exportMissing;
  $('#exp').onclick = ()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(Store.data,null,1)],{type:'application/json'})); a.download=`kanji-progress-${todayKey()}.json`; a.click(); };
  $('#imp').onchange = e=>{ const f=e.target.files[0]; if(!f) return; f.text().then(tx=>{ try{ const d=JSON.parse(tx); if(!d.kanji) throw 0; localStorage.setItem(Store.KEY, JSON.stringify(d)); Store.load(); toast(t('st.imported')); viewStats(); }catch(_){ toast(t('st.badFile')); } }); };
  $('#clr').onclick = ()=>{ Object.keys(localStorage).filter(x=>x.startsWith('km.') && x!==FX.KEY && x!==I18N.KEY).forEach(x=>localStorage.removeItem(x)); CARDS.clear(); toast(t('st.cacheCleared')); };
  $('#rst').onclick = ()=>{ if (confirmInline('#rst')) { Store.reset(); toast(t('st.resetDone')); viewStats(); } };
}
function confirmInline(sel){ const b=$(sel); if (b.dataset.sure) return true; b.dataset.sure='1'; b.textContent=t('st.confirmAgain'); setTimeout(()=>{ if(b.isConnected){ delete b.dataset.sure; b.textContent=t('st.reset'); } },3000); return false; }
