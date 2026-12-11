// 화면 전환 (2026-12-11): 오른쪽 위 생산자(2) · 소비자(3) — 1 · 2-2는 뺌.
// 브라우저(옛 버전 4)는 버전 2 만들기 흐름의 재료 · '웹 서핑'을 누르면 위에 뜸.
import { useEffect, useState } from 'react';
import App from './App.jsx';
import Start from './components/Home/Start';
import Wow from './components/Wow/Wow';
import Glass from './components/Glass/Glass';
import { useMake, closeMake } from './components/Make/store';
import './components/Home/Home.css';

const first = () => {
  const q = +new URLSearchParams(location.search).get('v');
  if (q === 2 || q === 3) return q;
  try { return +localStorage.getItem('blip.ver') === 3 ? 3 : 2; } catch { return 2; }
};

export default function Root({ handMode, flipbook }) {
  const [v, setV] = useState(first);
  const [surf, setSurf] = useState(false); // 재료 · 웹 서핑 → 브라우저
  const mk = useMake();
  useEffect(() => { try { localStorage.setItem('blip.ver', String(v)); } catch { /* 저장 못 해도 됨 */ } }, [v]);
  useEffect(() => {
    const on = () => setSurf(true);
    addEventListener('blip:websurf', on);
    return () => removeEventListener('blip:websurf', on);
  }, []);
  useEffect(() => { if (!mk || v !== 2) setSurf(false); }, [mk, v]); // 만들기 흐름을 닫거나 버전을 바꾸면 브라우저도 닫힘
  let body;
  if (v === 2 && !mk) body = <Start />; // 생산자 시작페이지 (12-10 · 안 1)
  else if (v === 3) body = <Wow />;
  else body = <App key={v} variant="A" handMode={handMode} flipbook={flipbook} version={v} />;
  return (
    <>
      {body}
      {v === 2 && mk && !surf && (
        /* 만들기 흐름 중 홈으로 (왼쪽 위) */
        <button className="home-btn" onClick={closeMake} title="홈으로" aria-label="홈으로">
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" /></svg>
        </button>
      )}
      {surf && <Glass onExit={() => setSurf(false)} />}
      <div className="ver-bar" role="group" aria-label="화면">
        {[[2, '생산자', '홈 → 만들기 흐름 (재료 · 웹 서핑 → 브라우저)'], [3, '소비자', 'wow · 맥락 숨기기']].map(([n, t, tip]) => <button key={n} className={v === n ? 'on' : ''} onClick={() => setV(n)} aria-pressed={v === n} title={tip}>{t}</button>)}
      </div>
    </>
  );
}
