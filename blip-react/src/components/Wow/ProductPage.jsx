// 오른쪽 화면이 넘어가는 상품 페이지 (지민이가 사려던 그 후드) — 데모용 가상 쇼핑몰
import { useState } from 'react';
import { colorOf } from './lib';

const won = n => n.toLocaleString('ko-KR') + '원';

export default function ProductPage({ a, onBack }) {
  const c = a.contexts.find(x => x.product);
  const p = c.product;
  const [size, setSize] = useState('M');
  const [color, setColor] = useState(0);
  return (
    <aside className="wow-found wow-pp">
      <header className="wow-pp-bar">
        <button onClick={onBack} aria-label="대화로">‹ 대화</button>
        <span className="wow-pp-url">🔒 {p.host}{p.path}</span>
      </header>
      <div className="wow-pp-body">
        <div className="wow-pp-from" style={{ '--who': colorOf(c.author) }}>
          <b className="wow-who">{c.author}</b>이 사려던 거
          <q>{c.text}</q>
        </div>
        <div className="wow-pp-hero"><img src={a.thumb} alt="" /></div>
        <div className="wow-pp-info">
          <small>{p.shop}</small>
          <h2>{p.name}</h2>
          <div className="wow-pp-price">
            {p.was && <em>{Math.round((1 - p.price / p.was) * 100)}%</em>}
            <b>{won(p.price)}</b>
            {p.was && <s>{won(p.was)}</s>}
          </div>
          <p>{p.desc}</p>
          <div className="wow-pp-opt">
            <span>색상</span>
            {p.colors.map((col, i) => <button key={col} className={`sw${i === color ? ' on' : ''}`} style={{ background: col }} onClick={() => setColor(i)} aria-label={`색상 ${i + 1}`} />)}
          </div>
          <div className="wow-pp-opt">
            <span>사이즈</span>
            {p.sizes.map(s => <button key={s} className={s === size ? 'on' : ''} onClick={() => setSize(s)}>{s}</button>)}
          </div>
          <div className="wow-pp-buy">
            <button className="ghost">♡</button>
            <button className="main">구매하기</button>
          </div>
          <p className="wow-pp-note">데모용 가상 쇼핑몰 페이지예요</p>
        </div>
      </div>
    </aside>
  );
}
