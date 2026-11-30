// Dust Delete
// The card is drawn on a canvas, then read back pixel by pixel: every 2px grain keeps its own colour.
// Delete lets the grains go right to left (start delay grows from the right edge), each blown left and up,
// pulled down a little and fading. Undo flies every grain from wherever it is back to its home on an
// eased path with a small lift, left to right, then the crisp card is drawn again. If nobody presses Undo
// the toast leaves and a new message drops in. Idle: it deletes and undoes by itself.
(() => {
  const { S, tune, step, clamp, token, after, cancel } = Motion;
  const $ = id => document.getElementById(id);
  const cv = $('dust'), c = cv.getContext('2d'), del = $('del'), toast = $('toast'), undoB = $('undo');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CH = 104;
  let W = 0, H = 0, D = 1, frame = null, f32 = null;
  function fit(){
    const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.max(1, Math.round(W*D)); cv.height = Math.max(1, Math.round(H*D)); c.setTransform(D, 0, 0, D, 0, 0);
    frame = c.createImageData(cv.width, cv.height); f32 = new Uint32Array(frame.data.buffer);
  }
  new ResizeObserver(fit).observe(cv); fit();
  const CW = () => Math.min(312, W - 40);
  const base = () => [(W - CW())/2, H/2 - CH/2 - 30];

  function drawCard(g, x, y, a){
    const w = CW(); g.save(); g.globalAlpha = a;
    g.beginPath(); g.roundRect(x, y, w, CH, 20); g.fillStyle = token('--surface'); g.fill();
    const av = g.createLinearGradient(x + 18, y + 18, x + 58, y + 58); av.addColorStop(0, token('--blue')); av.addColorStop(1, token('--purple'));
    g.fillStyle = av; g.beginPath(); g.arc(x + 38, y + 38, 20, 0, 7); g.fill();
    const f = token('--font', 'Inter');
    g.textAlign = 'left'; g.fillStyle = token('--text'); g.font = `600 15px ${f}`; g.fillText('Maya Chen', x + 70, y + 34);
    g.fillStyle = token('--muted'); g.font = `500 13px ${f}`; g.textAlign = 'right'; g.fillText('9:41', x + w - 18, y + 34);
    g.textAlign = 'left'; g.fillStyle = token('--text-2'); g.font = `400 14px ${f}`;
    g.fillText('Can you send the final deck', x + 70, y + 58); g.fillText('before the call? Thanks!', x + 70, y + 78);
    g.restore();
  }

  const enter = S(1, 260, 22);
  let state = 'card', P = null, clock = 0, userUntil = (window.BLIP_LIVE ? 1e9 : 0), expire = null;

  function explode(){
    if (state !== 'card') return;
    const [x0, y0] = base(), w = CW();
    const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height;
    const g = o.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); drawCard(g, x0, y0, 1);
    const d32 = new Uint32Array(g.getImageData(0, 0, o.width, o.height).data.buffer), pts = [];
    for (let y = y0; y < y0 + CH; y += 2) for (let x = x0; x < x0 + w; x += 2){
      const ix = Math.round(x*D), iy = Math.round(y*D); if (ix < 0 || ix >= o.width || iy < 0 || iy >= o.height) continue;
      const col = d32[iy*o.width + ix]; if ((col >>> 24) > 24) pts.push(x, y, col);
    }
    const n = pts.length/3, F = () => new Float32Array(n);
    P = {n, hx: F(), hy: F(), px: F(), py: F(), vx: F(), vy: F(), dl: F(), sx: F(), sy: F(), d2: F(), col: new Uint32Array(n), t0: clock};
    for (let i = 0; i < n; i++){
      const hx = pts[i*3], hy = pts[i*3 + 1];
      P.hx[i] = P.px[i] = hx; P.hy[i] = P.py[i] = hy; P.col[i] = pts[i*3 + 2];
      P.dl[i] = reduce ? 0 : ((x0 + w - hx)/w)*.56 + Math.random()*.16 + Math.abs(hy - (y0 + CH/2))*.0012;
      P.vx[i] = -(50 + Math.random()*150); P.vy[i] = -(25 + Math.random()*75);
    }
    state = 'dust'; del.classList.add('hide'); toast.classList.add('show');
    cancel(expire); expire = after(4.6, fresh);
  }
  function undo(){
    if (state !== 'dust' && state !== 'gone') return;
    cancel(expire); const [x0] = base(), w = CW();
    for (let i = 0; i < P.n; i++){ P.sx[i] = clamp(P.px[i], -30, W + 30); P.sy[i] = P.py[i]; P.d2[i] = reduce ? 0 : ((P.hx[i] - x0)/w)*.38 + Math.random()*.12; }
    P.t1 = clock; state = 'back'; toast.classList.remove('show');
  }
  function fresh(){
    state = 'card'; P = null; enter.x = 0; enter.v = 0; enter.t = 1;
    toast.classList.remove('show'); del.classList.remove('hide');
    beat = Math.max(beat, clock + 2.4); // 26 Nov 2026: let the new message land and be read before the idle loop deletes it (it was dusted on arrival)
  }
  del.addEventListener('click', e => { if (e.isTrusted) userUntil = (window.BLIP_LIVE ? 1e9 : clock + 6); explode(); });
  undoB.addEventListener('click', e => { if (e.isTrusted) userUntil = (window.BLIP_LIVE ? 1e9 : clock + 6); undo(); });

  // idle: Delete, Undo, then Delete again and let it go
  let demo = 0, beat = 2;
  const press = el => el.animate([{scale: 1}, {scale: .94}, {scale: 1}], 220);

  Motion.register({
    frame(dt){
      clock += dt; step(enter, dt);
      if (clock < userUntil) { beat = clock + 2; return; }
      if (clock < beat) return;
      if (state === 'card' && demo % 3 !== 1){ press(del); explode(); demo++; beat = clock + 1.6; }
      else if ((state === 'dust' || state === 'gone') && demo % 3 === 1){ press(undoB); undo(); demo++; beat = clock + 2.6; }
      else beat = clock + .4;
    },
    render(){
      if (!W) return;
      if (state === 'card'){ c.clearRect(0, 0, W, H); const [x, y] = base(); drawCard(c, x, y - (1 - enter.x)*30, clamp(enter.x, 0, 1)); return; }
      f32.fill(0); const CWp = cv.width, CHp = cv.height, sz = Math.max(1, Math.round(2*D)); let alive = 0;
      for (let i = 0; i < P.n; i++){
        let x, y, a;
        if (state === 'back'){
          const u = clamp((clock - P.t1 - P.d2[i])/.68, 0, 1), e = 1 - Math.pow(1 - u, 3);
          x = P.sx[i] + (P.hx[i] - P.sx[i])*e; y = P.sy[i] + (P.hy[i] - P.sy[i])*e - Math.sin(u*Math.PI)*18*((i*7919 % 13)/13);
          a = u > 0 ? Math.min(1, .15 + u*1.6) : 0; if (u < 1) alive++;
        } else {
          const age = clock - P.t0 - P.dl[i];
          if (age <= 0){ x = P.hx[i]; y = P.hy[i]; a = 1; alive++; }
          else { x = P.hx[i] + P.vx[i]*age + Math.sin(age*4 + i)*10*age; y = P.hy[i] + P.vy[i]*age + 60*age*age; a = 1 - age/(reduce ? .2 : 1.15); if (a > 0) alive++; }
        }
        P.px[i] = x; P.py[i] = y;
        if (a <= 0) continue;
        const ix = Math.round(x*D), iy = Math.round(y*D); if (ix < 0 || iy < 0 || ix + sz >= CWp || iy + sz >= CHp) continue;
        const col = P.col[i], cc = ((col & 0x00ffffff) | (Math.round((col >>> 24)*a) << 24)) >>> 0;
        for (let yy = 0; yy < sz; yy++){ const row = (iy + yy)*CWp + ix; for (let xx = 0; xx < sz; xx++) f32[row + xx] = cc; }
      }
      c.putImageData(frame, 0, 0);
      if (state === 'dust' && !alive) state = 'gone';
      if (state === 'back' && !alive){ state = 'card'; P = null; del.classList.remove('hide'); }
    },
  });
})();
