import { useEffect, useRef, useState } from 'react';
import './ExpFolder.css';
import ExpView from './ExpViews';

const src = f => import.meta.env.BASE_URL + 'demo/' + f;

// 인스타 스토리처럼: 화면 하나에 위 bar가 장 수만큼. 4초마다 다음, 왼쪽 · 오른쪽 반을 누르면 이전 · 다음
function Story({ list, play, tr }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!play) return undefined;
    const t = setTimeout(() => setI(x => (x + 1) % list.length), 4000);
    return () => clearTimeout(t);
  }, [i, play, list.length]);
  return (
    <div className="xf-story" {...tr('story', 'img')}>
      <img key={i} src={src(list[i])} alt="" draggable={false} />
      <div className="xf-bars" aria-hidden="true">
        {list.map((_, k) => <span key={k}><i className={k < i ? 'done' : k === i ? 'on' : ''} key={k === i ? 'on' + i : k} /></span>)}
      </div>
      {play && <>
        <button className="xf-tap l" onClick={() => setI(x => (x - 1 + list.length) % list.length)} aria-label="이전 스토리" />
        <button className="xf-tap r" onClick={() => setI(x => (x + 1) % list.length)} aria-label="다음 스토리" />
      </>}
    </div>
  );
}

// 내 경험 폴더 (왼쪽): 맨 위 요약 줄 = 무엇이 몇 개 있는지 한눈에 → 아래 네 묶음 (사진 · 체크인 · 스토리 · 못 간 곳)
// 요약의 칩을 누르면 그 묶음으로 내려감 · 묶음마다 몇 개만 보이고 '더 보기'로 전부 · 모든 칸은 Peel로 뜯어 올 수 있음(tr)
export default function ExpFolder({ layer, play, tr }) {
  const d = layer.data;
  const page = useRef(null);
  const [more, setMore] = useState({});
  const B = play ? 'button' : 'span';
  const go = k => { const el = page.current?.querySelector(`[data-sec="${k}"]`); if (el) page.current.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); };
  const toggle = k => setMore(m => ({ ...m, [k]: !m[k] }));
  if (!d) {
    return (
      <div className="xf empty">
        <span className="xf-ic" aria-hidden="true">📁</span>
        <h3>{layer.name}</h3>
        <p>아직 담긴 게 없어요. 채워 주세요!</p>
      </div>
    );
  }
  if (d.type) return <ExpView d={d} name={layer.name} tr={tr} play={play} />; // 아이콘마다 다른 화면 (지도 · 영상 · 순위 …)
  const SECS = [
    ['photo', '사진', d.photoTotal], ['check', '체크인 장소', d.checkins.length], ['story', '인스타 스토리', d.stories.length], ['miss', '가려다 못 간 곳', d.missed.length]
  ];
  const head = (k, label, n) => (
    <div className="xf-sh"><b>{label}</b><span>{n}</span>{play && <button className="xf-more" onClick={() => toggle(k)}>{more[k] ? '접기' : '더 보기'}</button>}</div>
  );
  return (
    <div className="xf" data-scroll="" ref={page}>
      <header className="xf-head" {...tr('head')}>
        <span className="xf-ic" aria-hidden="true">{d.emoji}</span>
        <div><h3>{layer.name}</h3><p>{d.when} · {d.where}</p></div>
      </header>
      {/* 한눈에: 이 폴더 안에 무엇이 있는지 */}
      <nav className="xf-sum" {...tr('sum')}>
        {SECS.map(([k, label, n]) => <B key={k} className={'xf-chip c-' + k} onClick={play ? () => go(k) : undefined}><b>{n}</b>{label}</B>)}
      </nav>

      <section className="xf-sec" data-sec="photo">
        {head('photo', '사진', d.photoTotal)}
        <div className="xf-photos">
          {d.photos.slice(0, more.photo ? 99 : 6).map(([cap, f], i) => (
            <figure key={cap} className="xf-ph img" {...tr('ph' + i, 'img')}><img src={src(f)} alt="" draggable={false} style={f.endsWith('.png') ? { objectFit: 'contain', padding: 6 } : undefined} /><figcaption>{cap}</figcaption></figure>
          ))}
          {!more.photo && d.photoTotal > 6 && <span className="xf-ph rest">+{d.photoTotal - 6}</span>}
        </div>
      </section>

      <section className="xf-sec" data-sec="check">
        {head('check', '체크인 장소', d.checkins.length)}
        <div className="xf-map" aria-hidden="true">
          <svg viewBox="0 0 100 120"><path d="M38 6l22 4 6 14-4 18 8 20-6 22 4 18-18 12-16-4 2-20-8-14 6-22-6-20z" fill="#e7efe1" stroke="#b9c9ad" strokeWidth="1.2" /></svg>
          <i style={{ left: '44%', top: '26%' }} title="포르투" /><i style={{ left: '40%', top: '62%' }} title="리스본" /><i style={{ left: '36%', top: '58%' }} title="신트라" />
          <em style={{ left: '52%', top: '22%' }}>포르투</em><em style={{ left: '48%', top: '62%' }}>리스본</em>
        </div>
        <ul className="xf-list">
          {d.checkins.slice(0, more.check ? 99 : 4).map(([n, w, t], i) => <li key={n} {...tr('ck' + i)}><i aria-hidden="true">📍</i><b>{n}</b><span>{w}</span><time>{t}</time></li>)}
        </ul>
      </section>

      <section className="xf-sec" data-sec="story">
        <div className="xf-sh"><b>인스타 스토리</b><span>{d.stories.length}</span></div>
        <Story list={d.stories} play={play} tr={tr} />
      </section>

      <section className="xf-sec" data-sec="miss">
        {head('miss', '가려다 못 간 곳', d.missed.length)}
        <ul className="xf-miss">
          {d.missed.slice(0, more.miss ? 99 : 3).map(([n, why], i) => <li key={n} {...tr('ms' + i)}><b>{n}</b><span>{why}</span></li>)}
        </ul>
      </section>
    </div>
  );
}
