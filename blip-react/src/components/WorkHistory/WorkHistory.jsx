import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './WorkHistory.css';

// 히스토리 허브 (2026-11-27): 아래에 깔려 있던 여정 트레일을 맨 윗줄 버튼 '하나'로 합침.
//   버튼을 누르면 카드 트레일(왼쪽 디깅 · 오른쪽 제작이 같은 한 줄)이 아래로 펼쳐짐.
//   트레일은 닫아도 DOM에 살아 있음(display만 끔 — 기록을 잃지 않게). Publish 자리는 건드리지 않음.
//   제작 줄을 우클릭하면(트레일이 blip:workmenu로 알림) 보기 · 여기까지 내보내기 · 되돌아가기
// (2026-11-27) 트레일은 맨 위 히스토리 줄(App의 .histbar)로 나갔음 — 여기는 버튼 없이
//   붉은 '페이지 명 선언'과, 트레일 제작 줄 우클릭 메뉴(보기 · 내보내기 · 되돌아가기)만 맡음
export default function WorkHistory({ rows, untitled, onTitle, onPeek, onExport, onRevert }) {
  const [menu, setMenu] = useState(null); // { x, y, row, i }
  useEffect(() => {
    const on = e => {
      const { wid, x, y } = e.detail || {};
      const i = rows.findIndex(r => r.id === wid);
      if (i >= 0) setMenu({ x, y, row: rows[i], i });
    };
    addEventListener('blip:workmenu', on);
    return () => removeEventListener('blip:workmenu', on);
  }, [rows]);
  useEffect(() => {
    if (!menu) return undefined;
    const close = e => { if (!e.target.closest?.('.wh-menu')) setMenu(null); };
    const esc = e => { if (e.key === 'Escape') setMenu(null); };
    addEventListener('pointerdown', close, true); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', close, true); removeEventListener('keydown', esc); };
  }, [menu]);
  const need = untitled && (
    <div className="wh-need">
      <b>페이지 명 선언</b>
      <input autoFocus placeholder="무엇을 만드는지 적고 Enter" spellCheck="false" aria-label="페이지 명 선언"
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.currentTarget.value.trim()) onTitle(e.currentTarget.value.trim()); }} />
    </div>
  );
  return (
    <div className="wh">
      {untitled && <div className="wh-pop">{need}</div>}
      {menu && createPortal(
        <div className="wh-menu" style={{ left: menu.x, top: menu.y }} role="menu">
          <button role="menuitem" onClick={() => { onPeek?.(menu.row, menu.i); setMenu(null); }}><b>보기</b><span>그 시점을 잠깐 봄</span></button>
          <button role="menuitem" onClick={() => { onExport?.(menu.row, menu.i); setMenu(null); }}><b>여기까지 내보내기</b><span>이 시점까지만 공유</span></button>
          <button role="menuitem" onClick={() => { onRevert?.(menu.row); setMenu(null); }}><b>되돌아가기</b><span>이 시점부터 다시 작업</span></button>
        </div>,
        document.body
      )}
    </div>
  );
}
