/* =========================================================
   Ядро: хранение прогресса, SRS, аудио, утилиты
   ========================================================= */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const pick = a => a[Math.floor(Math.random()*a.length)];
const DAY = 86400000;
const todayKey = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const endOfToday = () => { const d=new Date(); d.setHours(23,59,59,999); return d.getTime(); };

/* ---------- Хранилище (localStorage; на Этапе 2 — синхронизация с FastAPI) ---------- */
const Store = {
  KEY:'kanjiMaster.v1',
  data:null,
  load(){
    try { this.data = JSON.parse(localStorage.getItem(this.KEY)) || null; } catch(e){ this.data = null; }
    if (!this.data) this.data = {kanji:{}, words:{}, log:{}, results:[], last:null, created:Date.now()};
    ['kanji','words','log'].forEach(k=>{ if(!this.data[k]) this.data[k]={}; });
    if (!this.data.results) this.data.results=[];
    // новые поля (добавляются к старому прогрессу, ничего не сбрасывая)
    if (!this.data.types) this.data.types = {};      // точность по типам упражнений
    if (!this.data.time) this.data.time = {};        // время занятий по дням, мс
    if (!this.data.game) this.data.game = {best:{}, played:0, ach:{}, bestCombo:0, totalScore:0};
    if (!this.data.listen) this.data.listen = {lvl:1, streak:0, best:0};
  },
  save(){ try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch(e){ console.warn('Не удалось сохранить', e); } },
  rec(k){
    if (!this.data.kanji[k]) this.data.kanji[k] = {seen:false,reps:0,ease:2.5,interval:0,due:0,lapses:0,correct:0,wrong:0,hard:false,fav:false};
    return this.data.kanji[k];
  },
  peek(k){ return this.data.kanji[k] || null; },
  logToday(field, n=1){
    const t = todayKey(); const l = this.data.log[t] || (this.data.log[t] = {reviews:0,correct:0,wrong:0,studied:0});
    l[field] = (l[field]||0) + n; this.save();
  },
  markSeen(k){
    const r = this.rec(k);
    if (!r.seen){ r.seen = true; r.due = Date.now(); this.logToday('studied'); }
    r.lastSeen = Date.now();
    this.data.last = k; this.save();
  },
  toggle(k, field){ const r=this.rec(k); r[field]=!r[field]; this.save(); return r[field]; },
  wordLearned(w){ return !!(this.data.words[w] && this.data.words[w].learned); },
  toggleWord(w){ const o=this.data.words[w]||(this.data.words[w]={}); o.learned=!o.learned; this.save(); return o.learned; },
  addTime(ms){ const t = todayKey(); this.data.time[t] = (this.data.time[t]||0) + ms; this.save(); },
  typeStat(type, ok){ if (!type) return; const o = this.data.types[type] || (this.data.types[type] = {c:0,w:0}); ok ? o.c++ : o.w++; },
  answer(k, ok, type){
    this.typeStat(type, ok);
    const r = this.rec(k); r.seen = true;
    if (ok) r.correct++; else { r.wrong++; r.due = Date.now(); } // ошибка → в список «Требует повторения»
    this.logToday(ok?'correct':'wrong'); this.save();
  },
  reset(){ localStorage.removeItem(this.KEY); this.load(); }
};

/* ---------- SRS (упрощённый SM-2) ---------- */
const SRS = {
  grade(k, g){
    const r = Store.rec(k), now = Date.now(); r.seen = true;
    if (g==='again'){ r.lapses++; r.reps=0; r.interval=0; r.ease=Math.max(1.3,r.ease-0.2); r.due=now+10*60000; }
    else if (g==='hard'){ r.interval=Math.max(1,Math.round((r.interval||1)*1.2)); r.ease=Math.max(1.3,r.ease-0.15); r.reps++; r.due=now+r.interval*DAY; }
    else if (g==='good'){ r.interval = r.reps===0?1 : r.reps===1?3 : Math.round(r.interval*r.ease); r.reps++; r.due=now+r.interval*DAY; }
    else if (g==='easy'){ r.interval = r.reps===0?4 : Math.round(Math.max(r.interval,1)*r.ease*1.3); r.ease+=0.15; r.reps++; r.due=now+r.interval*DAY; }
    Store.logToday('reviews'); Store.save();
    return r;
  },
  preview(k, g){ // примерный интервал для подписи на кнопке
    const r = Store.peek(k) || {reps:0,interval:0,ease:2.5};
    if (g==='again') return t('time.min10');
    let d = g==='hard'? Math.max(1,Math.round((r.interval||1)*1.2)) : g==='good' ? (r.reps===0?1:r.reps===1?3:Math.round(r.interval*r.ease)) : (r.reps===0?4:Math.round(Math.max(r.interval,1)*r.ease*1.3));
    return t('time.days',{n:d});
  },
  status(k){
    const r = Store.peek(k);
    if (!r || (!r.seen && r.reps===0)) return 'new';
    if (r.due && r.due <= endOfToday() && (r.reps>0 || r.wrong>0 || r.lapses>0)) return 'review';
    if (r.interval >= 7) return 'learned';
    return 'learning';
  },
  isHard(k){ const r=Store.peek(k); return !!r && (r.hard || r.lapses>=2 || (r.wrong>=2 && r.wrong>r.correct)); },
  due(){ return Object.keys(Store.data.kanji).filter(k => { if (typeof INDEX!=='undefined' && !INDEX[k]) return false; const r=Store.peek(k); return SRS.status(k)==='review' || (r && r.seen && r.reps===0 && r.due<=endOfToday()); }); }
};
const statusName = st => t('status.'+st);

/* ---------- Аудио (Web Speech API, ja-JP) ---------- */
const Audio = {
  voice:null, last:null, ready:false,
  init(){
    if (!('speechSynthesis' in window)) { this.ready = true; return; }
    const pickVoice = () => {
      const vs = speechSynthesis.getVoices().filter(v => /^ja(-|_|$)/i.test(v.lang));
      const pref = ['Nanami','Google','Keita','Haruka','Ayumi','Kyoko','Otoya'];
      this.voice = vs.sort((a,b)=>{const ia=pref.findIndex(p=>a.name.includes(p)), ib=pref.findIndex(p=>b.name.includes(p)); return (ia<0?99:ia)-(ib<0?99:ib);})[0] || null;
      this.ready = true; document.dispatchEvent(new Event('voices'));
    };
    pickVoice(); speechSynthesis.onvoiceschanged = pickVoice;
  },
  available(){ return 'speechSynthesis' in window && !!this.voice; },
  speak(text, slow=false){
    if (!('speechSynthesis' in window)) { toast(t('audio.noSupport')); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP'; if (this.voice) u.voice = this.voice;
    u.rate = slow ? 0.55 : 0.95;
    this.last = {text, slow};
    speechSynthesis.speak(u);
    if (!this.voice) toast(t('audio.noVoice'));
  },
  repeat(){ if (this.last) this.speak(this.last.text, this.last.slow); else toast(t('audio.nothing')); }
};
/* Кнопки аудио: <button data-say="текст" data-slow> */
function audioBtns(text, label=''){
  return `<span class="audio">${label?`<span class="audio-l">${label}</span>`:''}<button class="btn-ic" data-say="${esc(text)}" title="${esc(t('audio.play'))}">▶</button><button class="btn-ic" data-say="${esc(text)}" data-slow="1" title="${esc(t('audio.slow'))}">🐢</button></span>`;
}

/* ---------- Утилиты интерфейса ---------- */
function toast(msg){
  const t = document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t); setTimeout(()=>t.classList.add('show'),10);
  setTimeout(()=>{t.classList.remove('show'); setTimeout(()=>t.remove(),300);}, 2600);
}
function charGloss(c){ return (KANJI[c] || (typeof INDEX!=='undefined' && INDEX[c])) ? mK(c) : cur(['gloss',c], GLOSS[c] || ''); }
function isKanji(c){ return /[一-龯㐀-䶿]/.test(c); }
function wordsOf(k){ return (KANJI[k]?.words || []).filter(w => WORDS[w]); }
function sentencesOf(k){ return SENTENCES.filter(s => s.jp.includes(k)); }
function sentencesWithWord(w){ return SENTENCES.filter(s => s.jp.includes(w)); }
function allReadings(k){ const K=KANJI[k]; return [...K.on.map(r=>({...r,kind:'on'})), ...K.kun.map(r=>({...r,kind:'kun'}))]; }
function highlight(text, chars){ return [...text].map(c => chars.includes(c) ? `<mark>${esc(c)}</mark>` : esc(c)).join(''); }
function streak(){
  const log = Store.data.log; let n=0; const d = new Date();
  const active = key => { const l=log[key]; return l && (l.reviews||l.correct||l.wrong||l.studied); };
  if (!active(todayKey(d))) d.setDate(d.getDate()-1);
  while (active(todayKey(d))) { n++; d.setDate(d.getDate()-1); }
  return n;
}
function totals(){
  let c=0,w=0,r=0; Object.values(Store.data.log).forEach(l=>{c+=l.correct||0;w+=l.wrong||0;r+=l.reviews||0;});
  return {correct:c, wrong:w, reviews:r, accuracy: c+w ? Math.round(c*100/(c+w)) : null};
}
