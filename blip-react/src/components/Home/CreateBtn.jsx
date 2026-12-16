import { useRef, useState } from 'react';

/* > create = 히스토리 소화 (12-14): 버튼 크기는 그대로(길이 고정) — 뱀이 삼키듯 윤곽이 불룩 밀리고,
   파일(기록) 실루엣이 버튼 '안에서' 왼→오로 지나감.
   라벨은 'N개 소화중 · %'가 아니라 단계 셋: 페르소나 형성중 → 히스토리 분석중 → 기준으로 소팅중 (12-14) */
export const PHASES = ['페르소나 형성중', '히스토리 분석중', '기준으로 소팅중'];
export default function CreateBtn({ phases = PHASES, done = '✓ 맥락이 만들어졌어요', label = '> create', className = '', onDone }) {
  const [st, setSt] = useState(null); // null → { p } → 'ok'
  const btn = useRef(null);
  const geo = useRef(null); // 실행 시점의 버튼 크기 — 이후 변하지 않음
  const run = () => {
    if (st) return;
    const r = btn.current.getBoundingClientRect();
    geo.current = { W: r.width, H: r.height };
    const t0 = performance.now(), DUR = 900 * phases.length;
    const tick = now => {
      const p = Math.min(1, (now - t0) / DUR);
      if (p < 1) { setSt({ p }); requestAnimationFrame(tick); }
      else { setSt('ok'); setTimeout(onDone, 600); }
    };
    requestAnimationFrame(tick);
  };
  const running = st && st !== 'ok';
  const p = running ? st.p : 0;
  const e2 = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  let skin = null;
  if (running && geo.current) {
    const { W, H } = geo.current, r = H / 2, PAD = 16, SIG = 22;
    const x0 = r + 12, x1 = W - r - 12, cx = x0 + (x1 - x0) * e2;
    const amp = 8 * Math.max(0, Math.min(1, p / .12, (1 - p) / .12));
    const g = x => amp * Math.exp(-((x - cx) ** 2) / (2 * SIG * SIG));
    let d = `M ${r} 0 `;
    for (let x = r; x <= W - r; x += 3) d += `L ${x} ${(-g(x)).toFixed(2)} `;
    d += `A ${r} ${r} 0 0 1 ${W - r} ${H} `;
    for (let x = W - r; x >= r; x -= 3) d += `L ${x} ${(H + g(x)).toFixed(2)} `;
    d += `A ${r} ${r} 0 0 1 ${r} 0 Z`;
    skin = (
      <svg className="g5dg-skin" width={W} height={H + PAD * 2} viewBox={`0 ${-PAD} ${W} ${H + PAD * 2}`} style={{ top: -PAD }} aria-hidden="true">
        <path d={d} fill="#eceae5" stroke="#d9d3c7" strokeWidth="1.5" />
        <rect x={cx - 9} y={4} width={18} height={H - 8} rx={6} fill="rgba(0,0,0,.12)" />
      </svg>
    );
  }
  return (
    <button ref={btn} className={'g5-create' + (className ? ' ' + className : '') + (st === 'ok' ? ' g5dg-ok' : running ? ' g5dg-run' : '')} onClick={run}
      title={st ? undefined : '이 맥락으로 바로 만들기 — 히스토리를 소화해서 맥락을 만들어요'}>
      {skin}
      <span className="g5dg-lb">{st === 'ok' ? done : running ? `${phases[Math.min(phases.length - 1, Math.floor(p * phases.length))]}…` : label}</span>
    </button>
  );
}
