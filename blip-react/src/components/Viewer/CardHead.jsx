import { useEffect, useRef, useState } from 'react';
import './CardHead.css';

// 왼쪽 카드의 머리 (1 + 4 + 6): 카드와 같은 면 · 흰색 고정 · 경계선 없음
//   ‹ ›    늘 있음, 갈 곳이 없으면 흐려짐
//   이름   = 명령칸. 누르거나 ⌘K → 그 자리가 입력칸 (이 안에서 찾기 · 하고 싶은 것)
//           콘텐츠가 받으면(blip:headq를 preventDefault) 그 콘텐츠 안을 거름, 아니면 Enter = 블립에게 묻기
//   🔖     이 콘텐츠를 통째로 저장 (URL은 어디에도 보이지 않음 — 블립 콘텐츠는 여러 출처가 섞인 하나)
//   아래   콘텐츠가 자기 칩줄을 여기(data-head-slot)에 꽂음 (Design Buttons의 분류 · 움직임)
const savedOf = () => { try { return JSON.parse(localStorage.getItem('blip.saved.pages') || '{}'); } catch { return {}; } };
export default function CardHead({ id, title, canBack, canFwd, onBack, onFwd, onAsk }) {
  const [editing, setEditing] = useState(false);
  const [q, setQ] = useState('');
  const [saved, setSaved] = useState(savedOf);
  const inp = useRef(null);
  useEffect(() => { setQ(''); setEditing(false); }, [id]);
  useEffect(() => {
    const key = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setEditing(true); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  useEffect(() => { if (editing) inp.current?.focus(); }, [editing]);
  const send = (text, enter) => {
    const ev = new CustomEvent('blip:headq', { detail: { id, q: text, enter }, cancelable: true });
    dispatchEvent(ev);
    return ev.defaultPrevented; // 콘텐츠가 받아서 그 안을 거름
  };
  const change = v => { setQ(v); send(v, false); };
  const enter = () => {
    const t = q.trim();
    if (!t) { setEditing(false); return; }
    if (!send(t, true)) { onAsk?.(t); setQ(''); send('', false); setEditing(false); }
  };
  const on = !!saved[id];
  const toggleSave = () => {
    const next = { ...saved, [id]: !on };
    setSaved(next);
    try { localStorage.setItem('blip.saved.pages', JSON.stringify(next)); } catch { /* 이번 세션 동안만 */ }
  };
  return (
    <div className={'ch' + (editing ? ' editing' : '')}>
      <div className="ch-row">
        <button className="ch-nav" onClick={onBack} disabled={!canBack} aria-label="뒤로" title="뒤로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <button className="ch-nav" onClick={onFwd} disabled={!canFwd} aria-label="앞으로" title="앞으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
        {editing
          ? <input ref={inp} className="ch-field" value={q} placeholder={'‘' + title + '’ 안에서 찾기 · 하고 싶은 것'} spellCheck="false"
              onChange={e => change(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); enter(); } if (e.key === 'Escape') { setQ(''); send('', false); setEditing(false); } }}
              onBlur={() => { if (!q) setEditing(false); }} />
          : <button className="ch-title" onClick={() => setEditing(true)} title="눌러서 찾기 · 할 일 적기 (⌘K)">{q ? <><b>{title}</b><em>{q}</em></> : <b>{title}</b>}</button>}
        <button className={'ch-save' + (on ? ' on' : '')} onClick={toggleSave} aria-pressed={on} aria-label={on ? '저장됨' : '이 콘텐츠 저장'} title={on ? '저장됨' : '저장'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z" fill={on ? 'currentColor' : 'none'} /></svg>
        </button>
      </div>
      <div className="ch-slot" data-head-slot={id} />
    </div>
  );
}
