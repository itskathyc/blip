// 화면 전환 (2026-12-11 → 12-15): 오른쪽 위 버튼 대신 주소로 — /producer = 생산자(2) · /consumer = 소비자(3) · / = 생산자.
// 생산자2(5) 목업은 ?v=5 로만.
// 브라우저(옛 버전 4)는 버전 2 만들기 흐름의 재료 · '웹 서핑'을 누르면 위에 뜸.
import { useEffect, useState } from 'react';
import App from './App.jsx';
import Start, { createFromRoute } from './components/Home/Start';
import Party from './components/Home/Party';
import Wow from './components/Wow/Wow';
import Glass from './components/Glass/Glass';
import { useMake, closeMake } from './components/Make/store';
import { ROUTES, flowSteps } from './components/Home/startData';
import './components/Home/Home.css';

const PATHS = { 2: '/producer', 3: '/consumer' };
const first = () => {
  const p = location.pathname.replace(/\/+$/, '');
  if (p === '/consumer') return 3;
  if (p === '/producer') return 2;
  const q = +new URLSearchParams(location.search).get('v');
  return q === 3 || q === 5 ? q : 2;
};

const isParty = () => location.pathname.replace(/\/+$/, '') === '/party'; // 생일파티 첫 화면 — 캔버스 3버전 (12-17)
export default function Root(props) { return isParty() ? <Party /> : <Main {...props} />; }
function Main({ handMode, flipbook }) {
  const [v, setV] = useState(first);
  const [surf, setSurf] = useState(false); // 재료 · 웹 서핑 → 브라우저
  const mk = useMake();
  // 주소와 화면을 맞춤: 생산자2 목업에서 create → 생산자로 넘어오면 주소도 /producer · 뒤로가기면 다시 읽음
  useEffect(() => { const to = PATHS[v]; if (to && location.pathname !== to && location.pathname !== '/') history.pushState(null, '', to); }, [v]);
  useEffect(() => { const on = () => setV(first()); addEventListener('popstate', on); return () => removeEventListener('popstate', on); }, []);
  useEffect(() => {
    const on = () => setSurf(true);
    addEventListener('blip:websurf', on);
    return () => removeEventListener('blip:websurf', on);
  }, []);
  useEffect(() => { if (!mk || v !== 2) setSurf(false); }, [mk, v]); // 만들기 흐름을 닫거나 버전을 바꾸면 브라우저도 닫힘
  // 생산자2(목업 iframe)에서 create가 끝나면 → 같은 만들기 흐름으로 화면 전환 (12-14). 폴더 제목으로 루트를 찾고, 못 찾으면 첫 루트
  useEffect(() => {
    const on = e => {
      if (!e.data || e.data.blip !== 'create') return;
      const t = String(e.data.t || '');
      const r = ROUTES.find(x => x.t === t) || ROUTES.find(x => t && (x.t.includes(t) || t.includes(x.t) || x.t.split(/[\s·]+/)[0] === t.split(/[\s·]+/)[0])) || ROUTES[0];
      createFromRoute(r, flowSteps(r));
      setV(2);
    };
    addEventListener('message', on);
    return () => removeEventListener('message', on);
  }, []);
  let body;
  if (v === 2 && !mk) body = <Start />; // 생산자 시작페이지 (12-10 · 안 1)
  else if (v === 3) body = <Wow />;
  // 생산자2 (12-14) = 폴더 3단변신 · 그리드판 목업을 통째로 (원본: docs/mockups — public/mockups 링크)
  else if (v === 5) body = <iframe className="p2-frame" src="/mockups/2026-12-14-folder-3stage-v2-grid.html" title="생산자2 — 폴더 3단변신 그리드" />;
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
    </>
  );
}
