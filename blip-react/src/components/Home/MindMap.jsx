// 생산자 첫 화면 = 히스토리 마인드맵 (12-14).
// 가운데 큰 폴더(내 히스토리) 둘레에 루트들이 둥글게 — 하나 누르면 그 자리에서 기록들이 가지를 치고,
// 기록을 누르면 그 안의 내용(댓글 · 후기 · 검색 결과 · 상품)이 다시 퍼짐. 화면은 보이는 가지에 맞춰 자동으로 줌.
// 루트를 열면 아래 독에 create. 클래스는 mm5- 접두사 (전역 CSS 충돌 방지)
import { useLayoutEffect, useRef, useState } from 'react';
import { flowSteps, SITE, MARK_TXT } from './startData';
import CreateBtn from './CreateBtn';

const rad = d => (d * Math.PI) / 180;

// 기록 하나 안의 내용 → 다음 가지 (최대 4)
const leavesOf = st => {
  const v = st.v || {};
  const L = (v.cmts || []).map(([who, t]) => ({ t, by: '@' + who }));
  if (v.k === 'nv' && v.revs) v.revs.forEach(([, s, t]) => L.push({ t, by: s }));
  if (v.k === 'nv' && v.time) L.push({ t: v.time, by: '영업시간' });
  if (v.k === 'gg') (v.res || []).forEach(([t, sn]) => L.push({ t, by: sn }));
  if (v.k === 'web') (v.items || []).forEach(([t, p]) => L.push({ t, by: p }));
  if (v.k === 'bl') (v.items || []).forEach(t => L.push({ t, by: '블립' }));
  if (v.k === 'nvdir') L.push({ t: '대중교통 15분', by: '1,650원' }, { t: '자동차 20분', by: '3.2km' }, { t: '도보 52분', by: '4,921걸음' });
  if (v.cap && v.k === 'ig') L.unshift({ t: v.cap, by: '캡션' });
  if (v.k === 'shop') L.push({ t: v.price, by: v.off ? v.off + ' 할인' : '판매가' }, { t: v.ship, by: '배송' }, ...(v.revs || []).map(([w, t]) => ({ t, by: '후기 · ' + w })));
  return L.slice(0, 4);
};
const ICON = { hj: '🫐', fu: '🛋️', nl: '🌷' };
const iconOf = r => r.icon || ICON[r.id] || r.flow.find(f => f.v?.img)?.v.img || '✦';
const fan = (n, base, max = 150, per = 34) => {
  if (n <= 1) return [base];
  const step = Math.min(per, max / (n - 1));
  return Array.from({ length: n }, (_, j) => base + (j - (n - 1) / 2) * step);
};

// 웹 모드(레거시 웹 첫 화면): center · stepsOf · sub · dock · onLeaf 로 바꿔 씀
export default function MindMap({ routes, q = '', onCreate, center = { t: '내 히스토리', ic: '✦' }, stepsOf = flowSteps, sub = r => `기록 ${r.flow.length}개`, dock, onLeaf, radii = [270, 330, 190] }) {
  const [R1, R2, R3] = radii;
  const [open, setOpen] = useState(null); // 연 루트 id
  const [stp, setStp] = useState(null); // 연 기록 id
  const box = useRef(null);
  const [view, setView] = useState({ W: 1200, H: 640 });
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => setView({ W: el.clientWidth, H: el.clientHeight });
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 배치: 가운데 → 루트(원) → 기록(루트 바깥쪽 부채꼴) → 내용(그 바깥 부채꼴)
  const ql = q.trim().toLowerCase();
  const N = [{ id: 'c', kind: 'center', x: 0, y: 0 }], E = [];
  const ra = fan(routes.length, -90, 360 - 360 / routes.length, 360 / routes.length);
  routes.forEach((r, i) => {
    const a = ra[i], x = R1 * Math.cos(rad(a)), y = R1 * Math.sin(rad(a));
    const dim = (open && open !== r.id) || (ql && !(r.t + ' ' + (r.k || '')).toLowerCase().includes(ql));
    N.push({ id: r.id, kind: 'route', r, x, y, a, px: 0, py: 0, dim, on: open === r.id });
    E.push({ id: 'e-' + r.id, x1: 0, y1: 0, x2: x, y2: y, dim, lv: 1 });
    if (open !== r.id) return;
    const steps = stepsOf(r);
    fan(steps.length, a, 200, 40).forEach((b, j) => {
      const st = steps[j], sx = x + R2 * Math.cos(rad(b)), sy = y + R2 * Math.sin(rad(b));
      const sid = r.id + ':' + st.id;
      N.push({ id: sid, kind: 'step', st, x: sx, y: sy, a: b, px: x, py: y, on: stp === sid, dim: stp && stp !== sid });
      E.push({ id: 'e-' + sid, x1: x, y1: y, x2: sx, y2: sy, lv: 2, dim: stp && stp !== sid });
      if (stp !== sid) return;
      const lv = leavesOf(st);
      fan(lv.length, b, 120, 38).forEach((c, k) => {
        const lx = sx + R3 * Math.cos(rad(c)), ly = sy + R3 * Math.sin(rad(c));
        N.push({ id: sid + ':' + k, kind: 'leaf', l: lv[k], st, x: lx, y: ly, a: c, px: sx, py: sy });
        E.push({ id: 'e-' + sid + ':' + k, x1: sx, y1: sy, x2: lx, y2: ly, lv: 3 });
      });
    });
  });
  // 보이는 가지에 맞춰 줌 (최대 1배)
  const xs = N.map(n => n.x), ys = N.map(n => n.y);
  const PADX = 140, PADY = 90;
  const minX = Math.min(...xs) - PADX, maxX = Math.max(...xs) + PADX, minY = Math.min(...ys) - PADY, maxY = Math.max(...ys) + PADY;
  const H = view.H - (open && (!dock || stp) ? 96 : 0); // 아래 독 자리 비움
  const s = Math.min(1, view.W / (maxX - minX), H / (maxY - minY));
  const tx = view.W / 2 - ((minX + maxX) / 2) * s, ty = H / 2 - ((minY + maxY) / 2) * s;
  const cur = routes.find(r => r.id === open);

  const pickRoute = id => { setStp(null); setOpen(o => (o === id ? null : id)); };
  const pickStep = id => setStp(o => (o === id ? null : id));

  return (
    <div className="mm5" ref={box}>
      <div className="mm5-world" style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
        <svg className="mm5-edges" aria-hidden="true">
          {E.map(e => {
            const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2, dx = e.x2 - e.x1, dy = e.y2 - e.y1;
            const d = `M ${e.x1} ${e.y1} Q ${mx - dy * .12} ${my + dx * .12} ${e.x2} ${e.y2}`;
            return <path key={e.id} d={d} className={'lv' + e.lv + (e.dim ? ' dim' : '')} pathLength="1" />;
          })}
        </svg>
        {N.map(n => {
          const st = { left: n.x, top: n.y, '--fx': `${(n.px ?? n.x) - n.x}px`, '--fy': `${(n.py ?? n.y) - n.y}px` };
          if (n.kind === 'center') return (
            <button key={n.id} className="mm5-n mm5-center" style={st} onClick={() => { setOpen(null); setStp(null); }} title="처음으로">
              <span className="mm5-fold"><i className="tab" /><i className="body" /><b>{center.ic}</b></span>
              <em>{center.t}</em>
            </button>
          );
          if (n.kind === 'route') return (
            <button key={n.id} className={'mm5-n mm5-route' + (n.on ? ' on' : '') + (n.dim ? ' dim' : '')} style={st} onClick={() => pickRoute(n.id)}>
              <span className="mm5-ic">{iconOf(n.r)}</span>
              <em>{n.r.t.replace(/ 루트$/, '')}</em>
              <small>{sub(n.r)}</small>
            </button>
          );
          if (n.kind === 'step') return (
            <button key={n.id} className={'mm5-n mm5-step' + (n.on ? ' on' : '') + (n.dim ? ' dim' : '')} style={st} onClick={() => pickStep(n.id)} title={n.st.r || n.st.a}>
              <span className="mm5-th" style={{ background: n.st.v?.bg || '#eee' }}>{n.st.v?.img || ''}</span>
              <span className="mm5-tx">
                <i className={'g5-s g5s-' + n.st.s} title={SITE[n.st.s]}>{MARK_TXT[n.st.s] || ''}</i>
                <b>{n.st.a}</b>
              </span>
            </button>
          );
          return (
            <div key={n.id} className={'mm5-n mm5-leaf' + (onLeaf ? ' go' : '')} style={st} onClick={onLeaf ? () => onLeaf(n.st) : undefined}>
              <b>{n.l.t}</b>{n.l.by && <small>{n.l.by}</small>}
            </div>
          );
        })}
      </div>
      {dock ? (cur && dock(cur, stp && stepsOf(cur).find(x => cur.id + ':' + x.id === stp))) : cur && (
        <div className="mm5-dock" key={cur.id}>
          <span className="mm5-dic">{iconOf(cur)}</span>
          <span className="mm5-dt"><b>{cur.t}</b><small>기록 {cur.flow.length}개 · 하나를 누르면 그 안의 내용이 퍼져요</small></span>
          <CreateBtn run={`히스토리 ${cur.flow.length + (cur.extras?.length || 0)}개 소화중`} onDone={() => onCreate(cur, flowSteps(cur))} />
        </div>
      )}
    </div>
  );
}
