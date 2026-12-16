/* 필터 설계 — 스크래치처럼 블록 끼우기 (12-16) — g9-
   · 왼쪽: 범주(동작 초록 · 조건 노랑 · 화면 흰색 · 연결 파랑) + 블록 모음
   · 가운데: 캔버스 — 블록을 끌어 놓으면 가까운 자리에 '딸깍' 끼워짐. 맨 위 🧩 필터 블록에 이어진 것만 동작
   · 오른쪽 위: 미리보기 — 누른 블록 하나에 대한 화면, 필터 off(원래) / on(적용 후) 토글
   블록 → 기존 필터 설계 값(fd)으로 바뀜 → 쿠팡 상세 등 실제 화면이 그대로 동작 */
import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SCOPE, MCPS, PROVIDES, SRC, ANCHOR, POS, Detail, MapFrame, ListFrame, GiftScreen, useMcpOn, eul } from './FilterStudio';

let seq = 0;
const nid = () => 'b' + Date.now().toString(36) + (seq++);
const NEED_OPS = { '구매/배송': '구매/배송', '물건|가게': '물건 또는 가게', 가격: '가격', 장소: '장소', 사람: '사람', '날짜 표현': '날짜 표현', 콘텐츠: '콘텐츠' };
const FROM_OPS = { 가격: '가격', '날짜 표현': '날짜 표현', 수량: '수량' };
export const BLK = {
  filter: { cat: 'hat', make: () => ({ name: '' }) },
  limit: { cat: 'act', c: true, make: () => ({}) },
  add: { cat: 'act', make: () => ({ ico: '🎁', label: '선물하기', anchor: 'buy', pos: 'right' }) },
  map: { cat: 'act', make: () => ({ from: '가격', to: '원화 총액' }) },
  has: { cat: 'cond', make: () => ({ need: '구매/배송' }) },
  price: { cat: 'cond', make: () => ({ min: 10000, max: 30000 }) },
  speaker: { cat: 'cond', make: () => ({ name: '[이름]' }) },
  tap: { cat: 'cond', c: true, make: () => ({}) },
  scope: { cat: 'screen', make: () => ({ scope: 'shop', part: 'detail' }) },
  open: { cat: 'screen', c: true, make: () => ({ screen: '선물 보내기' }) },
  fill: { cat: 'screen', make: () => ({ slot: 'to', src: 'room' }) },
  mcp: { cat: 'mcp', make: () => ({ k: 'errand' }) },
  tell: { cat: 'mcp', make: () => ({}) },
  share: { cat: 'mcp', make: () => ({}) },
};
const CATS = [['hat', '필터'], ['act', '동작'], ['cond', '조건'], ['screen', '화면'], ['mcp', '연결']];
const PAL = { hat: ['filter'], act: ['limit', 'add', 'map'], cond: ['has', 'price', 'speaker', 'tap'], screen: ['scope', 'open', 'fill'], mcp: ['mcp', 'tell', 'share'] };
const mk = (type, f = {}, kids) => ({ id: nid(), type, f: { ...(BLK[type].make?.() || {}), ...f }, ...(BLK[type].c ? { kids: kids || [] } : {}) });

/* ── 기존 설계(fd) → 블록 ── */
export const toStacks = fd => {
  if (fd.blank) return []; // 새 필터: 빈 캔버스 — 🧩 필터 블록부터 끌어와 시작
  const L = [mk('filter', { name: fd.name || '' })];
  if (!fd.blank && fd.scope) {
    L.push(mk('scope', { scope: fd.scope, part: fd.part }));
    if (fd.verb === 'insert') {
      L.push(mk('has', { need: fd.mcp === 'errand' ? '물건|가게' : '구매/배송' }));
      L.push(mk('add', { ico: fd.el?.ico || '', label: fd.el?.label || '', anchor: fd.anchor || 'buy', pos: fd.pos || 'right' }));
      const k = [];
      if (fd.link?.action === 'open') k.push(mk('open', { screen: '선물 보내기' }, (fd.blocks || []).filter(b => b.on).map(b => mk('fill', { slot: b.k, src: b.src }))));
      if (fd.mcp && fd.mcp !== 'agent') k.push(mk('mcp', { k: fd.mcp }));
      if (fd.link?.action === 'agent' || fd.after?.agent) k.push(mk('tell'));
      if (fd.after?.share) k.push(mk('share'));
      L.push(mk('tap', {}, k));
    } else if (fd.verb === 'show') {
      const who = (fd.name || '').match(/^\[[^\]]*\]/)?.[0];
      const c = /\[이름\]|한 말/.test(fd.rule || fd.name) ? [mk('speaker', who ? { name: who } : {})] : /가격/.test(fd.rule || fd.name) ? [mk('price')] : [];
      L.push(mk('limit', {}, c));
    } else if (fd.verb === 'map') {
      L.push(mk('map', { to: fd.rule || '원화 총액' }));
      if (fd.mcp) L.push(mk('mcp', { k: fd.mcp }));
    }
  }
  return [{ id: 's0', x: 24, y: 24, list: L }];
};

/* ── 블록 → 설계(fd): 🧩 필터 블록에 이어진 것만 ── */
const mainOf = stacks => stacks.find(s => s.list[0]?.type === 'filter');
export const compile = (stacks, prev = {}) => {
  const fd = {
    id: prev.id, isNew: prev.isNew, name: '', verb: null, scope: null, part: null, anchor: 'buy', pos: 'right', rule: '',
    el: { label: '', ico: '', style: 'line' }, link: { trigger: 'tap', action: '', screen: 'gift', motion: 'up' },
    blocks: [], after: { agent: false, share: false }, mcp: '', needs: [], script: stacks,
  };
  let tell = false;
  const fills = [];
  const walk = list => list.forEach(b => {
    const f = b.f;
    if (b.type === 'filter') fd.name = f.name;
    else if (b.type === 'scope') { fd.scope = f.scope; fd.part = f.part; }
    else if (b.type === 'has') fd.needs.push(f.need);
    else if (b.type === 'price') { fd.rule = `가격 ${(+f.min || 0).toLocaleString('ko-KR')}원 ~ ${(+f.max || 0).toLocaleString('ko-KR')}원`; fd.min = +f.min; fd.max = +f.max; }
    else if (b.type === 'speaker') fd.rule = `${f.name}가 한 말만`;
    else if (b.type === 'limit') fd.verb = 'show';
    else if (b.type === 'add') { fd.verb = 'insert'; fd.el = { label: f.label, ico: f.ico, style: 'line' }; fd.anchor = f.anchor; fd.pos = f.pos; }
    else if (b.type === 'map') { fd.verb = fd.verb || 'map'; fd.rule = `${f.from} → ${f.to}`; }
    else if (b.type === 'open') fd.link.action = 'open';
    else if (b.type === 'fill') fills.push({ k: f.slot, on: true, src: f.src });
    else if (b.type === 'mcp') fd.mcp = f.k;
    else if (b.type === 'tell') tell = true;
    else if (b.type === 'share') fd.after.share = true;
    if (b.kids) walk(b.kids);
  });
  walk(mainOf(stacks)?.list || []);
  if (tell) { if (fd.link.action === 'open') fd.after.agent = true; else fd.link.action = 'agent'; }
  if (!fd.link.action && fd.mcp) fd.link.action = 'mcp';
  const seen = new Set(fills.map(x => x.k));
  fd.blocks = [...fills.filter((x, i) => fills.findIndex(y => y.k === x.k) === i), ...Object.keys(SRC).filter(k => !seen.has(k)).map(k => ({ k, on: false, src: Object.keys(SRC[k].ops)[0] }))];
  if (fd.mcp && MCPS[fd.mcp]) fd.needs.push(...MCPS[fd.mcp].needs);
  return fd;
};
export const fitsNeeds = (needs, scope) => (needs || []).every(n => n.split('|').some(x => (PROVIDES[scope] || []).includes(x)));

/* ── 트리 다루기 ── */
const strip = (list, id) => { // id 블록부터 그 아래 형제까지 떼어냄
  let got = null;
  const walk = l => { const i = l.findIndex(b => b.id === id); if (i >= 0) { got = l.slice(i); return l.slice(0, i); } return l.map(b => (b.kids ? { ...b, kids: walk(b.kids) } : b)); };
  return [walk(list), got];
};
const detach = (stacks, id) => {
  let got = null;
  const out = stacks.map(s => { if (got) return s; const [list, g] = strip(s.list, id); if (g) { got = g; return { ...s, list }; } return s; }).filter(s => s.list.length);
  return [out, got];
};
const insertList = (list, parent, idx, chain) => list.map(b => (b.id === parent ? { ...b, kids: [...b.kids.slice(0, idx), ...chain, ...b.kids.slice(idx)] } : b.kids ? { ...b, kids: insertList(b.kids, parent, idx, chain) } : b));
const insert = (stacks, parent, idx, chain) => stacks.map(s => (s.id === parent ? { ...s, list: [...s.list.slice(0, idx), ...chain, ...s.list.slice(idx)] } : { ...s, list: insertList(s.list, parent, idx, chain) }));
const patch = (list, id, p) => list.map(b => (b.id === id ? { ...b, f: { ...b.f, ...p } } : b.kids ? { ...b, kids: patch(b.kids, id, p) } : b));
// 블록 하나만 빼기 — 아래 블록들은 위로 붙음 (스크래치처럼). ㄷ자 블록은 안의 블록도 함께 지움
const removeOne = (list, id) => { const i = list.findIndex(b => b.id === id); if (i >= 0) return [...list.slice(0, i), ...list.slice(i + 1)]; return list.map(b => (b.kids ? { ...b, kids: removeOne(b.kids, id) } : b)); };
const clone = b => ({ ...b, id: nid(), f: { ...b.f }, ...(b.kids ? { kids: b.kids.map(clone) } : {}) });
const find = (list, pred) => { for (const b of list) { if (pred(b)) return b; const k = b.kids && find(b.kids, pred); if (k) return k; } return null; };

/* ── 블록 그리기 ── */
const Ctx = createContext(null);
const emW = t => [...String(t)].reduce((a, ch) => a + (/[ㄱ-힣]/.test(ch) ? 1 : /\p{Extended_Pictographic}/u.test(ch) ? 1.25 : 0.6), 0); // 한글 · 이모지는 넓게
// ro: 블록 모음에선 고르는 칸 대신 짧은 알약만 (잘리지 않게)
const Sel = ({ v, ops, on, ro }) => (ro ? <span className="g9-f ro">{ops[v]}</span>
  : <select className="g9-f" value={v} onChange={e => on(e.target.value)}>{Object.entries(ops).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>);
const Inp = ({ v, on, w, ph, num, ro }) => (ro ? <span className="g9-f ro">{v || ph}</span>
  : <input className="g9-f" value={v} placeholder={ph} inputMode={num ? 'numeric' : undefined} onChange={e => on(num ? e.target.value.replace(/\D/g, '') : e.target.value)} style={{ width: `calc(${Math.max((w || 2) * 0.6, emW(v || ph || ''))}em + 18px)` }} />);
const SCOPE_OPS = Object.fromEntries(Object.entries(SCOPE).map(([k, x]) => [k, x.t]));
const SLOT_OPS = Object.fromEntries(Object.entries(SRC).map(([k, x]) => [k, x.t]));
const MCP_OPS = Object.fromEntries(Object.entries(MCPS).map(([k, x]) => [k, `${x.ico} ${x.t}`]));
function Fields({ b, set, ro }) {
  const f = b.f, R = { ro };
  const [on, connect] = useMcpOn();
  switch (b.type) {
    case 'filter': return <><span className="g9-hat">🧩 필터</span><Inp {...R} v={f.name} ph="이름 짓기" w={8} on={v => set({ name: v })} /></>;
    case 'limit': return <><b>제한</b><span className="g9-sub">맞는 것만 보여주기</span></>;
    case 'add': return ro ? <><b>추가</b><Inp ro v={`${f.ico} ${f.label}`} /><span>버튼</span></>
      : <><b>추가</b><Inp v={f.ico} w={2} ph="＋" on={v => set({ ico: v })} /><Inp v={f.label} ph="버튼 이름" w={5} on={v => set({ label: v })} /><span>버튼을</span><Sel v={f.anchor} ops={ANCHOR} on={v => set({ anchor: v })} /><Sel v={f.pos} ops={POS} on={v => set({ pos: v })} /><span>에</span></>;
    case 'map': return <><b>변환</b><Sel {...R} v={f.from} ops={FROM_OPS} on={v => set({ from: v })} /><span>→</span><Inp {...R} v={f.to} w={6} on={v => set({ to: v })} /></>;
    case 'has': return <><span>화면에</span><Sel {...R} v={f.need} ops={NEED_OPS} on={v => set({ need: v })} /><span>이 있으면</span></>;
    case 'price': return <><span>가격</span><Inp {...R} v={f.min} num w={5} on={v => set({ min: v })} /><span>~</span><Inp {...R} v={f.max} num w={5} on={v => set({ max: v })} /><span>원이면</span></>;
    case 'speaker': return <><span>보낸 사람이</span><Inp {...R} v={f.name} w={4} on={v => set({ name: v })} /><span>이면</span></>;
    case 'tap': return <><span className="g9-ico">👆</span><b>누르면</b></>;
    case 'scope': return <><Sel {...R} v={f.scope} ops={SCOPE_OPS} on={v => set({ scope: v, part: Object.keys(SCOPE[v].parts)[v === 'shop' ? 1 : 0] })} /><Sel {...R} v={f.part} ops={SCOPE[f.scope].parts} on={v => set({ part: v })} /><span>화면에서</span></>;
    case 'open': return <><span className="g9-ico">📱</span><b>화면 열기</b><Inp {...R} v={f.screen} w={6} on={v => set({ screen: v })} /></>;
    case 'fill': return <><Sel {...R} v={f.slot} ops={SLOT_OPS} on={v => set({ slot: v, src: Object.keys(SRC[v].ops)[0] })} /><span>←</span>{ro ? <span className="g9-f ro">단톡방 참여자</span> : <Sel v={f.src} ops={SRC[f.slot].ops} on={v => set({ src: v })} />}</>;
    case 'mcp': return <><span className="g9-ico">🔌</span><Sel {...R} v={f.k} ops={MCP_OPS} on={v => set({ k: v })} /><span>로 실행</span>{!ro && !on[f.k] && <button className="g9-con" onClick={() => connect(f.k)}>연결</button>}</>;
    case 'tell': return <><span className="g9-ico">✦</span><span>에이전트에게 알리기</span></>;
    case 'share': return <><span className="g9-ico">💬</span><span>단톡방에 공유</span></>;
    default: return null;
  }
}
function Snap({ parent, idx, top }) {
  const { hot } = useContext(Ctx);
  return <><i className="g9-snap" data-p={parent} data-i={idx} data-top={top ? 1 : undefined} />{hot === parent + ':' + idx && <div className="g9-shadow"><i /></div>}</>;
}
function Blk({ b, ghost }) {
  const c = useContext(Ctx), d = BLK[b.type];
  return (
    <div className={`g9-b ${d.cat}${d.c ? ' c' : ''}${c.pop === b.id ? ' pop' : ''}${!ghost && c.selId === b.id ? ' sel' : ''}`} data-id={b.id} onPointerDown={ghost ? undefined : e => { e.stopPropagation(); c.select(b.id); c.grab(e, b); }} onContextMenu={ghost ? undefined : e => c.menu(e, b)}>
      <div className="g9-row"><Fields b={b} set={p => c.update(b.id, p)} /></div>
      {d.c && <><div className="g9-mouth">{!ghost && <Snap parent={b.id} idx={0} />}<List list={b.kids} parent={b.id} ghost={ghost} />{!b.kids.length && !ghost && <div className="g9-gap" />}</div><div className="g9-foot" /></>}
    </div>
  );
}
function List({ list, parent, ghost }) {
  return list.map((b, i) => <Fragment key={b.id}><Blk b={b} ghost={ghost} />{!ghost && <Snap parent={parent} idx={i + 1} />}</Fragment>);
}
// 블록 모음용 — 짧게 · 끌기 시작만
function PalBlk({ type, onGrab }) {
  const b = useMemo(() => ({ id: 'pal-' + type, type, f: BLK[type].make(), kids: BLK[type].c ? [] : undefined }), [type]);
  const d = BLK[type];
  return (
    <div className={`g9-b ${d.cat}${d.c ? ' c' : ''} pal`} onPointerDown={e => onGrab(e, type)} title="끌어서 캔버스에 끼워요">
      <div className="g9-row"><Fields b={b} set={() => {}} ro /></div>
      {d.c && <><div className="g9-mouth"><div className="g9-gap" /></div><div className="g9-foot" /></>}
    </div>
  );
}

/* ── 미리보기 (오른쪽 위) — 누른 블록 하나에 대한 화면 · 필터 off(원래) / on(적용 후) ── */
const ITEM = { n: '하림 치킨너겟 1kg + 치킨텐더 500g 세트', p: 15900, bg: '#f3c89a', e: '🍗' };
const CHAT = [{ w: '수진', t: '토요일 몇 시에 모여?' }, { w: '민호', t: '난 6시쯤 갈 수 있어' }, { w: '나', t: '7시에 시작할게!' }, { w: '수진', t: '케이크는 내가 사갈게 🎂' }, { w: '지우', t: '나 음료 담당 ㅋㅋ' }, { w: '수진', t: '주차 되는 곳이야?' }];
const GOODS = [{ e: '🍗', n: '치킨너겟 세트', p: 15900 }, { e: '🧀', n: '치즈 플래터', p: 32000 }, { e: '🍟', n: '감자튀김 2kg', p: 8900 }, { e: '🥤', n: '음료 12캔', p: 12000 }];
const won = n => (+n || 0).toLocaleString('ko-KR') + '원';
const iga = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? '이' : '가'); };
const ro = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 && c % 28 !== 8 ? '으로' : '로'); };
const whoOf = n => (!n || /^\[.*\]$/.test(n.trim()) ? '수진' : n.trim()); // [이름] · [00] 자리는 예시로 수진
function ChatMock({ only, extra }) {
  const shown = only ? CHAT.filter(m => m.w === only) : CHAT;
  return (
    <div className="g9-chat">
      <div className="g9-chh">‹ <b>1/8 생일파티</b><small>8</small></div>
      <div className="g9-chb">
        {shown.map((m, i) => <div key={i} className={'g9-msg' + (m.w === '나' ? ' me' : '')}>{m.w !== '나' && <small>{m.w}</small>}<span>{m.t}</span></div>)}
        {only && <div className="g9-hid">다른 사람 메시지 {CHAT.length - shown.length}개 숨김</div>}
        {extra}
      </div>
    </div>
  );
}
const PriceList = ({ min, max }) => (
  <div className="g9-plist">{GOODS.map(g => { const out = min != null && (g.p < +min || g.p > +max); return out ? null : <div key={g.n}><span>{g.e}</span><b>{g.n}</b><em>{won(g.p)}</em></div>; })}</div>
);
const Base = ({ fd }) => { // 필터 없는 원래 화면
  const off = { ...fd, verb: null };
  switch (fd.scope) {
    case 'shop': return fd.part === 'list' ? <PriceList /> : <div className="g9-stz"><Detail fd={off} sample="쿠팡" /></div>;
    case 'map': return <div className="g9-stz"><MapFrame fd={off} /></div>;
    case 'chat': return <ChatMock />;
    case 'stay': return <div className="g9-card"><div className="g9-ph">🏠</div><b>운하뷰 아파트 · 요르단</b><small>★ 4.8 · 1박 189,000원</small></div>;
    case 'video': return <div className="g9-card"><div className="g9-ph dark">▶</div><b>파티 게임 10가지</b><small>조회수 12만회</small></div>;
    default: return null;
  }
};
const Shot = ({ fd }) => (fd.scope === 'map' ? <div className="g9-stz"><MapFrame fd={fd} /></div> : fd.part === 'list' ? <div className="g9-stz"><ListFrame fd={fd} /></div> : <div className="g9-stz"><Detail fd={fd} sample="쿠팡" /></div>);
// 블록 하나(없으면 전체)에 대해 { off, on, cap }
function view(b, fd) {
  const base = fd.scope ? <Base fd={fd} /> : null;
  const none = { off: base, on: base, cap: '' };
  const lim = list => { // 제한 블록 안 조건
    const sp = list.find(x => x.type === 'speaker'), pr = list.find(x => x.type === 'price');
    if (sp) { const w = whoOf(sp.f.name); return { off: <ChatMock />, on: <ChatMock only={w} />, cap: `${iga(w)} 한 말만 남아요${w !== sp.f.name ? ` · ${sp.f.name} 자리 예: ${w}` : ''}` }; }
    if (pr) return { off: <PriceList />, on: <PriceList min={pr.f.min} max={pr.f.max} />, cap: `${won(pr.f.min)} ~ ${won(pr.f.max)} 상품만 보여요` };
    return { ...none, cap: '안에 조건 블록을 끼우면 무엇을 남길지 보여요' };
  };
  const t = b?.type;
  if (!b || t === 'filter') {
    if (fd.verb === 'insert' && fd.scope) return { off: base, on: <Shot fd={fd} />, cap: `${fd.el.ico} ${fd.el.label} 버튼이 생겨요` };
    if (fd.verb === 'show') { const L = (fd.script && mainOf(fd.script)?.list) || []; const l = L.find(x => x.type === 'limit'); return lim(l?.kids || []); }
    if (fd.verb === 'map') return view({ type: 'map', f: { from: fd.rule.split(' → ')[0], to: fd.rule.split(' → ')[1] } }, fd);
    return { off: null, on: null, cap: fd.scope ? '' : '블록을 끼우면 여기에 보여요' };
  }
  switch (t) {
    case 'scope': { const f2 = { ...fd, scope: b.f.scope, part: b.f.part }; return { off: <Base fd={f2} />, on: <Base fd={f2} />, cap: `${SCOPE[b.f.scope].t} · ${SCOPE[b.f.scope].parts[b.f.part]} 화면에 적용돼요` }; }
    case 'has': { const ok = fd.scope && fitsNeeds([b.f.need], fd.scope); return { ...none, cap: fd.scope ? `${ok ? '✓' : '✗'} 이 화면에 ${NEED_OPS[b.f.need]}${ok ? '이 있어요' : '이 없어요'}` : '화면 블록을 먼저 끼워요' }; }
    case 'speaker': return lim([b]);
    case 'price': return lim([b]);
    case 'limit': return lim(b.kids);
    case 'add': case 'tap': return fd.scope ? { off: base, on: <Shot fd={fd} />, cap: t === 'tap' ? `${eul(fd.el.label || '버튼')} 누르면 안의 블록이 실행돼요` : `${b.f.ico} ${b.f.label} 버튼 · ${ANCHOR[b.f.anchor]} ${POS[b.f.pos]}` } : none;
    case 'map': {
      const ex = { 가격: ['€ 12.50', '약 18,400원'], '날짜 표현': ['다음 주 토요일', '📅 12월 26일 (토)'], 수량: ['3개', '9명 기준 1인당 0.3개'] }[b.f.from] || ['원래 값', b.f.to];
      const card = v => <div className="g9-val"><small>{b.f.from}</small><b>{v}</b></div>;
      return { off: card(ex[0]), on: card(b.f.from === '가격' && b.f.to !== '원화 총액' ? b.f.to : ex[1]), cap: `${b.f.from} → ${b.f.to}` };
    }
    case 'open': case 'fill': return { off: base, on: <div className="g9-stz"><GiftScreen fd={fd} item={ITEM} sel={t === 'fill' ? b.f.slot : null} /></div>, cap: t === 'fill' ? `${SRC[b.f.slot].t} ← ${SRC[b.f.slot].ops[b.f.src]}` : `누르면 ‘${b.f.screen}’ 화면이 열려요` };
    case 'mcp': { const m = MCPS[b.f.k]; return { off: base, on: <div className="g9-mcpc"><span>{m.ico}</span><b>{m.t}</b><small>필요한 값 · {m.needs.map(n => n.replace('|', ' 또는 ')).join(', ')}</small></div>, cap: `🔌 ${ro(m.t)} 실행돼요` }; }
    case 'tell': return { off: null, on: <div className="g9-agb"><small>✦ Agent</small><p>{eul(fd.el.label || '버튼')} 눌렀어요 — 받는 사람을 고를까요?</p></div>, cap: '누르면 오른쪽 에이전트가 말을 걸어요' };
    case 'share': return { off: <ChatMock />, on: <ChatMock extra={<div className="g9-msg me"><span className="g9-shr">🎁 선물 보냈어요 · {ITEM.n.slice(0, 10)}…</span></div>} />, cap: '보낸 뒤 단톡방에 알려요' };
    default: return none;
  }
}
const LABEL = { filter: '필터 전체', limit: '제한', add: '추가', map: '변환', has: '화면 조건', price: '가격 조건', speaker: '보낸 사람', tap: '누르면', scope: '화면', open: '화면 열기', fill: '채우기', mcp: '연결', tell: '에이전트', share: '공유' };
function Stage({ fd, b, on, setOn }) {
  const v = view(b, fd), body = on ? v.on : v.off;
  return (
    <div className="g9-stage">
      <div className="g9-sth">
        <span>미리보기 <i>· {LABEL[b?.type] || '필터 전체'}</i></span>
        <button className={'g9-sw' + (on ? ' on' : '')} onClick={() => setOn(!on)} aria-pressed={on} title="필터 적용 전 · 후"><em>off</em><em>on</em></button>
      </div>
      <div className="g9-stv">{body || <p className="g9-stx">{on ? '보여줄 화면이 없어요' : '필터 적용 전 — 아직 아무것도 없어요'}</p>}</div>
      {v.cap && <p className={'g9-cap' + (on ? '' : ' off')}>{on ? v.cap : '필터 적용 전 · 원래 화면'}</p>}
    </div>
  );
}

/* ── 앱 ── */

export default function BlockStudio({ fd, setFd, onClose, onSave, dirty }) {
  const [init] = useState(() => toStacks(fd));
  const stacks = fd.script || init;
  const set = s => setFd(o => compile(s, o));
  const cfd = useMemo(() => compile(stacks, fd), [stacks]); // eslint-disable-line react-hooks/exhaustive-deps
  const [drag, setDrag] = useState(null); // { chain, dx, dy, x, y, trash }
  const [hot, setHot] = useState(null);
  const [pop, setPop] = useState(null);
  const [cmenu, setCmenu] = useState(null); // 우클릭 { b, x, y, el, loose }
  useEffect(() => { if (!cmenu) return; const h = () => setCmenu(null); addEventListener('click', h); addEventListener('blur', h); return () => { removeEventListener('click', h); removeEventListener('blur', h); }; }, [cmenu]);
  const [cat, setCat] = useState('hat');
  const z = 1; // 확대 없음
  const [selId, setSelId] = useState(null); // 누른 블록 → 미리보기
  const [fOn, setFOn] = useState(true); // 미리보기 필터 off / on
  const cv = useRef(null), pal = useRef(null), secs = useRef({});
  const st = useRef({}); st.current = { stacks, drag, hot, z };

  const begin = (e, chain, el, restStacks) => {
    const r = el.getBoundingClientRect(), k = el.closest('.g9-pal') ? z : 1; // 블록 모음은 확대 안 됨 → 잡은 점을 캔버스 배율로
    if (restStacks) set(restStacks);
    setDrag({ chain, dx: (e.clientX - r.left) * k, dy: (e.clientY - r.top) * k, x: e.clientX, y: e.clientY });
  };
  // 캔버스 블록 잡기 — 4px 넘게 움직여야 떼어냄 (그냥 클릭은 그대로)
  const grab = (e, b) => {
    if (e.button !== 0 || /INPUT|SELECT|BUTTON|OPTION/.test(e.target.tagName)) return;
    e.stopPropagation(); e.preventDefault();
    const el = e.currentTarget, x0 = e.clientX, y0 = e.clientY;
    const mv = ev => {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      off();
      const [rest, chain] = detach(st.current.stacks, b.id);
      if (chain) begin(e, chain, el, rest);
    };
    const off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', off); };
    addEventListener('pointermove', mv); addEventListener('pointerup', off);
  };
  const grabPal = (e, type) => { if (e.button !== 0) return; e.preventDefault(); begin(e, [mk(type)], e.currentTarget); };

  useEffect(() => {
    if (!drag) return;
    const near = (x, y) => {
      const hat = st.current.drag.chain[0].type === 'filter'; // 🧩 필터 블록은 묶음 맨 위에만 끼움
      const gx = x - st.current.drag.dx, gy = y - st.current.drag.dy;
      let best = null, bd = 44 * st.current.z;
      cv.current.querySelectorAll(hat ? '.g9-stacks .g9-snap[data-top]' : '.g9-stacks .g9-snap').forEach(s => { const r = s.getBoundingClientRect(), d = Math.hypot(r.left - gx, r.top - gy); if (d < bd) { bd = d; best = s.dataset.p + ':' + s.dataset.i; } });
      return best;
    };
    const mv = e => {
      const trash = e.clientX < pal.current.getBoundingClientRect().right;
      setDrag(d => d && { ...d, x: e.clientX, y: e.clientY, trash });
      setHot(trash ? null : near(e.clientX, e.clientY));
    };
    const up = e => {
      const { drag: d, hot: h, stacks: s, z: k } = st.current;
      const pr = pal.current.getBoundingClientRect();
      if (e.clientX < pr.right) set(s); // 🗑 블록 모음에 놓으면 지움
      else if (h) { const [p, i] = h.split(':'); set(insert(s, p, +i, d.chain)); setPop(d.chain[0].id); setTimeout(() => setPop(null), 400); }
      else {
        const r = cv.current.getBoundingClientRect();
        const x = Math.max(8, (e.clientX - d.dx - r.left + cv.current.scrollLeft) / k), y = Math.max(8, (e.clientY - d.dy - r.top + cv.current.scrollTop) / k);
        set([...s, { id: nid(), x, y, list: d.chain }]);
      }
      setDrag(null); setHot(null);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
    return () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  }, [!!drag]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPalScroll = () => { const t = pal.current.scrollTop + 30; let c = 'hat'; CATS.forEach(([k]) => { if (secs.current[k]?.offsetTop <= t) c = k; }); setCat(c); };

  const menu = (e, b) => {
    if (/INPUT|SELECT|OPTION/.test(e.target.tagName)) return; // 글자 칸은 원래 메뉴(붙여넣기 등)
    e.preventDefault(); e.stopPropagation();
    const loose = !find(mainOf(stacks)?.list || [], x => x.id === b.id);
    setCmenu({ b, x: e.clientX, y: e.clientY, el: e.currentTarget, loose });
  };
  // 복제하기: 이 블록과 아래 블록들을 복사해 마우스에 붙임 → 한 번 더 누르면 그 자리에 놓임
  const dup = () => { const { b, x, y, el } = cmenu; const all = stacks.flatMap(s => [s.list]); let chain = null; for (const l of all) { const [, g] = strip(l, b.id); if (g) { chain = g; break; } } setCmenu(null); if (chain) begin({ clientX: x, clientY: y }, chain.map(clone), el); };
  const del = () => { const id = cmenu.b.id; setCmenu(null); set(stacks.map(s => ({ ...s, list: removeOne(s.list, id) })).filter(s => s.list.length)); };
  const selB = selId && stacks.reduce((a, x) => a || find(x.list, y => y.id === selId), null);
  const ctx = { hot, grab, pop, menu, selId, select: setSelId, update: (id, p) => set(stacks.map(s => ({ ...s, list: patch(s.list, id, p) }))) };
  const main = mainOf(stacks);
  return (
    <Ctx.Provider value={ctx}>
      <div className={'g9' + (drag ? ' dragging' : '')}>
        <header className="g9-top">
          <button className="g7-back" onClick={onClose} aria-label="필터 설계 닫기">‹</button>
          <span className="g7-kick">필터 설계</span>
          <b className="g9-name">{cfd.el.ico || '🧩'} {cfd.name || '이름 없는 필터'}</b>
          <span className="sp" />
          <button className="g7-save" disabled={!dirty || !cfd.name.trim()} title={cfd.name.trim() ? '' : '🧩 필터 블록에 이름을 지어요'} onClick={onSave}>{dirty ? '저장' : '저장됨'}</button>
        </header>
        <div className="g9-main">
          <nav className="g9-cats">{CATS.map(([k, t]) => <button key={k} className={k + (cat === k ? ' on' : '')} onClick={() => { setCat(k); pal.current.scrollTo({ top: secs.current[k].offsetTop - 8, behavior: 'smooth' }); }}><i />{t}</button>)}</nav>
          <div className={'g9-palw' + (drag ? ' trash' + (drag.trash ? ' over' : '') : '')}><div className="g9-pal" ref={pal} onScroll={onPalScroll}>
            {CATS.map(([k, t]) => (
              <section key={k} ref={el => { secs.current[k] = el; }} className={k}>
                <h4><i />{t}</h4>
                {PAL[k].map(type => <PalBlk key={type} type={type} onGrab={grabPal} />)}
              </section>
            ))}
          </div>
            {drag && <div className="g9-bin"><span>🗑</span>여기 놓으면 지워요</div>}
          </div>
          <div className="g9-cv">
            <div className="g9-scroll" ref={cv} onPointerDown={e => { if (!e.target.closest('.g9-b')) setSelId(null); }}><div className="g9-stacks" style={{ zoom: z }}>
              {stacks.map(s => (
                <div key={s.id} className={'g9-stack' + (s === main ? ' main' : ' loose')} style={{ left: s.x, top: s.y }} title={s === main ? '' : '🧩 필터 블록에 끼워야 동작해요'}>
                  {s.list[0]?.type !== 'filter' && <Snap parent={s.id} idx={0} top />}
                  <List list={s.list} parent={s.id} />
                  {s === main && s.list.length === 1 && !hot && <div className="g9-hint" />}
                </div>
              ))}
              {!stacks.length && !drag && <div className="g9-empty">🧩 필터 블록을 끌어와 시작해요</div>}
            </div></div>
            <Stage fd={cfd} b={selB} on={fOn} setOn={setFOn} />
          </div>
        </div>
        {cmenu && (
          <div className="g9-cm" style={{ left: Math.min(cmenu.x, innerWidth - 240), top: Math.min(cmenu.y, innerHeight - 150) }} onClick={e => e.stopPropagation()}>
            {cmenu.loose && cmenu.b.type !== 'filter' && <p>🧩 필터에 붙어 있지 않아 흐리게 보여요 — 끌어서 끼우면 동작해요</p>}
            <button onClick={dup}>복제하기</button>
            <button className="del" onClick={del}>블록 삭제하기{BLK[cmenu.b.type].c && cmenu.b.kids.length ? ' (안의 블록 포함)' : ''}</button>
          </div>
        )}
        {drag && <div className={'g9-ghost' + (drag.trash ? ' bye' : '')} style={{ left: drag.x - drag.dx, top: drag.y - drag.dy }}><div style={{ zoom: z }}><List list={drag.chain} parent="ghost" ghost /></div></div>}
      </div>
    </Ctx.Provider>
  );
}

/* 오른쪽 에이전트에게 말로 — 블록을 바꿔 끼움 */
export const scriptAsk = (fd, q) => {
  let stacks = fd.script || toStacks(fd);
  const main = mainOf(stacks); if (!main) return { t: '🧩 필터 블록이 없어요.' };
  const tap = find(main.list, b => b.type === 'tap'), open = find(main.list, b => b.type === 'open');
  const setFill = (slot, src) => {
    const f = find(main.list, b => b.type === 'fill' && b.f.slot === slot);
    if (f) stacks = stacks.map(s => ({ ...s, list: patch(s.list, f.id, { src }) }));
    else if (open) stacks = insert(stacks, open.id, open.kids.length, [mk('fill', { slot, src })]);
    else return false;
    return true;
  };
  const add = blk => { if (!tap) return false; stacks = insert(stacks, tap.id, tap.kids.length, [blk]); return true; };
  let t;
  if (/미입금|안\s?낸|입금\s?안/.test(q)) t = setFill('to', 'unpaid') ? '‘받는 사람 ← 미입금자’ 블록으로 바꿨어요 (은지 · 태현 · 서연).' : '‘화면 열기’ 블록이 먼저 있어야 해요.';
  else if (/단톡|참여자/.test(q)) t = setFill('to', 'room') ? '‘받는 사람 ← 단톡방 참여자’로 끼웠어요.' : '‘화면 열기’ 블록이 먼저 있어야 해요.';
  else if (/내\s?주소|우리\s?집/.test(q)) t = setFill('addr', 'me') ? '‘배송지 ← 내 주소로’ 블록으로 바꿨어요.' : '‘화면 열기’ 블록이 먼저 있어야 해요.';
  else if (/메시지|카드|문구/.test(q)) t = setFill('msg', 'ctx') ? '‘메시지 카드 ← 맥락으로 자동 작성’ 블록을 끼웠어요.' : '‘화면 열기’ 블록이 먼저 있어야 해요.';
  else if (/심부름/.test(q)) {
    const m = find(main.list, b => b.type === 'mcp');
    if (m) stacks = stacks.map(s => ({ ...s, list: patch(s.list, m.id, { k: 'errand' }) })); else add(mk('mcp', { k: 'errand' }));
    const h = find(main.list, b => b.type === 'has' && b.f.need === '구매/배송');
    if (h) stacks = stacks.map(s => ({ ...s, list: patch(s.list, h.id, { need: '물건|가게' }) }));
    t = '🔌 심부름 대행 블록을 끼우고, 조건을 ‘물건 또는 가게가 있으면’으로 바꿨어요 — 이제 지도에도 맞아요.';
  } else if (/공유/.test(q)) t = add(mk('share')) ? '‘💬 단톡방에 공유’ 블록을 누르면 아래에 끼웠어요.' : '‘누르면’ 블록이 먼저 있어야 해요.';
  else return { t: '블록으로 바꿀 수 있는 말: 받는 사람은 미입금자만 · 배송지는 내 주소로 · 심부름 대행으로 · 보낸 뒤 단톡방에 공유', saw: '필터 설계' };
  return { fd: compile(stacks, fd), t, saw: '필터 설계 · 블록' };
};
