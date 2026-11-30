import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Trail.css';

// 히스토리: 워크플로 빌더처럼 카드가 선으로 이어짐 (2026-11-27 모양 결정)
//   표면(카드 머리) = 페이지 명 · 카드 안 회색 줄 = 그 페이지에서 한 행동 하나하나
//   왼쪽 디깅의 행동(가게 · 폴더 · 하이라이트)도, 오른쪽 제작의 행동(장 추가 · 발행 줄 담기)도 같은 트리로그로 찍힘
//   행동은 'blip:act' { label, kind, ctx, topic, ch, lang, min } 로 들어옴. kind 'open' = 새 카드(화면).
//   '무엇 · 값' 꼴 label은 [무엇 | 값] 두 칸 줄로. 머리 누르면 접고 펼침 · 머리를 잡아 위로 끌면 그 화면이 다시 뜸.
//   옛 줄을 누르면 거기서부터 다시(갈라짐 = 아랫줄 가지). 같은 맥락 영상 3개 이상 = '.blip' 줄 → 우클릭 = blip analysis
const CARD_W = 170, GAP = 46, X0 = 16, Y0 = 26, HEAD = 30, ROW = 21, PAD = 7, CAP = 3;
let nid = 0;

export default function Trail() {
  const [nodes, setNodes] = useState([]); // { id, label, kind, ctx, topic, parent, lane, meta }
  const [cur, setCur] = useState(null);
  const [groups, setGroups] = useState([]); // { id, ids:[], ctx, topic, open }
  const [shut, setShut] = useState({});   // 카드 id → 머리만 남게 접음
  const [more, setMore] = useState({});   // 카드 id → 지난 줄까지 다 보임
  const [menu, setMenu] = useState(null); // { x, y, g }
  const [report, setReport] = useState(null); // { g, x, y }
  const [editing, setEditing] = useState(null); // 고치는 중인 분석 줄
  const [lineMenu, setLineMenu] = useState(null); // 분석 줄 우클릭 메뉴 { k, x, y }
  const scroller = useRef(null);
  const st = useRef({ nodes, cur, groups });
  st.current = { nodes, cur, groups };

  useEffect(() => {
    const last = { t: 0 }; // 고운 이름의 기록이 방금 왔으면 범용 '클릭' 기록은 생략
    // 그냥 넘기기(휠 · 밀기로 다음 콘텐츠를 보기만 함)는 기록하지 않음: soft '열기'는 잠깐 쥐고 있다가
    //   그 화면에서 실제로 뭔가 했을 때만 그 행동 바로 앞에 남김. 또 넘기면 쥐고 있던 건 버리고 새 것으로 (2026-11-27)
    let pending = null;
    const on = e => {
      const d = e.detail || {};
      if (d.soft) { pending = { ...d, soft: false }; return; }
      if (pending) {
        const p = pending; pending = null;
        if (!(d.kind === 'open' && d.key && d.key === p.key)) on({ detail: p }); // 같은 화면을 직접 연 거면 그 열기가 대신함
      }
      const { nodes: ns, cur: c, groups: gs } = st.current;
      last.t = Date.now();
      if (d.kind === 'open' && d.key) {
        // 지금 보고 있는 화면을 또 '열기'면: 새 카드를 만들지 않고 그 카드로 (중복 방지)
        let scr = null;
        for (let x = ns.find(n => n.id === c); x; x = ns.find(n => n.id === x.parent)) if (x.kind === 'open') { scr = x; break; }
        if (scr && scr.meta.key === d.key) { setCur(scr.id); st.current = { ...st.current, cur: scr.id }; return; }
        // 질문으로 막 만든 빈 카드가 있으면: 곧 열린 결과 화면을 그 카드에 흡수 (머리는 질문 그대로, 복원용 key만 받음)
        const curN = ns.find(n => n.id === c);
        if (curN?.kind === 'open' && curN.meta.q && !curN.meta.key && Date.now() - (curN.meta.at || 0) < 1500 && !ns.some(n => n.parent === c)) {
          const next = ns.map(n => (n.id === c ? { ...n, meta: { ...n.meta, key: d.key } } : n));
          setNodes(next); st.current = { ...st.current, nodes: next };
          return;
        }
      }
      // 같은 행동을 연속으로 반복하면: 줄을 쌓지 않고 그 줄에 'N번 반복'
      if (d.kind !== 'open') {
        const curN = ns.find(n => n.id === c);
        if (curN && curN.kind !== 'open' && curN.kind === (d.kind || 'act') && curN.label === d.label && (curN.ctx || null) === (d.ctx || null)) {
          const next = ns.map(n => (n.id === c ? { ...n, n: (n.n || 1) + 1, meta: { ...n.meta, at: Date.now() } } : n));
          setNodes(next); st.current = { ...st.current, nodes: next };
          return;
        }
      }
      const id = 'n' + ++nid;
      const parent = c;
      const sibling = ns.some(n => n.parent === parent);
      const lane = !ns.length ? 0 : sibling ? Math.max(...ns.map(n => n.lane)) + 1 : ns.find(n => n.id === parent)?.lane ?? 0;
      const node = { id, label: d.label, kind: d.kind || 'act', ctx: d.ctx || null, topic: d.topic, parent, lane, meta: { ch: d.ch, lang: d.lang, min: d.min, mine: d.mine, key: d.key, title: d.title, q: d.q, wid: d.wid, at: Date.now() } };
      const next = [...ns, node];
      setNodes(next);
      setCur(id);
      st.current = { ...st.current, nodes: next, cur: id }; // 같은 틱에 연이어 오는 행동(열기+행동)도 안 잃게 즉시 반영
      // 같은 맥락(ctx)으로 이어진 구간: 조상을 거슬러 올라가며 ctx가 같은 동안
      if (node.ctx) {
        const chain = [];
        for (let n = node; n && n.ctx === node.ctx; n = next.find(x => x.id === n.parent)) chain.unshift(n.id);
        const watches = chain.filter(x => next.find(n => n.id === x).kind === 'watch').length;
        let ngs = gs;
        if (watches >= 3) {
          const g0 = gs.find(g => g.ids.some(x => chain.includes(x)));
          ngs = g0 ? gs.map(g => (g === g0 ? { ...g, ids: chain } : g)) : [...gs, { id: 'g' + id, ids: chain, ctx: node.ctx, topic: node.topic, open: false }];
        } else if (gs.some(g => g.ids.some(x => chain.includes(x)))) {
          ngs = gs.map(g => (g.ids.some(x => chain.includes(x)) ? { ...g, ids: chain } : g));
        }
        if (ngs !== gs) { setGroups(ngs); st.current = { ...st.current, groups: ngs }; }
      }
    };
    addEventListener('blip:act', on);
    // 세세한 행동도 기록: 글 하이라이트(고르기) · 빈칸 선언으로 물어본 것 · 왼쪽에서 조각 가져오기
    //   이런 건 '지금 하던 일'의 일부라 지금 마디의 맥락(ctx)을 이어받음 → .blip 묶음이 끊기지 않음
    const fire = (label, kind) => {
      const c = st.current.nodes.find(n => n.id === st.current.cur);
      on({ detail: { label, kind, ctx: c?.ctx || null, topic: c?.topic } });
    };
    const short = t => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > 12 ? x.slice(0, 12) + '…' : x; };
    let lastSel = '';
    const up = e => {
      if (!e.target.closest?.('.pane.dig') || e.target.closest('input, textarea, [contenteditable="true"], .tr')) return;
      setTimeout(() => {
        const t = (getSelection()?.toString() || '').trim();
        if (t.length < 2 || t === lastSel) return;
        lastSel = t;
        fire('‘' + short(t) + '’ 하이라이트', 'hl');
      }, 0);
    };
    // 새로 물어본 것은 늘 새 카드 — 이전 화면에 묶으려면 명분이 필요한데, 새 질문은 새 여정이라 명분이 없음 (2026-11-27)
    const ask = e => {
      const q = (e.detail?.q || '').trim();
      if (!q) return;
      setTimeout(() => {
        if (e.defaultPrevented) return; // 화면 안에서 처리된 질문은 그쪽이 따로 남김
        const { nodes: ns, cur: c } = st.current;
        const label = '“' + short(q) + '” 검색';
        const curN = ns.find(n => n.id === c);
        // 질문 직후 결과 화면이 먼저 열렸으면: 그 카드 머리를 질문으로 바꿈
        if (curN?.kind === 'open' && !curN.meta.q && Date.now() - (curN.meta.at || 0) < 800 && !ns.some(n => n.parent === c)) {
          const next = ns.map(n => (n.id === c ? { ...n, label, meta: { ...n.meta, title: label, q: true } } : n));
          setNodes(next); st.current = { ...st.current, nodes: next };
          return;
        }
        on({ detail: { label, kind: 'open', ctx: null, key: '', title: label, q: true } });
      }, 0);
    };
    const drag = e => {
      const u = e.target.closest?.('.pane.dig [data-tear]');
      if (u) fire('‘' + short(u.dataset.name || u.innerText || u.getAttribute('alt') || '조각') + '’ 가져오기', 'take');
    };
    // 왼쪽 디깅에서 누른 버튼은 다 기록 — 화면이 고운 이름으로 따로 남긴 클릭(가게 · 핀 …)은 그쪽 것만
    const click = e => {
      const el = e.target.closest?.('button, [role="button"], .go');
      // 디깅 화면 + 경험 작은 창(.mw) 안의 클릭까지 — 창은 dig DOM 밖에 떠 있음
      if (!el || !(el.closest('.pane.dig') || el.closest('.mw')) || el.closest('.tr, .slider, input, textarea')) return;
      const t0 = Date.now();
      const txt = short((el.innerText || el.getAttribute('aria-label') || '').trim());
      if (!txt || txt.length < 2) return; // ‹ × − 같은 한 글자 장식 버튼은 생략
      setTimeout(() => { if (last.t >= t0) return; fire(txt + ' 클릭', 'act'); }, 0);
    };
    document.addEventListener('mouseup', up);
    document.addEventListener('click', click, true);
    addEventListener('blip:ask', ask);
    addEventListener('dragstart', drag, true);
    return () => {
      removeEventListener('blip:act', on);
      document.removeEventListener('mouseup', up); document.removeEventListener('click', click, true); removeEventListener('blip:ask', ask); removeEventListener('dragstart', drag, true);
    };
  }, []);

  const watchN = g => g.ids.filter(x => nodes.find(n => n.id === x)?.kind === 'watch').length;
  const byId = {};
  nodes.forEach(n => { byId[n.id] = n; });
  const screenOf = n => { for (let x = n.kind === 'open' ? byId[n.parent] : n; x; x = byId[x.parent]) if (x.kind === 'open') return x.id; return null; };

  // ---- 카드 만들기: 화면(open) 하나 = 카드 하나, 화면 밖 행동(검색 등)은 작은 단독 카드 ----
  const cards = [];
  const cardAt = {}; // node id → 카드 번호
  nodes.forEach(n => {
    if (n.kind === 'open') { cardAt[n.id] = cards.length; cards.push({ id: n.id, head: n, rows: [] }); return; }
    const sc = screenOf(n);
    if (sc != null && cardAt[sc] != null) { cardAt[n.id] = cardAt[sc]; cards[cardAt[sc]].rows.push(n); return; }
    cardAt[n.id] = cards.length; cards.push({ id: n.id, head: null, rows: [n] });
  });
  // 자리: 부모 카드의 오른쪽. 부모에게 이미 다음 카드가 있으면 아랫줄(가지)
  let maxLane = 0;
  cards.forEach((c, i) => {
    const first = c.head || c.rows[0];
    const pi = first.parent != null && cardAt[first.parent] != null && cardAt[first.parent] !== i ? cardAt[first.parent] : null;
    c.parent = pi == null && i > 0 ? i - 1 : pi; // 끊긴 카드도 흐름으로 이음
    if (c.parent == null) { c.col = 0; c.lane = 0; }
    else if (cards.some((x, j) => j < i && x.parent === c.parent)) { maxLane += 1; c.lane = maxLane; c.col = cards[c.parent].col + 1; }
    else { c.lane = cards[c.parent].lane; c.col = cards[c.parent].col + 1; }
  });
  // 카드 안의 줄: .blip 묶음은 한 줄로 (펼치면 안의 행동이 이어짐)
  const rowsOf = c => {
    const out = [];
    c.rows.forEach(n => {
      const g = groups.find(x => x.ids.includes(n.id));
      if (g) {
        if (g.ids[0] === n.id) out.push({ type: 'group', g, id: 'g' + n.id });
        if (g.open) out.push({ type: 'sub', n, id: n.id });
        return;
      }
      out.push({ type: 'row', n, id: n.id });
    });
    return out;
  };
  const visRows = c => {
    if (shut[c.id]) return [];
    const all = rowsOf(c);
    return all.length <= CAP + 1 || more[c.id] ? all : all.slice(-CAP); // 최근 행동부터 보이고, 지난 건 접어 둠
  };
  const hiddenN = c => (shut[c.id] ? 0 : Math.max(0, rowsOf(c).length - visRows(c).length));
  const hOf = c => (c.head ? HEAD : PAD) + (visRows(c).length + (hiddenN(c) ? 1 : 0)) * ROW + (visRows(c).length || hiddenN(c) ? PAD * 2 : PAD) - (c.head ? 0 : PAD);
  // 아랫줄(가지)은 그 줄에서 가장 큰 카드만큼 내려감
  const laneH = [];
  cards.forEach(c => { laneH[c.lane] = Math.max(laneH[c.lane] || 0, hOf(c)); });
  let acc = Y0;
  const laneY = laneH.map(h => { const y = acc; acc += h + 22; return y; });
  cards.forEach(c => { c.x = X0 + c.col * (CARD_W + GAP); c.y = laneY[c.lane]; });
  const width = X0 + (cards.length ? Math.max(...cards.map(c => c.col)) + 1 : 1) * (CARD_W + GAP) + 10;
  const height = Math.max(74, acc - 22 + 12);

  useLayoutEffect(() => {
    const el = scroller.current;
    const c = cur != null && cardAt[cur] != null ? cards[cardAt[cur]] : cards[cards.length - 1];
    if (el && c) el.scrollTo({ left: Math.max(0, c.x + CARD_W - el.clientWidth + 36), behavior: 'smooth' });
  }, [nodes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // 선: 부모 카드 오른쪽 → 내 카드 왼쪽 (끝에 점, 가지는 아래로 굽음)
  const links = cards.filter(c => c.parent != null).map(c => {
    const p = cards[c.parent];
    const a = { x: p.x + CARD_W, y: p.y + 15 }, b = { x: c.x, y: c.y + 15 };
    return (
      <g key={'l' + c.id}>
        <path d={`M${a.x} ${a.y} C ${a.x + GAP * .6} ${a.y}, ${b.x - GAP * .6} ${b.y}, ${b.x} ${b.y}`} />
        <circle cx={a.x + 1.5} cy={a.y} r="3" /><circle cx={b.x - 1.5} cy={b.y} r="3" />
      </g>
    );
  });

  // 분석 줄: 묶음에 붙여 둠 (한 번 읽은 경향은 고친 대로 남음)
  const repG = report && groups.find(g => g.id === report.g.id);
  const lines = repG ? (repG.analysis || analyze(repG, nodes)) : [];
  const saveLine = (k, text) => {
    const t = text.trim();
    setEditing(null);
    if (!t || t === lines[k].text) return;
    setGroups(gs => gs.map(g => (g.id !== repG.id ? g : { ...g, analysis: lines.map((l, i) => (i === k ? { text: t, mine: true } : l)) })));
  };
  const toggle = g => setGroups(gs => gs.map(x => (x.id === g.id ? { ...x, open: !x.open } : x)));
  const ctx = (e, g) => {
    e.preventDefault(); e.stopPropagation(); // 화면 전체의 우클릭(빈칸 선언) 대신 이 묶음의 메뉴
    const r = e.currentTarget.closest('.tr').getBoundingClientRect();
    setMenu({ g, x: e.clientX - r.left, y: e.clientY - r.top });
  };
  useEffect(() => {
    if (!menu && !report) return undefined;
    const close = e => { if (!e.target.closest?.('.tr-menu, .tr-report')) { setMenu(null); setReport(null); setLineMenu(null); setEditing(null); } else if (!e.target.closest?.('.tr-linemenu')) setLineMenu(null); };
    const esc = e => { if (e.key === 'Escape') { setMenu(null); setReport(null); setLineMenu(null); } };
    addEventListener('pointerdown', close, true); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', close, true); removeEventListener('keydown', esc); };
  }, [menu, report]);

  // '무엇 · 값' → 두 칸 줄
  const split = l => { const i = (l || '').indexOf(' · '); return i > 0 && i < 16 ? [l.slice(0, i), l.slice(i + 3)] : [null, l]; };

  if (!nodes.length) return <div className="tr empty" aria-hidden="true" />;
  return (
    <div className="tr" style={{ height: Math.min(height, 236) }}>
      <div className="tr-scroll" ref={scroller}>
        <div className="tr-canvas" style={{ width, height }}>
          <svg className="tr-links" width={width} height={height} aria-hidden="true">{links}</svg>
          {cards.map((c, ci) => {
            const inCur = cur != null && cardAt[cur] === ci;
            const rs = visRows(c), hid = hiddenN(c);
            return (
              <div key={c.id} className={'tc' + (inCur ? ' cur' : '') + (c.head ? '' : ' mini')} style={{ left: c.x, top: c.y, width: CARD_W }}>
                {c.head && (
                  <button className="tc-h" draggable
                    onDragStart={e => { e.dataTransfer.setData('text/blip-restore', c.head.meta.key || ''); e.dataTransfer.effectAllowed = 'copy'; }}
                    onClick={() => setShut(f => ({ ...f, [c.id]: !f[c.id] }))}
                    title={(c.head.meta.title || c.head.label) + ' · 누르면 접고 펼침 · 위 화면으로 끌어 올리면 다시 열림'}>
                    <i className="tc-dot" /><span>{c.head.meta.title || c.head.label}</span>
                    {shut[c.id] && c.rows.length > 0 && <b>{c.rows.length}</b>}
                    <em aria-hidden="true">{shut[c.id] ? '▸' : '▾'}</em>
                  </button>
                )}
                {(rs.length > 0 || hid > 0) && (
                  <div className="tc-rows">
                    {hid > 0 && <button className="tc-more" onClick={() => setMore(m => ({ ...m, [c.id]: true }))}>지난 행동 {hid}개 ▾</button>}
                    {rs.map(r => {
                      if (r.type === 'group') {
                        return (
                          <button key={r.id} className={'tc-row grp' + (r.g.open ? ' open' : '')} onClick={() => toggle(r.g)} onContextMenu={e => ctx(e, r.g)}
                            title="눌러서 자세히 · 우클릭 = blip analysis">
                            <b>.blip</b><span className="tc-v">{r.g.topic} 영상 {watchN(r.g)}개</span><em aria-hidden="true">{r.g.open ? '▴' : '▾'}</em>
                          </button>
                        );
                      }
                      const n = r.n;
                      const [k, val] = split(n.label);
                      return (
                        <button key={r.id} className={'tc-row k-' + n.kind + (r.type === 'sub' ? ' sub' : '') + (n.id === cur ? ' cur' : '')}
                          onClick={() => setCur(n.id)} title={n.label + (n.n > 1 ? ' · ' + n.n + '번 반복' : '') + (n.meta?.wid ? ' · 우클릭: 보기 · 내보내기 · 되돌아가기' : '') + ' · 눌러서 여기서부터 다시 (갈라짐)'}
                          onContextMenu={n.meta?.wid ? ev => { ev.preventDefault(); ev.stopPropagation(); dispatchEvent(new CustomEvent('blip:workmenu', { detail: { wid: n.meta.wid, x: ev.clientX, y: ev.clientY } })); } : undefined}>
                          {k != null ? <><span className="tc-k">{k}</span><span className="tc-v">{val}</span></> : <span className="tc-v one">{val}</span>}
                          {n.n > 1 && <em className="tc-n">{n.n}번 반복</em>}
                          {n.id === cur && c.head?.meta.key ? (
                            <em className="tc-go" role="button" title="이 기록의 화면으로 이동"
                              onClick={ev => { ev.stopPropagation(); dispatchEvent(new CustomEvent('blip:goto', { detail: { key: c.head.meta.key } })); }}>이동</em>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {menu && (
        <div className="tr-menu" style={{ left: menu.x, top: menu.y }} role="menu">
          <button role="menuitem" onClick={() => { setReport({ g: menu.g, x: menu.x, y: menu.y }); setMenu(null); }}>blip analysis</button>
        </div>
      )}
      {report && (
        <div className="tr-report" style={{ left: Math.max(8, report.x - 20) }} role="dialog" aria-label="blip analysis">
          <p className="tr-report-h"><b>blip analysis</b><span>{report.g.topic} 영상 {watchN(report.g)}개에서 읽은 경향</span>
            <button onClick={() => setReport(null)} aria-label="닫기">×</button></p>
          <ul>
            {lines.map((l, k) => (
              <li key={k} className={l.mine ? 'mine' : ''} onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setLineMenu({ k, x: e.clientX, y: e.clientY }); }}>
                {editing === k
                  ? <input className="tr-edit" autoFocus defaultValue={l.text} spellCheck="false"
                      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) saveLine(k, e.currentTarget.value); if (e.key === 'Escape') { e.stopPropagation(); setEditing(null); } }}
                      onBlur={e => saveLine(k, e.currentTarget.value)} />
                  : <>{l.text}{l.mine && <em className="tr-mine">내가 고침</em>}</>}
              </li>
            ))}
          </ul>
          {lineMenu && (
            <div className="tr-menu tr-linemenu" style={{ position: 'fixed', left: lineMenu.x, top: lineMenu.y, transform: 'none' }} role="menu">
              <button role="menuitem" onClick={() => { setEditing(lineMenu.k); setLineMenu(null); }}>수정하기</button>
            </div>
          )}
          <p className="tr-report-foot">이 사람의 경향을 읽은 거예요 · 틀렸다면 줄을 우클릭해 고쳐 주세요</p>
        </div>
      )}
    </div>
  );
}

// blip analysis = 행동을 다시 읊는 게 아니라, 그 행동들로 읽어 낸 '이 사람의 경향 · 취향 · 패턴'
//   틀릴 수 있으니 줄마다 우클릭 → 수정하기 (고친 줄은 '내가 고침'으로 남고 다음부터 그 말이 기준)
function analyze(g, nodes) {
  const ns = g.ids.map(id => nodes.find(n => n.id === id)).filter(Boolean);
  const watched = [];
  ns.forEach(n => {
    if (n.kind === 'watch') watched.push({ ...n.meta, commentsOnly: false });
    else if (n.kind === 'novid' && watched.length) watched[watched.length - 1].commentsOnly = true;
    else if (n.kind === 'vid' && watched.length) watched[watched.length - 1].commentsOnly = false;
  });
  const out = [];
  const chs = new Set(watched.map(w => w.ch));
  if (chs.size >= 3) out.push(`하나를 살 때 한 사람 말만 믿지 않고, 여러 리뷰어의 시선으로 교차 확인하는 경향`);
  const co = watched.filter(w => w.commentsOnly && w.min);
  if (co.length) {
    const th = Math.min(...co.map(w => w.min));
    out.push(`약 ${th}분이 넘는 긴 영상은 끝까지 보기보다, 댓글로 사람들 반응부터 확인하는 경향`);
  }
  const langs = new Set(watched.map(w => w.lang));
  if (langs.has('ko') && langs.has('en')) out.push('언어를 가리지 않고 한국 · 해외 리뷰를 함께 찾아보는 편 — 정보의 폭을 중요하게 여김');
  if (ns.some(n => n.kind === 'filter' && n.meta.mine)) out.push('남들의 의견보다 만든 사람(크리에이터)이 직접 한 대답에 더 무게를 두는 경향');
  const hl = ns.filter(n => n.kind === 'hl').map(n => n.label.replace(' 하이라이트', ''));
  if (hl.length) out.push(`정보보다 감정이 실린 표현(${hl.join(', ')})에 먼저 눈이 가는 취향`);
  if (!out.length) out.push(`${g.topic}에 관심이 생기면 한 번에 몰아서 파고드는 경향`);
  return out.map(text => ({ text, mine: false }));
}
