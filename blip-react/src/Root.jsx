// 버전 전환 (2026-12-01): 오른쪽 위 1 · 2 · 3 · 4
// 1 = 기존 디깅/생산 · 2 = 아이패드 홈 → 빈칸선언 '앱만들기' → 만들기 흐름 · 3 · 4 = 자리만
import { useEffect, useState } from 'react';
import App from './App.jsx';
import Home from './components/Home/Home';
import Wow from './components/Wow/Wow';
import { useMake, closeMake } from './components/Make/store';
import './components/Home/Home.css';

const first = () => {
  const q = +new URLSearchParams(location.search).get('v');
  if (q >= 1 && q <= 4) return q;
  try { return +localStorage.getItem('blip.ver') || 1; } catch { return 1; }
};

export default function Root({ handMode, flipbook }) {
  const [v, setV] = useState(first);
  const mk = useMake();
  useEffect(() => { try { localStorage.setItem('blip.ver', String(v)); } catch { /* 저장 못 해도 됨 */ } }, [v]);
  let body;
  if (v === 2 && !mk) body = <Home />;
  else if (v === 3) body = <Wow />;
  else if (v === 4) body = <div className="ver-soon"><b>버전 {v}</b><span>준비 중이에요</span></div>;
  else body = <App key={v} variant="A" handMode={handMode} flipbook={flipbook} version={v} />;
  return (
    <>
      {body}
      {v === 2 && mk && (
        /* 만들기 흐름 중 홈으로 (왼쪽 위 · 히스토리 시계 옆) */
        <button className="home-btn" onClick={closeMake} title="홈으로" aria-label="홈으로">
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" /></svg>
        </button>
      )}
      <div className="ver-bar" role="group" aria-label="버전">
        {[1, 2, 3, 4].map(n => <button key={n} className={v === n ? 'on' : ''} onClick={() => setV(n)} aria-pressed={v === n} title={['', '디깅 · 생산', '홈 → 만들기 흐름', 'wow · 맥락 숨기기', '준비 중'][n]}>{n}</button>)}
      </div>
    </>
  );
}
