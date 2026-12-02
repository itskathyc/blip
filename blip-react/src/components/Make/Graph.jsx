// Weavy처럼: 블립이 엮은 일을 노드로 보여주고, 다인이 끊고(선 클릭) 잇고(A를 누른 채 B로 끌기) 뺄(−) 수 있게
import { useRef, useState } from 'react';
import { layout } from './wiring';

export default function Graph({ ids, label, edges, state = {}, sel, fixed = [], onPick, onConnect, onCut, onRemove, W = 112, H = 40, G = 44, RG = 14, sub = {} }) {
  const box = useRef(null);
  const { pos, ncol, nrow } = layout(ids, edges);
  const PAD = 10;
  // 같은 줄에서 중간 노드를 건너뛰는 선(A→C)은 위로 휘어 지나감 → 그만큼 위 여백
  const rowY = id => { const p = pos[id]; return (nrow * (H + RG) - RG - (p.n * (H + RG) - RG)) / 2 + p.r * (H + RG); };
  const skips = edges.filter(([a, b]) => pos[a] && pos[b] && Math.abs(rowY(a) - rowY(b)) < 2 && pos[b].c - pos[a].c > 1);
  const LIFT = H * .5 + 22, TOP = skips.length ? LIFT : 0;
  const at = id => ({ x: PAD + pos[id].c * (W + G), y: PAD + TOP + rowY(id) });
  const width = PAD * 2 + ncol * (W + G) - G, height = PAD * 2 + TOP + nrow * (H + RG) - RG;

  // A를 누른 채로 끌어 B에서 놓으면 A→B를 바로 이음 (기존 선은 그대로 두고 더하기만: A-B-C에서 A-C를 이으면 A-B · B-C · A-C)
  // 움직이지 않고 떼면 = 고르기. 이 판 안에서는 화면의 빈칸선언이 동작하지 않음
  const [pend, setPend] = useState(null);
  const press = (e, id) => {
    if (e.button !== 0 || e.target.closest('.gp-x')) return;
    e.stopPropagation(); e.preventDefault();
    const r = box.current.getBoundingClientRect(), a = at(id), x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      moved = true;
      if (onConnect && id !== 'out') setPend({ from: id, x1: a.x + W, y1: a.y + H / 2, x2: ev.clientX - r.left, y2: ev.clientY - r.top });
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
  const curve = (x1, y1, x2, y2) => { const k = Math.max(24, (x2 - x1) / 2); return `M${x1},${y1} C${x1 + k},${y1} ${x2 - k},${y2} ${x2},${y2}`; };

  return (
    <div className={'gp-wrap' + (pend ? ' linking' : '')} onPointerDown={e => e.stopPropagation()}>
      <div className="gp" ref={box} style={{ width, height }}>
        <svg className="gp-edges" width={width} height={height}>
          {edges.filter(([a, b]) => pos[a] && pos[b]).map(([a, b]) => {
            const A = at(a), B = at(b), skip = skips.some(e => e[0] === a && e[1] === b);
            const d = skip ? `M${A.x + W / 2},${A.y} C${A.x + W / 2},${A.y - LIFT} ${B.x + W / 2},${B.y - LIFT} ${B.x + W / 2},${B.y}` : curve(A.x + W, A.y + H / 2, B.x, B.y + H / 2);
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
          const p = at(id), st = state[id] || 'idle', end = fixed.includes(id);
          return (
            <div key={id} data-gnode={id} className={`gp-n ${st}${sel === id || pend?.from === id ? ' sel' : ''}${pend && pend.from !== id ? ' target' : ''}${end ? ' end' : ''}${sub[id]?.own ? ' own' : ''}`} style={{ left: p.x, top: p.y, width: W, height: H }}
              onPointerDown={e => press(e, id)} title={label(id)}>
              <span className="gp-t">{label(id)}</span>
              {sub[id]?.badge != null && <span className="gp-b">{sub[id].badge}</span>}
              {st === 'done' && <span className="gp-ok">✓</span>}
              {st === 'run' && <span className="mk-spin gp-spin" />}
              {!end && onRemove && <button className="gp-x" onClick={e => { e.stopPropagation(); onRemove(id); }} aria-label={label(id) + ' 빼기'} title="빼기">−</button>}
              {id !== 'out' && <span className="gp-port" />}
              {id !== 'in' && id !== 'purpose' && <span className="gp-port in" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
