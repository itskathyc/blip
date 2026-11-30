// Storage Meter
// Each part of the bar has its size (GB) on a soft spring, so freeing space
// shrinks it and the parts after it slide left. The picked part swells on a
// pop spring while the others dim; rows open and close on soft springs at the
// same time, so the card keeps its height. Sizes and the total roll on drums.
// Free up: pill dips, spinner, then the part shrinks, numbers roll down and the
// pill turns green with what came back. The demo refills everything later.
(() => {
  const { S, tune, step, clamp, spring, after } = Motion;
  const $ = id => document.getElementById(id);
  const hl = $('hl'), HT = S(0), HH = S(94); tune(HT, 300, 26); tune(HH, ...spring('--spring-soft', '260 24'));
  const bar = $('bar'), segs = [...bar.children], cats = $('cats'), totalSr = $('totalSr');

  const T = { pop: spring('--spring-pop', '520 16'), fade: spring('--spring-fade', '420 32'), soft: spring('--spring-soft', '260 24') };
  const CAP = 128;
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';
  const DATA = [
    { name: 'Photos', size: 31.4, files: [['Lisbon trip', '412 photos', 3.1]] },
    { name: 'Apps', size: 22.6, files: [['Xcode cache', 'Old builds', 3.8]] },
    { name: 'Video', size: 20.2, files: [['Screen recording', '28 min', 4.2]] },
  ];

  // ---------- rolling bits ----------
  function line(el, h = 20) {
    let items = [], cur = null;
    return {
      set(key, html) {
        if (key === cur) return;
        items.forEach(o => { o.y.t = -h; o.o.t = 0; o.dead = true; });
        const sp = document.createElement('span'); sp.innerHTML = html; el.appendChild(sp);
        const o = { el: sp, y: S(cur == null ? 0 : h), o: S(cur == null ? 1 : 0) };
        tune(o.y, ...T.fade); tune(o.o, ...T.fade); o.y.t = 0; o.o.t = 1; items.push(o); cur = key;
      },
      step(dt) { items.forEach(o => { step(o.y, dt); step(o.o, dt); }); items = items.filter(o => { if (o.dead && o.o.x < .02) { o.el.remove(); return false; } return true; }); },
      render() { items.forEach(o => { o.el.style.transform = `translateY(${o.y.x.toFixed(2)}px)`; o.el.style.opacity = clamp(o.o.x, 0, 1).toFixed(3); o.el.style.filter = o.o.x < .98 ? `blur(${((1 - clamp(o.o.x, 0, 1)) * 2).toFixed(2)}px)` : ''; }); },
    };
  }
  // drums for "dd.d"
  function roller(el, px) {
    const cols = [];
    [0, 1, 'dot', 2].forEach(k => {
      if (k === 'dot') { const d = document.createElement('span'); d.className = 'dot-sep'; d.textContent = '.'; el.appendChild(d); return; }
      const c = document.createElement('span'), s = document.createElement('span');
      c.className = 'rc'; s.className = 'rs'; s.innerHTML = [...'0123456789'].map(d => `<i>${d}</i>`).join('');
      c.appendChild(s); el.appendChild(c);
      const y = S(0); tune(y, 260, 22 + cols.length * 2); cols.push({ s, y });
    });
    let first = true;
    return {
      set(v) {
        const str = v.toFixed(1).padStart(4, '0').replace('.', '');
        cols.forEach((col, i) => { const go = () => { col.y.t = +str[i]; }; if (first) { go(); col.y.x = col.y.t; } else after((cols.length - 1 - i) * .05, go); });
        first = false;
      },
      step(dt) { cols.forEach(c => step(c.y, dt)); },
      render() { cols.forEach(c => { c.s.style.transform = `translateY(${(-c.y.x * px).toFixed(2)}px)`; }); },
    };
  }
  function press(el) { el.animate([{ scale: 1 }, { scale: .97 }, { scale: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' }); }

  // ---------- build ----------
  const total = roller($('total'), 40);
  const C = DATA.map((d, i) => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<button class="row" aria-expanded="false" aria-controls="pan${i}"><span class="dot c${i}"></span><span class="nm">${d.name}</span><span class="sz roll-line"></span></button>
      <div class="pan" id="pan${i}"><div class="pan-in"><div class="file roll-line"></div><button class="free" tabindex="-1"><span class="free-in"></span></button></div></div>`;
    cats.appendChild(wrap);
    const row = wrap.querySelector('.row'), pan = wrap.querySelector('.pan'), panIn = wrap.querySelector('.pan-in');
    const free = wrap.querySelector('.free');
    const c = {
      i, d, row, pan, panIn, free, dot: wrap.querySelector('.dot'),
      sz: line(wrap.querySelector('.sz')), file: line(wrap.querySelector('.file'), 36), btn: line(wrap.querySelector('.free-in'), 36),
      queue: d.files.slice(), size: d.size, state: 'idle',
      W: S(0), H: S(1), O: S(1), P: S(0), D: S(1),
    };
    tune(c.W, ...T.soft); tune(c.H, ...T.pop); tune(c.O, ...T.fade); tune(c.P, ...T.soft); tune(c.D, ...T.pop);
    return c;
  });

  const gb = v => `${v.toFixed(1)} GB`;
  function showFile(c) {
    const f = c.queue[0];
    if (f) c.file.set(f[0], `<b>${f[0]}</b><em>${f[1]}</em>`);
    else c.file.set('tidy', '<b>All tidy</b><em>Nothing big left</em>');
    c.free.style.visibility = f ? '' : 'hidden';
  }
  function setBtn(c, s, n) {
    c.state = s;
    c.free.classList.toggle('is-done', s === 'done');
    if (s === 'idle') { const f = c.queue[0]; c.btn.set('idle' + (f ? f[2] : ''), f ? `Free ${gb(f[2])}` : 'Free up'); c.free.setAttribute('aria-label', f ? `Free ${gb(f[2])}` : 'Free up'); }
    if (s === 'busy') { c.btn.set('busy', '<span class="spin" aria-hidden="true"></span>'); c.free.setAttribute('aria-label', 'Freeing space'); }
    if (s === 'done') { c.btn.set('done' + n, `${CHECK}${n.toFixed(1)} GB back`); c.free.setAttribute('aria-label', `${gb(n)} freed`); }
  }
  function sum() { return C.reduce((a, c) => a + c.size, 0); }
  function refresh(first) {
    C.forEach(c => { c.W.t = c.size; if (first) c.W.x = 0; c.sz.set(c.size.toFixed(1), gb(c.size)); });
    const t = sum(); total.set(t); totalSr.textContent = `${gb(t)} of 128 GB used`;
  }

  // ---------- pick ----------
  let sel = -1, clock = 0, userUntil = (window.BLIP_LIVE ? 1e9 : 0);
  function pick(i) {
    if (i === sel) return;
    sel = i;
    HT.t = i * 44; HH.t = C[i].queue.length ? 94 : 44;
    C.forEach(c => {
      const on = c.i === i;
      c.row.setAttribute('aria-expanded', on);
      c.free.tabIndex = on && c.queue.length ? 0 : -1;
      c.P.t = on && c.queue.length ? 1 : 0; c.H.t = 1; c.O.t = on ? 1 : .32;
      if (on) { c.D.x = .4; c.H.x = Math.min(c.H.x, .5); }
    });
  }
  C.forEach(c => {
    c.row.addEventListener('click', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8); press(c.row); pick(c.i); });
    c.free.addEventListener('click', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8); freeUp(c); });
  });
  cats.addEventListener('keydown', e => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key) || !e.target.classList.contains('row')) return;
    e.preventDefault(); userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8);
    const n = (sel + (e.key === 'ArrowDown' ? 1 : C.length - 1)) % C.length; pick(n); C[n].row.focus();
  });

  // ---------- free up ----------
  function freeUp(c) {
    if (c.state !== 'idle' || !c.queue.length) return;
    press(c.free); setBtn(c, 'busy');
    after(.9, () => {
      const f = c.queue.shift();
      c.size = Math.round((c.size - f[2]) * 10) / 10;
      refresh(); setBtn(c, 'done', f[2]);
      c.H.x = .7;                                   // the part gives a little squeeze as it shrinks
      // the job is done: the file row folds away for good, the highlight closes onto the row
      after(1.1, () => { c.P.t = 0; c.free.tabIndex = -1; if (sel === c.i) HH.t = 44; });
      after(1.6, () => { showFile(c); setBtn(c, 'idle'); });
    });
  }
  function refill() {
    C.forEach(c => { c.queue = c.d.files.slice(); c.size = c.d.size; showFile(c); if (c.state === 'idle') setBtn(c, 'idle'); });
    refresh();
    const c = C[sel]; c.P.t = 1; c.free.tabIndex = 0; HH.t = 94;
  }

  C.forEach(c => { showFile(c); setBtn(c, 'idle'); });
  refresh(true);
  pick(0);
  C.forEach(c => { c.P.x = c.P.t; c.O.x = c.O.t; c.H.x = c.H.t; c.D.x = 1; });
  HT.x = HT.t;

  // idle: walk the parts, free something now and then, refill when it got small
  let beat = 0;
  function auto() {
    if (clock >= userUntil) {
      beat++;
      const c = C[sel];
      if (C.every(x => !x.queue.length && x.state === 'idle')) refill();
      else if (beat % 2 === 0 && c.queue.length && c.state === 'idle') freeUp(c);
      else if (c.state === 'idle') pick((sel + 1) % C.length);
    }
    after(beat % 2 === 0 ? 3.4 : 2.2, auto);
  }
  after(1.6, auto);

  let spin = 0;
  Motion.register({
    frame(dt) {
      clock += dt; spin += dt; total.step(dt); step(HT, dt); step(HH, dt);
      C.forEach(c => { [c.W, c.H, c.O, c.P, c.D].forEach(s => step(s, dt)); c.sz.step(dt); c.file.step(dt); c.btn.step(dt); });
    },
    render() {
      total.render();
      hl.style.transform = `translateY(${HT.x.toFixed(2)}px)`; hl.style.height = HH.x.toFixed(2) + 'px';
      const bw = bar.clientWidth, k = bw / CAP;
      let x = 0;
      C.forEach((c, j) => {
        const w = Math.max(0, c.W.x * k), seg = segs[j];
        seg.style.width = Math.max(0, w - 3).toFixed(2) + 'px';
        seg.style.transform = `translateX(${x.toFixed(2)}px) scaleY(${clamp(.86 + .14 * c.H.x, .5, 1.1).toFixed(4)})`;
        seg.style.opacity = clamp(c.O.x, 0, 1).toFixed(3);
        x += w;
        const p = clamp(c.P.x, 0, 1.06);
        c.pan.style.height = (50 * p).toFixed(2) + 'px';
        c.panIn.style.opacity = clamp(c.P.x * 1.8 - .8, 0, 1).toFixed(3);
        c.panIn.style.transform = `translateY(${((1 - clamp(c.P.x, 0, 1)) * -8).toFixed(2)}px)`;
        c.dot.style.transform = `scale(${Math.max(0, c.D.x).toFixed(4)})`;
        c.sz.render(); c.file.render(); c.btn.render();
        const sp = c.free.querySelector('.spin'); if (sp) sp.style.transform = `rotate(${(spin * 470 % 360).toFixed(1)}deg)`;
      });
    },
  });
})();
