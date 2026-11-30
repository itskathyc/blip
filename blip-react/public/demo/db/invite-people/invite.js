// Invite People
// Faces live in slots: each has an x spring (its slot), a scale spring (pop
// in / shrink out) and a lift spring (hover). A new invite takes slot 0, so
// the moment it is sent every face slides one slot right and a gap opens at
// the front for it. The flight runs on the clock: 0-.3s the text leaves the
// field as a pill (the field clears under it), the pill narrows to a circle
// while the words blur out; then the face pops inside the circle and it arcs
// into the gap (.3-.95s), lands with a squash and becomes the real face.
// Hover a face: it lifts, its neighbours lean away, the count rolls to its
// name and a cross fades in; click takes it out. Past five faces the rest
// fold into a +N bubble whose number rolls. The button rolls to Sent on a
// green fill, then back. A bad address shakes the form and blushes red.
(() => {
  const { S, tune, step, clamp, spring, after, cancel } = Motion;
  const $ = id => document.getElementById(id);
  const stackEl = $('stack'), form = $('form'), mail = $('mail'), go = $('go'), more = $('more');
  const T = { pop: spring('--spring-pop', '520 16'), soft: spring('--spring-soft', '260 24'), fade: spring('--spring-fade', '420 32'), settle: spring('--spring-settle', '280 22') };
  const GAP = 28, MAXF = 5;
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function roll(el, h) {
    let items = [], cur = null;
    return {
      set(w, html) {
        if (w === cur) return;
        const up = cur == null ? 0 : 1;
        items.forEach(o => { o.y.t = -h; o.o.t = 0; o.dead = true; tune(o.y, 680, 40); });
        const sp = document.createElement('span'); if (html) sp.innerHTML = html; else sp.textContent = w; el.appendChild(sp);
        const o = { el: sp, y: S(up * h), o: S(up ? 0 : 1) };
        tune(o.y, ...T.fade); tune(o.o, ...T.fade); o.y.t = 0; o.o.t = 1; items.push(o); cur = w;
      },
      step(dt) { items.forEach(o => { step(o.y, dt); step(o.o, dt); }); items = items.filter(o => { if (o.dead && o.o.x < .02) { o.el.remove(); return false; } return true; }); },
      render() { items.forEach(o => { o.el.style.transform = `translateY(${o.y.x.toFixed(2)}px)`; const v = clamp(o.o.x, 0, 1); o.el.style.opacity = v.toFixed(3); o.el.style.filter = v > .98 ? '' : `blur(${((1 - v) * 2).toFixed(2)}px)`; }); },
    };
  }
  const cnt = roll($('cnt'), 18), moreN = roll($('moreN'), 34), goL = roll($('goL'), 20);
  goL.set('Invite');

  let members = [], flyers = [], clock = 0, userUntil = (window.BLIP_LIVE ? 1e9 : 0), avNext = 4, hover = null, goJob = null, badJob = null;
  const SH = S(0), MO = S(0), MX = S(MAXF * GAP);
  tune(SH, 700, 12); tune(MO, ...T.pop); tune(MX, ...T.soft);

  const live = () => members.filter(m => !m.out);
  function member(name, av, at = live().length, instant = false) {
    const b = document.createElement('button'); b.className = 'm'; b.type = 'button';
    b.innerHTML = `<span class="av" data-av="${av}"></span><span class="x">${X}</span>`; stackEl.appendChild(b);
    const m = { b, name, av, X: S(at * GAP), K: S(instant ? 1 : .001), L: S(0), out: false };
    tune(m.X, ...T.soft); tune(m.K, ...T.pop); tune(m.L, ...T.settle); m.K.t = 1;
    b.addEventListener('click', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8); remove(m); });
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setHover(m); });
    b.addEventListener('pointerleave', () => { if (hover === m) setHover(null); });
    b.addEventListener('focus', () => setHover(m)); b.addEventListener('blur', () => { if (hover === m) setHover(null); });
    const l = live(); members.splice(members.indexOf(l[at]) > -1 ? members.indexOf(l[at]) : members.length, 0, m);
    relayout(); return m;
  }
  function setHover(m) { hover = m; userUntil = Math.max(userUntil, clock + 4); count(); }
  function remove(m) {
    if (m.out) return; m.out = true; m.K.t = 0; m.L.t = 0; m.b.tabIndex = -1; m.b.style.pointerEvents = 'none';
    if (hover === m) hover = null; relayout();
  }
  function count() {
    const n = live().length + flyers.length;
    if (hover && !hover.out) cnt.set("r:" + hover.name, `Remove ${hover.name.split(" ")[0]}`);
    else cnt.set(n === 1 ? '1 person' : `${n} people`);
  }
  function relayout(open = 0) {
    const l = live();
    l.forEach((m, i) => {
      const shown = i + open < MAXF;
      m.X.t = (i + open) * GAP; m.K.t = shown ? 1 : 0; m.b.style.zIndex = 20 - i;
      m.b.tabIndex = shown ? 0 : -1; m.b.setAttribute('aria-label', `${m.name}. Remove`);
    });
    const extra = l.length + open - MAXF;
    MO.t = extra > 0 ? 1 : 0; if (extra > 0) moreN.set('+' + extra);
    MX.t = Math.min(MAXF, l.length + open) * GAP;
    count();
  }
  [['Lina Haddad', 2], ['Omar Said', 9], ['Maya Lin', 1]].forEach(([n, a]) => member(n, a, undefined, true));

  const ok = v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v);
  function bad() {
    SH.v += 420; form.classList.add('is-bad');
    if (badJob) cancel(badJob); badJob = after(.9, () => form.classList.remove('is-bad'));
  }
  function invite(v) {
    v = v.trim();
    if (!ok(v)) return bad();
    const b = document.body.getBoundingClientRect(), r = mail.getBoundingClientRect(), s = stackEl.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'fly';
    const av = avNext; do { avNext = avNext % 12 + 1; } while ([2, 9, 1].includes(avNext));
    el.innerHTML = `<span class="tx"></span><span class="av" data-av="${av}"></span>`; el.firstChild.textContent = v; document.body.appendChild(el);
    const tw = el.firstChild.offsetWidth;
    const name = v.split('@')[0].split(/[._-]/).map(p => p.replace(/^./, c => c.toUpperCase())).join(' ');
    flyers.push({ el, v, name, av, t: 0, x0: r.left - b.left + 4, y0: r.top - b.top + 5, x1: s.left - b.left + 3, y1: s.top - b.top + 5, w0: Math.min(r.width - 8, tw + 24) });
    mail.value = ''; relayout(flyers.length);                         // open the gap at the front now
    go.classList.add('is-sent'); goL.set('Sent', `${CHECK}Sent`);
    if (goJob) cancel(goJob); goJob = after(1.5, () => { go.classList.remove('is-sent'); goL.set('Invite'); });
  }
  form.addEventListener('submit', e => { e.preventDefault(); userUntil = (window.BLIP_LIVE ? 1e9 : clock + 10); invite(mail.value); });
  mail.addEventListener('input', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 10); form.classList.remove('is-bad'); });
  mail.addEventListener('focus', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 10); });

  // press dip on every button (the scale property, so it stacks on render transforms)
  const ease0 = 'cubic-bezier(.23,1,.32,1)';
  document.body.addEventListener('pointerdown', e => {
    const bt = e.target.closest && e.target.closest('button'); if (!bt) return;
    bt._pa && bt._pa.cancel(); bt._pa = bt.animate([{ scale: '1' }, { scale: '.94' }], { duration: 120, easing: ease0, fill: 'forwards' });
    const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); bt._pa && bt._pa.cancel(); bt._pa = bt.animate([{ scale: '.94' }, { scale: '1' }], { duration: 220, easing: ease0 }); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  const tapGo = () => go.animate([{ scale: '1' }, { scale: '.94' }, { scale: '1' }], { duration: 300, easing: ease0 });

  // idle: invite a few (one with a typo), hover a face, take people out again
  const MAILS = ['sami@studio.co', 'nour@acme', 'nour@acme.io', 'karim.n@hey.com'];
  let mi = 0;
  function auto() {
    if (clock < userUntil || document.activeElement === mail) { after(1, auto); return; }
    const l = live();
    if (l.length >= 6) {
      setHover(l[1]); userUntil = (window.BLIP_LIVE ? 1e9 : 0);
      after(.9, () => { if (clock < userUntil) return auto(); remove(l[1]); setHover(null); });
      after(1.6, () => { if (clock >= userUntil) remove(l[0]); });
      after(2.2, () => { if (clock >= userUntil) remove(l[2]); });
      after(3.4, auto); return;
    }
    const v = MAILS[mi++ % MAILS.length]; let i = 0;
    (function typeOne() {
      if (clock < userUntil) return after(1, auto);
      if (i < v.length) { mail.value += v[i++]; after(.045 + Math.random() * .05, typeOne); }
      else after(.45, () => {
        if (clock < userUntil) return auto();
        tapGo(); invite(mail.value);
        if (!ok(v)) after(.9, () => { if (clock >= userUntil) mail.value = ''; });
        after(ok(v) ? 1.9 : 1.2, auto);
      });
    })();
  }
  after(1, auto);

  const io = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const out = u => 1 - Math.pow(1 - u, 3);
  Motion.register({
    frame(dt) {
      clock += dt; [SH, MO, MX].forEach(s => step(s, dt)); cnt.step(dt); moreN.step(dt); goL.step(dt);
      const l = live(), hi = hover ? l.indexOf(hover) : -1;
      l.forEach((m, i) => { m.L.t = hi < 0 ? 0 : i === hi ? -5 : (i < hi ? -1 : 1) * Math.max(0, 6 - 2 * Math.abs(i - hi)); });
      members.forEach(m => { step(m.X, dt); step(m.K, dt); step(m.L, dt); });
      members = members.filter(m => { if (m.out && m.K.x < .02) { m.b.remove(); return false; } return true; });
      flyers.forEach(f => { f.t += dt; });
      const landed = flyers.filter(f => f.t >= .95);
      if (landed.length) {
        flyers = flyers.filter(f => f.t < .95);
        landed.forEach(f => { f.el.remove(); const m = member(f.name, f.av, flyers.length, true); m.K.x = .82; m.K.v = 0; m.X.x = m.X.t; });
        relayout(flyers.length);
      }
    },
    render() {
      const l = live(), hi = hover ? l.indexOf(hover) : -1;
      members.forEach(m => {
        const i = l.indexOf(m), lift = i === hi ? m.L.x : 0, side = i === hi ? 0 : m.L.x;
        m.b.style.transform = `translate(${(m.X.x + side).toFixed(1)}px,${lift.toFixed(2)}px) scale(${Math.max(0, m.K.x * (1 + (i === hi ? -m.L.x * .016 : 0))).toFixed(3)})`;
      });
      const mo = Math.max(0, MO.x);
      more.style.transform = `translateX(${MX.x.toFixed(1)}px) scale(${mo.toFixed(3)})`;
      form.style.transform = `translateX(${(SH.x * .5).toFixed(2)}px)`;
      cnt.render(); moreN.render(); goL.render();
      flyers.forEach(f => {
        const a = clamp(f.t / .3, 0, 1), ea = out(a), u = io(clamp((f.t - .3) / .65, 0, 1));
        const w = f.w0 + (34 - f.w0) * io(a);
        const arc = Math.sin(u * Math.PI);
        const x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 - ea * 4 + (f.y1 - f.y0 + 4) * u - arc * 42;
        f.el.style.width = w.toFixed(1) + 'px';
        f.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(1 + arc * .1).toFixed(3)})`;
        const tv = clamp(1 - a * 1.8, 0, 1);
        f.el.firstChild.style.opacity = tv.toFixed(3); f.el.firstChild.style.filter = tv > .98 ? '' : `blur(${((1 - tv) * 3).toFixed(2)}px)`;
        const p = clamp((f.t - .22) / .25, 0, 1), pop = p <= 0 ? 0 : 1 + Math.sin(p * Math.PI) * .18 * (1 - p) - (1 - p) * (1 - p);
        f.el.lastChild.style.transform = `scale(${Math.max(0, pop).toFixed(3)})`;
      });
    },
  });
})();
