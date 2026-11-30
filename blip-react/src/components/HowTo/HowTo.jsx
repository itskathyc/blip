import { useEffect, useState } from 'react';
import { HOWTO } from '../../data/howto';
import './HowTo.css';

// 가져온 컴포넌트 우클릭 → '설명보기' (blip:howto { id, x, y }): 커서 옆에 작은 설명판
export default function HowTo() {
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const on = e => setOpen(e.detail);
    const close = e => { if (!e.target.closest?.('.ht')) setOpen(null); };
    const esc = e => { if (e.key === 'Escape') setOpen(null); };
    addEventListener('blip:howto', on); addEventListener('pointerdown', close, true); addEventListener('keydown', esc);
    return () => { removeEventListener('blip:howto', on); removeEventListener('pointerdown', close, true); removeEventListener('keydown', esc); };
  }, []);
  const h = open && HOWTO[open.id];
  if (!h) return null;
  const x = Math.min(open.x + 8, innerWidth - 300), y = Math.min(open.y + 8, innerHeight - 240);
  return (
    <div className="ht" style={{ left: x, top: y }} role="dialog" aria-label="설명">
      <button className="ht-x" onClick={() => setOpen(null)} aria-label="닫기">×</button>
      <p className="ht-what">{h.what}</p>
      <p className="ht-h">이렇게 써요</p>
      <ul>{h.use.map(u => <li key={u}>{u}</li>)}</ul>
      <p className="ht-try"><b>해 보기</b>{h.try}</p>
    </div>
  );
}
