// Weavy처럼: 블립이 엮은 일을 노드로 보여주고, 다인이 끊고(선 클릭) 잇고(A를 누른 채 B로 끌기) 뺄(−) 수 있게
// Figma처럼: Ctrl(⌘)+휠로 확대·축소 · 노드 오른쪽 아래 모서리를 끌어 크기 바꾸기 (긴 이름을 다 보이게)
import { useEffect, useRef, useState } from 'react';
import { layout } from './wiring';

export default function Graph({ ids, label, edges, state = {}, sel, fixed = [], onPick, onConnect, onCut, onRemove, W = 112, H = 40, G = 44, RG = 14, sub = {}, size = {}, onResize, zoomable = false }) {
  const box = useRef(null), wrap = useRef(null);
  const [z, setZ] = useState(1);
  const zr = useRef(1); zr.current = z;
  const { pos } = layout(ids, edges);
  const PAD = 10;
  const nw = id => size[id]?.w || W, nh = id => size[id]?.h || H;
  // 열 너비 = 그 열에서 가장 넓은 노드 · 열 안에서는 노드 높이대로 쌓고 가운데 맞춤
  const cols = {};
  ids.filter(id => pos[id]).forEach(id => { (cols[pos[id].c] ||= []).push(id); });
  const ck = Object.keys(cols).map(Number).sort((a, b) => a - b);
  ck.forEach(c => cols[c].sort((a, b) => pos[a].r - pos[b].r));
  const cw = {}, cx = {}, ch = {};
  let acc = 0;
  ck.forEach(c => { cw[c] = Math.max(...cols[c].map(nw)); cx[c] = acc; acc += cw[c] + G; ch[c] = cols[c].reduce((s, id) => s + nh(id), 0) + RG * (cols[c].length - 1); });
  const maxH = Math.max(H, ...ck.map(c => ch[c]));
  const ty = {};
  ck.forEach(c => { let y = (maxH - ch[c]) / 2; cols[c].forEach(id => { ty[id] = y; y += nh(id) + RG; }); });
  const mid = id => ty[id] + nh(id) / 2;
  // 같은 줄에서 중간 노드를 건너뛰는 선(A→C)은 위로 휘어 지나감 → 그만큼 위 여백
  const skips = edges.filter(([a, b]) => pos[a] && pos[b] && Math.abs(mid(a) - mid(b)) < 2 && pos[b].c - pos[a].c > 1);
  const LIFT = H * .5 + 22, TOP = skips.length ? LIFT : 0;
  const at = id => ({ x: PAD + cx[pos[id].c] + (cw[pos[id].c] - nw(id)) / 2, y: PAD + TOP + ty[id] });
  const width = PAD * 2 + Math.max(0, acc - G), height = PAD * 2 + TOP + maxH;

  // Ctrl(⌘)+휠 = 확대·축소 (커서 아래 지점이 그대로 있게). 그냥 휠은 평소처럼 스크롤
  useEffect(() => {
    const el = wrap.current;
    if (!zoomable || !el) return;
    const wh = e => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const z0 = zr.current, z1 = Math.min(2.5, Math.max(.4, z0 * Math.exp(-e.deltaY * .01)));
      const px = (el.scrollLeft + mx) / z0, py = (el.scrollTop + my) / z0;
      setZ(z1);
      requestAnimationFrame(() => { el.scrollLeft = px * z1 - mx; el.scrollTop = py * z1 - my; });
    };
    el.addEventListener('wheel', wh, { passive: false });
    return () => el.removeEventListener('wheel', wh);
  }, [zoomable]);

  // A를 누른 채로 끌어 B에서 놓으면 A→B를 바로 이음 (기존 선은 그대로 두고 더하기만)
  // 움직이지 않고 떼면 = 고르기. 이 판 안에서는 화면의 빈칸선언이 동작하지 않음
  const [pend, setPend] = useState(null);
  const press = (e, id) => {
    if (e.button !== 0 || e.target.closest('.gp-x, .gp-rs')) return;
    e.stopPropagation(); e.preventDefault();
    const r = box.current.getBoundingClientRect(), a = at(id), x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      moved = true;
      if (onConnect && id !== 'out') setPend({ from: id, x1: a.x + nw(id), y1: a.y + nh(id) / 2, x2: (ev.clientX - r.left) / zr.current, y2: (ev.clientY - r.top) / zr.current });
    };
    const up = ev => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      setPend(null);
      if (!moved) { onPick?.(id); return; }
      const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-gnode]')?.dataset.gnode;
      if (t && t !== id && onConnect && id !== 'out') onConnect(id, t);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  // 모서리를 끌어 노드 크기 바꾸기
  const resize = (e, id) => {
    e.stopPropagation(); e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, w0 = nw(id), h0 = nh(id);
    const mv = ev => onResize(id, Math.round(Math.min(420, Math.max(72, w0 + (ev.clientX - x0) / zr.current))), Math.round(Math.min(200, Math.max(30, h0 + (ev.clientY - y0) / zr.current))));
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  const curve = (x1, y1, x2, y2) => { const k = Math.max(24, (x2 - x1) / 2); return `M${x1},${y1} C${x1 + k},${y1} ${x2 - k},${y2} ${x2},${y2}`; };
  const zoomBy = f => setZ(v => Math.min(2.5, Math.max(.4, v * f)));

  return (
    <div className={'gp-wrap' + (pend ? ' linking' : '') + (zoomable ? ' zoomable' : '')} ref={wrap} onPointerDown={e => e.stopPropagation()}>
      <div className="gp-size" style={{ width: width * z, height: height * z }}>
        <div className="gp" ref={box} style={{ width, height, transform: z === 1 ? undefined : `scale(${z})` }}>
          <svg className="gp-edges" width={width} height={height}>
            {edges.filter(([a, b]) => pos[a] && pos[b]).map(([a, b]) => {
              const A = at(a), B = at(b), skip = skips.some(e => e[0] === a && e[1] === b);
              const d = skip ? `M${A.x + nw(a) / 2},${A.y} C${A.x + nw(a) / 2},${A.y - LIFT} ${B.x + nw(b) / 2},${B.y - LIFT} ${B.x + nw(b) / 2},${B.y}` : curve(A.x + nw(a), A.y + nh(a) / 2, B.x, B.y + nh(b) / 2);
              const live = state[a] && state[a] !== 'skip' && state[b] !== 'skip';
              return (
                <g key={a + '>' + b} className={'gp-e' + (live ? ' live' : '') + (state[b] === 'run' ? ' flow' : '')} onClick={() => onCut?.(a, b)}>
                  <path d={d} className="hit"><title>끊기</title></path>
                  <path d={d} className="ln" />
                </g>
              );
            })}
            {pend && <path d={curve(pend.x1, pend.y1, pend.x2, pend.y2)} className="gp-temp" />}
          </svg>
          {ids.filter(id => pos[id]).map(id => {
            const p = at(id), st = state[id] || 'idle', end = fixed.includes(id), w = nw(id), h = nh(id);
            return (
              <div key={id} data-gnode={id} className={`gp-n ${st}${sel === id || pend?.from === id ? ' sel' : ''}${pend && pend.from !== id ? ' target' : ''}${end ? ' end' : ''}${sub[id]?.own ? ' own' : ''}${sub[id]?.conn ? ' conn' : ''}${h > H + 6 || w > W + 40 ? ' big' : ''}`} style={{ left: p.x, top: p.y, width: w, height: h }}
                onPointerDown={e => press(e, id)} title={label(id)}>
                <span className="gp-t">{sub[id]?.conn && <i className="gp-ci">{sub[id].conn}</i>}{label(id)}</span>
                {sub[id]?.badge != null && <span className="gp-b">{sub[id].badge}</span>}
                {st === 'done' && <span className="gp-ok">✓</span>}
                {st === 'run' && <span className="mk-spin gp-spin" />}
                {!end && onRemove && <button className="gp-x" onClick={e => { e.stopPropagation(); onRemove(id); }} aria-label={label(id) + ' 빼기'} title="빼기">−</button>}
                {id !== 'out' && <span className="gp-port" />}
                {id !== 'in' && id !== 'purpose' && <span className="gp-port in" />}
                {!end && onResize && <span className="gp-rs" onPointerDown={e => resize(e, id)} title="끌어서 크기 바꾸기" aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      </div>
      {zoomable && (
        <div className="gp-zoom" onPointerDown={e => e.stopPropagation()}>
          <button onClick={() => zoomBy(1 / 1.2)} aria-label="축소">−</button>
          <button className="v" onClick={() => setZ(1)} title="100%로">{Math.round(z * 100)}%</button>
          <button onClick={() => zoomBy(1.2)} aria-label="확대">＋</button>
        </div>
      )}
    </div>
  );
}
