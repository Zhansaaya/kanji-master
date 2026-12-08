/* =========================================================
   Эффекты: настройки, фон (частицы и символы), звук, анимации
   ========================================================= */
const FX = {
  KEY:'km.settings.v1',
  s:{glow:2, speed:1, bg:true, reduce:false, sound:true, vol:0.5},
  load(){
    try { Object.assign(this.s, JSON.parse(localStorage.getItem(this.KEY))||{}); } catch(e){}
    if (localStorage.getItem(this.KEY)===null && matchMedia('(prefers-reduced-motion: reduce)').matches) this.s.reduce = true;
    this.apply();
  },
  save(){ try { localStorage.setItem(this.KEY, JSON.stringify(this.s)); } catch(e){} this.apply(); },
  apply(){
    const h = document.documentElement;
    h.dataset.glow = ['off','soft','normal','intense'][this.s.glow] || 'normal';
    h.style.setProperty('--spd', this.s.speed);
    h.classList.toggle('reduce', !!this.s.reduce);
    h.classList.toggle('nobg', !this.s.bg || !!this.s.reduce);
    BG.toggle(this.s.bg && !this.s.reduce);
  },
  motion(){ return !this.s.reduce; }
};

/* ---------- Фон: частицы и медленно плывущие японские символы ---------- */
const BG = {
  cv:null, ctx:null, parts:[], glyphs:[], raf:0, on:false, last:0,
  CHARS:'漢字日月火水木金土山川人口大小上下中本学生先年時分今何書読話語見行来出入電車気天雨花金円百千万東西南北道国家心愛夢光風空海森光',
  init(){
    this.cv = document.createElement('canvas'); this.cv.id = 'bgfx'; this.cv.setAttribute('aria-hidden','true');
    document.body.prepend(this.cv); this.ctx = this.cv.getContext('2d');
    addEventListener('resize', ()=>this.resize()); this.resize();
    document.addEventListener('visibilitychange', ()=>{ if (document.hidden) cancelAnimationFrame(this.raf); else if (this.on) this.loop(); });
  },
  resize(){ if (!this.cv) return; const d = Math.min(devicePixelRatio||1, 1.5); this.cv.width = innerWidth*d; this.cv.height = innerHeight*d; this.dpr = d; this.seed(); },
  seed(){
    const W = innerWidth, H = innerHeight, n = Math.round(Math.min(60, W*H/26000));
    this.parts = Array.from({length:n}, ()=>({x:Math.random()*W, y:Math.random()*H, r:Math.random()*1.6+.4, vy:-(Math.random()*.25+.05), vx:(Math.random()-.5)*.12, c:Math.random()<.5?'0,229,255':'255,46,147', a:Math.random()*.5+.2}));
    this.glyphs = Array.from({length:Math.round(Math.min(14, W/110))}, ()=>this.newGlyph(true));
  },
  newGlyph(any){ const W = innerWidth, H = innerHeight;
    return {ch:this.CHARS[Math.floor(Math.random()*this.CHARS.length)], x:Math.random()*W, y:any?Math.random()*H:H+60, s:Math.random()*34+22, vy:-(Math.random()*.18+.06), a:0, max:Math.random()*.10+.05, c:Math.random()<.6?'0,229,255':'157,78,221'}; },
  toggle(on){ if (!this.cv) return; this.on = on; this.cv.style.display = on?'':'none'; cancelAnimationFrame(this.raf); if (on) this.loop(); },
  loop(){
    this.raf = requestAnimationFrame(t=>{
      if (t - this.last > 33){ this.last = t; this.draw(); }   // ~30 кадров/с — бережём слабые компьютеры
      if (this.on && !document.hidden) this.loop();
    });
  },
  draw(){
    const c = this.ctx, d = this.dpr, W = innerWidth, H = innerHeight, sp = FX.s.speed;
    c.setTransform(d,0,0,d,0,0); c.clearRect(0,0,W,H);
    this.glyphs.forEach((g,i)=>{
      g.y += g.vy*sp*2; if (g.a < g.max) g.a += .002;
      if (g.y < -60) this.glyphs[i] = this.newGlyph(false);
      c.font = `${g.s}px "Noto Sans JP","Yu Gothic",sans-serif`; c.fillStyle = `rgba(${g.c},${g.a})`; c.fillText(g.ch, g.x, g.y);
    });
    this.parts.forEach(p=>{
      p.x += p.vx*sp; p.y += p.vy*sp*2; if (p.y < -5){ p.y = H+5; p.x = Math.random()*W; }
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fillStyle = `rgba(${p.c},${p.a})`; c.fill();
    });
  }
};

/* ---------- Звук (WebAudio, без файлов) ---------- */
const SND = {
  ac:null,
  ctx(){ if (!this.ac){ const A = window.AudioContext||window.webkitAudioContext; if (!A) return null; this.ac = new A(); } if (this.ac.state==='suspended') this.ac.resume(); return this.ac; },
  tone(f, dur=.08, type='sine', vol=.06, when=0, slideTo){
    if (!FX.s.sound) return; const ac = this.ctx(); if (!ac) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t+dur);
    const v = vol * FX.s.vol * 2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t+.01); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur+.02);
  },
  click(){ this.tone(1400,.035,'square',.025); },
  nav(){ this.tone(220,.22,'sawtooth',.025,0,880); this.tone(660,.12,'sine',.03,.08,1320); },
  ok(){ this.tone(880,.09,'triangle',.06); this.tone(1320,.14,'triangle',.05,.07); },
  bad(){ this.tone(160,.22,'sawtooth',.05,0,90); this.tone(120,.18,'square',.025,.04); },
  win(){ [523,659,784,1047].forEach((f,i)=>this.tone(f,.16,'triangle',.05,i*.08)); },
  flip(){ this.tone(500,.12,'sine',.035,0,900); }
};

/* ---------- Анимации отклика ---------- */
function fxPulse(el){ if (!el || !FX.motion()) return; el.classList.remove('fx-ok'); void el.offsetWidth; el.classList.add('fx-ok'); }
function fxGlitch(el){ if (!el || !FX.motion()) return; el.classList.remove('fx-bad'); void el.offsetWidth; el.classList.add('fx-bad'); }
function fxBurst(x, y, color='0,229,255', n=26){
  if (!FX.motion()) return;
  const layer = document.createElement('div'); layer.className = 'burst'; layer.style.left = x+'px'; layer.style.top = y+'px';
  for (let i=0;i<n;i++){ const p = document.createElement('i'); const a = Math.random()*6.283, d = 40+Math.random()*90;
    p.style.setProperty('--dx', Math.cos(a)*d+'px'); p.style.setProperty('--dy', Math.sin(a)*d+'px');
    p.style.background = `rgb(${Math.random()<.5?color:'255,46,147'})`; layer.appendChild(p); }
  document.body.appendChild(layer); setTimeout(()=>layer.remove(), 900);
}
function fxAnswer(ok, el){
  if (ok){ SND.ok(); fxPulse(el); if (el){ const r = el.getBoundingClientRect(); fxBurst(r.left+r.width/2, r.top+r.height/2, '57,255,159', 18); } }
  else { SND.bad(); fxGlitch(el); }
}
/* Сборка большого кандзи из «осколков» */
function fxAssemble(el){ if (!el || !FX.motion()) return; el.classList.remove('assemble'); void el.offsetWidth; el.classList.add('assemble'); }

/* ---------- Учёт времени занятий ---------- */
const STUDY = {
  lastAct: Date.now(),
  init(){
    ['pointerdown','keydown','scroll'].forEach(e=>addEventListener(e, ()=>{ this.lastAct = Date.now(); }, {passive:true}));
    setInterval(()=>{ if (!document.hidden && Date.now()-this.lastAct < 90000 && Store.data){ Store.addTime(15000); } }, 15000);
  }
};
