/* =========================================================
   Генератор упражнений (10 типов) для одной карточки кандзи
   ========================================================= */
const qType = n => t('qt.'+n);
const trOf = W => wT(W);
function readingLine(c){ return `On: ${c.on.map(r=>r.h+' ('+r.ro+')').join(', ')||'—'} · Kun: ${c.kun.map(r=>r.h+' ('+r.ro+')').join(', ')||'—'}`; }
function sameLevel(c, n=30){ const l = (LEVEL_KANJI[c.level]||allKanji()).filter(x=>x!==c.k && INDEX[x]); return shuffle(l).slice(0,n); }
function opts(correct, distractors, n=4){
  const seen = new Set([correct.label]); const out=[{...correct, correct:true}];
  for (const d of shuffle(distractors)){ if (out.length>=n) break; if (!d.label || seen.has(d.label)) continue; seen.add(d.label); out.push({...d, correct:false}); }
  return shuffle(out);
}
/* язык вариантов: если у правильного ответа нет перевода на текущем языке — все варианты на резервном, чтобы ответ не выдавал себя */
function kanjiOptLang(k){ return meaningIn(k, L()) ? L() : meaning(k).lang; }
function wordOptLang(W){ return wordIn(W, L()) ? L() : wordTr(W).lang; }

function buildQuiz(c){
  const k = c.k, qs = [], others = sameLevel(c);
  const words = c.words || [], sents = c.sentences || [];
  const pool = Object.values(POOL).filter(w=>!w.w.includes(k));
  const reads = [...c.on.map(r=>({...r,kind:'on'})), ...c.kun.map(r=>({...r,kind:'kun'}))];
  const mean = mK(k);
  // 1. значение
  const kl = kanjiOptLang(k);
  qs.push({type:1, prompt:`<div class="q-big jp">${k}</div><p>${t('q.meaningQ')}</p>`,
    options: opts({label:meaningIn(k,kl).text}, others.map(x=>({label:(meaningIn(x,kl)||{}).text}))), answer:meaningIn(k,kl).text, explain:`${k} — «${mean}»${L()!=='en'&&c.en?` (${c.en})`:''}.`, reading:readingLine(c)});
  // 2. чтение
  if (reads.length){
    const own = new Set(reads.map(r=>r.h)), rd = pick(reads);
    const dis = others.flatMap(x=>[...INDEX[x].on, ...INDEX[x].kun].map(kunFmt)).filter(h=>!own.has(h)).map(h=>({label:h}));
    const exs = (rd.ex||[]).filter(w=>POOL[w]);
    qs.push({type:2, prompt:`<div class="q-big jp">${k}</div><p>${t('q.readingQ')}</p>`,
      options: opts({label:rd.h}, dis), answer:rd.h,
      explain:`${rd.h} (${rd.ro}) — ${rd.kind==='on'?t('q.onReading'):t('q.kunReading')}.${exs.length?' '+t('q.forExample')+' '+exs.map(w=>w+' — '+POOL[w].kana).join(', ')+'.':''}`, reading:readingLine(c)});
  }
  if (words.length){
    // 3. найди слово
    const w3 = pick(words);
    qs.push({type:3, prompt:`<p>${t('q.findWordQ',{k:`<b class="jp">${k}</b>`})}</p>`,
      options: opts({label:w3.w, sub:w3.kana}, pool.map(w=>({label:w.w, sub:w.kana}))), answer:w3.w,
      explain:`${w3.w} (${w3.kana}, ${w3.ro}) — «${trOf(w3)}». ${cur(['words',w3.w,'note'], w3.note||'')}`, reading:readingLine(c)});
  }
  // 4. соедини
  const four = shuffle([k, ...others.slice(0,3)]);
  if (four.length===4) qs.push({type:4, match:four, prompt:`<p>${t('q.matchQ')}</p>`, answer:'', explain:four.map(x=>`${x} — ${mK(x)}`).join('; '), reading:readingLine(c)});
  // 5. пропущенный иероглиф
  const multi = words.filter(w=>[...w.w].filter(isKanji).length>=2);
  if (multi.length){
    const w5 = pick(multi), masked = [...w5.w].map(ch=>ch===k?'<span class="miss">？</span>':esc(ch)).join('');
    qs.push({type:5, prompt:`<div class="q-word jp">${masked}</div><p><span class="jp">${esc(w5.kana)}</span> · ${esc(w5.ro)} — «${wTh(w5)}». ${t('q.missingQ')}</p>`,
      options: opts({label:k}, others.filter(x=>!w5.w.includes(x)).map(x=>({label:x}))), answer:k, explain:t('q.readsAs',{w:w5.w, kana:w5.kana, ro:w5.ro}), reading:readingLine(c)});
  }
  if (words.length){
    // 6. чтение слова
    const w6 = pick(words);
    qs.push({type:6, prompt:`<div class="q-word jp">${esc(w6.w)}</div><p>${t('q.wordReadingQ')}</p>`,
      options: opts({label:w6.kana, sub:w6.ro}, Object.values(POOL).filter(w=>w.kana!==w6.kana).map(w=>({label:w.kana, sub:w.ro}))), answer:w6.kana,
      explain:`${w6.w} — ${w6.kana} (${w6.ro}), «${trOf(w6)}». ${cur(['words',w6.w,'note'], w6.note||'')}`, reading:readingLine(c)});
    // 7. перевод
    const w7 = pick(words.filter(w=>w!==w6)) || w6, lang = wordOptLang(w7);
    qs.push({type:7, prompt:`<div class="q-word jp">${esc(w7.w)}</div><p class="muted jp">${esc(w7.kana)}</p><p>${t('q.translateQ')}${lang!==L()?` <small class="muted">(${t('tr.shownIn',{lang:LANG_TAG[lang]})})</small>`:''}</p>`,
      options: opts({label:wordIn(w7,lang).text}, Object.values(POOL).filter(w=>w.w!==w7.w && wordIn(w,lang)).map(w=>({label:wordIn(w,lang).text}))), answer:wordIn(w7,lang).text,
      explain:`${w7.w} (${w7.kana}, ${w7.ro}) — «${trOf(w7)}».`, reading:readingLine(c)});
    // 9. аудио
    const w9 = pick(words);
    qs.push({type:9, say:w9.kana, prompt:`<p>${t('q.audioQ')}</p><div class="q-audio">${audioBtns(w9.kana)}</div>`,
      options: opts({label:w9.w}, Object.values(POOL).filter(w=>w.kana!==w9.kana).map(w=>({label:w.w}))), answer:w9.w,
      explain:t('q.heard',{kana:w9.kana, ro:w9.ro, w:w9.w, m:trOf(w9)}), reading:readingLine(c)});
  }
  // 10. предложение
  const sOk = sents.filter(s=>s.words.some(x=>x.w.includes(k)));
  if (sOk.length){
    const s = pick(sOk), ti = s.words.findIndex(x=>x.w.includes(k)), tw = s.words[ti];
    const tm = s.auto ? '' : cur(['sents',s.id,'m',ti], tw.m);
    const tr = sentIn(s, L()) || I18N.FALLBACK[L()].map(l=>sentIn(s,l)).find(Boolean) || '';
    const head = `<div class="q-sent jp">${highlight(s.jp,[k])}</div><details class="hint"><summary>${t('q.showTranslation')}</summary>${esc(tr)}</details>`;
    if (tm){
      const dis = SENTENCES.flatMap(x=>x.words.map((w,i)=>({w, m:cur(['sents',x.id,'m',i], w.m)}))).filter(x=>x.m && x.m!==tm && x.w.w.length>1).map(x=>({label:x.m}));
      qs.push({type:10, prompt:head+`<p>${t('q.sentWordQ',{w:`<b class="jp">${esc(tw.w)}</b>`})}</p>`, options:opts({label:tm}, dis), answer:tm,
        explain:`${tw.w} (${tw.r}) — «${tm}». ${t('q.translation')}: ${tr}`, reading:readingLine(c), sayAfter:s.jp});
    } else {
      const dis = Object.values(POOL).map(w=>({label:w.kana})).concat(sents.flatMap(x=>x.words).map(x=>({label:x.r})));
      qs.push({type:10, prompt:head+`<p>${t('q.sentReadQ',{w:`<b class="jp">${esc(tw.w)}</b>`})}</p>`, options:opts({label:tw.r}, dis.filter(d=>d.label!==tw.r)), answer:tw.r,
        explain:t('q.sentReadExplain',{w:tw.w, r:tw.r, ro:kanaToRomaji(tw.r), kana:s.kana, tr}), reading:readingLine(c), sayAfter:s.jp});
    }
  }
  // 8. написание по памяти
  if (c.paths && c.paths.length)
    qs.push({type:8, prompt:`<p>${t('q.writeQ',{m:`<b>${esc(mean)}</b>`})}</p><p class="muted">${t('q.readings')}: <span class="jp">${reads.map(r=>r.h).join('、')}</span> · ${t('k.strokesN',{n:c.paths.length})}</p>`,
      answer:k, explain:t('q.writeExplain',{k, n:c.paths.length}), reading:readingLine(c)});
  return qs;
}
