import { useEffect, useRef, useState } from 'react';
import './AskModal.css';

// 무엇을 만들지 묻는 창 — '새 폴더 만들기'만큼 단순하게: 질문 한 줄 · 칸 하나 · 취소 / 만들기
//   주소를 넣으면 그 글을 재료로 불러옴(onImport, 지금 데모는 블로그 글). 못 불러오면 칸 아래 한 줄로 알려 줌
const URL_RE = /https?:\/\//;
export default function AskModal({ title = '어떤 콘텐츠를 만들까요?', placeholder = '이름', ok = '만들기', onOk, onImport, onClose }) {
  const [v, setV] = useState('');
  const [miss, setMiss] = useState('');
  const inp = useRef(null);
  useEffect(() => { inp.current?.focus(); }, []);
  const go = () => {
    const t = v.trim();
    if (!t) return;
    if (URL_RE.test(t) && onImport) {
      if (onImport(t)) onClose(); else setMiss('이 주소는 아직 불러올 수 없어요');
      return;
    }
    onOk(t); onClose();
  };
  return (
    <div className="ask-back" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ask" role="dialog" aria-modal="true" aria-label={title}>
        <p className="ask-t">{title}</p>
        <input ref={inp} className="ask-in" value={v} placeholder={placeholder} spellCheck="false"
          onChange={e => { setV(e.target.value); setMiss(''); }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); go(); } if (e.key === 'Escape') onClose(); }} />
        {miss && <p className="ask-miss">{miss}</p>}
        <div className="ask-acts">
          <button onClick={onClose}>취소</button>
          <button className="ok" onClick={go} disabled={!v.trim()}>{ok}</button>
        </div>
      </div>
    </div>
  );
}
