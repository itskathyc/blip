import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Trail.css';

// 히스토리 트레일: 왼쪽 디깅 화면 아래 슬라이더 위, 깃헙 커밋 로그처럼 내 행동이 한 줄로 이어짐
//   맨 왼쪽(30px)부터 시작 · 지금 있는 곳은 좁게 빛남 · 옛 마디를 눌러 거기서 다른 걸 하면 아래로 갈라짐(분기)
//   같은 맥락에서 영상을 3개 이상 이어 보면 → 그 구간이 '.blip' 하나로 묶임 (테두리 색이 다름, "아이폰 듀오 영상 N개 시청")
//     누르면 펼쳐서 안의 행동들이 자세히 · 다시 누르면 접힘 · 우클릭 → blip analysis
// 행동은 'blip:act' { label, kind, ctx, topic, ch, lang, min } 로 들어옴
const COL = 128, LANE = 30, X0 = 30, Y0 = 28;
let nid = 0;

export default function Trail() {
  const [nodes, setNodes] = useState([]); // { id, label, kind, ctx, topic, parent, lane, meta }
  const [cur, setCur] = useState(null);
  const [groups, setGroups] = useState([]); // { id, ids:[], ctx, topic, open }
  const [menu, setMenu] = useState(null); // { x, y, g }
  const [report, setReport] = useState(null); // { g, x, y }
  const [editing, setEditing] = useState(null); // 고치는 중인 분석 줄
  const [lineMenu, setLineMenu] = useState(null); // 분석 줄 우클릭 메뉴 { k, x, y }
  const scroller = useRef(null);
  const st = useRef({ nodes, cur, groups });
  st.current = { nodes, cur, groups };

  useEffect(() => {
    const on = e => {
      const d = e.detail || {};
      const { nodes: ns, cur: c, groups: gs } = st.current;
      const id = 'n' + ++nid;
      const parent = c;
      const sibling = ns.some(n => n.parent === parent);
      const lane = !ns.length ? 0 : sibling ? Math.max(...ns.map(n => n.lane)) + 1 : ns.find(n => n.id === parent)?.lane ?? 0;
      const node = { id, label: d.label, kind: d.kind || 'act', ctx: d.ctx || null, topic: d.topic, parent, lane, meta: { ch: d.ch, lang: d.lang, min: d.min, mine: d.mine } };
      const next = [...ns, node];
      setNodes(next);
      setCur(id);
      // 같은 맥락(ctx)으로 이어진 구간: 조상을 거슬러 올라가며 ctx가 같은 동안
      if (node.ctx) {
        const chain = [];
        for (let n = node; n && n.ctx === node.ctx; n = next.find(x => x.id === n.parent)) chain.unshift(n.id);
        const watches = chain.filter(x => next.find(n => n.id === x).kind === 'watch').length;
        if (watches >= 3) {
          const g0 = gs.find(g => g.ids.some(x => chain.includes(x)));
          setGroups(g0 ? gs.map(g => (g === g0 ? { ...g, ids: chain } : g)) : [...gs, { id: 'g' + id, ids: chain, ctx: node.ctx, topic: node.topic, open: false }]);
        } else if (gs.some(g => g.ids.some(x => chain.includes(x)))) {
          setGroups(gs.map(g => (g.ids.some(x => chain.includes(x)) ? { ...g, ids: chain } : g)));
        }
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
    const ask = e => {
      const q = (e.detail?.q || '').trim();
      if (!q) return;
      setTimeout(() => { if (!e.defaultPrevented) fire('“' + short(q) + '” 물어봄', 'ask'); }, 0); // 화면 안에서 처리된 건 그쪽이 따로 남김
    };
    const drag = e => {
      const u = e.target.closest?.('.pane.dig [data-tear]');
      if (u) fire('‘' + short(u.innerText || u.getAttribute('alt') || '조각') + '’ 가져오기', 'take');
    };
    document.addEventListener('mouseup', up);
    addEventListener('blip:ask', ask);
    addEventListener('dragstart', drag, true);
    return () => {
      removeEventListener('blip:act', on);
      document.removeEventListener('mouseup', up); removeEventListener('blip:ask', ask); removeEventListener('dragstart', drag, true);
    };
  }, []);

  // 그룹 안 행동이 늘면 묶음에 이어 붙임 (영상 3개 뒤의 '영상 제거' 같은 것)
  const groupOf = id => groups.find(g => g.ids.includes(id));
  const watchN = g => g.ids.filter(x => nodes.find(n => n.id === x)?.kind === 'watch').length;

  // 자리: 묶음은 본줄에서 한 칸 (접혀 있든 펼쳐 있든). 펼치면 안의 행동들이 그 칸에서 아래로 갈라져 나온 가지에 놓임
  const pos = {};
  const vis = id => { const g = groupOf(id); return g ? g.ids[0] : id; };
  const maxLane = nodes.length ? Math.max(...nodes.map(n => n.lane)) : 0;
  nodes.forEach(n => {
    const g = groupOf(n.id);
    if (g && g.ids[0] !== n.id) { pos[n.id] = pos[g.ids[0]]; return; }
    const p = n.parent ? pos[vis(n.parent)] : null;
    pos[n.id] = { col: p ? p.col + 1 : 0, lane: n.lane };
  });
  const items = [];
  nodes.forEach(n => {
    const g = groupOf(n.id);
    if (g) {
      if (g.ids[0] !== n.id) return;
      items.push({ type: 'group', g, ...pos[n.id] });
      // 펼친 묶음: 가지 (본줄 아래 한 줄, 묶음 칸에서 시작)
      if (g.open) g.ids.forEach((id, k) => items.push({ type: 'node', n: nodes.find(x => x.id === id), g, branch: true, col: pos[n.id].col + k, lane: maxLane + 1 }));
      return;
    }
    items.push({ type: 'node', n, ...pos[n.id] });
  });
  const xy = it => ({ x: X0 + it.col * COL, y: Y0 + it.lane * LANE });
  const itemOf = id => items.find(it => it.type === 'group' && it.g.ids.includes(id)) || items.find(it => it.type === 'node' && it.n.id === id);
  const branchOf = id => items.find(it => it.branch && it.n.id === id);
  const lanes = (items.length ? Math.max(...items.map(it => it.lane)) : 0) + 1;
  const width = X0 + (items.length ? Math.max(...items.map(it => it.col)) + 1 : 1) * COL + 40;
  const curItem = cur && itemOf(cur);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && curItem) el.scrollTo({ left: Math.max(0, xy(curItem).x - el.clientWidth + COL + 40), behavior: 'smooth' });
  }, [nodes.length, curItem?.col]); // eslint-disable-line react-hooks/exhaustive-deps

  // 선: 부모 칸 → 내 칸 (갈라질 땐 아래로 굽어짐). 펼친 묶음은 묶음 칸 → 가지 첫 마디 → 다음 마디
  const curve = (a, b, key) => <path key={key} d={a.y === b.y ? `M${a.x + 8} ${a.y}H${b.x - 8}` : `M${a.x} ${a.y + 8}C${a.x} ${b.y} ${a.x} ${b.y} ${b.x - 8} ${b.y}`} />;
  const links = [];
  items.forEach(it => {
    if (it.branch) {
      const k = it.g.ids.indexOf(it.n.id);
      const from = k === 0 ? items.find(x => x.type === 'group' && x.g === it.g) : branchOf(it.g.ids[k - 1]);
      if (from) links.push(curve(xy(from), xy(it), 'b' + it.n.id));
      return;
    }
    const first = it.type === 'node' ? it.n : nodes.find(n => n.id === it.g.ids[0]);
    if (!first.parent) return;
    const p = itemOf(first.parent);
    if (!p || p === it) return;
    links.push(curve(xy(p), xy(it), 'l' + (it.type === 'node' ? it.n.id : it.g.id)));
  });

  // 열린 묶음은 안의 마디들을 둘러싼 테두리
  const boxes = groups.filter(g => g.open).map(g => {
    const its = g.ids.map(branchOf).filter(Boolean), xs = its.map(it => xy(it).x), ys = its.map(it => xy(it).y);
    return { g, x: Math.min(...xs) - 12, y: Math.min(...ys) - 12, w: Math.max(...xs) - Math.min(...xs) + COL - 6, h: Math.max(...ys) - Math.min(...ys) + 24 };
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

  if (!nodes.length) return <div className="tr empty" aria-hidden="true" />;
  return (
    <div className={'tr' + (lanes > 1 ? ' tall' : '')} onContextMenu={e => { if (e.target.closest('.tr-group, .tr-box')) return; }}>
      <div className="tr-scroll" ref={scroller}>
        <div className="tr-canvas" style={{ width, height: Y0 + 14 + lanes * LANE }}>
          <svg className="tr-links" width={width} height={Y0 + 14 + lanes * LANE} aria-hidden="true">{links}</svg>
          {boxes.map(b => (
            <div key={b.g.id} className="tr-box" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
              onClick={() => toggle(b.g)} onContextMenu={e => ctx(e, b.g)} title="눌러서 .blip으로 접기 · 우클릭 = blip analysis">
              <span className="tr-box-tag">.blip</span>
            </div>
          ))}
          {items.map(it => {
            const { x, y } = xy(it);
            if (it.type === 'group') {
              const on = it.g.ids.includes(cur);
              return (
                <button key={it.g.id} className={'tr-group' + (on ? ' cur' : '') + (it.g.open ? ' open' : '')} style={{ left: x, top: y }}
                  onClick={() => toggle(it.g)} onContextMenu={e => ctx(e, it.g)} title="눌러서 자세히 · 우클릭 = blip analysis">
                  <i className="tr-dot" /><b>.blip</b>{it.g.topic} 영상 {watchN(it.g)}개 시청<em aria-hidden="true">{it.g.open ? '▴' : '▾'}</em>
                </button>
              );
            }
            const n = it.n;
            return (
              <button key={(it.branch ? 'b' : '') + n.id} className={'tr-node k-' + n.kind + (n.id === cur ? ' cur' : '') + (it.g ? ' in' : '')} style={{ left: x, top: y }}
                onClick={() => setCur(n.id)} title={n.label + ' · 눌러서 여기서부터 다시 (갈라짐)'}>
                <i className="tr-dot" /><span>{n.label}</span>
              </button>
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
