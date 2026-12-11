// 생산자 화면 시작페이지 (2026-12-10 · 안 1): 미리 그려진 빈칸 하나 + 기본으로 보이는 히스토리 루트 3개.
// 루트를 누르면 오른쪽에 그 흐름(A→B→C) — 걸음을 누르면 그때 봤던 콘텐츠가 원본 모양대로 펼쳐지고,
// 걸음 사이 ＋(divider)에서 블립이 생략한 히스토리를 한 번 눌러 살릴 수 있음. > create = '맥락 확인'으로.
import { useRef, useState } from 'react';
import { startMake, setCtxTrail } from '../Make/store';
import { ROUTES, flowSteps } from './startData';
import ContextCheck from './ContextCheck';
import { Timeline } from './StepView';
import './Start.css';

// 선언 문장이 히스토리 루트와 닿는지 (낱말 하나라도 겹치면 그 루트가 선언의 맥락)
const routeOf = t => {
  const words = t.toLowerCase().split(/[\s·,+]+/).filter(w => w.length >= 2);
  return ROUTES.find(h => { const hay = (h.t + ' ' + h.k).toLowerCase(); return words.some(w => hay.includes(w)); }) || null;
};

/* 히스토리 = 레이어 슬라이더 (소비자 피드의 레이어 문법 그대로)
   커버 스틸 = 그 루트 첫 콘텐츠의 재구성 비주얼 재사용 — 실제 사진은 안 씀 (시연용)
   덱 순서: 디폴트 선택(한정선)이 가운데 장으로 보이게 좌우 대칭 배치 */
const DECK = ['fu', 'hj', 'nl'].map(id => ROUTES.find(r => r.id === id));
const covOf = r => { const v = r.flow.find(f => f.v?.bg)?.v; return v ? { bg: v.bg, emo: v.img || v.hero || '✦' } : { bg: '#efece6', emo: '✦' }; };
const ROT = { gap: 64, step: 16, ry: 50, cur: 1.06, base: .9, shrink: .06, fade: .22 };
const rot = (k, at) => {
  const d = k - at, a = Math.abs(d), sg = Math.sign(d);
  if (!d) return { '--tx': '0px', '--ry': '0deg', '--s': ROT.cur, '--o': 1, zIndex: 50 };
  return { '--tx': sg * (ROT.gap + (a - 1) * ROT.step) + 'px', '--ry': -sg * ROT.ry + 'deg', '--s': ROT.base - a * ROT.shrink, '--o': 1 - (a - 1) * ROT.fade, zIndex: 50 - a };
};

const declare = t => {
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '선언 · ' + t, kind: 'make', ctx: 'work' } }));
  startMake(t);
  // 카드의 가장 처음은 늘 맥락: 선언과 닿는 히스토리가 있으면 그 걸음들을 바탕으로 깔아줌
  const r = routeOf(t);
  if (r) setCtxTrail({ t: r.t, guess: t, declared: true, steps: flowSteps(r), extras: r.extras, flowLen: r.flow.length });
};

export default function Start() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(ROUTES[0].id); // 처음부터 첫 루트의 흐름이 보임
  const [steps, setSteps] = useState(() => flowSteps(ROUTES[0])); // 지금 보는 루트의 걸음들 (빼고 살린 결과)
  const [ctx, setCtx] = useState(null); // > create → 맥락 확인으로 { route, steps }
  const inp = useRef(null);
  const drag = useRef(null); // 레이어 슬라이더 끌기 { x0, at0, moved }
  const on = q.trim().length > 0;
  const hits = on ? DECK.filter(h => (h.t + ' ' + h.k).toLowerCase().includes(q.trim().toLowerCase())) : DECK;
  const cur = hits.find(h => h.id === sel) || null;
  const at = Math.max(0, hits.findIndex(h => h.id === sel)); // 가운데 장
  const pick = h => { if (h && h.id !== sel) { setSel(h.id); setSteps(flowSteps(h)); } };
  if (ctx) return <ContextCheck route={ctx.route} flow={ctx.steps} onBack={() => setCtx(null)} />;
  return (
    <div className="g5" onPointerDown={() => inp.current?.focus()}
      onKeyDown={e => { if (e.key === 'Escape') { setQ(''); setSel(ROUTES[0].id); setSteps(flowSteps(ROUTES[0])); inp.current?.focus(); } }}>
      <div className="g5-field">
        <input ref={inp} autoFocus value={q} placeholder="무엇을 만들까요?" spellCheck="false" aria-label="선언"
          onChange={e => { setQ(e.target.value); setSel(null); }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && q.trim()) declare(q.trim());
          }} />
      </div>
      <div className="g5-cols">
        <div className="g5-col">
          <span className="g5-k">히스토리 기반 <em>시연 데이터</em></span>
          {hits.length > 0 && (
            /* 레이어 슬라이더: 누르면 그 장으로 · 누른 채 좌우로 끌면 장이 넘어감 (피드와 같은 동작) */
            <div className="g5-shelf" role="listbox" aria-label="히스토리 루트"
              onPointerDown={e => { e.preventDefault(); /* 입력창 포커스 유지 (Esc가 통하게) + 끌 때 글자 선택 방지 */ drag.current = { x0: e.clientX, at0: at, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={e => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x0; if (Math.abs(dx) > 6) d.moved = true; if (d.moved) pick(hits[Math.max(0, Math.min(hits.length - 1, d.at0 + Math.round(dx / 60)))]); }}
              onPointerUp={e => { const d = drag.current; drag.current = null; if (d && !d.moved) { const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset?.g5l != null); if (el) pick(hits[+el.dataset.g5l]); } }}
              onPointerCancel={() => { drag.current = null; }}>
              {hits.map((h, k) => { const c = covOf(h); return (
                <div key={h.id} data-g5l={k} className={'g5-lay' + (sel === h.id ? ' on' : '')} style={rot(k, at)} title={h.t} role="option" aria-selected={sel === h.id}>
                  <span className="g5-lph" style={{ background: c.bg }}>{c.emo}</span>
                  <span className="g5-lt"><b>{h.t}</b><small>{h.m}</small></span>
                </div>
              ); })}
            </div>
          )}
          {!hits.length && <span className="g5-none">‘{q.trim()}’ — 아직 기록이 없어요</span>}
        </div>
        <div className="g5-col">
          {cur ? (
            <div className="g5-flow">
              <div className="g5-fh">
                <span className="g5-k">{cur.t} — 여기까지의 흐름</span>
                <button className="g5-create" onClick={() => setCtx({ route: cur, steps })} title="이 루트로 맥락 확인부터 시작">&gt; create</button>
              </div>
              <Timeline steps={steps} extras={cur.extras} flowLen={cur.flow.length} onChange={setSteps} />
            </div>
          ) : on ? (
            <>
              <span className="g5-k">새로 만들기</span>
              <div className="g5-ghost">
                <span className="g5-bx" />
                <b>‘{q.trim()}’ 선언하기</b>
                <small>지금 친 문장이 그대로 목적이 돼요.<br />계획부터 블립이 그려 보여줍니다.</small>
                <span className="g5-enter" onClick={() => declare(q.trim())} role="button" tabIndex={0}><i>⏎</i>Enter로 시작</span>
              </div>
            </>
          ) : (
            <span className="g5-quiet">루트를 누르면 어떻게 흘러왔는지 보여요 · 치면 기록이 걸러져요 · Enter면 선언</span>
          )}
        </div>
      </div>
    </div>
  );
}
