// Cookie Bite
// Accept eats the cookie: three bites in a row, each one a cut in the cookie's
// mask that pops open on a spring, with teeth marks, a wobble and crumbs that
// fall with weight; then the last piece is gone. No thanks flicks it: it rolls
// off the edge of the card and drops. After either, the banner's width, height
// and corners spring down to a one-line note with a check that draws itself,
// and a moment later it opens again with a fresh cookie dropped on the plate.
(() => {
  const { S, tune, step, clamp, spring, after } = Motion;
  const $ = id => document.getElementById(id);
  const banner = $('banner'), body = $('body'), cookie = $('cookie'), bitesG = $('bites'), crumbsEl = $('crumbs');
  const yes = $('yes'), no = $('no'), done = $('done'), msg = $('msg'), tick = $('tick');
  const NS = 'http://www.w3.org/2000/svg';

  const T = { pop: spring('--spring-pop', '520 16'), settle: spring('--spring-settle', '280 22'), soft: spring('--spring-soft', '260 24'), fade: spring('--spring-fade', '420 32') };
  // three bites, each a round cut on the rim with three teeth marks on its inner edge
  const BITES = [-42, 28, 196].map(a => {
    const r = a * Math.PI / 180, cx = 32 + Math.cos(r) * 30, cy = 32 + Math.sin(r) * 30;
    const parts = [[cx, cy, 13]];
    [-52, 0, 52].forEach(t => { const q = r + Math.PI + t * Math.PI / 180; parts.push([cx + Math.cos(q) * 11.5, cy + Math.sin(q) * 11.5, 5.2]); });
    const els = parts.map(() => bitesG.appendChild(document.createElementNS(NS, 'circle')));
    const s = S(0, 700, 22); tune(s, 700, 22);
    return { parts, els, s, x: cx, y: cy, a: r };
  });
  const crumbs = Array.from({ length: 18 }, () => ({ el: crumbsEl.appendChild(document.createElement('i')), life: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0 }));
  let ci = 0;

  const M = S(0, ...T.soft);                   // 0 banner, 1 note
  const WW = S(0, ...T.soft), HH = S(0, 230, 22);
  const CS = S(1, ...T.pop);                   // cookie scale
  const CR = S(0, 190, 9);                     // cookie wobble
  const CY = S(0, ...T.settle);                // cookie dropping onto the plate
  const PY = S(1, ...T.pop), PN = S(1, ...T.pop);   // button presses
  const TK = S(0, 160, 20);                    // the check drawing itself
  [[M, T.soft], [WW, T.soft], [HH, [230, 22]], [CS, T.pop], [CR, [190, 9]], [CY, T.settle], [PY, T.pop], [PN, T.pop], [TK, [160, 20]]].forEach(([s, t]) => tune(s, ...t));

  let W0 = 0, H0 = 0, W1 = 0, busy = false, flick = null, clock = 0, userUntil = (window.BLIP_LIVE ? 1e9 : 0), turn = 0;

  function measure() {
    W0 = Math.min(340, document.body.clientWidth - 32);
    body.style.width = W0 + 'px';
    H0 = body.offsetHeight; W1 = done.offsetWidth;
    WW.t = M.t ? W1 : W0; HH.t = M.t ? 44 : H0;
    if (!WW.x) { WW.x = WW.t; HH.x = HH.t; }
  }
  measure();
  addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  function spray(x, y, n, power) {             // crumbs, in the cookie's own 64 box
    for (let i = 0; i < n; i++) {
      const c = crumbs[ci++ % crumbs.length], a = Math.random() * Math.PI * 2;
      c.life = .75 + Math.random() * .35; c.x = x - 32; c.y = y - 32;
      c.vx = Math.cos(a) * power * (.4 + Math.random()); c.vy = -Math.abs(Math.sin(a)) * power * (.6 + Math.random()) - 40;
      c.r = 0; c.vr = (Math.random() - .5) * 900;
    }
  }
  function bite(i) {
    const b = BITES[i];
    b.s.t = 1; CR.v += (i % 2 ? -1 : 1) * 520; CS.x = .86;
    spray(b.x, b.y, 5, 150);
  }
  function fold(text, ok) {
    msg.textContent = text; done.classList.toggle('is-yes', ok);
    W1 = done.offsetWidth;
    M.t = 1; WW.t = W1; HH.t = 44; TK.x = 0; TK.t = 0;
    after(.28, () => { TK.t = 1; });
    after(2.1, open);
  }
  function open() {
    BITES.forEach(b => { b.s.x = b.s.t = 0; b.s.v = 0; });
    flick = null; CS.x = .4; CS.t = 1; CS.v = 0; CR.x = CR.v = 0; CY.x = -46; CY.v = 0; CY.t = 0;
    M.t = 0; WW.t = W0; HH.t = H0;
    after(.5, () => { busy = false; });
  }
  function accept() {
    if (busy) return; busy = true; PY.x = .92;
    [0, 1, 2].forEach(i => after(.1 + i * .27, () => bite(i)));
    after(.1 + 3 * .27, () => { tune(CS, 600, 34); CS.t = 0; spray(32, 32, 6, 110); });
    after(1.2, () => { tune(CS, ...T.pop); fold('Cookies accepted', true); });
  }
  function decline() {
    if (busy) return; busy = true; PN.x = .92;
    flick = { x: 0, y: 0, vx: -60, vy: 0 };     // rolls off the left edge of the card, then drops
    after(.8, () => fold('Essentials only', false));
  }
  yes.addEventListener('click', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8); accept(); });
  no.addEventListener('click', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8); decline(); });

  // idle: accept, then decline, and round again
  (function auto() {
    if (clock >= userUntil && !busy) (turn++ % 2 ? decline : accept)();
    after(1.5, auto);
  })();

  Motion.register({
    frame(dt) {
      clock += dt;
      [M, WW, HH, CS, CR, CY, PY, PN, TK].forEach(s => step(s, dt));
      BITES.forEach(b => step(b.s, dt));
      if (flick) {
        flick.vx -= 620 * dt; flick.x += flick.vx * dt;
        if (flick.x < -46) { flick.vy += 1500 * dt; flick.y += flick.vy * dt; }
      }
      crumbs.forEach(c => {
        if (c.life <= 0) return;
        c.life -= dt; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt;
      });
    },
    render() {
      const m = clamp(M.x, 0, 1);
      banner.style.width = WW.x.toFixed(1) + 'px'; banner.style.height = HH.x.toFixed(1) + 'px';
      banner.style.transform = `translate(${(-WW.x / 2).toFixed(1)}px,${(-HH.x / 2).toFixed(1)}px)`;
      banner.style.borderRadius = Math.min(24, HH.x / 2).toFixed(1) + 'px';
      body.style.opacity = clamp(1 - m * 2.2, 0, 1).toFixed(3);
      body.style.transform = `translate(${((WW.x - W0) / 2).toFixed(1)}px,${((HH.x - H0) / 2).toFixed(1)}px)`;
      body.style.pointerEvents = m > .1 ? 'none' : 'auto';
      banner.style.overflow = M.t || m > .01 ? 'hidden' : 'visible';   // open, the cookie and its crumbs may leave the card; folding, nothing may
      const d = clamp(m * 2.2 - 1.2, 0, 1);
      done.style.opacity = d.toFixed(3);
      done.style.transform = `translate(-50%,-50%) translateY(${((1 - d) * 8).toFixed(2)}px)`;
      tick.style.strokeDashoffset = (1 - clamp(TK.x, 0, 1)).toFixed(4);
      BITES.forEach(b => b.parts.forEach((p, i) => {
        const k = Math.max(0, b.s.x);
        b.els[i].setAttribute('cx', p[0].toFixed(2)); b.els[i].setAttribute('cy', p[1].toFixed(2)); b.els[i].setAttribute('r', (p[2] * k).toFixed(2));
      }));
      const fx = flick ? flick.x : 0, fy = flick ? flick.y : 0;
      cookie.style.transform = `translate(${fx.toFixed(1)}px,${(fy + CY.x).toFixed(1)}px) rotate(${(CR.x * .012 + fx / 28).toFixed(4)}rad) scale(${Math.max(0, CS.x).toFixed(4)})`;
      crumbs.forEach(c => {
        const o = c.life <= 0 ? 0 : Math.min(1, c.life * 3);
        c.el.style.opacity = o.toFixed(2);
        if (o) c.el.style.transform = `translate(${(32 + c.x).toFixed(1)}px,${(32 + c.y).toFixed(1)}px) rotate(${c.r.toFixed(0)}deg)`;
      });
      yes.style.transform = `scale(${PY.x.toFixed(4)})`; no.style.transform = `scale(${PN.x.toFixed(4)})`;
    },
  });
})();
