// 버전 4 브라우저로 여는 YouTube 재구성 (시연) — 원본을 충실히: 홈 그리드 → 영상 클릭 → 시청 화면, 검색은 숏츠+롱폼 혼합.
// 내가 만든 컴포넌트(Chips)가 유튜브 고유 UI 사이에 끼워지는 게 이 화면의 핵심.
import { useState } from 'react';

export const VIDEOS = [
  { id: 'a1', t: '파리 바게트 맛집 브이로그 — 아침 7시 줄 서기', ch: '빵튜버 Km', chA: '#b4552d', len: '12:04', vw: '조회수 8.4만회 · 2주 전', c: '#d9c9b2',
    desc: '파리 3구의 아침. 바게트가 구워져 나오는 7시에 맞춰 줄을 섰습니다. 겉은 노래하고 속은 구름 같은 그 집.' },
  { id: 'a2', t: '소금빵, 집에서 결 살리기', ch: '홈베이킹 랩', chA: '#4a6d5c', len: '8:31', vw: '조회수 3.1만회 · 5일 전', c: '#cfd8ce',
    desc: '버터를 감는 각도가 결을 만듭니다. 오븐 온도 220도, 스팀 한 번.' },
  { id: 'a3', t: '도쿄 멜론빵 투어 — 편의점부터 노포까지', ch: '여행빵식', chA: '#8a6a3c', len: '15:22', vw: '조회수 12만회 · 1개월 전', c: '#d8cfc2',
    desc: '멜론 맛이 안 나는 멜론빵을 다섯 군데에서 먹어 봤습니다.' },
  { id: 'a4', t: '크루아상 반죽 3일 기록', ch: '베이커리 노트', chA: '#6b5a8e', len: '9:47', vw: '조회수 5.6만회 · 3주 전', c: '#d2cbd8',
    desc: '접고, 쉬고, 접고. 3일의 기록.' },
  { id: 'a5', t: '리스본 나타 원조집에서 6개 먹은 날', ch: '빵지순례단', chA: '#a5804f', len: '11:08', vw: '조회수 2.7만회 · 1주 전', c: '#d8d0c0',
    desc: '따뜻할 때, 시나몬은 한 번만.' },
  { id: 'a6', t: '우리 동네 붕어빵 지도 만들기', ch: '겨울간식연구소', chA: '#45678a', len: '7:19', vw: '조회수 9.2만회 · 4일 전', c: '#c9d3d8',
    desc: '출몰 요일과 시간까지 적는 겨울 한정 지도.' },
];
const SHORTS = [
  { id: 's1', t: '크루아상 결 뜯기 ASMR', c: '#cbb9a2', vw: '120만회' },
  { id: 's2', t: '소금빵 버터 고이는 순간', c: '#b9c4b6', vw: '84만회' },
  { id: 's3', t: '붕어빵 반죽 붓기', c: '#a9b8c2', vw: '45만회' },
  { id: 's4', t: '바게트 두드리는 소리', c: '#c2b4a4', vw: '230만회' },
];
const CHIPS = ['전체', '베이킹', '빵', '여행', '브이로그', '음악', '최근에 업로드된 동영상'];
const Logo = ({ onClick }) => (
  <button className="yt-logo" onClick={onClick} aria-label="YouTube 홈">
    <svg viewBox="0 0 28 20" width="27"><rect width="28" height="20" rx="5.5" fill="#ff0033" /><path d="M11.5 6.2v7.6L18.5 10z" fill="#fff" /></svg>
    <b>YouTube</b>
  </button>
);
const Thumb = ({ v, big }) => (
  <span className={'yt-thumb' + (big ? ' big' : '')} style={{ background: v.c }}><i>▶</i>{v.len && <em>{v.len}</em>}</span>
);

export default function Yt(props) {
  const { view, setView, hasComps, mySearch } = props;
  const Chips = props.Chips; // 내 컴포넌트 칩 (Glass가 들고 있음)
  const Slot = props.Slot; // 우클릭 '컴포넌트 교체' 대상 자리
  const [q, setQ] = useState(view.k === 'search' ? view.q : '');
  const go = v => setView({ k: 'watch', id: v.id });
  const search = () => { if (q.trim()) setView({ k: 'search', q: q.trim() }); };
  const head = (
    <div className="yt-head">
      <span className="yt-burger">☰</span>
      <Logo onClick={() => setView({ k: 'home' })} />
      {/* <search> 슬롯: 내 검색창 컴포넌트가 있으면 늘 <search-by-me>로 — 자리 · 기능은 그대로, 껍데기만 내 것 (머슬메모리) */}
      <div className={'yt-search' + (mySearch ? ' mine' : '')}>
        {mySearch && <span className="g4-sbm"><i>🔍</i>{mySearch.name}</span>}
        <input value={q} placeholder="검색" spellCheck="false" aria-label="YouTube 검색" onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(); }} />
        <button onClick={search} aria-label="검색">
          <svg viewBox="0 0 24 24" width="19"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
      <span className="yt-ava">다</span>
    </div>
  );

  if (view.k === 'watch') {
    const v = VIDEOS.find(x => x.id === view.id) || VIDEOS[0];
    const rel = VIDEOS.filter(x => x.id !== v.id);
    return (
      <div className="yt">
        {head}
        <div className="yt-watch">
          <div className="yt-main">
            <span className="yt-player" style={{ background: `linear-gradient(160deg, ${v.c}, #1c1c1c 85%)` }}><i>▶</i></span>
            <h1>{v.t}</h1>
            <div className="yt-chrow">
              <span className="yt-chava" style={{ background: v.chA }}>{v.ch[0]}</span>
              <span className="yt-chmeta"><b>{v.ch}</b><small>구독자 1.2만명</small></span>
              <Slot id="yt-sub" label="구독 버튼"><button className="yt-sub">구독</button></Slot>
              <span className="sp" />
              <Slot id="yt-like" label="좋아요 버튼"><span className="yt-pill split"><button>👍 1.2천</button><button>👎</button></span></Slot>
              <Slot id="yt-share" label="공유 버튼"><button className="yt-pill">공유</button></Slot>
              <Slot id="yt-save" label="저장 버튼"><button className="yt-pill">저장</button></Slot>
              <Chips item={v.t} />
            </div>
            <div className="yt-desc"><b>{v.vw}</b><p>{v.desc}</p></div>
            <div className="yt-com"><b>댓글 132개</b><span className="yt-sub2"><i style={{ background: '#7a5f40' }}>빵</i>여기 7시 전에 가야 해요… 8시엔 이미 끝.</span></div>
          </div>
          <div className="yt-side">
            {rel.map(r => (
              <div key={r.id} className="yt-rel" onClick={() => go(r)}>
                <Thumb v={r} />
                <span className="yt-rmeta"><b>{r.t}</b><small>{r.ch}</small><small>{r.vw}</small><Chips item={r.t} /></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (view.k === 'search') {
    const longs = VIDEOS.filter(v => (v.t + v.ch).includes(view.q)) ;
    const L = longs.length ? longs : VIDEOS;
    return (
      <div className="yt">
        {head}
        <div className="yt-results">
          <div className="yt-filter">⚙ 필터</div>
          {L.slice(0, 2).map(v => (
            <div key={v.id} className="yt-long" onClick={() => go(v)}>
              <Thumb v={v} big />
              <span className="yt-lmeta"><b>{v.t}</b><small>{v.vw}</small><span className="yt-lch"><i style={{ background: v.chA }}>{v.ch[0]}</i>{v.ch}</span><p>{v.desc}</p><Chips item={v.t} /></span>
            </div>
          ))}
          <div className="yt-shorts">
            <span className="yt-sh-h"><svg viewBox="0 0 24 24" width="22"><path d="M17.8 7.6 9.5 3.3a4 4 0 0 0-3.7 7l1.1.6a4 4 0 0 0 .9 7.5l8.3 4.3a4 4 0 0 0 3.7-7l-1.1-.6a4 4 0 0 0-.9-7.5z" fill="#ff0033" transform="scale(.82) translate(2.6 .4)" /><path d="m10 8.5 5 3-5 3z" fill="#fff" /></svg><b>Shorts</b></span>
            <div className="yt-sh-row">
              {SHORTS.map(s => (
                <div key={s.id} className="yt-short" onClick={() => setView({ k: 'watch', id: VIDEOS[0].id })}>
                  <span className="yt-sh-card" style={{ background: s.c }}><i>▶</i></span>
                  <b>{s.t}</b><small>조회수 {s.vw}</small>
                  <Chips item={s.t} />
                </div>
              ))}
            </div>
          </div>
          {L.slice(2, 4).map(v => (
            <div key={v.id} className="yt-long" onClick={() => go(v)}>
              <Thumb v={v} big />
              <span className="yt-lmeta"><b>{v.t}</b><small>{v.vw}</small><span className="yt-lch"><i style={{ background: v.chA }}>{v.ch[0]}</i>{v.ch}</span><p>{v.desc}</p><Chips item={v.t} /></span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="yt">
      {head}
      <div className="yt-chips">{CHIPS.map((c, i) => <button key={c} className={i ? '' : 'on'}>{c}</button>)}</div>
      <div className="yt-grid">
        {VIDEOS.map(v => (
          <div key={v.id} className="yt-card" onClick={() => go(v)}>
            <Thumb v={v} />
            <div className="yt-cmeta">
              <span className="yt-chava sm" style={{ background: v.chA }}>{v.ch[0]}</span>
              <span className="yt-cmain"><b>{v.t}</b><small>{v.ch}</small><small>{v.vw}</small><Chips item={v.t} /></span>
            </div>
          </div>
        ))}
      </div>
      {!hasComps && <p className="g4-empty">홈(브라우저 첫 화면)에서 빈칸을 그려 컴포넌트를 만들면, 영상마다 끼워져요.</p>}
    </div>
  );
}
