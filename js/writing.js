/* =========================================================
   Анимация порядка черт + холст для практики написания
   ========================================================= */
const SVGNS = 'http://www.w3.org/2000/svg';
let _measureSvg = null;
function measurePath(d){
  if (!_measureSvg){ _measureSvg = document.createElementNS(SVGNS,'svg'); _measureSvg.setAttribute('style','position:absolute;width:0;height:0;overflow:hidden'); document.body.appendChild(_measureSvg); }
  const p = document.createElementNS(SVGNS,'path'); p.setAttribute('d', d); _measureSvg.appendChild(p);
  const len = p.getTotalLength();
  return {p, len, at:t=>p.getPointAtLength(len*t), done:()=>p.remove()};
}
function samplePath(d, n=16){
  const m = measurePath(d); const pts=[];
  for (let i=0;i<n;i++){ const q=m.at(i/(n-1)); pts.push({x:q.x,y:q.y}); }
  m.done(); return pts;
}
function resample(pts, n=16){
  if (pts.length<2) return Array(n).fill(pts[0]||{x:0,y:0});
  const d=[0]; for (let i=1;i<pts.length;i++) d.push(d[i-1]+Math.hypot(pts[i].x-pts[i-1].x, pts[i].y-pts[i-1].y));
  const total=d[d.length-1]||1, out=[]; let j=0;
  for (let i=0;i<n;i++){ const t=total*i/(n-1); while (j<d.length-2 && d[j+1]<t) j++;
    const seg=(d[j+1]-d[j])||1, a=(t-d[j])/seg; out.push({x:pts[j].x+(pts[j+1].x-pts[j].x)*a, y:pts[j].y+(pts[j+1].y-pts[j].y)*a}); }
  return out;
}
const meanDist = (a,b) => a.reduce((s,p,i)=>s+Math.hypot(p.x-b[i].x,p.y-b[i].y),0)/a.length;
/* направление черты: сравниваем вектор «начало → конец» пользователя и образца */
function isReversed(u, m){ const ux = u[u.length-1].x-u[0].x, uy = u[u.length-1].y-u[0].y, mx = m[m.length-1].x-m[0].x, my = m[m.length-1].y-m[0].y;
  if (Math.hypot(mx,my) < 4 || Math.hypot(ux,uy) < 4) return false; return (ux*mx + uy*my) / (Math.hypot(ux,uy)*Math.hypot(mx,my)) < -0.3; }

/* ---------- Анимация порядка черт ---------- */
class StrokeAnim {
  constructor(el, paths){
    this.el = el; this.paths = paths || []; this.idx = 0; this.speed = 1; this.playing = false; this.token = 0;
    el.innerHTML = '';
    const svg = document.createElementNS(SVGNS,'svg'); svg.setAttribute('viewBox','0 0 109 109'); svg.classList.add('stroke-svg');
    svg.innerHTML = `<g class="grid"><line x1="54.5" y1="0" x2="54.5" y2="109"/><line x1="0" y1="54.5" x2="109" y2="54.5"/></g>`;
    this.gTpl = document.createElementNS(SVGNS,'g'); this.gTpl.setAttribute('class','tpl');
    this.gInk = document.createElementNS(SVGNS,'g'); this.gInk.setAttribute('class','ink');
    this.gNum = document.createElementNS(SVGNS,'g'); this.gNum.setAttribute('class','nums');
    this.brush = document.createElementNS(SVGNS,'circle'); this.brush.setAttribute('r','3.2'); this.brush.setAttribute('class','brush'); this.brush.style.display='none';
    svg.append(this.gTpl, this.gInk, this.gNum, this.brush); el.appendChild(svg); this.svg = svg;
    this.inks = this.paths.map((d,i)=>{
      const t = document.createElementNS(SVGNS,'path'); t.setAttribute('d',d); this.gTpl.appendChild(t);
      const p = document.createElementNS(SVGNS,'path'); p.setAttribute('d',d); this.gInk.appendChild(p);
      const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; p._len = len;
      // номер черты и стрелка направления у начала
      const a = p.getPointAtLength(0), b = p.getPointAtLength(Math.min(7,len));
      const ang = Math.atan2(b.y-a.y, b.x-a.x), nx = -Math.sin(ang), ny = Math.cos(ang);
      const g = document.createElementNS(SVGNS,'g'); g.setAttribute('class','num'); g.style.opacity = 0;
      g.innerHTML = `<circle cx="${a.x}" cy="${a.y}" r="2.2" class="start"/>`+
        `<text x="${Math.min(104,Math.max(5,a.x - Math.cos(ang)*8 - nx*2))}" y="${Math.min(106,Math.max(8,a.y - Math.sin(ang)*8 - ny*2 + 2.5))}">${i+1}</text>`+
        `<path class="arrow" d="M${a.x+nx*4},${a.y+ny*4} l${Math.cos(ang)*9},${Math.sin(ang)*9} m${-Math.cos(ang+0.5)*3},${-Math.sin(ang+0.5)*3} l${Math.cos(ang+0.5)*3},${Math.sin(ang+0.5)*3} l${-Math.cos(ang-0.5)*3},${-Math.sin(ang-0.5)*3}"/>`;
      this.gNum.appendChild(g); p._num = g;
      return p;
    });
  }
  reset(){ this.token++; this.playing=false; this.idx=0; this.brush.style.display='none';
    this.inks.forEach(p=>{p.style.strokeDashoffset=p._len; p.classList.remove('cur'); p._num.style.opacity=0;}); }
  showAll(){ this.token++; this.playing=false; this.brush.style.display='none'; this.idx=this.inks.length;
    this.inks.forEach(p=>{p.style.strokeDashoffset=0; p.classList.remove('cur'); p._num.style.opacity=1;}); }
  drawStroke(i, token){
    return new Promise(res=>{
      const p = this.inks[i]; if (!p) return res();
      p.classList.add('cur'); p._num.style.opacity = 1; this.brush.style.display='';
      const dur = (380 + p._len*9) / this.speed, t0 = performance.now();
      const frame = now => {
        if (token !== this.token) return res();
        const t = Math.min(1,(now-t0)/dur), e = t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
        p.style.strokeDashoffset = p._len*(1-e);
        const q = p.getPointAtLength(p._len*e); this.brush.setAttribute('cx',q.x); this.brush.setAttribute('cy',q.y);
        if (t<1) requestAnimationFrame(frame); else { p.classList.remove('cur'); this.brush.style.display='none'; res(); }
      };
      requestAnimationFrame(frame);
    });
  }
  async play(){
    this.reset(); const token = ++this.token; this.playing = true;
    for (let i=0;i<this.inks.length;i++){ await this.drawStroke(i, token); if (token!==this.token) return; this.idx=i+1; await new Promise(r=>setTimeout(r,220/this.speed)); }
    this.playing = false;
  }
  async step(){
    if (this.idx >= this.inks.length) this.reset();
    const token = ++this.token; await this.drawStroke(this.idx, token); if (token===this.token) this.idx++;
  }
}

/* ---------- Холст для письма ---------- */
class WritingPad {
  constructor(el, paths, opts={}){
    this.el = el; this.paths = paths || []; this.opts = opts; this.strokes = []; this.cur = null; this.mode = opts.mode || 'hidden';
    el.innerHTML = `<div class="pad"><svg class="pad-model" viewBox="0 0 109 109"></svg><canvas></canvas></div>`;
    this.model = $('.pad-model', el); this.canvas = $('canvas', el); this.ctx = this.canvas.getContext('2d');
    this.model.innerHTML = this.paths.map(d=>`<path d="${d}"/>`).join('');
    this.setMode(this.mode);
    this.resize(); this._ro = new ResizeObserver(()=>this.resize()); this._ro.observe(this.canvas);
    const pos = e => { const r=this.canvas.getBoundingClientRect(); return {x:(e.clientX-r.left)*109/r.width, y:(e.clientY-r.top)*109/r.height}; };
    this.canvas.addEventListener('pointerdown', e=>{ e.preventDefault(); this.canvas.setPointerCapture(e.pointerId); this.cur=[pos(e)]; this.strokes.push(this.cur); this.redraw(); });
    this.canvas.addEventListener('pointermove', e=>{ if(!this.cur) return; e.preventDefault(); this.cur.push(pos(e)); this.redraw(); });
    const end = ()=>{ if (!this.cur) return; if (this.cur.length<2) this.cur.push({...this.cur[0]}); const st = this.cur; this.cur=null;
      if (this.opts.onStroke) this.opts.onStroke(this.strokes.length-1, st);
      if (this.opts.onChange) this.opts.onChange(this.strokes.length); };
    this.canvas.addEventListener('pointerup', end); this.canvas.addEventListener('pointercancel', end);
  }
  resize(){
    const r = this.canvas.getBoundingClientRect(); if (!r.width) return;
    const dpr = window.devicePixelRatio || 1; this.canvas.width = r.width*dpr; this.canvas.height = r.height*dpr; this.redraw();
  }
  redraw(){
    const c = this.ctx, W = this.canvas.width, s = W/109; c.clearRect(0,0,W,this.canvas.height);
    c.lineCap='round'; c.lineJoin='round'; c.strokeStyle='#e8fbff'; c.shadowColor='rgba(0,240,255,.85)'; c.shadowBlur=5*s; c.lineWidth = 4.2*s;
    this.strokes.forEach((st,k)=>{ const col = this.colors && this.colors[k]; c.strokeStyle = col || '#e8fbff'; c.shadowColor = col || 'rgba(0,240,255,.85)';
      c.beginPath(); st.forEach((p,i)=> i? c.lineTo(p.x*s,p.y*s) : c.moveTo(p.x*s,p.y*s)); c.stroke(); });
    c.shadowBlur=0; if (this.marks) this.marks.forEach(m=>{ c.fillStyle = m.ok ? '#39ff9f' : '#ff3a6e'; c.font = `bold ${7*s}px sans-serif`; c.fillText(m.n, m.x*s+3*s, m.y*s-2*s); });
  }
  setMode(m){ this.mode = m; this.model.setAttribute('class','pad-model '+m); }
  hint(i){ [...this.model.children].forEach((p,j)=>p.classList.toggle('hint', j===i)); this.model.classList.toggle('hinting', i>=0); }
  evalStroke(i, pts){
    const d0 = this.paths[i]; if (!d0) return 'extra';
    const m = samplePath(d0), u = resample(pts);
    const d = meanDist(u, m), dr = meanDist(u.slice().reverse(), m);
    const rev = isReversed(u, m);
    if (d < 15 && !rev) return 'ok';
    if ((dr < 15 && dr <= d) || (rev && Math.min(d,dr) < 18)) return 'reversed';
    const j = this.paths.findIndex((p,ix)=>ix!==i && meanDist(u, samplePath(p))<15);
    return j>=0 ? 'order' : 'off';
  }
  popStroke(){ this.strokes.pop(); this.redraw(); }
  setColors(arr){ this.colors = arr; this.redraw(); }
  clear(){ this.strokes=[]; this.marks=null; this.colors=null; this.redraw(); if (this.opts.onChange) this.opts.onChange(0); }
  undo(){ this.strokes.pop(); this.marks=null; this.redraw(); if (this.opts.onChange) this.opts.onChange(this.strokes.length); }
  check(){
    const model = this.paths.map(d=>samplePath(d)), user = this.strokes.map(s=>resample(s));
    const per = []; let ok = 0;
    for (let i=0;i<model.length;i++){
      if (!user[i]) { per.push({n:i+1, state:'missing'}); continue; }
      const d = meanDist(user[i], model[i]), dr = meanDist(user[i].slice().reverse(), model[i]);
      let state = (d < 15 && !isReversed(user[i], model[i])) ? 'ok' : ((dr < 15 && dr <= d) || isReversed(user[i], model[i])) && Math.min(d,dr) < 18 ? 'reversed' : 'off';
      // черта может совпасть с другой — значит, нарушен порядок
      if (state==='off'){ const j = model.findIndex((m,ix)=>ix!==i && meanDist(user[i],m)<15); if (j>=0) state='order'; }
      if (state==='ok') ok++;
      per.push({n:i+1, state, d:Math.round(d)});
    }
    const extra = Math.max(0, user.length - model.length);
    const score = Math.max(0, Math.round(ok*100/model.length) - extra*10);
    this.marks = per.filter(p=>user[p.n-1]).map(p=>({n:p.n, ok:p.state==='ok', x:user[p.n-1][0].x, y:user[p.n-1][0].y}));
    this.redraw();
    return {score, per, expected:model.length, drawn:user.length, extra};
  }
}
const stateName = st => t('stroke.'+st);
function checkReport(res){
  const head = res.drawn!==res.expected ? `<p>${t('check.count',{a:res.drawn,b:res.expected})} ${res.drawn<res.expected?t('check.fewer'):t('check.more')}</p>` : `<p>${t('check.countOk',{n:res.expected})}</p>`;
  return `<div class="check ${res.score>=75?'good':res.score>=40?'mid':'bad'}"><div class="check-score">${res.score}%</div>${head}<ul>${res.per.map(p=>`<li class="${p.state==='ok'?'ok':'no'}">${t('check.stroke',{n:p.n})}: ${stateName(p.state)}</li>`).join('')}</ul><p class="muted small">${t('check.note')}</p></div>`;
}
