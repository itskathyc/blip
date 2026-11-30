import { useEffect, useRef, useState } from 'react';
import { MAP_ITEMS, MAP_TABS } from '../../data/mapShop';
import './MapShop.css';

// 지도 진열대 (무신사 앱처럼): 위 밑줄 탭 · 3칸 상품 그리드 (사진 · 브랜드 · 이름 · 조건) · 하트 · 담기
//   사진 자리 = 그 컴포넌트가 실제로 그려진 미리보기. 담기 = 오른쪽 판에 진짜로 동작하는 컴포넌트로
//   카드 머리의 명령칸에 쓰면 이름으로 거름 (blip:headq) · ⌘로 끌면 같은 컴포넌트가 찢어져 옴
export default function MapShop({ play, tr }) {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [liked, setLiked] = useState({});
  const [toast, setToast] = useState(null);
  const root = useRef(null);
  const B = play ? 'button' : 'span';
  useEffect(() => {
    if (!play) return undefined;
    const on = e => {
      if (!root.current?.closest('.pane.dig')) return;
      const q = e.detail.q || '', ws = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const hits = MAP_ITEMS.filter(it => ws.every(w => (it.brand + ' ' + it.name + ' ' + it.note).toLowerCase().includes(w))).length;
      if (e.detail.enter && !hits) { setQ(''); return; } // 이 안에 없으면 블립에게
      e.preventDefault(); setQ(q);
    };
    addEventListener('blip:headq', on);
    return () => removeEventListener('blip:headq', on);
  }, [play]);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = MAP_ITEMS.filter(it => (tab === 'all' || it.cat === tab) && words.every(w => (it.brand + ' ' + it.name + ' ' + it.note).toLowerCase().includes(w)));
  const put = (it, e) => {
    dispatchEvent(new CustomEvent('blip:remixel', { detail: { item: it, dark: false, x: e.clientX, y: e.clientY } }));
    setToast({ t: it.name + ' Remix — 오른쪽에 놓았어요', k: Date.now() });
    setTimeout(() => setToast(x => (x && Date.now() - x.k > 1400 ? null : x)), 1600);
  };
  const tear = (e, it) => {
    if (!e.currentTarget.hasAttribute('data-tear')) return;
    e.stopPropagation();
    // 내 판에 놓이는 모양은 Design Buttons의 가져오기와 같음 (무대 없이 요소만, 진짜로 동작)
    e.dataTransfer.setData('text/blip-piece', JSON.stringify({ kind: 'comp', bare: true, scale: 1, text: it.name, viaCmd: true,
      html: `<div class="rx" data-how="${it.id}" style="position:relative"><div class="rx-box" style="width:240px;height:240px;position:relative"><iframe src="${import.meta.env.BASE_URL + it.src}#bare-light-live" title="${it.name}" allowtransparency="true" style="position:absolute;left:50%;top:50%;width:400px;height:400px;border:0;background:transparent;transform:translate(-50%,-50%) scale(.6)"></iframe><div class="rx-cover"></div></div></div>` }));
    e.dataTransfer.effectAllowed = 'copyMove';
  };
  return (
    <div className="ms" data-scroll="" ref={root}>
      <nav className="ms-tabs" {...tr('tabs')}>
        {MAP_TABS.map(([k, label]) => <B key={k} className={'ms-tab' + (tab === k ? ' on' : '')} onClick={play ? () => setTab(k) : undefined}>{label}</B>)}
      </nav>
      <p className="ms-count">{list.length}개 · Remix하면 오른쪽에 컴포넌트로 놓여요</p>
      <ul className="ms-grid">
        {list.map((it, i) => (
          <li key={it.id} className="ms-item" {...tr('m:' + it.id, 'comp', { 'data-name': it.name })} onDragStart={play ? e => tear(e, it) : undefined}>
            <div className="ms-ph">
              {play ? <iframe src={import.meta.env.BASE_URL + it.src} title={it.name} loading="lazy" tabIndex={-1} /> : <span className="ms-ph-t">{it.name}</span>}
              <i className="ms-rank">{i + 1}</i>
              {play && <button className={'ms-heart' + (liked[it.id] ? ' on' : '')} onClick={() => setLiked(l => ({ ...l, [it.id]: !l[it.id] }))} aria-label="좋아요"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg></button>}
              {play && <button className="ms-put" onClick={e => put(it, e)}>Remix</button>}
            </div>
            <div className="ms-txt">
              <b>{it.brand}</b>
              <span className="ms-name">{it.name}</span>
              <span className="ms-note">{it.note}</span>
            </div>
          </li>
        ))}
      </ul>
      {!list.length && <p className="ms-none">맞는 지도가 없어요</p>}
      {toast && <p className="ms-toast" key={toast.k} role="status">{toast.t}</p>}
    </div>
  );
}
