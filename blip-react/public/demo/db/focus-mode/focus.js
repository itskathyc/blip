// Focus Mode
// Every ping has y, scale, opacity and a wobble on springs. A new ping drops in
// on top with a kick on its wobble (the shake), the others are pushed down and
// the fourth slides out. Focus on: the older pings slide up under the newest
// one into a stack, then the whole stack drops under the bar (the bar sits above
// the list, so the cards tuck away behind it) and the chip count rolls once.
// A ping that lands during Focus shows in place, then tucks under the bar too.
// Off: the last three held ones rise from under the bar as a stack and fan out.
(() => {
  const { S, tune, step, clamp, spring, after } = Motion;
  const $ = id => document.getElementById(id);
  const wrap = $('wrap'), list = $('list'), sw = $('sw'), knob = $('knob'), chip = $('chip');

  const T = { soft: spring('--spring-soft', '260 24'), pop: spring('--spring-pop', '520 16'), fade: spring('--spring-fade', '420 32'), settle: spring('--spring-settle', '280 22') };
  const POOL = [[1, 'Maya', 'Are you still coming tonight?'], [6, 'Design team', 'Ali left 3 comments'], [3, 'Calendar', 'Standup in 10 min'],
    [9, 'Omar', 'Sent you a file'], [10, 'Bank', 'Card payment of $24.00'], [4, 'Lina', 'haha look at this one'], [11, 'Launch', '12 new replies'], [7, 'Mom', 'Call me when you can']];
  const ROW = 56, GAP = 8, UNDER = 256 - 56;   // card top flush with the bar top = fully behind the bar
  const BOT = 2 * (ROW + GAP);
  const stackAt = (n, k) => { n.y.t = k * 7; n.s.t = 1 - k * .05; n.r.t = 0; };

  function roll(el, h) {
    let items = [], cur = null;
    return {
      set(w) {
        if (w === cur) return;
        items.forEach(o => { o.y.t = -h; o.o.t = 0; o.dead = true; });
        const sp = document.createElement('span'); sp.textContent = w; el.appendChild(sp);
        const o = { el: sp, y: S(cur == null ? 0 : h), o: S(cur == null ? 1 : 0) };
        tune(o.y, ...T.fade); tune(o.o, ...T.fade); o.y.t = 0; o.o.t = 1; items.push(o); cur = w;
      },
      step(dt) { items.forEach(o => { step(o.y, dt); step(o.o, dt); }); items = items.filter(o => { if (o.dead && o.o.x < .02) { o.el.remove(); return false; } return true; }); },
      render() { items.forEach(o => { o.el.style.transform = `translateY(${o.y.x.toFixed(2)}px)`; const v = clamp(o.o.x, 0, 1); o.el.style.opacity = v.toFixed(3); o.el.style.filter = v > .98 ? '' : `blur(${((1 - v) * 2).toFixed(2)}px)`; }); },
    };
  }
  const cnt = roll($('cnt'), 24);

  let pi = 0, notes = [], all = [], held = [], pending = [], on = false, clock = 0, userUntil = (window.BLIP_LIVE ? 1e9 : 0);
  const calm = $('calm'), CA = S(0, ...T.fade);
  const K = S(0, ...T.settle), CH = S(0, ...T.pop), CP = S(1, ...T.pop);
  tune(CH, ...T.pop); tune(CP, ...T.pop);

  function make(idx, ago) {
    const [av, name, text] = POOL[idx % POOL.length];
    const el = document.createElement('div'); el.className = 'note';
    el.innerHTML = `<span class="av" data-av="${av}"></span><span class="tx"><b>${name}</b><span>${text}</span></span><span class="tm">${ago}</span>`;
    list.appendChild(el);
    const n = { el, idx, y: S(-ROW), s: S(.9), o: S(0), r: S(0), dead: false };
    tune(n.y, ...T.soft); tune(n.s, ...T.pop); tune(n.o, ...T.fade); tune(n.r, 700, 9);
    all.push(n); return n;
  }
  function layout() {
    notes.forEach((m, i) => {
      if (i < 3) { m.y.t = i * (ROW + GAP); m.s.t = 1; m.o.t = 1; }
      else { m.y.t = UNDER; m.s.t = .96; m.o.t = 0; m.dead = true; }   // oldest slides away under the bar
    });
    notes = notes.slice(0, 3);
    notes.forEach((m, i) => { if (i) m.el.querySelector('.tm').textContent = `${i * 2}m`; });
  }
  function count() { cnt.set(`${held.length}`); CH.t = 1; CP.x = 1.18; }   // just the number; the chip shows once something is held
  // Slide a group of pings under the bar together, then count them once.
  function tuck(group) {
    held.push(...group.map(m => m.idx).reverse());     // held from the moment it starts down
    group.forEach((m, k) => { m.y.t = UNDER; m.s.t = .92; if (k) m.o.t = 0; });   // cards behind go first, no text showing through
    after(.22, () => group.forEach(m => { m.o.t = 0; }));        // the top one stays solid, the bar hides it
    after(.2, () => { group.forEach(m => { m.dead = true; }); if (on) count(); });
  }

  function arrive() {
    const n = make(pi++, 'now');
    if (on) {
      n.y.x = BOT - 12; n.y.t = BOT; n.s.x = .94; n.s.t = 1; n.o.t = 1;
      pending.push(n);
      after(.6, () => { if (!pending.includes(n)) return; pending = pending.filter(m => m !== n); tuck([n]); });
      return;
    }
    // short drop, fade and unblur, no overshoot: the old shake read as jitter
    n.y.x = n.y.t = -14; n.s.x = n.s.t = .96; n.o.t = 0; tune(n.s, ...T.fade);
    notes.unshift(n); layout(); n.y.t = -14; n.s.t = .96; n.o.t = 0;   // the others make room first
    after(.07, () => { if (!n.dead) { n.y.t = 0; n.s.t = 1; n.o.t = 1; } });
  }

  function setOn(v) {
    if (v === on) return;
    on = v; sw.setAttribute('aria-checked', v); wrap.classList.toggle('is-on', v);
    K.t = v ? 1 : 0; CA.t = 0; if (v) after(.7, () => { if (on) CA.t = 1; });
    if (v) {
      const group = notes; notes = [];
      group.forEach((m, k) => stackAt(m, k));          // older ones slide up under the newest
      after(.24, () => tuck(group));                    // then the stack drops under the bar
    } else {
      // a ping still showing in place joins the stack as the newest card
      const keep = pending.reverse(); pending = [];
      const back = held.slice(-Math.max(0, 3 - keep.length)).reverse(); held = [];
      // make oldest first so the newest sits on top of the stack
      const made = back.map((idx, i) => ({ idx, i })).reverse().map(({ idx, i }) => {
        const n = make(idx, i ? `${i * 2}m` : 'now');
        n.y.x = UNDER; n.s.x = .92; n.o.x = 0; n.o.t = 1; stackAt(n, i + keep.length);
        return n;
      }).reverse();
      keep.forEach((m, k) => { list.appendChild(m.el); stackAt(m, k); });   // keep it on top
      notes = keep.concat(made, notes);
      after(.26, () => layout());                       // fan the stack out into the slots
      after(.3, () => { CH.t = 0; });
      after(.7, () => { if (!on) cnt.set(''); });       // clear once hidden, so the next count rolls in fresh
    }
  }
  sw.addEventListener('click', () => { userUntil = (window.BLIP_LIVE ? 1e9 : clock + 8); setOn(!on); });

  [2, 1, 0].forEach(i => { const n = make(pi++, 'now'); n.y.x = 0; n.s.x = 1; n.o.x = 1; notes.unshift(n); });
  pi = 3; layout(); notes.forEach(n => { n.y.x = n.y.t; });
  CP.x = 1;

  let beat = 0;
  (function auto() {
    beat++;
    arrive();
    if (clock >= userUntil) { if (!on && beat % 4 === 0) after(.9, () => setOn(true)); else if (on && beat % 4 === 2) after(.9, () => setOn(false)); }
    after(2.1, auto);
  })();

  // Press feedback: any button dips to .97 on press and springs back on release
  // (the scale property, so it stacks on top of transforms set in render).
  function press(any) {
    const root = any.getRootNode(), ease = 'cubic-bezier(.23,1,.32,1)';
    root.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
      b._pa && b._pa.cancel(); b._pa = b.animate([{ scale: '1' }, { scale: '.97' }], { duration: 120, easing: ease, fill: 'forwards' });
      const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); b._pa && b._pa.cancel(); b._pa = b.animate([{ scale: '.97' }, { scale: '1' }], { duration: 220, easing: ease }); };
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  press($('wrap'));

  Motion.register({
    frame(dt) {
      clock += dt;
      all.forEach(n => { step(n.y, dt); step(n.s, dt); step(n.o, dt); step(n.r, dt); });
      all = all.filter(n => { if (n.dead && n.o.x < .02 && n.o.t === 0) { n.el.remove(); return false; } return true; });
      [K, CH, CP, CA].forEach(s => step(s, dt)); cnt.step(dt);
    },
    render() {
      all.forEach(n => {
        n.el.style.transform = `translateY(${n.y.x.toFixed(2)}px) scale(${Math.max(0, n.s.x).toFixed(4)}) rotate(${n.r.x.toFixed(2)}deg)`;
        const op = clamp(n.o.x, 0, 1); n.el.style.opacity = op.toFixed(3);
        n.el.style.filter = op > .98 ? '' : `blur(${((1 - op) * 4).toFixed(2)}px)`;
      });
      knob.style.transform = `translateX(${(20 * K.x).toFixed(2)}px) scaleX(${(1 + Math.abs(K.v) * .03).toFixed(3)})`;
      const c = Math.max(0, CH.x) * CP.x;
      chip.style.transform = `scale(${c.toFixed(4)})`; chip.style.opacity = clamp(CH.x * 1.5, 0, 1).toFixed(3);
      cnt.render();
      calm.style.opacity = clamp(CA.x, 0, 1).toFixed(3); calm.style.transform = `translateY(${((1 - CA.x) * 8).toFixed(2)}px)`;
    },
  });
})();
