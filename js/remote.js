/* =========================================================
   Загрузка данных из открытых источников (нужен интернет):
   • kanji-data (KANJIDIC2 + уровни JLPT) — список 2211 кандзи N5–N1
   • KanjiVG (CC BY-SA 3.0) — порядок и форма черт
   • kanjiapi.dev (JMdict, EDRDG) — слова с кандзи
   • Tatoeba (CC BY 2.0 FR) — предложения с русским и английским переводом
   ========================================================= */
const SRC = {
  index:'https://cdn.jsdelivr.net/gh/davidluzgouveia/kanji-data@master/kanji.json',
  svg: k => `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${k.codePointAt(0).toString(16).padStart(5,'0')}.svg`,
  words: k => `https://kanjiapi.dev/v1/words/${encodeURIComponent(k)}`,
  sents: k => `https://api.tatoeba.org/unstable/sentences?lang=jpn&q=${encodeURIComponent(k)}&trans:lang=rus&sort=relevance&limit=40&showtrans=all&include=transcriptions`
};
const LV_IDS = ['N5','N4','N3','N2','N1'];
const CAT_IDS = ['N5','N4','N3','N2','N1','JY','JM','EX'];
const CAT_INFO = {
  N5:{name:'Beginner'}, N4:{name:'Elementary'}, N3:{name:'Intermediate'}, N2:{name:'Upper Intermediate'}, N1:{name:'Advanced'},
  JY:{name:'Jōyō+'}, JM:{name:'Jinmeiyō'}, EX:{name:'Extra'}
};
const catLabel = id => id && id[0]==='N' ? id : ({JY:'Jōyō+',JM:'Jinmeiyō',EX:'Extra'}[id]||id);
let INDEX = {};                 // k -> {k, lv, ru, en, strokes, freq, on[], kun[], grade}
let LEVEL_KANJI = {N5:[],N4:[],N3:[],N2:[],N1:[],JY:[],JM:[],EX:[]};
let ONLINE_INDEX = false;
const POOL = {};                // все известные слова (ручные + загруженные)
const CARDS = new Map();
const INDEX_AUDIT = {dupes:0, compat:0, total:0};

/* ---------- Индекс: KANJIDIC2 через kanji-data ---------- */
const isCompat = k => { const c = k.codePointAt(0); return (c>=0xF900 && c<=0xFAFF) || (c>=0x2F800 && c<=0x2FA1F); };
const JOYO_GRADES = [1,2,3,4,5,6,8];
async function loadIndex(){
  const KEY = 'km.index.v3';
  ['km.index.v2'].forEach(x=>{ try{ localStorage.removeItem(x); }catch(e){} });
  let slim = null;
  try { slim = JSON.parse(localStorage.getItem(KEY)); } catch(e){}
  if (!slim){
    try {
      const d = await (await fetch(SRC.index)).json();
      slim = {};
      Object.keys(d).forEach(k=>{ const x=d[k];
        let lv = x.jlpt_new ? 'N'+x.jlpt_new : JOYO_GRADES.includes(x.grade) ? 'JY' : (x.grade===9||x.grade===10) ? 'JM' : EXTRA_COMMON.includes(k) ? 'EX' : null;
        if (!lv || isCompat(k)) return;           // технические «двойники» (CJK Compatibility) не берём
        slim[k] = [lv, x.strokes, x.freq||0, (x.meanings||[]).slice(0,3).join(', '), x.readings_on||[], x.readings_kun||[], x.grade||0];
      });
      try { localStorage.setItem(KEY, JSON.stringify(slim)); } catch(e){}
    } catch(e){ slim = null; }
  }
  if (slim){
    ONLINE_INDEX = true;
    Object.entries(slim).forEach(([k,[lv,strokes,freq,en,on,kun,grade]])=>{
      INDEX[k] = {k, lv, strokes, freq:freq||9999, rank:freq||0, en, ru:RU_MEANINGS[k]||en, ruOk:!!RU_MEANINGS[k], on, kun, grade:grade||0};
    });
  } else { // без интернета и без кэша: только встроенные данные
    N5_LIST.forEach(x=>{ INDEX[x.k] = {k:x.k, lv:'N5', strokes:x.strokes, freq:9999, rank:0, en:'', ru:x.ru, ruOk:true, on:[], kun:[], grade:0}; });
  }
  // встроенные карточки — главный источник для своих кандзи
  Object.entries(KANJI).forEach(([k,K])=>{
    const i = INDEX[k] || (INDEX[k] = {k, lv:K.level, strokes:K.strokes, freq:9999, rank:0, grade:0});
    K.level = i.lv; i.ru = K.ru; i.ruOk = true; i.en = i.en || K.en;
    i.on = K.on.map(r=>r.h); i.kun = K.kun.map(r=>r.h);
  });
  LEVEL_KANJI = {N5:[],N4:[],N3:[],N2:[],N1:[],JY:[],JM:[],EX:[]};
  Object.values(INDEX).sort((a,b)=>a.freq-b.freq || a.k.codePointAt(0)-b.k.codePointAt(0)).forEach(x=>LEVEL_KANJI[x.lv] && LEVEL_KANJI[x.lv].push(x.k));
  Object.values(WORDS).forEach(w=>POOL[w.w]=w);
  INDEX_AUDIT.total = Object.keys(INDEX).length;
}
const catDesc = id => t('cat.'+id);
const statusOf = I => !I ? '' : JOYO_GRADES.includes(I.grade) ? (I.grade<=6 ? t('kstatus.joyoGrade',{g:I.grade}) : t('kstatus.joyoSecondary')) : (I.grade===9||I.grade===10) ? t('kstatus.jinmei') : t('kstatus.none');

/* ---------- Радикалы: RADKFILE / KRADFILE (EDRDG) + названия Kanji alive ---------- */
let RADK = null, KANJI_RADS = null;
const RADK_BASE = 'https://cdn.jsdelivr.net/npm/@johnmorrisdotca/bushu@1.3.0/dist/';
async function loadRadicals(){
  if (RADK) return RADK;
  const KEY = 'km.radk.v1';
  let data = null; try { data = JSON.parse(localStorage.getItem(KEY)); } catch(e){}
  if (!data){
    try {
      const [r, n, f] = await Promise.all(['data/radkfile.data.js','data/names.data.js','forms.js'].map(p=>fetch(RADK_BASE+p).then(x=>{ if(!x.ok) throw 0; return x.text(); })));
      const names = {}; for (const m of n.matchAll(/"(.+?)": \{ name: "(.*?)", romaji: "(.*?)", meaning: "(.*?)", position: (?:null|"[^"]*"), kangxi: (\d+|null) \}/g)) names[m[1]] = {name:m[2], ro:m[3], en:m[4], kx:m[5]==='null'?0:+m[5]};
      const fi = f.indexOf('RADICAL_FORMS = {'), fb = f.slice(fi, f.indexOf('};', fi));
      const forms = {}; for (const m of fb.matchAll(/(?:"([^"]+)"|([^\s":/]+)):\s*"([^"]+)"/g)) forms[m[1]||m[2]] = m[3];
      data = [...r.matchAll(/\{ radical: "(.+?)", strokes: (\d+), kanji: "(.*?)" \}/g)].map(m=>({key:m[1], form:forms[m[1]]||m[1], strokes:+m[2], kanji:m[3], ...(names[m[1]]||{name:'',ro:'',en:'',kx:0})}));
      if (data.length < 200) throw 0;
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch(e){}
    } catch(e){ data = null; }
  }
  if (!data) return null;
  RADK = data.map(x=>({...x, ru: RAD_RU[x.key] || RAD_RU[x.form] || (INDEX[x.key] && INDEX[x.key].ru) || ''}));
  KANJI_RADS = {};
  RADK.forEach(r=>{ for (const k of r.kanji) (KANJI_RADS[k] || (KANJI_RADS[k]=[])).push(r.key); });
  return RADK;
}
const kunFmt = r => r.replace(/^-|-$/g,'').replace(/\.(.+)$/,'($1)');
const allKanji = () => Object.keys(INDEX);

/* ---------- Кана → ромадзи (Хэпбёрн) ---------- */
const KANA_RO = (()=>{ const m={};
  const base='あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa ゐi ゑe をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ぁa ぃi ぅu ぇe ぉo ゃya ゅyu ょyo ゔvu';
  base.split(' ').forEach(p=>m[p[0]]=p.slice(1));
  'きkiしshiちchiにniひhiみmiりriぎgiじjiびbiぴpi'.match(/[ぁ-ゖ][a-z]+/g).forEach(p=>{
    const c=p[0], r=p.slice(1), s = (r==='shi'||r==='chi') ? r.slice(0,-1) : (r==='ji'? 'j' : r.slice(0,-1)+'y');
    m[c+'ゃ']=s+'a'; m[c+'ゅ']=s+'u'; m[c+'ょ']=s+'o'; });
  return m; })();
const toHira = s => s.replace(/[ァ-ヶ]/g, c=>String.fromCharCode(c.charCodeAt(0)-0x60));
function kanaToRomaji(s){
  s = toHira(s); let out = '';
  for (let i=0;i<s.length;i++){
    const two = s.slice(i,i+2), c = s[i];
    if (c==='っ'){ const nx = KANA_RO[s.slice(i+1,i+3)] || KANA_RO[s[i+1]] || ''; out += nx.startsWith('ch') ? 't' : (nx[0]||''); continue; }
    if (c==='ー'){ const v = out.slice(-1); out += 'aiueo'.includes(v) ? v : ''; continue; }
    if (c==='ん'){ out += 'n'; if ('aiueoy'.includes((KANA_RO[s.slice(i+1,i+3)]||KANA_RO[s[i+1]]||'x')[0])) out += "'"; continue; }
    if (KANA_RO[two]){ out += KANA_RO[two]; i++; continue; }
    out += KANA_RO[c] !== undefined ? KANA_RO[c] : c;
  }
  return out.replace(/ou/g,'ō').replace(/oo/g,'ō').replace(/uu/g,'ū').replace(/aa/g,'ā').replace(/、/g,', ').replace(/。/g,'. ').replace(/[？]/g,'?').replace(/[！]/g,'!').trim();
}

/* ---------- KanjiVG ---------- */
async function fetchStrokes(k){
  try {
    const txt = await (await fetch(SRC.svg(k))).text();
    const doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
    const paths = [...doc.querySelectorAll('path')].filter(p=>/-s\d+$/.test(p.id))
      .sort((a,b)=>+a.id.match(/-s(\d+)$/)[1] - +b.id.match(/-s(\d+)$/)[1]).map(p=>p.getAttribute('d'));
    const top = doc.querySelector('g[id^="kvg:"] > g') ? doc.querySelector('g[id^="kvg:"]') : null;
    const comps = []; const seen = new Set();
    doc.querySelectorAll('g').forEach(g=>{ const el = g.getAttribute('kvg:element'); if (!el || el===k || seen.has(el)) return;
      const depth = (g.id.match(/-g/g)||[]).length; if (depth>2) return; seen.add(el);
      comps.push({el, radical: !!g.getAttribute('kvg:radical')}); });
    return paths.length ? {paths, comps} : null;
  } catch(e){ return null; }
}

/* ---------- Слова (JMdict) ---------- */
async function fetchWords(k){
  try {
    const arr = await (await fetch(SRC.words(k))).json();
    const seen = new Set(), list = [];
    arr.forEach(e=>{
      const v = (e.variants||[]).find(v=>v.written && v.written.includes(k)); if (!v || !v.pronounced) return;
      if (v.written.length>4 || seen.has(v.written) || /[a-zA-Z0-9]/.test(v.written)) return;
      const pr = v.priorities||[]; let score = pr.length + (pr.includes('ichi1')?4:0) + (pr.includes('news1')?3:0) + (pr.includes('spec1')?2:0);
      if (v.written.length===2) score += 1; if (v.written.length===1) score += 0.5;
      const gl = (e.meanings||[]).filter(m=>m.glosses&&m.glosses.length).slice(0,2).map(m=>m.glosses.slice(0,2).join(', '));
      if (!gl.length) return; seen.add(v.written);
      list.push({w:v.written, kana:v.pronounced, ro:kanaToRomaji(v.pronounced), ru:'', en:gl.join('; '), lvl: pr.length?'common':'', note:'', score, auto:true});
    });
    list.sort((a,b)=>b.score-a.score);
    return list.slice(0,10);
  } catch(e){ return []; }
}

/* ---------- Предложения (Tatoeba) ---------- */
function parseFurigana(t){ // "[日本|に|ほん]へ行く" → сегменты
  const segs = []; let last = 0; const re = /\[([^|\]]+)\|([^\]]*)\]/g; let m;
  while ((m = re.exec(t))){ if (m.index>last) segs.push({t:t.slice(last,m.index)}); segs.push({t:m[1], r:m[2].replace(/\|/g,'')}); last = re.lastIndex; }
  if (last<t.length) segs.push({t:t.slice(last)}); return segs;
}
function segRomaji(segs){
  let out = '';
  const add = (t, attach) => { if (!t) return; out += (out && !attach && !/\s$/.test(out) ? ' ' : '') + t; };
  segs.forEach((s,i)=>{
    if (s.r!==undefined){ add(kanaToRomaji(s.r), false); return; }
    let t = s.t; const prev = segs[i-1];
    if (prev && prev.r!==undefined){
      const m = t.match(/^(から|まで|は|が|を|へ|の|も|に|で(?!す|し)|と)/);
      if (m && (/^(は|が|を|へ|の|も)$/.test(m[0]) || prev.t.length>=2)){
        add(m[0]==='は'?'wa':m[0]==='へ'?'e':m[0]==='を'?'o':kanaToRomaji(m[0]), false); t = t.slice(m[0].length); add(kanaToRomaji(t), false); return;
      }
      t = t.replace(/(.)(です|でした|でしょう|ます)/,'$1 $2').replace(/ ます/,'ます'); add(kanaToRomaji(t), !(/^(です|でし|だ|じゃ|か[。？]?$)/.test(t))); return; // окуригана — слитно, связка — отдельно
    }
    add(kanaToRomaji(t), false);
  });
  out = out.replace(/\s+([,.!?])/g,'$1').replace(/\s+/g,' ').trim();
  return out.charAt(0).toUpperCase() + out.slice(1);
}
async function fetchSentences(k){
  try {
    const j = await (await fetch(SRC.sents(k))).json();
    let list = (j.data||[]).map(s=>{
      const tr = s.transcriptions && s.transcriptions.find(t=>t.script==='Hrkt'); if (!tr) return null;
      const ru = (s.translations||[]).find(t=>t.lang==='rus'), en = (s.translations||[]).find(t=>t.lang==='eng'), kz = (s.translations||[]).find(t=>t.lang==='kaz');
      if (!ru) return null;
      const segs = parseFurigana(tr.text);
      return {id:'t'+s.id, jp:s.text, kana:segs.map(x=>x.r!==undefined?x.r:x.t).join(''), ro:segRomaji(segs), ru:ru.text, en:en?en.text:'', kk:kz?kz.text:'',
        words: segs.filter(x=>x.r!==undefined).map(x=>({w:x.t, r:x.r, m:(POOL[x.t]&&(POOL[x.t].ru||POOL[x.t].en))||''})), grammar:'', src:'Tatoeba #'+s.id, auto:true};
    }).filter(s=>s && s.jp.length>=4 && s.jp.length<=32 && s.jp.includes(k));
    const seenRu = new Set(); list = list.filter(s=>{ const key=s.ru.toLowerCase().replace(/[^а-яё]/g,''); if (seenRu.has(key)) return false; seenRu.add(key); return true; });
    list.sort((a,b)=>a.jp.length-b.jp.length);
    if (list.length>5){ const n=list.length; list = [0, Math.floor(n*.25), Math.floor(n*.5), Math.floor(n*.75), n-1].map(i=>list[i]); }
    return list;
  } catch(e){ return []; }
}

/* ---------- Сборка полной карточки ---------- */
function readingGroups(k, list, words, kind){
  return list.map(r0=>{
    const base = r0.replace(/^-|-$/g,'').split('.')[0], h = kunFmt(r0);
    const variants = [base];
    const voice = {か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'ぢ',つ:'づ',て:'で',と:'ど',は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ'};
    if (voice[base[0]]) variants.push(voice[base[0]]+base.slice(1));
    if (/[くつちき]$/.test(base)) variants.push(base.slice(0,-1)+'っ');
    const ex = words.filter(w=>variants.some(v=>w.kana.includes(v))).slice(0,3).map(w=>w.w);
    return {r:r0, h, ro:kanaToRomaji(h.replace(/[()]/g,'')), m:'', ex, note:'', noteKey: r0.startsWith('-')||r0.endsWith('-') ? 'reading.compound' : ''};
  });
}
async function getCard(k){
  if (CARDS.has(k)) return CARDS.get(k);
  const LS = 'km.c4.'+k;
  let cached = null; try { cached = JSON.parse(localStorage.getItem(LS)); } catch(e){}
  const I = INDEX[k] || {k, lv:'—', ru:'', en:'', strokes:0, on:[], kun:[]};
  let card;
  if (KANJI[k]){
    const K = KANJI[k];
    const sv = cached || await fetchStrokes(k);
    card = {k, curated:true, ru:K.ru, en:K.en, strokes:K.strokes, level:I.lv, radical:K.radical, radName:K.radName, type:K.type,
      on:K.on, kun:K.kun, special:K.special, words:wordsOf(k).map(w=>WORDS[w]), sentences:sentencesOf(k),
      paths:(sv&&sv.paths)||STROKES[k], comps:(sv&&sv.comps)||[], origin:K.origin, mnem:K.mnem, kvg:!!sv};
    if (sv && !cached) saveCache(LS, {paths:sv.paths, comps:sv.comps});
  } else {
    let data = cached;
    if (!data){
      const [sv, words, sents] = await Promise.all([fetchStrokes(k), fetchWords(k), fetchSentences(k)]);
      data = {paths:sv?sv.paths:null, comps:sv?sv.comps:[], words, sents};
      if (sv || words.length) saveCache(LS, data);
    }
    (data.words||[]).forEach(w=>{ if (!POOL[w.w]) POOL[w.w]=w; });
    card = {k, curated:false, ru:I.ru, en:I.en, strokes:I.strokes, level:I.lv, type:'', special:[],
      on:readingGroups(k, I.on, data.words||[], 'on'), kun:readingGroups(k, I.kun, data.words||[], 'kun'),
      words:data.words||[], sentences:data.sents||[], paths:data.paths, comps:data.comps||[], kvg:!!data.paths};
    const rad = card.comps.find(c=>c.radical); card.radical = rad ? rad.el : ''; card.radName = '';
  }
  card.words.forEach(w=>{ if (!POOL[w.w]) POOL[w.w]=w; });
  CARDS.set(k, card);
  return card;
}
function saveCache(key, obj){
  const s = JSON.stringify(obj);
  try { localStorage.setItem(key, s); }
  catch(e){ // переполнение — удаляем старый кэш карточек
    Object.keys(localStorage).filter(x=>x.startsWith('km.c3.')||x.startsWith('km.c4.')).slice(0,200).forEach(x=>localStorage.removeItem(x));
    try { localStorage.setItem(key, s); } catch(_){}
  }
}
