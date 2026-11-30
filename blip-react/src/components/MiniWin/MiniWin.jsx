import { useRef } from 'react';
import { KARINA_PLACES } from '../../data/karina';
import Slide from '../Slide/Slide';
import TearSurface from '../Edit/TearSurface';
import './MiniWin.css';

// 작은 새 창: 검색 결과를 페이지로 넘기지 않고 지금 화면 위에 띄움. 제목줄을 끌면 옮겨지고, − 를 누르면 바로 사라짐
// peel: ⌘를 누르고 있으면 창 안의 컴포넌트를 뜯어 오른쪽으로 (왼쪽 원본과 같은 문법)
export default function MiniWin({ win, onMove, onClose, peel = false }) {
  const grab = useRef(null);
  const down = e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault(); e.stopPropagation();
    grab.current = { x: e.clientX - win.x, y: e.clientY - win.y };
    const move = ev => onMove(win.id, ev.clientX - grab.current.x, ev.clientY - grab.current.y);
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  return (
    <div className={'mw' + (win.exp ? ' mw-expw' : '')} style={{ left: win.x, top: win.y }} role="dialog" aria-label={win.title} onPointerDown={e => e.stopPropagation()}>
      <div className="mw-bar" onPointerDown={down}>
        <b>{win.title}</b>
        <button className="mw-x" onClick={() => onClose(win.id)} aria-label="창 닫기" title="닫기">×</button>
      </div>
      {win.exp ? (
        /* 경험 기록: 보던 화면을 덮지 않고 이 작은 창 안에 그대로 */
        <div className="mw-exp" data-scroll="">
          <TearSurface source={{ id: 'win:' + win.id, title: win.title }}><Slide layer={win.layer} play tear={peel} /></TearSurface>
        </div>
      ) : (
      <div className="mw-body">
        {KARINA_PLACES.map((pl, k) => (
          <article key={pl.name} className="mw-place">
            <h4><span>{k + 1}</span>{pl.name}</h4>
            {pl.body && <p>{pl.body}</p>}
            {pl.facts && <dl>{pl.facts.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
          </article>
        ))}
      </div>
      )}
    </div>
  );
}
