// 생산자 화면 시작페이지 (2026-12-10 · 안 1): 미리 그려진 빈칸 하나 + 기본으로 보이는 히스토리 루트 3개.
// 루트를 누르면 오른쪽에 그 흐름(A→B→C) — 걸음을 누르면 그때 봤던 콘텐츠가 원본 모양대로 펼쳐지고,
// 걸음 사이 ＋(divider)에서 블립이 생략한 히스토리를 한 번 눌러 살릴 수 있음.
// > create = 확인 단계 없이 바로 카드 슬라이더로 (맥락은 [00 맥락]에서, 목적은 아래 프롬프트에서 언제든 고침)
import { useEffect, useRef, useState } from 'react';
import { startMake, setCtxTrail, setBriefDraft, runBrief } from '../Make/store';
import { ROUTES, flowSteps, SITE, MARK_TXT } from './startData';
import { Timeline } from './StepView';
import WebPane from './WebPane';
import GenPane from './GenPane';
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
  if (r) setCtxTrail({ t: r.t, guess: t, declared: true, steps: flowSteps(r), extras: r.extras, flowLen: r.flow.length, around: r.around });
};

// 루트에서 바로 만들기: 확인 버튼 없이 짐작한 목적으로 실행까지 — 맥락은 [00 맥락]에서, 목적은 아래 프롬프트에서 고침
const create = (r, steps) => {
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '맥락에서 만들기 · ' + r.t, kind: 'make', ctx: 'work' } }));
  startMake(r.guess);
  setBriefDraft('di', r.intent);
  setCtxTrail({ t: r.t, guess: r.guess, steps, extras: r.extras, flowLen: r.flow.length, around: r.around });
  runBrief(r.guess, r.intent);
  // 토스트 — 만들기 화면의 리스너가 준비될 때까지 재시도 (마운트 레이스 방지)
  let tries = 0;
  const fire = () => {
    dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '맥락 카드는 맨 앞에 남아요 — 목적은 아래 입력창에서 바로 고쳐요' } }));
    setTimeout(() => { if (!document.querySelector('.saved-toast') && ++tries < 20) fire(); }, 300);
  };
  setTimeout(fire, 400);
};

/* ＋에서 '히스토리 상세' — 이 루트 앞뒤의 기록 중 아직 안 들어간 것 (시연 데이터) */
function HistPane({ around, steps, onPut, onClose }) {
  const pool = [...(around?.before || []), ...(around?.after || [])].filter(x => !steps.some(s => s.a === x.a));
  return (
    <div className="g5-srcpane g5-histp">
      <div className="g5-ph"><b>히스토리 상세</b><span>이 루트 앞뒤의 기록 · 시연</span><button className="g5-px" onClick={onClose} aria-label="닫기">✕</button></div>
      <div className="g5-hrows">
        {pool.map(x => (
          <button key={x.a} className="g5x-om data" onClick={() => onPut({ ...x, id: 'ar' + x.a })} title="이 기록을 핀한 자리에 넣어요">
            <i className={'g5-s g5s-' + x.s} title={SITE[x.s]}>{MARK_TXT[x.s] || ''}</i>
            <span><b>{x.a}</b><em>{x.d} · 이 루트 밖 기록</em></span>
            <u>넣기</u>
          </button>
        ))}
        {!pool.length && <small className="g5x-empty">가져올 다른 기록이 없어요 — 웹에서 찾거나 만들어 넣어요</small>}
      </div>
    </div>
  );
}

export default function Start() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(ROUTES[0].id); // 처음부터 첫 루트의 흐름이 보임
  const [steps, setSteps] = useState(() => flowSteps(ROUTES[0])); // 지금 보는 루트의 걸음들 (빼고 살린 결과)
  const [srcReq, setSrcReq] = useState(null); // ＋에서 고른 소스 { kind: web|hist|make, g: 넣을 자리 } — 오른쪽 패널
  const inp = useRef(null);
  const drag = useRef(null); // 레이어 슬라이더 끌기 { x0, at0, moved }
  const on = q.trim().length > 0;
  const hits = on ? DECK.filter(h => (h.t + ' ' + h.k).toLowerCase().includes(q.trim().toLowerCase())) : DECK;
  const cur = hits.find(h => h.id === sel) || null;
  const at = Math.max(0, hits.findIndex(h => h.id === sel)); // 가운데 장
  const pick = h => { if (h && h.id !== sel) { setSel(h.id); setSteps(flowSteps(h)); setSrcReq(null); } };
  const insertAt = (g, item) => { setSteps(s => [...s.slice(0, g), item, ...s.slice(g)]); setSrcReq(null); }; // 패널에서 '⤵ 이 자리에 넣기'
  useEffect(() => { // 패널이 열려 있으면 Esc는 어디서 눌러도 패널 먼저 닫기 (포커스가 body로 떨어져도)
    if (!srcReq) return;
    const f = e => { if (e.key === 'Escape') setSrcReq(null); };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [srcReq]);
  return (
    <div className="g5" onPointerDown={() => { if (!srcReq) inp.current?.focus(); }}
      onKeyDown={e => { if (e.key === 'Escape') { if (srcReq) { setSrcReq(null); return; } setQ(''); setSel(ROUTES[0].id); setSteps(flowSteps(ROUTES[0])); inp.current?.focus(); } }}>
      <div className="g5-field">
        <input ref={inp} autoFocus value={q} placeholder="무엇을 만들까요?" spellCheck="false" aria-label="선언"
          onChange={e => { setQ(e.target.value); setSel(null); setSrcReq(null); }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && q.trim()) declare(q.trim());
          }} />
      </div>
      {/* A′: 왼쪽 = 맥락(흐름) 고정 · 오른쪽 = 슬라이더 자리 — ＋의 소스를 고르면 오른쪽만 그 패널로 바뀜 */}
      <div className={'g5-cols' + (srcReq ? ' src' : '')}>
        <div className="g5-col">
          {cur ? (
            <div className="g5-flow">
              <div className="g5-fh">
                <span className="g5-k">{cur.t} — 여기까지의 흐름</span>
                <button className="g5-create" onClick={() => create(cur, steps)} title="이 맥락으로 바로 만들기">&gt; create</button>
              </div>
              <Timeline steps={steps} extras={cur.extras} flowLen={cur.flow.length} onChange={setSteps} around={cur.around}
                onSource={(kind, g) => setSrcReq({ kind, g })} pinGap={srcReq?.g ?? null} />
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
        <div className="g5-col">
          {srcReq && cur ? (
            srcReq.kind === 'hist' ? <HistPane around={cur.around} steps={steps} onPut={x => insertAt(srcReq.g, x)} onClose={() => setSrcReq(null)} />
              : srcReq.kind === 'web' ? <WebPane onPut={x => insertAt(srcReq.g, x)} onClose={() => setSrcReq(null)} />
                : <GenPane steps={steps} onPut={x => insertAt(srcReq.g, x)} onClose={() => setSrcReq(null)} />
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
