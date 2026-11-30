import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DB_ITEMS, DB_CATS, DB_PLAYS, remixPiece } from '../../data/designButtons';
import './DBook.css';

// Design Buttons: 웹페이지처럼 동작하는 콘텐츠. 칸마다 실제로 움직이는 컴포넌트(iframe)
//   찾기 · 페이지 저장은 카드 머리(CardHead)에서 — 머리의 명령칸에 쓰면 이 페이지 안을 거름 (blip:headq)
//   분류 · 움직임 칩줄도 머리 아래 칸(data-head-slot)에 꽂힘
//   칸 아래: Remix(내 판으로 — 그 안의 요소만, 진짜로 동작) · 저장(북마크) · ☀︎ 라이트/다크 · ⌘(Peel)로 끌면 같은 요소가 찢어져 옴
// 내 판에 가져온 요소: iframe이 다 그려지면 요소가 실제로 차지하는 크기만큼으로 틀을 줄임 (여백 없이 딱 맞게)
if (typeof document !== 'undefined' && !window.__blipRxFit) {
  window.__blipRxFit = true;
  document.addEventListener('load', e => {
    const f = e.target;
    if (f?.tagName !== 'IFRAME' || !f.src.includes('-live')) return;
    const box = f.parentElement;
    if (!box?.classList.contains('rx-box')) return;
    setTimeout(() => {
      try {
        let r = null;
        [...f.contentDocument.body.children].forEach(el => {
          if (/SCRIPT|STYLE|LINK/.test(el.tagName)) return;
          const b = el.getBoundingClientRect();
          if (b.width < 2 || b.height < 2) return;
          r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom };
        });
        if (!r) return;
        const k = .6, pad = 2;
        box.style.width = (r.r - r.l) * k + pad * 2 + 'px';
        box.style.height = (r.b - r.t) * k + pad * 2 + 'px';
        Object.assign(f.style, { left: pad - r.l * k + 'px', top: pad - r.t * k + 'px', transform: `scale(${k})`, transformOrigin: '0 0' });
        dispatchEvent(new Event('blip:rxfit')); // 크기가 바뀌었으니 − 자리도 다시
      } catch { /* 다른 출처면 그대로 */ }
    }, 250);
  }, true);
}
// 덮개(rx-cover) 위 손: 누르는 순간은 안의 컴포넌트에도 그대로 전달(꾹 누르기 같은 것 때문에),
//   누른 채 6px 넘게 움직이면 = 재배치 → 컴포넌트엔 취소를 보내고, 조각을 옮기는 건 바깥(떠 있는 아이템 · 판)이 그대로 함
//   안 움직이고 떼면 = 클릭 · 포커스까지 안으로 (멘션 입력에 바로 쓰기 등). 움직이지 않을 때 마우스 오버도 안으로
if (typeof document !== 'undefined' && !window.__blipRxCover) {
  window.__blipRxCover = true;
  let press = null;
  const into = (cover, e) => {
    const f = cover.parentElement.querySelector('iframe');
    const doc = f?.contentDocument;
    if (!doc) return null;
    const r = f.getBoundingClientRect(), k = r.width / f.offsetWidth || 1;
    const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
    return { doc, win: f.contentWindow, x, y, t: doc.elementFromPoint(x, y) };
  };
  const send = (p, type, extra = {}) => {
    if (!p?.t) return;
    const o = { bubbles: true, cancelable: true, composed: true, clientX: p.x, clientY: p.y, view: p.win, ...extra };
    const E = type.startsWith('pointer') ? p.win.PointerEvent : p.win.MouseEvent;
    p.t.dispatchEvent(new E(type, type.startsWith('pointer') ? { pointerId: 1, pointerType: 'mouse', isPrimary: true, ...o } : o));
  };
  document.addEventListener('pointerdown', e => {
    const cover = e.target.closest?.('.rx-cover');
    if (!cover || e.button !== 0) return;
    const p = into(cover, e);
    press = { cover, x: e.clientX, y: e.clientY, moving: false, p };
    send(p, 'pointerdown', { button: 0, buttons: 1 }); send(p, 'mousedown', { button: 0, buttons: 1 });
  }, true);
  document.addEventListener('pointermove', e => {
    if (press) {
      if (!press.moving && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
        press.moving = true;
        document.body.classList.add('rx-moving');
        send(press.p, 'pointercancel');
      } else if (!press.moving) { const p = into(press.cover, e); send(p, 'pointermove', { buttons: 1 }); }
      return;
    }
    const cover = e.target.closest?.('.rx-cover');
    if (cover) { const p = into(cover, e); send(p, 'pointermove'); send(p, 'mousemove'); send(p, 'pointerover'); }
  }, true);
  document.addEventListener('pointerup', e => {
    if (!press) return;
    const pr = press; press = null;
    document.body.classList.remove('rx-moving');
    if (pr.moving) return;
    const p = into(pr.cover, e);
    send(p, 'pointerup', { button: 0 }); send(p, 'mouseup', { button: 0 }); send(p, 'click', { button: 0 });
    const focusable = p?.t?.closest?.('input, textarea, [contenteditable="true"], [tabindex], button, a');
    if (focusable) focusable.focus(); else p?.win.focus();
  }, true);
}
const saved0 = () => { try { return JSON.parse(localStorage.getItem('blip.dbook.saved') || '{}'); } catch { return {}; } };
export default function DBook({ play, tr }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(null);
  const [kind, setKind] = useState(null);
  const [saved, setSaved] = useState(saved0);
  const [dark, setDark] = useState({}); // 기본은 라이트(흰 배경), ☀︎로 칸마다 다크
  const [toast, setToast] = useState(null);
  const frames = useRef({});
  const root = useRef(null);
  const [slot, setSlot] = useState(null);
  useEffect(() => {
    if (!play) return undefined;
    // 이 카드의 머리 칸 찾기 (왼쪽 디깅 카드에서만 — 썸네일 · 오른쪽 판엔 머리가 없음)
    const s = root.current?.closest('.viewer-frame')?.querySelector('[data-head-slot]');
    setSlot(s || null);
    // 쓰는 동안 = 이 페이지 안을 거름. Enter인데 이 안에 맞는 게 없으면 = 블립에게 묻기로 넘김 (preventDefault 안 함)
    const on = e => {
      if (!root.current?.closest('.pane.dig')) return;
      const q = e.detail.q || '', ws = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const hits = DB_ITEMS.filter(it => ws.every(w => (it.name + ' ' + it.cat + ' ' + it.ko).toLowerCase().includes(w))).length;
      if (e.detail.enter && !hits) { setQ(''); return; }
      e.preventDefault(); setQ(q);
    };
    addEventListener('blip:headq', on);
    return () => removeEventListener('blip:headq', on);
  }, [play]);
  const B = play ? 'button' : 'span';
  const store = next => { setSaved(next); try { localStorage.setItem('blip.dbook.saved', JSON.stringify(next)); } catch { /* 저장 못 해도 화면은 그대로 */ } };
  const say = t => { setToast({ t, k: Date.now() }); setTimeout(() => setToast(x => (x && Date.now() - x.k > 1500 ? null : x)), 1700); };
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = DB_ITEMS.filter(it => (!cat || it.cat === cat) && (!kind || it.play === kind)
    && words.every(w => (it.name + ' ' + it.cat + ' ' + it.ko).toLowerCase().includes(w)));
  const theme = it => {
    const on = !dark[it.id];
    setDark(l => ({ ...l, [it.id]: on }));
    frames.current[it.id]?.contentWindow?.postMessage({ type: 'motion:theme', theme: on ? 'dark' : 'light' }, '*');
  };
  const remix = (it, e) => {
    dispatchEvent(new CustomEvent('blip:remixel', { detail: { item: it, dark: !!dark[it.id], x: e.clientX, y: e.clientY } }));
    say(it.name + ' Remix — 오른쪽에 놓았어요');
  };
  // ⌘(Peel)로 칸을 끌면: 겉모습을 복사하는 대신 Remix와 같은 '실제로 움직이는 컴포넌트'를 건넴
  const tear = (e, it) => {
    if (!e.currentTarget.hasAttribute('data-tear')) return;
    e.stopPropagation();
    e.dataTransfer.setData('text/blip-piece', JSON.stringify({ ...remixPiece(it, !!dark[it.id]), viaCmd: true }));
    e.dataTransfer.effectAllowed = 'copyMove';
  };
  return (
    <div className="dbk" data-scroll="" ref={root}>
      {(() => {
        const chips = (
          <div className="dbk-tools">
            <div className="dbk-chips" role="group" aria-label="분류">
              {DB_CATS.map(c => <B key={c} className={'dbk-chip' + (cat === c ? ' on' : '')} onClick={play ? () => setCat(x => (x === c ? null : c)) : undefined}>{c}</B>)}
              <i className="dbk-sep" aria-hidden="true" />
              {DB_PLAYS.map(([k, label]) => <B key={k} className={'dbk-chip k' + (kind === k ? ' on' : '')} onClick={play ? () => setKind(x => (x === k ? null : k)) : undefined}>{label}</B>)}
            </div>
            <p className="dbk-count">{list.length}개{(cat || kind || q) && play && <button onClick={() => { setCat(null); setKind(null); }}>필터 지우기</button>}</p>
          </div>
        );
        return slot ? createPortal(chips, slot) : (play ? null : chips);
      })()}
      <ul className="dbk-grid">
        {list.map(it => (
          <li key={it.id} className={'dbk-card' + (dark[it.id] ? ' dark' : '')} {...tr('c:' + it.id, 'comp', { 'data-name': it.name })} onDragStart={play ? e => tear(e, it) : undefined}>
            <div className="dbk-stage">
              <span className="dbk-new" aria-hidden="true">new</span>
              {play && <button className="dbk-sun" onClick={() => theme(it)} aria-label={it.name + ' 라이트/다크'} title="라이트 · 다크"><Sun /></button>}
              {play
                ? <iframe ref={el => { frames.current[it.id] = el; }} src={import.meta.env.BASE_URL + it.src + '#light'} title={it.name} loading="lazy" tabIndex={-1} />
                : <span className="dbk-ph">{it.name}</span>}
            </div>
            <div className="dbk-meta">
              <div><b>{it.name}</b><span>DesignBookmark · {it.cat}</span></div>
              <B className={'dbk-mark' + (saved[it.id] ? ' on' : '')} onClick={play ? () => { store({ ...saved, [it.id]: !saved[it.id] }); say(saved[it.id] ? '저장을 풀었어요' : it.name + ' 저장') ; } : undefined} aria-label={'저장 ' + it.name}><Mark on={!!saved[it.id]} /></B>
            </div>
            <div className="dbk-acts">
              <B className="dbk-act" onClick={play ? e => remix(it, e) : undefined}><Remix />Remix</B>
            </div>
          </li>
        ))}
      </ul>
      {!list.length && <p className="dbk-none">맞는 요소가 없어요</p>}
      {toast && <p className="dbk-toast" key={toast.k} role="status">{toast.t}</p>}
    </div>
  );
}
const Mark = ({ on }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z" fill={on ? 'currentColor' : 'none'} /></svg>;
const Sun = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></svg>;
const Remix = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11l-3-3M20 17H9l3 3" /></svg>;
