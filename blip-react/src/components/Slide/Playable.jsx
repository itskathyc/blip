import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { FILM, VOICE, ROUTE, ROUTE_PINS, DAY_COLORS, FRIDGE, ING, SHAPES, SUBS, STICKER, MY_ING, COOK_TIMES, COOK_WHOS, pickDish, writeVoice, planRoute } from '../../data/playable';
import './Playable.css';

// 플레이어블 콘텐츠 (data/playable.js): 원본 · 레시피 · 결과 캐러셀 + 아래 '내 것' 줄
//   내 것을 카드 어디에든 끌어 놓거나(사진 파일도) 탭하면 → '내 결과' 장이 생기고 그리로 넘어감
//   레시피를 바꿔도 장이 생김. 크리에이터가 맞춰 둔 값은 흐린 그림자로 남아, 무엇을 바꿨는지 보임
// 작은 미리보기(슬라이더 카드 = 버튼) 안에서는 버튼 대신 span — 버튼 안 버튼 금지
const Live = createContext(false);
const Btn = ({ children, onClick, disabled, ...r }) => (useContext(Live) ? <button onClick={onClick} disabled={disabled} {...r}>{children}</button> : <span {...r}>{children}</span>);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 전용 흐름이 있는 플레이어블(K.Solo)은 공용 캐러셀 대신 제 화면을 그린다 (냉장고 remix, 2026-11-30)
export default function Playable(props) {
  const K = KINDS[props.layer.pk];
  return K.Solo
    ? <Live.Provider value={!!props.play}><K.Solo {...props} /></Live.Provider>
    : <PlayShell {...props} />;
}

function PlayShell({ layer, play, tr }) {
  const K = KINDS[layer.pk];
  const [p, setP] = useState(K.data.creator);
  const [mine, setMine] = useState(() => (layer.seed == null ? null : K.add ? K.add(null, layer.seed) : layer.seed)); // seed = 홈에서 넣은 내 이미지로 바로 시작 (버전 2)
  const [at, setAt] = useState(0);
  const track = useRef(null);
  const changed = mine != null || !same(p, K.data.creator);
  const slides = ['원본', '레시피', '결과', ...(changed ? ['내 결과'] : [])];

  const go = i => { const t = track.current; if (t) t.scrollTo({ left: t.children[i]?.offsetLeft - 20, behavior: 'smooth' }); };
  const prev = useRef(slides.length);
  useEffect(() => { if (slides.length > prev.current) setTimeout(() => go(3), 60); prev.current = slides.length; }, [slides.length]);
  useEffect(() => { if (mine != null) setTimeout(() => go(3), 60); }, [mine]);
  const onScroll = e => { const t = e.currentTarget, w = t.children[0]?.offsetWidth + 10 || 1; setAt(Math.round(t.scrollLeft / w)); };

  const put = v => setMine(K.add ? K.add(mine, v) : v);
  const drop = e => {
    if (!play) return;
    const i = e.dataTransfer.getData('application/x-pl'), f = e.dataTransfer.files?.[0];
    if (i === '' && !f) return;
    e.preventDefault(); e.stopPropagation();
    if (i !== '') put(K.tray[+i].v);
    else if (f && K.file && f.type.startsWith('image/')) put(URL.createObjectURL(f));
  };

  const ctx = { p, setP, mine, setMine, play, c: K.data.creator };
  return (
    <Live.Provider value={!!play}>
    <div className={'pl pl-' + layer.pk} onDragOver={play ? e => { if ([...e.dataTransfer.types].some(t => t === 'application/x-pl' || t === 'Files')) e.preventDefault(); } : undefined} onDrop={drop}>
      <header className="pl-h" {...tr('h', 'text')}><span>{K.data.by}의 레시피</span></header>
      <div className="pl-track" ref={track} data-scroll="" onScroll={onScroll}>
        <section className="pl-card" {...tr('orig')}><K.Orig {...ctx} /></section>
        <section className="pl-card" {...tr('recipe')}><K.Recipe {...ctx} /></section>
        <section className="pl-card" {...tr('result')}><K.Result {...ctx} q={K.data.creator} input={null} /></section>
        {changed && <section className="pl-card pl-mine" {...tr('mine')}><K.Result {...ctx} q={p} input={mine} own /></section>}
      </div>
      <nav className="pl-dots">
        {slides.map((s, i) => <Btn key={s} className={(at === i ? 'on' : '') + (i === 3 ? ' me' : '')} onClick={() => go(i)}>{s}</Btn>)}
      </nav>
      <div className="pl-tray">
        <i className="pl-tray-h">내 것</i>
        {K.tray.map((t, i) => (
          <Btn key={i} className={'pl-ti' + (K.isOn?.(mine, t.v) ? ' on' : '')} title={t.title} draggable={play}
            onDragStart={e => { e.stopPropagation(); e.dataTransfer.setData('application/x-pl', String(i)); e.dataTransfer.effectAllowed = 'copy'; }}
            onClick={() => play && put(t.v)}>{t.el}</Btn>
        ))}
        {K.file && play && <label className="pl-ti pl-file" title="내 사진 고르기">＋<input type="file" accept="image/*" disabled={!play} onChange={e => { const f = e.target.files?.[0]; if (f) put(URL.createObjectURL(f)); }} /></label>}
      </div>
    </div>
    </Live.Provider>
  );
}

// 바꿀 수 있는 단어 = 칩. 누르면 고를 것들이 펼쳐지고, 크리에이터 값엔 작은 점
function Sentence({ parts, p, setP, c, play }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="pl-sent">
      <p>{parts.map((x, i) => !x?.k ? <span key={i}>{x}</span> : (
        <Btn key={i} className={'pl-chip' + (p[x.k] !== c[x.k] ? ' moved' : '') + (open === x.k ? ' open' : '')} disabled={!play} onClick={() => setOpen(open === x.k ? null : x.k)}>
          {x.o.find(o => o[0] === p[x.k])?.[1]}
        </Btn>
      ))}</p>
      {open && (() => { const x = parts.find(y => y.k === open); return (
        <div className="pl-opts">{x.o.map(([v, n]) => (
          <Btn key={v} className={(p[open] === v ? 'on' : '') + (c[open] === v ? ' was' : '')} onClick={() => { setP({ ...p, [open]: v }); setOpen(null); }}>{n}</Btn>
        ))}</div>); })()}
    </div>
  );
}
const Slot = ({ children }) => <span className="pl-slot">{children}</span>;

/* ========== 1. 빵 사진 감성 보정 ========== */
const Photo = ({ src, look, light, raw }) => (
  <div className={'pf' + (raw ? ' raw' : ' pf-' + look + ' pf-l-' + light)}>
    <div className="pf-pic"><img src={src} alt="" draggable={false} />{!raw && <i className="pf-light" />}{!raw && look === 'film' && <i className="pf-grain" />}</div>
    {!raw && look === 'film' && <em className="pf-date">&apos;26 11 30</em>}
    {!raw && look === 'magazine' && <b className="pf-mast">BREAD</b>}
  </div>
);
const FilmK = {
  data: FILM, file: true,
  tray: FILM.mine.map(v => ({ v, el: <img src={v} alt="" draggable={false} />, title: '내 빵 사진' })),
  isOn: (m, v) => m === v,
  Orig: () => <Photo src={FILM.src} raw />,
  Recipe: ctx => (
    <div className="pl-rec">
      <Sentence {...ctx} parts={[{ k: 'look', o: FILM.looks }, ' 느낌으로 바꿔요. 빛은 ', { k: 'light', o: FILM.lights }, '처럼.']} />
      <div className="pl-fmini"><Slot><img src={ctx.mine || FILM.src} alt="" /></Slot><i>→</i><Photo src={ctx.mine || FILM.src} look={ctx.p.look} light={ctx.p.light} /></div>
    </div>
  ),
  Result: ({ q, input }) => <Photo src={input || FILM.src} look={q.look} light={q.light} />
};

/* ========== 2. 블로거 글투 ========== */
const Post = ({ memo, q, src }) => (
  <article className="pv-post">
    <img src={src} alt="" draggable={false} />
    {writeVoice(memo, q).map((t, i) => <p key={i}>{t}</p>)}
  </article>
);
const Memo = ({ text, edit, onChange }) => edit
  ? <textarea className="pv-memo" value={text} onChange={e => onChange(e.target.value)} onPointerDown={e => e.stopPropagation()} spellCheck="false" />
  : <div className="pv-memo">{text.split(/,\s*/).map((s, i) => <span key={i}>{s}</span>)}</div>;
const VOICE_IMG = [FILM.mine[0], FILM.mine[1], FILM.mine[2]];
const VoiceK = {
  data: VOICE,
  tray: VOICE.mine.map((v, i) => ({ v, el: <span className="pv-ti"><img src={VOICE_IMG[i]} alt="" />{v.split(',')[0]}</span>, title: v })),
  isOn: (m, v) => m === v,
  Orig: () => <div className="pv-orig"><Memo text={VOICE.memo} /></div>,
  Recipe: ctx => (
    <div className="pl-rec">
      <Sentence {...ctx} parts={[<Slot key="s">메모</Slot>, '를 받아 첫 문장은 ', { k: 'open', o: VOICE.opens }, ', 길이는 ', { k: 'len', o: VOICE.lens }, ', 마지막은 ', { k: 'end', o: VOICE.ends }, '로 써요.']} />
    </div>
  ),
  Result: ({ q, input, own, setMine, play }) => {
    const memo = input ?? VOICE.memo, i = VOICE.mine.indexOf(input);
    return (
      <div className="pv-res">
        {own && <Memo text={memo} edit={play} onChange={setMine} />}
        <Post memo={memo} q={q} src={own ? VOICE_IMG[i] || FILM.mine[0] : FILM.src} />
      </div>
    );
  }
};

/* ========== 3. 빵지순례 루트 (글 없이) ========== */
const svgPt = (svg, e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
const drag = (e, fn) => {
  e.stopPropagation(); e.preventDefault();
  const svg = e.currentTarget.ownerSVGElement || e.currentTarget, el = e.currentTarget;
  el.setPointerCapture(e.pointerId);
  const mv = ev => fn(svgPt(svg, ev));
  const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
};
function Paris({ children, h = 300 }) {
  return (
    <svg className="pr-map" viewBox={`0 ${(300 - h) / 2} 390 ${h}`}>
      <rect x="0" y="0" width="390" height="300" fill="#f3efe6" />
      <ellipse cx="205" cy="160" rx="178" ry="128" fill="#ebe5d7" stroke="#fff" strokeWidth="6" />
      {['M40 90L360 230', 'M60 230L340 80', 'M205 20V300', 'M20 160H380'].map(d => <path key={d} d={d} stroke="#fff" strokeWidth="3" />)}
      <path d="M10 120C70 120 110 190 170 178S240 120 290 150 360 230 390 240" fill="none" stroke="#9cc7e8" strokeWidth="9" strokeLinecap="round" />
      {children}
    </svg>
  );
}
const House = ({ x, y, ghost, ...rest }) => (
  <g transform={`translate(${x} ${y})`} className={'pr-house' + (ghost ? ' ghost' : '')} {...rest}>
    <circle r="13" /><path d="M-6 1L0-5 6 1V6H-6Z" />
  </g>
);
const BreadPin = ({ b, fade, n, color }) => (
  <g transform={`translate(${b.x} ${b.y})`} className={'pr-pin' + (fade ? ' fade' : '')}>
    <title>{b.name}</title>
    <circle r="11" fill="#fff" stroke={color || '#d9cfbd'} strokeWidth={color ? 3 : 1.5} />
    <image href={b.img} x="-8" y="-8" width="16" height="16" />
    {n != null && <g transform="translate(9 -9)"><circle r="6" fill={color} /><text y="2.6" textAnchor="middle">{n}</text></g>}
  </g>
);
function RouteMap({ q, ghost }) {
  const { days } = planRoute(q);
  const on = new Set(days.flat());
  return (
    <Paris>
      <circle cx={q.hotel.x} cy={q.hotel.y} r={q.r} className="pr-ring" />
      {ghost && <House x={ghost.x} y={ghost.y} ghost />}
      {days.map((d, i) => <polyline key={i} points={[q.hotel, ...d].map(b => b.x + ',' + b.y).join(' ')} className="pr-line" stroke={DAY_COLORS[i]} />)}
      {ROUTE_PINS.filter(b => !on.has(b)).map(b => <BreadPin key={b.name} b={b} fade />)}
      {days.map((d, i) => d.map((b, j) => <BreadPin key={b.name} b={b} n={j + 1} color={DAY_COLORS[i]} />))}
      <House x={q.hotel.x} y={q.hotel.y} />
    </Paris>
  );
}
function RouteRecipe({ p, setP, c, play }) {
  const set = o => play && setP({ ...p, ...o });
  return (
    <div className="pr-rec">
      <Paris h={210}>
        <circle cx={c.hotel.x} cy={c.hotel.y} r={c.r} className="pr-ring ghost" />
        {ROUTE_PINS.map(b => <BreadPin key={b.name} b={b} fade={Math.hypot(b.x - p.hotel.x, b.y - p.hotel.y) > p.r} />)}
        <circle cx={p.hotel.x} cy={p.hotel.y} r={p.r} className="pr-ring live" />
        <circle cx={p.hotel.x + p.r} cy={p.hotel.y} r="7" className="pr-knob" onPointerDown={e => play && drag(e, pt => set({ r: Math.round(Math.max(40, Math.min(190, Math.hypot(pt.x - p.hotel.x, pt.y - p.hotel.y)))) }))} />
        {(c.hotel.x !== p.hotel.x || c.hotel.y !== p.hotel.y) && <House x={c.hotel.x} y={c.hotel.y} ghost />}
        <House x={p.hotel.x} y={p.hotel.y} style={{ cursor: play ? 'grab' : undefined }} onPointerDown={e => play && drag(e, pt => set({ hotel: { x: Math.round(pt.x), y: Math.round(pt.y) } }))} />
      </Paris>
      <div className="pr-rails">
        {Array.from({ length: p.days }, (_, d) => (
          <div key={d} className="pr-rail" style={{ '--c': DAY_COLORS[d] }}>
            <Btn className="pr-rm" disabled={!play || p.days < 2} onClick={() => set({ days: p.days - 1 })} aria-label="하루 빼기">×</Btn>
            <i className="pr-bar" style={{ width: p.per * 34 + 14 }} />
            {Array.from({ length: p.per }, (_, s) => <b key={s} className="pr-dot" style={{ left: 30 + s * 34 }}>{s < Math.ceil(p.per / 2) === p.amMeal ? '🥖' : '🍰'}</b>)}
            {d === 0 && <span className="pr-end" style={{ left: 30 + p.per * 34 }} aria-label="하루에 들를 곳 수"
              onPointerDown={e => {
                if (!play) return; e.stopPropagation(); const x0 = e.clientX, n0 = p.per, el = e.currentTarget, k = el.getBoundingClientRect().width / el.offsetWidth || 1;
                el.setPointerCapture(e.pointerId);
                const mv = ev => setP(q => ({ ...q, per: Math.max(1, Math.min(5, n0 + Math.round((ev.clientX - x0) / k / 34))) }));
                const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
                el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
              }} />}
          </div>
        ))}
        {p.days < 4 && <Btn className="pr-add" disabled={!play} onClick={() => set({ days: p.days + 1 })} aria-label="하루 더">＋</Btn>}
      </div>
      <div className="pr-foot">
        <Btn className="pr-swap" disabled={!play} onClick={() => set({ amMeal: !p.amMeal })} aria-label="오전 · 오후 바꾸기">
          <span>☀{p.amMeal ? '🥖' : '🍰'}</span><span>☾{p.amMeal ? '🍰' : '🥖'}</span>
        </Btn>
        <div className="pr-crowd"><span aria-hidden="true">👥</span>
          {play ? <input type="range" min="0" max="1" step=".05" value={1 - p.kor} onChange={e => set({ kor: 1 - +e.target.value })} aria-label="한국인 ↔ 로컬" style={{ '--g': (1 - c.kor) * 100 + '%' }} /> : <i className="pr-static" />}
          <span aria-hidden="true">👤</span></div>
      </div>
    </div>
  );
}
const RouteK = {
  data: ROUTE,
  tray: [{ v: ROUTE.myHotel, el: <span className="pr-ti">🏠</span>, title: '내 숙소' }, { v: { x: 300, y: 110 }, el: <span className="pr-ti">🏨</span>, title: '다른 숙소 후보' }],
  isOn: (m, v) => same(m, v),
  Orig: () => (
    /* 크리에이터가 실제로 다녀온 3일: 하루 한 줄, 먹은 빵 그대로 */
    <div className="pr-orig">
      {planRoute(ROUTE.creator).days.map((d, i) => (
        <div key={i} className="pr-day" style={{ '--c': DAY_COLORS[i] }}>
          <i />{d.map(b => <img key={b.name} src={b.img} alt={b.name} title={b.name} draggable={false} />)}
        </div>
      ))}
      <RouteMap q={ROUTE.creator} />
    </div>
  ),
  Recipe: RouteRecipe,
  Result: ({ q, own }) => <div className="pr-res"><RouteMap q={q} ghost={own ? ROUTE.creator.hotel : null} /></div>
};
// 내 숙소를 놓으면 = 레시피의 🏠가 그 자리로
function RouteRecipeMine(ctx) {
  const { mine, setP } = ctx;
  useEffect(() => { if (mine) setP(q => ({ ...q, hotel: mine })); }, [mine, setP]);
  return <RouteRecipe {...ctx} />;
}
RouteK.Recipe = RouteRecipeMine;

/* ========== 4. 냉장고 → 홈베이킹 (글 없이) ========== */
const Fridge = ({ items, drop }) => (
  <div className={'fr-box' + (drop ? ' drop' : '')}>
    {[0, 1, 2].map(r => <div key={r} className="fr-shelf">{items.slice(r * 3, r * 3 + 3).map((k, i) => <span key={k} style={{ animationDelay: (r * 3 + i) * 70 + 'ms' }}>{ING[k]}</span>)}</div>)}
  </div>
);
const ShapeArt = ({ shape, tone, size = 120, broken }) => {
  const d = { scone: 'M20 86 L60 18 L100 86 Q60 100 20 86Z', muffin: 'M28 60 Q22 24 60 22 Q98 24 92 60 Z M34 60 H86 L80 98 H40 Z', cookie: 'M60 18 A42 42 0 1 1 59.9 18Z' }[shape];
  return (
    <svg className={'fr-shape' + (broken ? ' broken' : '')} viewBox="0 0 120 112" width={size} height={size * 112 / 120}>
      <path d={d} fill={tone} stroke="rgba(80,40,10,.35)" strokeWidth="2" />
      {shape === 'cookie' && [[45, 50], [72, 44], [60, 72], [80, 68], [42, 76]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" fill="#4a2a12" />)}
      {shape === 'scone' && <path d="M38 70 Q60 62 82 70" stroke="rgba(80,40,10,.25)" strokeWidth="3" fill="none" />}
    </svg>
  );
};
const TOOL = {
  oven: <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" /><rect x="6" y="9" width="12" height="8" rx="1" /><path d="M7 6.5h1M10 6.5h1" /></svg>,
  fryer: <svg viewBox="0 0 24 24"><path d="M5 9h14l-1.5 10h-11Z" /><path d="M8 9V6a4 4 0 0 1 8 0v3" /><path d="M9 13h6" /></svg>,
  pan: <svg viewBox="0 0 24 24"><ellipse cx="10" cy="13" rx="7" ry="4.5" /><path d="M17 12l5-2" /></svg>
};
const tone = (shape, tool, time) => {
  const need = SHAPES[shape].time[tool];
  if (!need) return null;
  const r = time / need;
  return r < .75 ? '#f1e2b8' : r <= 1.3 ? '#d89a45' : '#6b3c18';
};
// 재료 칸: 있음 · 없음(빨간 점) · 대체(초록) · 뺌(줄)
const ingState = (shape, have, fix) => SHAPES[shape].need.map(k => ({ k, ...(have.includes(k) ? { s: 'have' } : fix[k] === 'x' ? { s: 'off' } : fix[k] ? { s: 'sub', by: fix[k] } : { s: 'miss' }) }));
function Dial({ value, max = 40, onChange, play, ghost }) {
  const a = v => (v / max) * 2 * Math.PI - Math.PI / 2, pt = v => [24 + 18 * Math.cos(a(v)), 24 + 18 * Math.sin(a(v))];
  const arc = v => { const [x, y] = pt(Math.min(v, max - .01)); return `M24 6 A18 18 0 ${v > max / 2 ? 1 : 0} 1 ${x} ${y}`; };
  return (
    <svg className="fr-dial" viewBox="0 0 48 48" onPointerDown={e => play && onChange && drag(e, q => { let t = Math.atan2(q.y - 24, q.x - 24) + Math.PI / 2; if (t < 0) t += 2 * Math.PI; onChange(Math.max(2, Math.round(t / (2 * Math.PI) * max))); })}>
      <circle cx="24" cy="24" r="18" className="fr-dial-bg" />
      {Array.from({ length: 8 }, (_, i) => { const [x, y] = pt(i * max / 8); return <circle key={i} cx={x} cy={y} r=".9" fill="#bbb" />; })}
      {ghost != null && ghost !== value && <path d={arc(ghost)} className="fr-dial-ghost" />}
      <path d={arc(value)} className="fr-dial-on" />
      <circle cx={pt(value)[0]} cy={pt(value)[1]} r="3.4" className="fr-dial-k" />
    </svg>
  );
}
function FridgeRecipe({ p, setP, c, mine, play }) {
  const have = mine ? FRIDGE.mine : FRIDGE.theirs, fix = p.fix || {};
  const [pick, setPick] = useState(null);
  const ings = ingState(p.shape, have, fix);
  const extras = have.filter(k => !SHAPES[p.shape].need.includes(k));
  const order = Object.keys(SHAPES), set = o => play && setP({ ...p, ...o });
  const t = tone(p.shape, p.tool, p.time);
  return (
    <div className="fr-rec" key={mine ? 'mine' : 'theirs'}>
      <div className="fr-ings">
        {ings.map(({ k, s, by }, i) => (
          <Btn key={k} className={'fr-ing ' + s + (pick && s !== 'have' ? ' target' : '')} style={{ animationDelay: i * 80 + 'ms' }} disabled={!play || s === 'have'}
            onClick={() => { if (pick) { set({ fix: { ...fix, [k]: pick } }); setPick(null); } else set({ fix: { ...fix, [k]: s === 'miss' ? 'x' : undefined } }); }}>
            {s === 'sub' ? ING[by] : ING[k]}{s === 'miss' && <i />}
          </Btn>
        ))}
      </div>
      <div className="fr-extra">{extras.map(k => <Btn key={k} className={(pick === k ? 'on' : '') + (ings.some(g => g.s !== 'have' && SUBS[g.k]?.includes(k)) ? ' fits' : '')} disabled={!play} onClick={() => setPick(pick === k ? null : k)}>{ING[k]}</Btn>)}</div>
      <div className="fr-bench">
        <Btn className={'fr-tool' + (p.tool !== c.tool ? ' moved' : '')} disabled={!play} onClick={() => { const ts = Object.keys(TOOL); set({ tool: ts[(ts.indexOf(p.tool) + 1) % ts.length] }); }} aria-label="조리 도구 바꾸기">{TOOL[p.tool]}</Btn>
        <Dial value={p.time} ghost={c.time} play={play} onChange={v => setP(q => ({ ...q, time: v }))} />
        <div className="fr-pick-shape">
          <Btn disabled={!play} onClick={() => set({ shape: order[(order.indexOf(p.shape) + 2) % 3], fix: {} })} aria-label="이전 모양">‹</Btn>
          <span className={t ? '' : 'no'}>{p.shape !== c.shape && <span className="fr-ghost"><ShapeArt shape={c.shape} tone="none" size={86} /></span>}<ShapeArt shape={p.shape} tone={t || '#eee'} size={86} broken={!t} /></span>
          <Btn disabled={!play} onClick={() => set({ shape: order[(order.indexOf(p.shape) + 1) % 3], fix: {} })} aria-label="다음 모양">›</Btn>
        </div>
      </div>
    </div>
  );
}
const FridgeK = {
  data: { ...FRIDGE, creator: { ...FRIDGE.creator, fix: {} } },
  tray: [{ v: 'mine', el: <span className="fr-ti"><Fridge items={FRIDGE.mine.slice(0, 6)} /></span>, title: '내 냉장고' }],
  isOn: m => m === 'mine',
  Orig: ({ mine }) => <div className="fr-orig"><Fridge items={FRIDGE.theirs} />{mine && <Fridge items={FRIDGE.mine} drop />}</div>,
  Recipe: FridgeRecipe,
  Result: ({ q, input }) => {
    const have = input ? FRIDGE.mine : FRIDGE.theirs, ings = ingState(q.shape, have, q.fix || {});
    const t = tone(q.shape, q.tool, q.time), miss = ings.some(g => g.s === 'miss');
    return (
      <div className="fr-res">
        <div className={'fr-hero' + (miss || !t ? ' bad' : '')}>
          <ShapeArt shape={q.shape} tone={t || '#eee'} size={150} broken={miss || !t} />
          {ings.map(({ k, s, by }, i) => { const a = (i / ings.length) * 2 * Math.PI - Math.PI / 2; return <span key={k} className={'fr-orb ' + s} style={{ left: 50 + 42 * Math.cos(a) + '%', top: 50 + 40 * Math.sin(a) + '%' }}>{s === 'sub' ? ING[by] : ING[k]}</span>; })}
        </div>
        <div className="fr-steps"><span>{ings.filter(g => g.s !== 'off').map(g => <i key={g.k}>{g.s === 'sub' ? ING[g.by] : ING[g.k]}</i>)}</span><b>→</b><span className="fr-tool sm">{TOOL[q.tool]}</span><b>→</b><Dial value={q.time} /></div>
      </div>
    );
  }
};

/* ---------- 4b. 냉장고 remix (2026-11-30): 원본 구경 → remix → 내 냉장고 → 시간·누구와 → 결과 ----------
   이모지 심볼만으론 못 알아본다는 피드백 → 재료·선택지는 전부 이름과 함께 */
function FridgeSolo({ play, tr }) {
  const [p, setP] = useState(FridgeK.data.creator);
  const [rx, setRx] = useState(false), [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]), [time, setTime] = useState(null), [who, setWho] = useState(null);
  const [at, setAt] = useState(0);
  const track = useRef(null);
  const go = i => { const t = track.current; if (t) t.scrollTo({ left: t.children[i]?.offsetLeft - 20, behavior: 'smooth' }); };
  const onScroll = e => { const t = e.currentTarget, w = t.children[0]?.offsetWidth + 10 || 1; setAt(Math.round(t.scrollLeft / w)); };
  const ctx = { p, setP, mine: null, setMine: () => {}, play, c: FridgeK.data.creator };
  const toggle = k => setPicked(a => (a.includes(k) ? a.filter(x => x !== k) : [...a, k]));
  const dish = step === 2 ? pickDish(picked, time, who) : null;
  return (
    <div className="pl pl-fridge">
      <header className="pl-h" {...tr('h', 'text')}><span>{FRIDGE.by}의 레시피</span>
        <Btn className={'fr2-rx' + (rx ? ' on' : '')} onClick={() => { setRx(r => !r); setStep(0); }} title="내 냉장고로 리믹스">remix</Btn>
      </header>
      {!rx
        ? (
          <>
            <div className="pl-track" ref={track} data-scroll="" onScroll={onScroll}>
              <section className="pl-card" {...tr('orig')}><FridgeK.Orig mine={null} /></section>
              <section className="pl-card" {...tr('recipe')}><FridgeRecipe {...ctx} /></section>
              <section className="pl-card" {...tr('result')}><FridgeK.Result q={FridgeK.data.creator} input={null} /></section>
            </div>
            <nav className="pl-dots">
              {['원본', '레시피', '결과'].map((s, i) => <Btn key={s} className={at === i ? 'on' : ''} onClick={() => go(i)}>{s}</Btn>)}
            </nav>
          </>
        )
        : (
          <div className="fr2">
            {step === 0 && (
              <div className="fr2-step">
                <b className="fr2-t">내 냉장고</b>
                <div className="fr2-box">
                  {picked.length
                    ? picked.map(k => <span key={k} className="fr2-item">{MY_ING[k]} {k}</span>)
                    : <i className="fr2-empty">아래 재료를 눌러 담아요</i>}
                </div>
                <div className="fr2-chips">
                  {Object.keys(MY_ING).map(k => (
                    <Btn key={k} className={'fr2-chip' + (picked.includes(k) ? ' on' : '')} onClick={() => toggle(k)}>{MY_ING[k]} {k}</Btn>
                  ))}
                </div>
                <div className="fr2-nav"><i /><Btn className="fr2-next" disabled={!picked.length} onClick={() => setStep(1)}>다음</Btn></div>
              </div>
            )}
            {step === 1 && (
              <div className="fr2-step">
                <b className="fr2-t">걸리는 시간</b>
                <div className="fr2-chips">
                  {COOK_TIMES.map(t => <Btn key={t} className={'fr2-chip' + (time === t ? ' on' : '')} onClick={() => setTime(t)}>{t}</Btn>)}
                </div>
                <b className="fr2-t">누구와</b>
                <div className="fr2-chips">
                  {COOK_WHOS.map(w => <Btn key={w} className={'fr2-chip' + (who === w ? ' on' : '')} onClick={() => setWho(w)}>{w}</Btn>)}
                </div>
                <div className="fr2-nav">
                  <Btn className="fr2-back" onClick={() => setStep(0)}>이전</Btn>
                  <Btn className="fr2-next" disabled={!time || !who} onClick={() => setStep(2)}>결과 보기</Btn>
                </div>
              </div>
            )}
            {step === 2 && dish && (
              <div className="fr2-step fr2-done">
                <span className="fr2-emo">{dish.emo}</span>
                <b className="fr2-name">{dish.name}</b>
                <p className="fr2-line">{dish.line}</p>
                {dish.need.length > 0 && (
                  <>
                    <p className="fr2-meta">{time} · {who}{who === '파티 · 이벤트' ? ' — 재료를 2~3배로' : ' — 1인분'}</p>
                    <p className="fr2-use">쓴 재료: {dish.need.map(k => MY_ING[k] + ' ' + k).join(' · ')}</p>
                  </>
                )}
                <div className="fr2-nav"><Btn className="fr2-back" onClick={() => setStep(0)}>다시 고르기</Btn><i /></div>
              </div>
            )}
          </div>
        )}
    </div>
  );
}

/* ========== 5. 내 빵으로 스티커 ========== */
const Face = ({ f }) => (
  <svg className="pst-face" viewBox="0 0 60 30">
    <circle cx="10" cy="20" r="4" fill="#ff9aa8" opacity=".7" /><circle cx="50" cy="20" r="4" fill="#ff9aa8" opacity=".7" />
    {f === 'sleepy' && <><path d="M15 12q4 4 8 0M37 12q4 4 8 0" /><path d="M27 21q3 2 6 0" /></>}
    {f === 'smile' && <><circle cx="19" cy="11" r="2.6" fill="#2b1d12" stroke="none" /><circle cx="41" cy="11" r="2.6" fill="#2b1d12" stroke="none" /><path d="M24 18q6 6 12 0" /></>}
    {f === 'wow' && <><circle cx="19" cy="11" r="3.4" /><circle cx="41" cy="11" r="3.4" /><ellipse cx="30" cy="21" rx="3" ry="4" fill="#2b1d12" /></>}
  </svg>
);
const Sticker = ({ src, q, i = 0 }) => (
  <span className={'pst pst-' + q.line} style={{ '--r': ((i * 37) % 13) - 6 + 'deg' }}><img src={src} alt="" draggable={false} /><Face f={q.face} /></span>
);
const Sheet = ({ list, q }) => <div className={'pst-sheet bg-' + q.bg + (list.length > 3 ? ' many' : '')}>{list.map((s, i) => <Sticker key={s + i} src={s} q={q} i={i} />)}</div>;
const StickerK = {
  data: STICKER, file: true,
  add: (m, v) => (m?.includes(v) ? m.filter(x => x !== v) : [...(m || []), v].slice(-6)),
  isOn: (m, v) => !!m?.includes(v),
  tray: STICKER.mine.map(v => ({ v, el: <img src={v} alt="" draggable={false} />, title: '내 빵 사진' })),
  Orig: () => <div className="pst-orig">{STICKER.theirs.map(s => <img key={s} src={s} alt="" draggable={false} />)}</div>,
  Recipe: ctx => (
    <div className="pl-rec">
      <Sentence {...ctx} parts={[<Slot key="s">빵 사진</Slot>, '을 ', { k: 'line', o: STICKER.lines }, ' 캐릭터로, 표정은 ', { k: 'face', o: STICKER.faces }, ', 배경은 ', { k: 'bg', o: STICKER.bgs }, '.']} />
      <div className="pst-prev"><Sticker src={ctx.mine?.[0] || STICKER.theirs[0]} q={ctx.p} /></div>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><Defs /></svg>
    </div>
  ),
  Result: ({ q, input }) => <><Sheet list={input?.length ? input : STICKER.theirs} q={q} /><svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><Defs /></svg></>
};
const Defs = () => (
  <defs>
    <filter id="pl-water"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="7" /><feGaussianBlur stdDeviation=".6" /></filter>
    <filter id="pl-dot"><feComponentTransfer><feFuncR type="discrete" tableValues="0 .35 .7 1" /><feFuncG type="discrete" tableValues="0 .35 .7 1" /><feFuncB type="discrete" tableValues="0 .35 .7 1" /></feComponentTransfer></filter>
  </defs>
);

FridgeK.Solo = FridgeSolo;
const KINDS = { film: FilmK, voice: VoiceK, route: RouteK, fridge: FridgeK, sticker: StickerK };
