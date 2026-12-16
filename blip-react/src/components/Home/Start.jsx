// 생산자 화면 시작페이지 (2026-12-14 · 폴더): 히스토리 루트 = 폴더.
// 폴더에 올리면 안의 기록 캡쳐가 빼꼼 올라오고, 그 위에서 스크롤하면 기록 ~10개를 위아래로 넘겨봄.
// 클릭하면 오른쪽에 풀 히스토리 목록(읽기 전용) — 첫 화면에선 ＋·− 없음, 더하고 빼는 건 만들기([00 맥락])에서.
import { useEffect, useRef, useState } from 'react';
import { startMake, setCtxTrail, setBriefDraft, runBrief, openPurpose, setPurList, savedFilters } from '../Make/store';
import { ROUTES, VOYAGE, NEXT, NEXT_WORDS, flowSteps } from './startData';
import StepView, { Timeline } from './StepView';
import CreateBtn from './CreateBtn';
import '../Make/Make.css';
import './Start.css';

// 선언 문장이 히스토리 루트와 닿는지 (낱말 하나라도 겹치면 그 루트가 선언의 맥락)
const routeOf = t => {
  const words = t.toLowerCase().split(/[\s·,+]+/).filter(w => w.length >= 2);
  return ROUTES.find(h => { const hay = (h.t + ' ' + h.k).toLowerCase(); return words.some(w => hay.includes(w)); }) || null;
};

const DECK = ['pt', 'hj', 'fu', 'nl'].map(id => ROUTES.find(r => r.id === id)); // 맨 앞 = 1/8일 파티준비 (12-15 데모 기준) · 블립 제안

const declare = t => {
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '선언 · ' + t, kind: 'make', ctx: 'work' } }));
  startMake(t);
  // 카드의 가장 처음은 늘 맥락: 선언과 닿는 히스토리가 있으면 그 걸음들을 바탕으로 깔아줌
  const r = routeOf(t);
  if (r) setCtxTrail({ t: r.t, guess: t, declared: true, steps: flowSteps(r), extras: r.extras, flowLen: r.flow.length, around: r.around });
};

// 루트에서 바로 만들기: 확인 버튼 없이 짐작한 목적으로 실행까지 — 맥락은 [00 맥락]에서, 목적은 아래 프롬프트에서 고침
const create = (r, steps) => {
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '맥락에서 만들기 · ' + r.t, kind: 'make', ctx: 'work' } }));
  startMake(r.guess);
  setBriefDraft('di', r.intent);
  setCtxTrail({ t: r.t, guess: r.guess, steps, extras: r.extras, flowLen: r.flow.length, around: r.around, persona: r.persona, digs: r.digs, gen: r.gen, comps: r.comps, more: r.more, detail: r.detail });
  setPurList(r.lines || [r.guess]); // intention 줄 = 목적 불릿 (같은 목록)
  runBrief(r.guess, r.intent);
  openPurpose(true); // 12-14: 다음 화면은 intention부터 — 엮은 방식 → 의도 확인
};
export const createFromRoute = create; // 생산자2(목업 iframe)의 create도 같은 길로 (Root가 message로 받음)

/* 검색창 소화 (12-14): Enter → 버튼과 같은 뱀 — 입력창 윤곽이 불룩 밀리며 왼→오로 지나가고,
   지나간 글자는 그 불룩한 자리로 빨려 들어감. 다 삼키면 선언 */
function FieldDigest({ text, box, onDone }) {
  const [p, setP] = useState(0);
  const chars = useRef([]);
  const geo = useRef(null);
  if (!geo.current && box) { const r = box.getBoundingClientRect(); geo.current = { W: r.width, H: r.height }; }
  useEffect(() => {
    const t0 = performance.now(), DUR = Math.min(2600, Math.max(1300, 500 + text.length * 110));
    let raf;
    const tick = now => {
      const k = Math.min(1, (now - t0) / DUR);
      setP(k);
      if (k < 1) raf = requestAnimationFrame(tick); else setTimeout(onDone, 260);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { W, H } = geo.current || { W: 600, H: 56 };
  const R = 18, PAD = 18, SIG = 26;
  const e2 = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const xs = chars.current.map(el => (el ? 26 + el.offsetLeft + el.offsetWidth / 2 : 0));
  const end = Math.min(W - 24, (xs[xs.length - 1] || W / 2) + 56); // 글자 구간만 지나감 — 한 글자씩 삼키는 게 보이게
  const cx = 14 + (end - 14) * e2;
  const eaten = xs.filter(x => x < cx).length;
  const amp = (5 + 9 * Math.min(1, eaten / Math.max(1, text.length))) * Math.max(0, Math.min(1, p / .08, (1 - p) / .1));
  const g = x => amp * Math.exp(-((x - cx) ** 2) / (2 * SIG * SIG));
  let d = `M ${R} 0 `;
  for (let x = R; x <= W - R; x += 3) d += `L ${x} ${(-g(x)).toFixed(2)} `;
  d += `A ${R} ${R} 0 0 1 ${W} ${R} L ${W} ${H - R} A ${R} ${R} 0 0 1 ${W - R} ${H} `;
  for (let x = W - R; x >= R; x -= 3) d += `L ${x} ${(H + g(x)).toFixed(2)} `;
  d += `A ${R} ${R} 0 0 1 0 ${H - R} L 0 ${R} A ${R} ${R} 0 0 1 ${R} 0 Z`;
  const lump = 6 + 14 * Math.min(1, eaten / Math.max(1, text.length));
  return (
    <div className="g5dq" aria-hidden="true">
      <svg className="g5dq-skin" width={W} height={H + PAD * 2} viewBox={`0 ${-PAD} ${W} ${H + PAD * 2}`} style={{ top: -PAD }}>
        <path d={d} fill="rgba(255,255,255,.9)" stroke="rgba(0,122,255,.55)" strokeWidth="1.2" />
        {eaten > 0 && p < .98 && <rect x={cx - lump / 2 - 4} y={H / 2 - lump / 2 - 2} width={lump + 8} height={lump + 4} rx={(lump + 4) / 2} fill="rgba(29,29,31,.14)" />}
      </svg>
      <span className="g5dq-tx">
        {[...text].map((c, i) => {
          const x = xs[i] || 0, gone = xs.length && x < cx;
          return (
            <span key={i} ref={el => { chars.current[i] = el; }} className={gone ? 'gone' : ''}
              style={gone ? { transform: `translateX(${(cx - x).toFixed(1)}px) scale(.15)` } : undefined}>{c === ' ' ? '\u00a0' : c}</span>
          );
        })}
      </span>
      <span className="g5dq-lb">{p >= 1 ? '✓ 선언' : `‘${text}’ 소화중 · ${Math.round(e2 * 100)}%`}</span>
    </div>
  );
}

// 대표 이미지 = 사진이 있는 걸음(룩 · 인스타 · 유튜브 · 웹)부터, 없으면 첫 화면
const VIS = ['look', 'ig', 'yt', 'web', 'nv', 'bl'];
const heroOf = h => { const all = [...h.flow, ...(h.extras || [])].filter(x => x.v); return VIS.map(k => all.find(x => x.v.k === k)).find(Boolean) || all[0] || null; };

/* 왼쪽 레일 (12-16): 생산화면과 같은 레일을 첫 화면에도 — 홈만 열려 있고 나머지는 create하면 열림 */
function Rail({ cur }) {
  const items = [['01', '화면설계', '컴포넌트 · 연동 · 생성'], ['02', '맥락설계', '컴포넌트별 콘텐츠']];
  return (
    <nav className="mkr" aria-label="생성 단계">
      <button className="mkr-home on" aria-current="page" title="홈">
        <span className="n"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" /></svg></span>
        <span className="tx"><b>홈</b></span>
      </button>
      <button className="mkr-brand lock" disabled title="create하면 열려요"><span className="n">I</span><span className="tx"><b>intention</b><small>{cur?.guess || '무엇을 만들지 고르면 열려요'}</small></span></button>
      {items.map(([n, t, d]) => (
        <button key={n} className="lock" disabled title="create하면 열려요"><span className="n">{n}</span><span className="tx"><b>{t}</b><small>{d}</small></span></button>
      ))}
    </nav>
  );
}

/* 히스토리 앱 아이콘 — 대표 화면을 작게 잘라 둥근 네모 안에 · 누르면 위 Create Journey 카드가 바뀜 */
function AppIcon({ h, on, pick }) {
  const st = heroOf(h);
  return (
    <button className={'g6-app' + (on ? ' on' : '')} onPointerDown={e => e.preventDefault()} onClick={() => pick(h)} aria-pressed={on} title={h.t}>
      <span className="g6-ico">{st && <span className="g6-icoin"><StepView step={st} /></span>}</span>
      <span className="g6-apt">{h.who ? <><b>{h.who}</b>{h.t.replace(h.who + '의 ', '')}</> : h.t.replace(/ 루트$/, '')}</span>
    </button>
  );
}

// 필터 문장 채우기 — 맥락설계의 '[이름]이 말한 것만 보기'를 그 필터에 걸린 사람 이름으로 (조사까지)
const bat = w => { const c = (w || '').slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0; };
const fill = (label, n) => label.replace(/\[이름\](이|가|은|는|을|를)?/g, (_, j) => n + (!j ? '' : (j === '이' || j === '가') ? (bat(n) ? '이' : '가') : (j === '은' || j === '는') ? (bat(n) ? '은' : '는') : (bat(n) ? '을' : '를')));

// 이 기록에 나오는 사람들 = pov 후보 (나 + 대화 속 이름 + Voyage 주인)
const povsOf = h => {
  const ns = new Set(['나']);
  if (h.who) ns.add(h.who);
  [...h.flow, ...(h.extras || [])].forEach(x => (x.v?.msgs || []).forEach(([w]) => { if (w !== 'me' && w !== 'them') ns.add(w); }));
  if ([...h.flow].some(x => x.v?.app === 'sms')) [...h.flow].filter(x => x.v?.app === 'sms').forEach(x => ns.add(x.v.room));
  return [...ns];
};
/* > next (12-16): 다음 콘텐츠 제안 — 한 줄 문장 "[누구 ▾]의 눈으로 [무엇을] 얻고 싶어 > next".
   pov = 누구의 기록을 근거로 · intention = 다음 콘텐츠에서 얻고 싶은 것. 누를 때마다 다음 후보(스크롤처럼) → 왼쪽 미리보기 */
const candsOf = (cur, pov, w) => {
  const out = [];
  if (w) {
    const hit = NEXT_WORDS.find(([re]) => re.test(w));
    const c = hit ? hit[1](w) : { s: 'gg', a: `‘${w}’ 검색`, v: { k: 'gg', q: w, res: [[`${w} — 후기 모음`, '블로그 · 카페 · 최근 3개월'], [`${w} 추천 리스트`, `${cur.t} 맥락으로 좁힘`]] } };
    out.push({ ...c, why: `얻고 싶은 것 · “${w}”` + (pov !== '나' ? ` — ${pov}의 기록과 함께` : '') });
  }
  const bank = NEXT[cur.id] || {};
  out.push(...(bank[pov] || []), ...(pov !== '나' ? bank.나 || [] : []));
  if (!out.length) out.push({ s: 'gg', a: `${cur.guess} — 다음 검색`, why: `목적 · ${cur.guess}`, v: { k: 'gg', q: cur.guess, res: [[`${cur.guess} 다음 단계`, '비슷한 흐름의 사람들이 다음에 본 것'], [`${cur.guess} 체크리스트`, '빠뜨린 것 찾기']] } });
  return out;
};
function NextRow({ cur, onNext }) {
  const povs = povsOf(cur);
  const [pov, setPov] = useState(povs[0]);
  const [w, setW] = useState('');
  const n = useRef({}); // (pov, 낱말)마다 몇 번째 후보까지 봤는지
  const go = () => {
    const key = pov + '|' + w.trim(), list = candsOf(cur, pov, w.trim());
    const i = (n.current[key] ?? -1) + 1; n.current[key] = i;
    const c = list[i % list.length];
    onNext({ step: { ...c, id: 'nx' + Date.now(), d: '제안' }, why: c.why, n: i + 1, pov });
  };
  return (
    <div className="g6-nx">
      <select value={pov} onChange={e => setPov(e.target.value)} aria-label="누구의 눈으로">{povs.map(p => <option key={p} value={p}>{p}</option>)}</select>
      <span>의 눈으로</span>
      <input value={w} placeholder="무엇을" onChange={e => setW(e.target.value)} aria-label="얻고 싶은 것"
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) go(); }} />
      <span>얻고 싶어</span>
      <button className="g6-nxgo" onClick={go}>&gt; next</button>
    </div>
  );
}

/* 필터 끌어 놓기 (12-16) — Filter 아이콘을 위 미리보기(콘텐츠)에 놓으면 그 콘텐츠만 걸러 보여줌.
   '[00]가 말한 것만 보기'는 대화(카톡 · 문자)에만 놓을 수 있고, 놓으면 [00]를 그 대화에 있는 사람 중에서 고름 */
const isSpk = f => /말한/.test(f.label);
const genLabel = f => f.label.replace(/\[이름\](이|가|은|는|을|를)?/g, (_, j) => '[00]' + (j ? ((j === '이' || j === '가') ? '가' : (j === '은' || j === '는') ? '는' : '를') : ''));
const spkOf = st => {
  const v = st?.v; if (!v || v.k !== 'chat') return null;
  if (v.app === 'sms') return [v.room, '나'];
  return [...new Set(v.msgs.map(m => m[0]).filter(w => w !== 'me' && w !== 'them')), '나'];
};
const fitsOn = (f, st) => !!(isSpk(f) && spkOf(st)?.length);
const whoKey = (st, n) => (n === '나' ? 'me' : st.v.app === 'sms' && n === st.v.room ? 'them' : n);
const filtered = (st, ap) => (ap ? { ...st, v: { ...st.v, only: ap.names.map(n => whoKey(st, n)) } } : st); // 거르는 건 대화 화면이 — 시간 · 순서는 원래대로

/* 필터 한 줄 (미리보기 맨 위): "필터 · [민호, 수진 ▾]가 말한 것만 보기 ✕" — 이름을 누르면 드롭다운(복수 선택)으로 고침 */
function ApBar({ ap, pool, setNames, off }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = e => { if (!box.current?.contains(e.target)) setOpen(false); };
    addEventListener('pointerdown', h); return () => removeEventListener('pointerdown', h);
  }, [open]);
  const m = /\[이름\](이|가|은|는|을|를)?/.exec(ap.label);
  const who = ap.names.join(', ');
  const after = m ? fill(ap.label.slice(m.index), who).slice(who.length) : '';
  const toggle = n => { const on = ap.names.includes(n); if (on && ap.names.length === 1) return; setNames(on ? ap.names.filter(x => x !== n) : pool.filter(x => x === n || ap.names.includes(x))); };
  return (
    <div className="g6-apl">
      <em>필터</em>
      <b>
        {m ? ap.label.slice(0, m.index) : ''}
        <span className="g6-apn" ref={box}>
          <button className={open ? 'on' : ''} onClick={() => setOpen(o => !o)} aria-expanded={open} title="누르면 고쳐요 · 여러 명 고를 수 있어요">[{who}] ▾</button>
          {open && (
            <span className="g6-apdd" role="listbox" aria-multiselectable="true">
              {pool.map(n => {
                const on = ap.names.includes(n);
                return <button key={n} role="option" aria-selected={on} className={on ? 'on' : ''} onClick={() => toggle(n)}><i>{on ? '✓' : ''}</i>{n}</button>;
              })}
            </span>
          )}
        </span>
        {after}
      </b>
      <button onClick={off} aria-label="필터 빼기">✕</button>
    </div>
  );
}

export default function Start() {
  const [q, setQ] = useState('');
  const [dq, setDq] = useState(null); // 검색창 소화 중인 문장
  const [tab, setTab] = useState('history'); // history = 내 기록 · voyage = 다른 사람의 경험 · filter = 내 필터(스킬셋처럼 아이콘)
  const [src, setSrc] = useState('history'); // 위 카드가 고르는 목록 — Filter 탭을 봐도 그대로
  const [drag, setDrag] = useState(null); // 끌고 있는 필터
  const [over, setOver] = useState(false); // 미리보기 위에 있는지
  const [ask, setAsk] = useState(null); // 놓은 뒤 [00] 고르기 모달 — { f, key, names }
  const [applied, setApplied] = useState({}); // 콘텐츠(기록id:걸음id) → { label, name }
  const [sel, setSel] = useState(ROUTES[0].id);
  const [vi, setVi] = useState(null); // Voyage 미리보기 — 지금 보는 콘텐츠 순번
  const [view, setView] = useState(false); // Voyage View = 카드 전체로 크게 보기
  const [sug, setSug] = useState(null); // > next 제안 — 왼쪽 미리보기에 뜸
  const [added, setAdded] = useState({}); // ✓ 담은 제안 = 그 기록의 다음 걸음
  const inp = useRef(null);
  const filters = savedFilters();
  const on = q.trim().length > 0;
  const pool = src === 'voyage' ? VOYAGE : DECK;
  const hits = on ? pool.filter(h => (h.t + ' ' + h.k).toLowerCase().includes(q.trim().toLowerCase())) : pool;
  const cur = hits.find(h => h.id === sel) || hits[0] || null;
  const steps = cur ? [...flowSteps(cur), ...(added[cur.id] || [])] : [];
  const hero = cur && heroOf(cur);
  const pick = h => { setSel(h.id); setVi(null); setView(false); setSug(null); };
  const vy = !!cur?.who; // Voyage = 남의 기록 — 미리보기를 ‹ › 로 넘겨봄
  // 왼쪽 미리보기 (12-16): 오른쪽 히스토리에서 걸음을 누르면 아래로 펼치지 않고 왼쪽에 크게 · History는 처음엔 대표 이미지
  const vsteps = steps.filter(x => x.v);
  const vdef = vy ? 0 : Math.max(0, vsteps.findIndex(x => x.a === hero?.a));
  const vidx = Math.min(vi ?? vdef, vsteps.length - 1);
  const vcur = vsteps[vidx] || null;
  const go = d => { setSug(null); setVi(Math.max(0, Math.min(vsteps.length - 1, vidx + d))); };
  // 지금 미리보기에 뜬 콘텐츠 + 거기 놓은 필터
  const shown = sug ? sug.step : vcur;
  const apKey = cur && shown ? cur.id + ':' + shown.id : '';
  const ap = applied[apKey];
  const shownV = shown && ap ? filtered(shown, ap) : shown;
  const fits = drag && fitsOn(drag, shown);
  const dropP = {
    onDragOver: e => { if (!drag) return; setOver(true); if (fits) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } },
    onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); },
    onDrop: e => { e.preventDefault(); setOver(false); if (fits) setAsk({ f: drag, key: apKey, names: spkOf(shown) }); setDrag(null); },
  };
  const dropUi = drag && (
    <div className={'g6-drop' + (fits ? ' ok' : ' no') + (over ? ' over' : '')}>
      <span>{fits ? `놓으면 이 대화에 ‘${genLabel(drag)}’` : '여기엔 적용할 수 없어요 — 대화(카톡 · 문자)에만'}</span>
    </div>
  );
  const setNames = names => setApplied(o => ({ ...o, [apKey]: { ...o[apKey], names } }));
  const apUi = ap && <ApBar ap={ap} pool={spkOf(shown) || []} setNames={setNames} off={() => setApplied(o => { const n = { ...o }; delete n[apKey]; return n; })} />;
  // 제안된 콘텐츠 안에서 무언가 하면(누르기 · 입력) 그 콘텐츠가 오른쪽 히스토리 다음 걸음으로 쌓임 — 담기 버튼 없음
  const act = () => { if (sug) take(); };
  const take = () => { if (!sug || !cur) return; setAdded(o => ({ ...o, [cur.id]: [...(o[cur.id] || []), { ...sug.step, d: '방금', r: sug.why }] })); setVi(vsteps.length); setSug(null); };
  return (
    <>
      <Rail cur={cur} />
      <div className="g5 g6" onKeyDown={e => { if (e.key === 'Escape') { setQ(''); inp.current?.focus(); } }}>
        <div className={'g5-field g6-field' + (dq ? ' g5dq-on' : '')}>
          <input ref={inp} autoFocus value={q} placeholder="무엇을 만들까요?" spellCheck="false" aria-label="선언" readOnly={!!dq}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && q.trim() && !dq) setDq(q.trim()); }} />
          {dq && <FieldDigest text={dq} box={inp.current} onDone={() => declare(dq)} />}
        </div>

        {/* Create Journey (12-16): 대표 이미지 한 장 + 오른쪽 히스토리 상세 — 스크롤 · 다른 기록 미리보기 없음 */}
        <section className={'g6-card' + (vy && view ? ' g6-viewing' : '')} key={cur?.id || 'new'}>
          {cur ? (<>
            {vy ? (
              <div className="g6-hero g6-vhero" {...dropP}>
                <div className="g6-vscr" key={shown?.id || vidx} onClickCapture={act} onKeyDownCapture={act}><StepView step={shownV} /></div>{apUi}{dropUi}
                {/* < 트리 타워 슈 케이크 저장 > 홈파티 테이블 세팅 브이로그 > 쿠팡 — ‹ › 로 다음 콘텐츠 */}
                <nav className="g6-vnav" aria-label="콘텐츠 넘기기">
                  <button onClick={() => go(-1)} disabled={vidx <= 0} aria-label="이전">‹</button>
                  <span className="g6-vcrumb">
                    {vsteps.map((x, i) => (
                      <span key={i}>{i > 0 && <i>›</i>}<b className={i === vidx ? 'on' : ''} onClick={() => setVi(i)} role="button" tabIndex={0}>{x.a}</b></span>
                    ))}
                  </span>
                  <button onClick={() => go(1)} disabled={vidx >= vsteps.length - 1} aria-label="다음">›</button>
                </nav>
              </div>
            ) : <div className="g6-hero g6-vhero" {...dropP}><div className="g6-vscr" key={shown?.id || vidx} onClickCapture={act} onKeyDownCapture={act}>{shownV && <StepView step={shownV} />}</div>{apUi}{dropUi}</div>}
            <div className="g6-body">
              {/* 위: 제목 + 오른쪽 위 > create (Voyage는 > View) */}
              <div className="g6-bh">
                <div className="g6-bt">
                  <span className="g6-kick">{cur.who ? <>Voyage · <b>{cur.who}</b></> : 'Create Journey'}</span>
                  <h2 className="g6-tt">{cur.t}</h2>
                  <p className="g6-m">{cur.m}</p>
                </div>
                {vy ? <button className="g6-view" onClick={() => setView(v => !v)}>{view ? '닫기' : '> View'}</button> : <CreateBtn className="g6-cr" onDone={() => create(cur, steps)} />}
              </div>
              <div className="g6-tl"><Timeline steps={steps} extras={[]} flowLen={cur.flow.length} readOnly onPick={f => { const i = vsteps.findIndex(x => x.id === f.id); if (i >= 0) { setSug(null); setVi(i); } }} picked={sug ? null : vcur?.id} /></div>
              {/* 아래: 한 줄 — [누구]의 눈으로 [무엇을] 얻고 싶어 > next */}
              <NextRow key={cur.id} cur={cur} onNext={setSug} />
            </div>
          </>) : (
            <div className="g6-new">
              <span className="g6-kick">Create Journey</span>
              <h2 className="g6-tt">{on ? `‘${q.trim()}’ 선언하기` : '맞는 기록이 없어요'}</h2>
              <p className="g6-m">{on ? '아직 기록이 없어요. 지금 친 문장이 그대로 목적이 되고, 계획부터 블립이 그려 보여줍니다.' : '필터를 끄면 다시 보여요.'}</p>
              {on && <span className="g5-enter" onClick={() => !dq && setDq(q.trim())} role="button" tabIndex={0}><i>⏎</i>Enter로 시작</span>}
            </div>
          )}
        </section>

        {/* 아래 (12-16): History · Voyage · Filter 탭 — Filter를 누르면 내 필터가 스킬셋처럼 아이콘으로 */}
        <div className="g6-rh">
          <div className="g6-tabs" role="tablist">
            {[['history', 'History'], ['voyage', 'Voyage'], ['filter', 'Filter']].map(([k, t]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''}
                onClick={() => { setTab(k); if (k !== 'filter') setSrc(k); }}>{t}{k === 'filter' && Object.keys(applied).length > 0 && <em className="g6-fdot">{Object.keys(applied).length}</em>}</button>
            ))}
          </div>
        </div>
        {tab === 'filter' ? (
          <div className="g6-apps" role="listbox" aria-label="Filter">
            {filters.map(f => {
              return (
                <button key={f.id} className={'g6-app g6-fapp' + (drag?.id === f.id ? ' dg' : '')} draggable
                  onDragStart={e => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', f.id); setDrag(f); }}
                  onDragEnd={() => { setDrag(null); setOver(false); }}
                  title="끌어서 위 콘텐츠에 놓아요">
                  <span className="g6-ico g6-fico">
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M4 5.5h16v10H9l-4 3.5v-3.5H4z" /><path d="M8 9.5h8M8 12.5h5" strokeLinecap="round" /></svg>
                    <b>[00]</b>
                  </span>
                  <span className="g6-apt">{genLabel(f)}</span>
                </button>
              );
            })}
            {!filters.length && <span className="g6-fnone">맥락설계에서 만든 필터가 여기 모여요</span>}
          </div>
        ) : (
          <div className="g6-apps" role="listbox" aria-label={tab === 'voyage' ? 'Voyage' : 'History'}>
            {hits.map(h => <AppIcon key={h.id} h={h} on={cur?.id === h.id} pick={pick} />)}
            {!hits.length && <span className="g6-fnone">아직 없어요</span>}
          </div>
        )}
        {/* [00] 고르기 — 그 대화에 있는 사람만 */}
        {ask && (
          <div className="g6-ask" onClick={() => setAsk(null)}>
            <div className="g6-askb" onClick={e => e.stopPropagation()} role="dialog" aria-label="[00] 고르기">
              <b>[00]를 선택해주세요</b>
              <small>{genLabel(ask.f)} — 이 대화에 있는 사람 중에서, 여러 명 골라도 돼요</small>
              <div className="g6-askn">
                {ask.names.map(n => {
                  const on = (ask.pick || []).includes(n);
                  return <button key={n} className={on ? 'on' : ''} aria-pressed={on} onClick={() => setAsk(a => ({ ...a, pick: on ? a.pick.filter(x => x !== n) : [...(a.pick || []), n] }))}>{on && '✓ '}{n}</button>;
                })}
              </div>
              <button className="ok" disabled={!ask.pick?.length} onClick={() => { setApplied(o => ({ ...o, [ask.key]: { label: ask.f.label, names: ask.pick } })); setAsk(null); }}>적용{ask.pick?.length ? ` · ${ask.pick.length}명` : ''}</button>
              <button className="cx" onClick={() => setAsk(null)}>취소</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
