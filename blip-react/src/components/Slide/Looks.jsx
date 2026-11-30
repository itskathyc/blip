import { useState } from 'react';
import { PRODUCTS, LOOKS, WEATHER } from '../../data/looks';
import { track } from '../../data/act';
import './Looks.css';

// 수능날 아침 옷 고르기 — 무신사 앱 화면처럼: 위에 날짜 · 지역, 아래에 LookA~D가 한 줄씩 (옆으로 넘김)
//   상품: 사진 · 브랜드 · 이름 · 값만. 하트 = 그 상품만 마음에 들 때. 상품을 누르면 상세가 옆(Split View)에 열림
export default function Looks({ layer, play, tr = () => ({}) }) {
  const [date, setDate] = useState(layer.date || '11월 19일 (목)');
  const [place, setPlace] = useState(layer.place || '서울 강남구');
  const [liked, setLiked] = useState({});
  const open = p => {
    if (!play || document.body.classList.contains('peel')) return;
    track('상품 · ' + p.name, 'pick', { ctx: 'look' });
    dispatchEvent(new CustomEvent('blip:product', { detail: { id: p.id } }));
  };
  const B = play ? 'button' : 'span';
  return (
    <div className="lk" data-scroll="">
      <header className="lk-head">
        <h3>오늘 뭐 입지</h3>
        <div className="lk-in">
          <label><span>날짜</span>{play ? <input value={date} onChange={e => setDate(e.target.value)} spellCheck="false" /> : <b>{date}</b>}</label>
          <label><span>지역</span>{play ? <input value={place} onChange={e => setPlace(e.target.value)} spellCheck="false" /> : <b>{place}</b>}</label>
        </div>
        {/* 그날 조건: 기온 · 바람 · 내가 추위를 얼마나 타는지 */}
        <div className="lk-wx">
          <span>🌡️ {WEATHER.temp}</span><span>🍃 {WEATHER.wind}</span><span>🧣 {WEATHER.cold}</span>
        </div>
        <p className="lk-for">{date} · {place} 기준 코디</p>
      </header>
      {LOOKS.map(look => (
        <section key={look.name} className="lk-look" {...tr('look:' + look.name)}>
          <div className="lk-lh"><b>{look.name}</b><span>{look.parts}</span></div>
          <div className="lk-row">
            {look.items.map(id => {
              const p = PRODUCTS[id];
              return (
                <article key={id} className="lk-item" {...tr('lk:' + look.name + ':' + id, 'img')}>
                  <B className="lk-ph" onClick={() => open(p)}>
                    <img src={p.img} alt="" draggable={false} />
                    <i className="lk-mark">무신사</i>
                  </B>
                  <B className={'lk-heart' + (liked[id] ? ' on' : '')} onClick={play ? () => { if (!liked[id]) track('♥ · ' + p.name, 'pick', { ctx: 'look' }); setLiked(l => ({ ...l, [id]: !l[id] })); } : undefined} aria-label="마음에 들어요">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 5 6.3 5c2 0 3.3 1.1 4 2.2.7-1.1 2-2.2 4-2.2 3.3 0 5.1 3.3 3.5 6.4C17 15.6 12 20 12 20z" /></svg>
                  </B>
                  <B className="lk-txt" onClick={() => open(p)}>
                    <b>{p.brand}</b>
                    <span className="lk-name">{p.name}</span>
                    <span className="lk-price">{p.sale && <em>{p.sale}</em>}{p.price}</span>
                    {p.owned && <span className="lk-owned">내 옷장에 있음</span>}
                  </B>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// Split View에 열리는 상품 하나 (상세 페이지는 이미지를 더 받으면 그때 만듦 — 지금은 사진 · 브랜드 · 이름 · 값)
export function ProductOne({ layer }) {
  const p = PRODUCTS[layer.pid];
  if (!p) return null;
  return (
    <div className="lk lk-one" data-scroll="">
      <div className="lk-one-ph"><img src={p.img} alt="" draggable={false} /><i className="lk-mark">무신사</i></div>
      <div className="lk-one-txt">
        <b>{p.brand}</b>
        <h4>{p.name}</h4>
        <p className="lk-price lk-big">{p.sale && <em>{p.sale}</em>}{p.price}</p>
        {p.owned && <p className="lk-owned">내 옷장에 있음</p>}
        <p className="lk-soon">상세 페이지는 준비 중이에요</p>
      </div>
    </div>
  );
}
