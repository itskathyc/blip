// Date Range (snap + fade)
// Nothing sweeps across the days. Every mark (the band and each end dot) is a
// layer with one fade value, eased out over FADE seconds, the same way in and
// out. Picking check-out fades the whole band in where it is (with a tiny lift
// in height) and opens the check-out dot as a circle that carries its own
// number; clearing plays the same thing backwards. While you choose, a light
// band follows the pointer at once. Day text turns with the band (a colour
// transition of the same length and curve) or under the dot (the dot carries
// its own dark number, so the switch is exactly where it covers). Footer text
// changes once per pick. Months slide sideways; the grid's height follows.
(() => {
  const { S, tune, step, clamp, spring, after } = Motion;
  const $ = id => document.getElementById(id);
  const view = $('view'), prev = $('prev'), next = $('next'), sr = $('sr'), chip = $('chip');
  const T = { fade: spring('--spring-fade', '420 32'), soft: spring('--spring-soft', '260 24'), push: [420, 41] };
  const mk = (x, t) => { const s = S(x, ...t); tune(s, ...t); return s; };
  const f2 = n => n.toFixed(2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FADE = .19, PREVIEW = .5, CAP = 18, CH = 40, R = 18;
  let clock = 0;

  // one fade value, same time both ways: going in it eases out, going out it is the same move played
  // backwards (eases in), so a dot or band never lingers as a small leftover at the end
  const out = u => 1 - Math.pow(1 - u, 3), inn = u => u * u * u;
  const F = (v = 0) => ({ from: v, to: v, t0: -1e3 });
  const val = f => { const u = reduce ? 1 : clamp((clock - f.t0) / FADE, 0, 1); return f.from + (f.to - f.from) * (f.to >= f.from ? out(u) : inn(u)); };
  const fadeTo = (f, to) => { if (f.to === to) return; f.from = val(f); f.to = to; f.t0 = clock; };
  const snap = (f, v) => { f.from = f.to = v; f.t0 = -1e3; };
  const done = f => clock - f.t0 >= FADE;
  // CSS colour transitions run on real time: keep them as long as FADE in slow-mo too
  const syncFade = () => document.documentElement.style.setProperty('--fade', (FADE / Motion.timeScale).toFixed(3) + 's');
  syncFade(); Motion.onSlow(syncFade);

  // text roll; a new text during a roll replaces the incoming one instead of restarting (no jump back)
  function roller(el) {
    const a = el.appendChild(document.createElement('span')), b = el.appendChild(document.createElement('span'));
    const P = mk(0, T.fade); let cur = a, old = b, dir = 1;
    return {
      set(t, d = 1) {
        if (cur.textContent === t) return;
        if (P.x > .02 && cur.textContent) { cur.textContent = t; return; }
        dir = d; old.textContent = t; [cur, old] = [old, cur]; P.x = P.t = 1; P.v = 0; P.t = 0;
      },
      put(t) { cur.textContent = t; old.textContent = ''; P.x = P.t = P.v = 0; },
      frame: dt => step(P, dt),
      render() {
        const p = clamp(P.x, 0, 1);
        cur.style.transform = `translateY(${f2(p * 100 * dir)}%)`; cur.style.opacity = (1 - p).toFixed(3); cur.style.filter = `blur(${f2(p * 2)}px)`; cur.style.visibility = 'visible';
        old.style.transform = `translateY(${f2((p - 1) * 100 * dir)}%)`; old.style.opacity = p.toFixed(3); old.style.filter = `blur(${f2((1 - p) * 2)}px)`;
        old.style.visibility = p < .002 ? 'hidden' : 'visible';
      },
    };
  }
  const title = roller($('title')), sum = roller($('sum')), nights = roller($('nights'));

  // only 30-day months that fit in 5 rows, so the card never changes height: June and September 2026, April 2027. Today is June 3.
  // day numbers count real days from June 1 2026, so nights stay right across the gap between months
  const BASE = Date.UTC(2026, 5, 1);
  const MONTHS = [[2026, 5], [2026, 8], [2027, 3]].map(([y, m]) => {
    const d0 = new Date(Date.UTC(y, m, 1)), len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return { name: d0.toLocaleString('en', { month: 'long', timeZone: 'UTC' }), short: d0.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), offset: (d0.getUTCDay() + 6) % 7, len };
  });
  MONTHS.forEach((M, i) => { const [y, m] = [[2026, 5], [2026, 8], [2027, 3]][i]; M.year = y; M.first = Math.round((Date.UTC(y, m, 1) - BASE) / 864e5); });
  const TODAY = 2;
  const monthOf = d => MONTHS.findIndex(M => d >= M.first && d < M.first + M.len);
  const label = d => { const M = MONTHS[monthOf(d)]; return M.short + ' ' + (d - M.first + 1); };

  // state: a = check-in, b = check-out, hover = preview end; marks = what is drawn
  let a = null, b = null, hover = null, mode = 'idle', drag = false, mi = 0, active = null, userUntil = (window.BLIP_LIVE ? 1e9 : 0), run = 0;
  const bands = [];   // { a, b, f, live }  live = the current one, others are fading out
  const dots = [];    // { d, f, role }     role 'a' | 'b' | null (fading out)
  const H = mk(5 * CH, T.soft), CHIP = F(0);
  const live = [];

  function band() { return bands.find(x => x.live); }
  function killBand() { const x = band(); if (x) { x.live = false; fadeTo(x.f, 0); } }
  function setPreview(e) {        // light band from a to e, follows at once
    let x = band();
    if (e === null || e <= a) { if (x && x.f.to !== 1) { x.live = false; snap(x.f, 0); } return; }
    if (!x) { x = { a, b: e, f: F(0), live: true }; bands.push(x); }
    x.a = a; x.b = e; snap(x.f, PREVIEW);
  }
  function commitBand() {          // full band fades in where it is
    let x = band();
    if (!x) { x = { a, b, f: F(0), live: true }; bands.push(x); }
    x.a = a; x.b = b; fadeTo(x.f, 1);
  }
  function setDot(role, d) {
    const m = dots.find(x => x.role === role);
    if (m && m.d === d) { fadeTo(m.f, 1); return; }
    if (m) { m.role = null; fadeTo(m.f, 0); }
    if (d === null) return;
    // the same day fading out comes back from where it is, never two circles on one day
    let n = dots.find(x => x.role === null && x.d === d);
    if (!n) { n = { d, f: F(0), role }; dots.push(n); }
    n.role = role; fadeTo(n.f, 1);
  }

  function texts() {
    if (a === null) sum.set('Select check-in');
    else if (b === null) sum.set(label(a) + ' · Check-out?');
    else { const same = monthOf(a) === monthOf(b); sum.set(label(a) + ' – ' + (same ? b - MONTHS[monthOf(b)].first + 1 : label(b))); }
    // the chip rolls its number only while it is showing; hidden, it takes the new text before it fades in
    if (b !== null) { const n = b - a, t = n + (n === 1 ? ' night' : ' nights'); if (val(CHIP) < .02) nights.put(t); else nights.set(t); fadeTo(CHIP, 1); } else fadeTo(CHIP, 0);
    paint();
  }

  function build(i) {
    const M = MONTHS[i], el = view.appendChild(document.createElement('div')); el.className = 'month';
    const rows = Math.ceil((M.offset + M.len) / 7);
    const bl = el.appendChild(document.createElement('div')); bl.className = 'layer';
    const cells = Array.from({ length: M.len }, (_, k) => {
      const e = el.appendChild(document.createElement('div')); e.className = 'day'; e.textContent = k + 1;
      const d = M.first + k; e.setAttribute('role', 'gridcell'); e.setAttribute('aria-label', label(d));
      if (d < TODAY) e.classList.add('past'); if (d === TODAY) e.classList.add('today');
      return { e, d, col: (M.offset + k) % 7, row: Math.floor((M.offset + k) / 7) };
    });
    const dl = el.appendChild(document.createElement('div')); dl.className = 'layer';
    return { M, el, rows, bl, dl, bandEls: [], dotEls: [], cells, X: mk(0, T.push), A: mk(1, T.push) };
  }
  const cw = () => view.clientWidth / 7;
  const place = o => { const w = cw(); o.cells.forEach(c => { c.e.style.width = f2(w) + 'px'; c.e.style.transform = `translate(${f2(c.col * w)}px,${c.row * CH}px)`; }); };
  const track = (o, d) => (o.M.offset + d - o.M.first) * cw() + cw() / 2;
  // day text: dark inside the committed band, switched in the same frame its fade starts
  function paint() {
    const x = band(), on = x && x.f.to === 1;
    live.forEach(o => o.cells.forEach(c => c.e.classList.toggle('in', !!on && c.d >= x.a && c.d <= x.b)));
  }

  function go(i, dir) {
    if (i < 0 || i >= MONTHS.length || i === mi) return;
    const old = active, W = view.clientWidth; old.X.t = -dir * W; old.A.t = 0;
    after(.9, () => { old.el.remove(); live.splice(live.indexOf(old), 1); });
    mi = i; active = build(i); live.push(active); place(active); paint();
    active.X.x = old.X.x + dir * W; active.X.t = 0; active.X.v = old.X.v; active.A.x = .4; active.A.t = 1; active.A.v = 0;
    H.t = 5 * CH; title.set(MONTHS[i].name + ' ' + MONTHS[i].year, dir);
    prev.disabled = mi === 0; next.disabled = mi === MONTHS.length - 1;
  }
  prev.onclick = e => { if (e.isTrusted) touch(); go(mi - 1, -1); };
  next.onclick = e => { if (e.isTrusted) touch(); go(mi + 1, 1); };

  // input: tap check-in then check-out, or drag; tap check-in again to clear
  const dayAt = e => {
    const r = view.getBoundingClientRect(), w = cw(), col = Math.floor((e.clientX - r.left - active.X.x) / w), row = Math.floor((e.clientY - r.top) / CH);
    const c = active.cells.find(c => c.col === col && c.row === row); return c && c.d >= TODAY ? c.d : null;
  };
  function clear() {
    killBand(); setDot('a', null); setDot('b', null);
    a = b = hover = null; mode = 'idle'; drag = false; texts(); sr.textContent = 'Dates cleared';
  }
  function commit(d) {
    b = d; hover = null; mode = 'done'; drag = false;
    commitBand(); setDot('b', b); texts();
    sr.textContent = label(a) + ' to ' + label(b) + ', ' + (b - a) + (b - a === 1 ? ' night' : ' nights');
  }
  function down(d) {
    if (d === null) return;
    if (mode !== 'idle' && d === a) { clear(); return; }
    if (mode === 'end' && d > a) { commit(d); return; }
    killBand(); setDot('b', null);
    a = d; b = null; hover = null; mode = 'end'; drag = true; setDot('a', a); texts();
    sr.textContent = 'Check-in ' + label(a);
  }
  function move(d) { if (mode !== 'end' || d === hover) return; hover = d; setPreview(d); }
  function up() { if (!drag) return; drag = false; if (mode === 'end' && hover !== null && hover > a) commit(hover); }
  const touch = (s = 8) => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + s); run++; };
  view.addEventListener('pointerdown', e => { touch(); view.setPointerCapture(e.pointerId); down(dayAt(e)); });
  view.addEventListener('pointermove', e => {
    if (!drag && !(e.pointerType === 'mouse' && mode === 'end')) return;
    userUntil = Math.max(userUntil, clock + 4); run++;
    move(dayAt(e));
  });
  view.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse' && mode === 'end') move(null); });
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);

  // idle demo: tap check-in, glide a preview, tap check-out, tap check-in to clear.
  // Each step checks it still owns the stage; the loop itself always goes on.
  let cyc = 0;
  function demo() {
    if (clock < userUntil) { after(.5, demo); return; }
    const id = ++run, c = cyc++, ok = () => id === run && clock >= userUntil;
    let t = .2; const at = (dt, fn) => { t += dt; after(t, () => ok() && fn()); };
    const flip = c % 3 === 2, m = flip ? (mi === 0 ? 1 : 0) : mi;
    if (flip) at(.1, () => go(m, m > mi ? 1 : -1));
    if (mode !== 'idle') at(.3, clear);
    const lo = Math.max(TODAY, MONTHS[m].first) + 3 + (c * 5) % 9, len = 4 + (c * 3) % 8;
    at(.7, () => { down(lo); drag = false; });
    for (let k = 1; k <= len; k++) at(.07, () => move(lo + k));
    at(.5, () => down(lo + len));
    at(2.6, () => down(lo));
    after(t + 1.4, demo);
  }

  active = build(0); live.push(active); place(active); H.x = H.t = 5 * CH;
  title.set('June 2026'); texts(); prev.disabled = true;
  addEventListener('resize', () => live.forEach(place));
  after(.9, demo);

  Motion.register({
    frame(dt) {
      clock += dt; step(H, dt); title.frame(dt); sum.frame(dt); nights.frame(dt);
      live.forEach(o => { step(o.X, dt); step(o.A, dt); });
      for (let i = bands.length - 1; i >= 0; i--) if (!bands[i].live && done(bands[i].f) && val(bands[i].f) < .001) bands.splice(i, 1);
      for (let i = dots.length - 1; i >= 0; i--) if (dots[i].role === null && done(dots[i].f)) dots.splice(i, 1);
    },
    render() {
      view.style.height = f2(H.x) + 'px';
      const cp = val(CHIP); chip.style.opacity = cp.toFixed(3); chip.style.transform = `scale(${f2(.9 + .1 * cp)})`;
      title.render(); sum.render(); nights.render();
      const w = cw(), rowLen = 7 * w;
      live.forEach(o => {
        o.el.style.transform = `translateX(${f2(o.X.x)}px)`; o.el.style.opacity = clamp(o.A.x, 0, 1).toFixed(3);
        const m0 = o.M.offset * w, m1 = (o.M.offset + o.M.len) * w;
        // bands: one element per row per layer, cut to this month's days
        bands.forEach((x, i) => {
          const els = o.bandEls[i] || (o.bandEls[i] = Array.from({ length: o.rows }, () => { const e = o.bl.appendChild(document.createElement('span')); e.className = 'band'; return e; }));
          const al = val(x.f), sy = .9 + .1 * clamp(al / PREVIEW, 0, 1);
          const lo0 = track(o, x.a) - CAP, hi0 = track(o, x.b) + CAP, lo = Math.max(lo0, m0), hi = Math.min(hi0, m1);
          els.forEach((e, r) => {
            const r0 = r * rowLen, l = Math.max(lo, r0 + 2), rr = Math.min(hi, r0 + rowLen - 2);
            if (al < .002 || rr - l < 1) { e.style.opacity = 0; return; }
            e.style.opacity = al.toFixed(3); e.style.width = f2(rr - l) + 'px';
            e.style.transform = `translate(${f2(l - r0)}px,${r * CH + 2}px) scaleY(${sy.toFixed(4)})`;
            const capL = l === lo0 ? CAP : 8, capR = rr === hi0 ? CAP : 8;
            e.style.borderRadius = `${capL}px ${capR}px ${capR}px ${capL}px`;
          });
        });
        for (let i = bands.length; i < o.bandEls.length; i++) o.bandEls[i].forEach(e => { e.style.opacity = 0; });
        // dots: a circle that opens from its centre and carries its own number
        dots.forEach((x, i) => {
          const e = o.dotEls[i] || (o.dotEls[i] = o.dl.appendChild(document.createElement('span')));
          e.className = 'dot' + (x.d === TODAY ? ' today' : '');
          const p = val(x.f), k = x.d - o.M.first;
          if (p < .002 || k < 0 || k >= o.M.len) { e.style.visibility = 'hidden'; return; }
          const n = String(k + 1); if (e.textContent !== n) e.textContent = n;
          const x0 = track(o, x.d), row = Math.floor(x0 / rowLen);
          e.style.visibility = 'visible';
          e.style.transform = `translate(${f2(x0 - row * rowLen)}px,${row * CH + CH / 2}px)`;
          e.style.clipPath = `circle(${f2(R * p)}px at 50% 50%)`;
        });
        for (let i = dots.length; i < o.dotEls.length; i++) o.dotEls[i].style.visibility = 'hidden';
      });
    },
  });
})();
