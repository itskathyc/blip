import { useState } from 'react';
import { project } from '../Map/NearMap';
import { track } from '../../data/act';
import './ExpViews.css';

// 빵지도 아이콘마다 다른 화면 (data/experiences.js의 type). 모두 .xf 안 — 우클릭하면 맨 위 '맥락 추가하기', Cmd로 뜯기(tr)
const src = f => import.meta.env.BASE_URL + 'demo/' + f;
const Head = ({ d, name, tr }) => (
  <header className="xf-head" {...tr('head')}>
    <span className="xf-ic" aria-hidden="true">{d.emoji}</span>
    <div><h3>{name}</h3><p>{d.when} · {d.where}</p></div>
  </header>
);

// 어디 영상인지: 아주 작은 로고 (제목 옆)
const LOGO = {
  youtube: <svg viewBox="0 0 20 14" width="14" height="10" aria-label="YouTube"><rect width="20" height="14" rx="4" fill="#ff0033" /><path d="M8 4l5 3-5 3z" fill="#fff" /></svg>,
  netflix: <svg viewBox="0 0 14 14" width="10" height="10" aria-label="Netflix"><rect width="14" height="14" rx="2" fill="#000" /><path d="M4 2h2l2 6V2h2v10H8L6 6v6H4z" fill="#e50914" /></svg>,
  reels: <svg viewBox="0 0 14 14" width="10" height="10" aria-label="Reels"><defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#feda75" /><stop offset=".5" stopColor="#d62976" /><stop offset="1" stopColor="#4f5bd5" /></linearGradient></defs><rect width="14" height="14" rx="4" fill="url(#ig)" /><path d="M5.5 4.5l4 2.5-4 2.5z" fill="#fff" /></svg>
};
const LOGO_NAME = { youtube: 'YouTube', netflix: 'Netflix', reels: 'Reels' };

// 순위 (서울인생빵집 · 내가 5점준곳들)
function Rank({ d, name, tr }) {
  return (
    <div className="xf xv-rank" data-scroll="">
      <Head d={d} name={name} tr={tr} />
      <ol>
        {d.items.map((it, i) => (
          <li key={it.name + i} {...tr('rk' + i)}>
            <span className="xv-no">{i + 1}</span>
            <span className="xv-th"><img src={src(it.img)} alt="" draggable={false} /></span>
            <span className="xv-tx"><b>{it.name}<small>{it.where}</small></b>{d.stars && <i className="xv-stars">★★★★★</i>}<em>{it.line}</em></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// 네이버 지도처럼: 오사카를 확대한 지도에 초록 핀 · 아래 시트에 가게 · 핀을 누르면 사족
function MapView({ d, name, tr, play }) {
  const [sel, setSel] = useState(0);
  const W = 390, H = 300;
  const { tiles, at } = project(d.pins, W, H, 80, 80, 15);
  const cur = d.pins[sel];
  const Pin = play ? 'button' : 'span'; // 썸네일 안에선 버튼이 아님
  return (
    <div className="xf xv-map" data-scroll="">
      <div className="xv-search"><i aria-hidden="true">🔍</i><span>{name}</span><em>{d.pins.length}</em></div>
      <div className="xv-mapbox" {...tr('map', 'img')}>
        {tiles.map(t => <img key={t.key} className="xv-tile" alt="" draggable={false} src={t.src} style={{ left: t.left, top: t.top }} />)}
        {d.pins.map((p, i) => (
          <Pin key={p.name} className={'xv-pin' + (i === sel ? ' on' : '')} style={at(p)} onClick={play ? () => { track('핀 · ' + p.name, 'pick', { ctx: 'exp' }); setSel(i); } : undefined} aria-label={p.name}>
            <i><b>{i + 1}</b></i>{i === sel && <span>{p.name}</span>}
          </Pin>
        ))}
        <a className="xv-osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </div>
      <div className="xv-sheet">
        <span className="xv-grab" aria-hidden="true" />
        <article className="xv-cur" key={sel} {...tr('cur:' + cur.name)}>
          <b>{cur.name}</b><small>{cur.area} · {cur.bread}</small>
          <p>“{cur.note}”</p>
        </article>
        <ul>
          {d.pins.map((p, i) => (
            <li key={p.name} className={i === sel ? 'on' : undefined} onClick={play ? () => { track('핀 · ' + p.name, 'pick', { ctx: 'exp' }); setSel(i); } : undefined} {...tr('pin' + i)}>
              <i>{i + 1}</i><b>{p.name}</b><span>{p.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// 영상 목록 (제빵사 영상들 · 먹방유튜버 최애): 썸네일 · 제목 옆 작은 로고 · 채널 · 길이
function Videos({ d, name, tr }) {
  return (
    <div className="xf xv-vids" data-scroll="">
      <Head d={d} name={name} tr={tr} />
      {d.videos.map((v, i) => (
        <article key={v.t} className={'xv-vid s-' + v.src} {...tr('v' + i)}>
          <span className="xv-thumb" style={{ background: v.color }}><i aria-hidden="true">{v.emo}</i><em>{v.dur}</em></span>
          <span className="xv-vt">
            <b>{v.t}<span className="xv-logo" title={LOGO_NAME[v.src]}>{LOGO[v.src]}</span></b>
            <small>{v.by}</small>
          </span>
        </article>
      ))}
    </div>
  );
}

// 기사 그대로 (카리나 프랑스 빵집)
function Article({ d, name, tr }) {
  return (
    <div className="xf xv-art" data-scroll="">
      <Head d={d} name={name} tr={tr} />
      <div className="xv-imgs">{d.imgs.map((f, i) => <img key={f} src={src(f)} alt="" draggable={false} {...tr('img' + i, 'img')} />)}</div>
      {d.items.map((it, i) => (
        <article key={it.name} className="xv-ai" {...tr('ai' + i)}><b>{it.name}<small>{it.who}</small></b><p>{it.line}</p></article>
      ))}
    </div>
  );
}

// 사 온 것 진열 (미국 간식쇼핑해온것들)
function Haul({ d, name, tr }) {
  return (
    <div className="xf xv-haul" data-scroll="">
      <Head d={d} name={name} tr={tr} />
      <div className="xv-grid">
        {d.items.map((it, i) => (
          <figure key={it.name} {...tr('h' + i)}>
            <span style={{ background: it.color }}><i aria-hidden="true">{it.emo}</i></span>
            <figcaption><b>{it.name}</b><small>{it.store}</small><em>{it.price}</em></figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export default function ExpView(props) {
  const t = props.d.type;
  return t === 'rank' ? <Rank {...props} /> : t === 'map' ? <MapView {...props} /> : t === 'videos' ? <Videos {...props} /> : t === 'article' ? <Article {...props} /> : t === 'haul' ? <Haul {...props} /> : null;
}
