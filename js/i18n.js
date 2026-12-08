/* =========================================================
   Локализация: қазақша (по умолчанию) · English · Русский
   Тексты интерфейса — в locales/kk.js, locales/en.js, locales/ru.js
   (.js вместо .json: браузер не загружает JSON-файлы со страницы,
   открытой двойным щелчком через file://).
   ========================================================= */
const LOCALES = {};
const I18N = {
  KEY:'km.lang',
  LANGS:[
    {id:'kk', name:'Қазақша', short:'ҚАЗ', html:'kk'},
    {id:'en', name:'English', short:'ENG', html:'en'},
    {id:'ru', name:'Русский', short:'РУС', html:'ru'}
  ],
  FALLBACK:{kk:['en','ru'], en:['ru','kk'], ru:['en','kk']},
  lang:'kk',
  missing:new Set(),
  add(lang, dict){ LOCALES[lang] = Object.assign(LOCALES[lang]||{}, dict); },
  load(){ let l = null; try { l = localStorage.getItem(this.KEY); } catch(e){}
    this.lang = this.LANGS.some(x=>x.id===l) ? l : 'kk'; document.documentElement.lang = this.lang; },
  set(l){ if (!this.LANGS.some(x=>x.id===l)) return; this.lang = l; try { localStorage.setItem(this.KEY, l); } catch(e){}
    document.documentElement.lang = l; document.dispatchEvent(new CustomEvent('langchange', {detail:l})); },
  /* t('ключ', {n:5}) — подстановка {n}; при отсутствии — резервный язык */
  t(key, vars){
    let s = LOCALES[this.lang] && LOCALES[this.lang][key];
    if (s === undefined){
      if (!this.missing.has(this.lang+':'+key)){ this.missing.add(this.lang+':'+key); console.warn('[i18n] нет перевода', this.lang, key); }
      for (const f of this.FALLBACK[this.lang]){ if (LOCALES[f] && LOCALES[f][key] !== undefined){ s = LOCALES[f][key]; break; } }
      if (s === undefined) s = key;
    }
    if (vars) s = s.replace(/\{(\w+)\}/g, (m,k)=> vars[k] !== undefined ? vars[k] : m);
    return s;
  },
  /* Проверка полноты словарей: какие ключи есть в одном языке и нет в другом */
  audit(){
    const all = new Set(); Object.values(LOCALES).forEach(d=>Object.keys(d).forEach(k=>all.add(k)));
    const res = {total:all.size};
    this.LANGS.forEach(L=>{ res[L.id] = [...all].filter(k=>!(LOCALES[L.id]||{})[k]); });
    return res;
  },
  /* Статические надписи в index.html: data-i18n, data-i18n-ph, data-i18n-title */
  applyStatic(root=document){
    $$('[data-i18n]', root).forEach(el=>el.textContent = t(el.dataset.i18n));
    $$('[data-i18n-ph]', root).forEach(el=>el.placeholder = t(el.dataset.i18nPh));
    $$('[data-i18n-title]', root).forEach(el=>{ el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); });
    document.title = t('app.title');
  }
};
const t = (k, v) => I18N.t(k, v);
const L = () => I18N.lang;

/* ---------- Учебные материалы на трёх языках ---------- */
const LANG_TAG = {kk:'KK', en:'EN', ru:'RU'};
/* значение кандзи на языке lang; {text, lang} — lang показывает, откуда взят текст */
function meaningIn(k, lang){
  const I = typeof INDEX!=='undefined' ? INDEX[k] : null, K = KANJI[k];
  if (lang==='kk' && KK_MEANINGS[k]) return {text:KK_MEANINGS[k], lang:'kk'};
  if (lang==='ru' && (RU_MEANINGS[k] || (K && K.ru))) return {text:(K && K.ru) || RU_MEANINGS[k], lang:'ru'};
  if (lang==='en' && ((I && I.en) || (K && K.en))) return {text:(K && K.en) || I.en, lang:'en'};
  return null;
}
function meaning(k){
  const own = meaningIn(k, L()); if (own) return own;
  for (const f of I18N.FALLBACK[L()]){ const m = meaningIn(k, f); if (m) return m; }
  return {text:'—', lang:L()};
}
const mK = k => meaning(k).text;
/* метка «перевод на другом языке», если на текущем нет */
function trMark(lang){ return lang && lang!==L() ? ` <sup class="trm" title="${esc(t('tr.missing'))}">${LANG_TAG[lang]}</sup>` : ''; }
const mKh = k => { const m = meaning(k); return esc(m.text) + trMark(m.lang); };

/* перевод слова */
function wordIn(W, lang){ if (!W) return null; const v = lang==='en' ? W.en : lang==='ru' ? W.ru : W.kk; return v ? {text:v, lang} : null; }
function wordTr(W){ const own = wordIn(W, L()); if (own) return own; for (const f of I18N.FALLBACK[L()]){ const m = wordIn(W, f); if (m) return m; } return {text:'—', lang:L()}; }
const wT = W => wordTr(W).text;
const wTh = W => { const m = wordTr(W); return esc(m.text) + trMark(m.lang); };

/* перевод предложения на нужный язык */
function sentIn(s, lang){ const v = lang==='en' ? s.en : lang==='ru' ? s.ru : s.kk; return v || ''; }
/* поле ручной карточки (тип, происхождение, мнемоника, заметки) на текущем языке */
function cur(path, fallback){
  for (const l of [L(), ...I18N.FALLBACK[L()]]){
    if (l==='ru'){ if (fallback!==undefined && fallback!==null && fallback!=='') return fallback; continue; }  /* исходные ручные данные — на русском */
    let o = CURATED_I18N[l]; for (const p of path) o = o && o[p];
    if (o!==undefined && o!==null && o!=='') return o;
  }
  return fallback;
}
