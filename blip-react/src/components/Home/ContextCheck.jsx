// 맥락 확인 (2026-12-11 · 안 A): 히스토리 루트에서 > create 하면 뜨는 첫 장면.
// 왼편 = [00 맥락] 커버 + 짐작한 목적(확인만 하면 됨 · 쓰기는 비필수).
// 오른편 = 걸음 타임라인(Timeline): 누르면 그때 본 콘텐츠가 펼쳐지고, ×로 빼고,
//          걸음 사이 ＋(divider)에서 블립이 생략한 히스토리를 한 번 눌러 살림.
// 확인해도 맥락 카드는 슬라이더 맨 앞(00)에 남는다 — 추후 수정 가능.
import { useState } from 'react';
import { startMake, setBriefDraft, runBrief, setCtxTrail } from '../Make/store';
import { flowSteps } from './startData';
import { Timeline } from './StepView';

export default function ContextCheck({ route, flow, onBack }) {
  const [steps, setSteps] = useState(() => flow || flowSteps(route));
  const srcIds = route.src.map(i => 'st' + i);
  const live = srcIds.map(id => steps.findIndex(s => s.id === id) + 1).filter(n => n > 0);
  const confirm = run => {
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: '맥락 확인 · ' + route.t, kind: 'make', ctx: 'work' } }));
    startMake(route.guess);
    setBriefDraft('di', route.intent);
    // 맥락은 사라지지 않음 — 슬라이더 맨 앞의 [00 맥락] 카드로 남아 계속 고칠 수 있다
    setCtxTrail({ t: route.t, guess: route.guess, steps, extras: route.extras, flowLen: route.flow.length });
    if (run) runBrief(route.guess, route.intent);
    // 토스트 — 만들기 화면의 리스너가 준비될 때까지 재시도 (마운트 레이스 방지)
    let tries = 0;
    const fire = () => {
      dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '맥락 카드는 맨 앞에 남아요 — 언제든 걸음을 고칠 수 있어요' } }));
      setTimeout(() => { if (!document.querySelector('.saved-toast') && ++tries < 20) fire(); }, 300);
    };
    setTimeout(fire, 400);
  };
  return (
    <div className="g5x">
      <button className="g5x-back" onClick={onBack} aria-label="시작으로">←</button>
      <div className="g5x-covers" aria-hidden="true">
        <div className="g5x-cv on"><span>00</span><b>맥락 확인</b><span className="g5x-bars"><i /><i /><i /></span><em>히스토리</em></div>
        <div className="g5x-cv g1"><span>01</span><b>목적</b><em>블립</em></div>
        <div className="g5x-cv g2"><span>02</span><b>재료</b><em>재료 에이전트</em></div>
        <div className="g5x-cv g3"><span>03</span><b>결과</b><em>결과 에이전트</em></div>
      </div>
      <div className="g5x-guess">
        <span className="g5x-k">짐작한 목적 <em>{live.length ? `— 걸음 ${live.join(' · ')}에서` : '— 수정된 맥락에서 다시 짐작'}</em></span>
        <b>“{route.guess}”</b>
        <small>{route.intent}</small>
        <div className="g5x-btns">
          <button className="g5x-go" onClick={() => confirm(true)}>이대로 확인 ▶</button>
          <button className="g5x-fix" onClick={() => confirm(false)}>목적 고치기</button>
        </div>
        <p className="g5x-cap">확인해도 이 맥락 카드는 맨 앞에 남아요</p>
      </div>
      <section className="g5x-panel">
        <b className="g5x-hd">맥락 확인</b>
        <p className="g5x-sub">히스토리로 맥락을 읽었어요 · {steps.length}걸음 — 누르면 그때 본 콘텐츠가 펼쳐지고, 사이 ＋에서 생략된 기록을 살려요</p>
        <Timeline steps={steps} extras={route.extras} flowLen={route.flow.length} onChange={setSteps} />
      </section>
    </div>
  );
}
