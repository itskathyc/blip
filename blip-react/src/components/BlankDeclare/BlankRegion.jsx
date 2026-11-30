import { useRef, useState } from 'react';
import { actionsFor } from './actions';

// 입력 시점의 '구체화'(밑줄 · 선택지 · 치환 문장)는 뺐음 (2026-11-27 결정):
//   적는 순간에 제안하지 않는다 — 넓게 받아 들고, 여정(결과 화면에서 고르고 눌러 가는 과정)에서 첨예하게 줄여 나간다.
//   블립은 다양성을 보여 주는 쪽이고, 줄이는 건 사용자의 행동 — 그 행동은 아래 히스토리에 남는다.

// 그리는 동안은 드래그한 크기 그대로의 선택 사각형. 놓으면 그 자리에 내용만큼의 작은 판(card, 기존의 1/2 크기)
export default function BlankRegion({ region, context, onClose, onNewItem, onFill, onText, onSubmit }) {
  const [mode, setMode] = useState(region.startMode || 'icons'); // 우클릭 메뉴에서 '새로 만들기'를 골랐으면 바로 이름 적기
  const [picked, setPicked] = useState(null);
  const [v, setV] = useState(region.preset?.v || ''); // 다시 검색이면 처음 쓴 문장 그대로
  const inRef = useRef(null);
  const card = region.done && !region.compact; // 놓은 빈칸 = 내용만큼의 작은 판 (빈 공간 없음)
  const ctx = region.context || context; // 컴포넌트를 꾹 눌러 연 빈칸이면 그 컴포넌트에 맞춘 3가지
  const style = card ? { left: region.x, top: region.y, '--k': .5 } // 개체에 맞춘 빈칸은 잘 보이게 조금 크게
    : { left: region.x, top: region.y, width: region.w, height: region.h, '--k': 1 };

  if (!region.done) return <div className="rg" style={style} />;

  // 고른 기준 없이 넓게 넘김 — 줄이는 건 결과 화면에서
  const submit = () => { const q = v.trim(); if (q) onSubmit(q, {}, undefined); };
  const onKeyDown = e => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const q = v.trim();
    if (!q) return;
    if (mode === 'new') onNewItem(q, region);
    else submit();
  };

  return (
    <div className={'rg done' + (region.acts ? ' acts' : '') + (card ? ' card' : '') + (mode === 'new' ? ' newmode' : '') + (region.compact ? ' compact' : region.context === 'component' ? ' around' : '')} style={style}>
      <button className="rx" onClick={onClose} title="닫기" aria-label="닫기">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M7 7l10 10M17 7L7 17" /></svg>
      </button>
      {/* 빵지도 상세의 컴포넌트 위 우클릭: 맨 위 '맥락 추가하기' (그 컴포넌트를 지금 하는 일의 맥락으로 — 기록 줄에 남음) */}
      {region.ctxAdd && (
        <button className="rg-ctx" onClick={() => {
          const { what, from } = region.ctxAdd;
          dispatchEvent(new CustomEvent('blip:act', { detail: { label: '맥락 · ' + what, kind: 'context', ctx: from } }));
          dispatchEvent(new CustomEvent('blip:toast', { detail: { text: `‘${what}’를 맥락에 추가했어요` } }));
          onClose();
        }}><span>맥락 추가하기</span><kbd>Blip</kbd></button>
      )}
      {mode === 'icons'
        ? (
          <div className="ri">
            {actionsFor(ctx, region.acts).map(a => (
              <button key={a.k} className={'ic' + (picked === a.k ? ' on' : '')} title={a.t}
                onClick={() => {
                  if (a.k.startsWith('unit-')) { // 개체에 대한 행동: 그 콘텐츠가 받아서 처리 (못 받으면 '제거'는 그 조각을 화면에서 숨김)
                    const act = a.k.slice(5), ev = new CustomEvent('blip:unitact', { detail: { act, tear: region.tear }, cancelable: true });
                    dispatchEvent(ev);
                    if (!ev.defaultPrevented && act === 'remove') document.querySelectorAll(`.pane.dig [data-tear="${CSS.escape(region.tear || '')}"]`).forEach(n => n.setAttribute('data-gone', ''));
                    onClose();
                  }
                  else if (a.k === 'blipai') { // BlipAI: 왼쪽에 대화창 (적어 둔 말 · 고른 컴포넌트가 첫 질문)
                    dispatchEvent(new CustomEvent('blip:ai', { detail: { seed: v.trim() || region.subject || '' } }));
                    onClose();
                  }
                  else if (a.k === 'new') { setMode('new'); setV(''); }
                  else if (a.k === 'find') setV(region.subject || ''); // 이 컴포넌트의 이름을 채워 두고, Enter면 찾기
                  else if (a.k === 'drawkit') onNewItem(a.t, region, 'kit'); // 고르면 바로 그 자리에 놓이고, 지울 때까지 남음
                  else if (a.k === 'size1') { // 기본 사이즈로 변경: 그 장을 기본 콘텐츠 크기(390×488)로
                    dispatchEvent(new CustomEvent('blip:framesize', { detail: { layerId: region.layerId } }));
                    onClose();
                  }
                  else if (a.k === 'fill') onFill(region); // 그 빈 장이 블립의 제안 콘텐츠로 채워짐
                  else if (a.k === 'content') onFill(region); // 콘텐츠생성: 장 위면 그 장을, 아니면 새 장을 만들어 채움
                  else if (a.k === 'text') onText(region); // 선언한 빈칸 자리에 바로 글 입력
                  else setPicked(p => (p === a.k ? null : a.k));
                }}>
                <img src={a.src} alt="" />
                <span className="icl">{a.s || a.t}</span>
              </button>
            ))}
          </div>
        )
        : <div className="rnew">{region.compact ? '새 아이템' : '새로운 아이템선언'}</div>}
      <div className="rq">
        <input key={mode} ref={inRef} autoFocus placeholder={mode === 'new' ? '이름' : region.compact ? '적거나 고르기' : '무엇이든 적거나, 아래에서 고르기'} value={v} onChange={e => setV(e.target.value)}
          onKeyDown={onKeyDown} spellCheck="false" aria-label="입력" />
      </div>
    </div>
  );
}
