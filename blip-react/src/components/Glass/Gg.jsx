// 버전 4 브라우저로 여는 Google 재구성 (시연) — 다크 테마.
// 1화면: 중앙 검색 랜딩 → '판교 샌드위치 배달' 검색 → 2·3화면: 실제 검색 결과를 충실히 재구성 (2026-12-09 캡처 기반).
// 내 컴포넌트 칩이 결과 항목에, 내 알고리즘(증시 등)이 첫 결과 자리에 끼워진다.
import { useState } from 'react';

const G = ({ size = 24 }) => (
  <svg viewBox="0 0 24 24" width={size} aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.1 3.57-5.18 3.57-8.81z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.93-2.92l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.94H1.28v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.3 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78z" />
    <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.8l3.44-3.44A11.97 11.97 0 0 0 1.28 6.6l4.02 3.1C6.24 6.88 8.88 4.77 12 4.77z" />
  </svg>
);
const Word = ({ size = 26 }) => (
  <b className="gg-word" style={{ fontSize: size }}><i style={{ color: '#4285F4' }}>G</i><i style={{ color: '#EA4335' }}>o</i><i style={{ color: '#FBBC05' }}>o</i><i style={{ color: '#4285F4' }}>g</i><i style={{ color: '#34A853' }}>l</i><i style={{ color: '#EA4335' }}>e</i></b>
);
const Star = ({ n }) => <span className="gg-stars">{'★★★★★'.slice(0, Math.round(n))}<i>{'★★★★★'.slice(Math.round(n))}</i></span>;

/* '판교 샌드위치 배달' 실제 결과 재구성 (출처: Google 검색 캡처) */
const PLACES = [
  { n: 'Marie Martha', r: 4.4, c: 8, kind: '샌드위치', etc: ['Dine-in', 'Takeaway'], ph: '#5c4a3a' },
  { n: '잼앤브레드', r: 4.6, c: 141, won: '₩10,000–20,000', kind: '카페', addr: '14 Pangyogongwon-ro 1-gil', closed: 'Closed · Opens 8AM Thu', etc: ['Dine-in', 'Takeaway', 'No delivery'], ph: '#3a4a52' },
  { n: 'Chloe Sandwich', r: 4.5, c: 11, won: '₩10,000–20,000', kind: '브런치', addr: '4 Pangyogongwon-ro 3-gil', deliv: 'Available: Delivery', ph: '#4a523a' },
];
const ORGANIC = [
  { ic: '📸', src: 'Instagram · gransand.kr', sub: '130+ followers', t: '그랑샌드 | 판교 샌드위치 단체주문 정기배송 (@gransand.kr)', d: '판교에서 가장 이른 아침을 여는 곳, 그랑샌드 판교 직장인 든든한 테이크아웃 기업 · 회의 · 행사 단체주문 샌드위치·샐러드·감태밥·커피·주스.', ph: '#2e4034' },
  { ic: 'b', src: '블로그', sub: 'https://m.blog.naver.com › vldzmf71722', t: '분당 판교 샌드위치 단체 주문 64인분 회의 간식으로 배달', d: 'Dec 18, 2023 — 엄마가 직접 만드는 분당 샌드위치 단체주문 전문 “마을곳간” 입니다. 관공서, 학교, 병원, 은행, 교회, 기업, 사무실 등 행사&세미나 식사 및 …' },
  { ic: '🥪', src: 'gransand.kr', sub: 'https://gransand.kr', t: '판교 기업 샌드위치 도시락: 그랑샌드 단체주문', d: '배달비가 있나요? 매장에서 5km 이내 판교 지역은 무료 배달입니다. 서울 및 경기 남부권은 배송비가 별도로 발생하며, 거리와 수량에 따라 상담 후 안내드립니다.', ph: '#43502e' },
  { ic: 'd', src: '다이닝코드', sub: 'https://www.diningcode.com › rank › 판교동-샌드위치', t: '판교동 샌드위치 맛집 Top14', d: '판교동 샌드위치맛집 순위 (14곳) · 1. 잼앤브레드 판교 · 2. 메종드파파 판교 · 3. 수하담 판교 · 4. 클로이샌드위치 판교 · 5. 인더트렁크 판교 · 6. 셀러리아 판교점 · 7. 프렌 …', ph: '#50402e' },
];
const BLOG1 = { src: '블로그', sub: 'https://m.blog.naver.com › luv___jjdh', t: '분당샌드위치맛집 ‘날쌘카페 판교점’에서 배달로 한끼 …', d: '살이 덜찌는 샐러드와 샌드위치를 찾다가 알게된 날쌘카페 판교점! 배민주문도 가능하고 매장에서도 먹을 수 있어서 편리하더라구요. 저는 배민으로 배달주문을 했습니다.', ph: '#44523e' };
const SIDE = [
  { src: '블로그', t: '분당샌드위치맛집 ‘날쌘카페 판교점’에서 배달로 한끼 든든하게!', d: '건강한식단을 위해서 요것저것 많이 알아보는데. 영양소가 가득가득 들어있으면서도 맛있고, 살이 덜찌는…', ph: '#44523e' },
  { src: 'Naver Blog', t: '[분당/판교 배달맛집] 압구정샌드위치 괜찮네 (feat : 메이플잠봉 …', d: 'Aug 26, 2026 — 보통은 직접 샌드위치를 만들어 먹긴 하지만, 남이 만들어주는 게 더 맛있다는 걸 알고…', ph: '#524a3e' },
];
const PINS = [[64, 18, '5.0 종로북앤베이커리 · 윤연당 판교점'], [46, 46, '4.4 Marie Martha'], [43, 55, '4.1'], [36, 86, '4.6 잼앤브레드'], [22, 80, 'Chloe Sandwich']];

export default function Gg(props) {
  const { view, setView, hasComps, mySearch, stockSlot } = props;
  const Chips = props.Chips;
  const Slot = props.Slot; // 우클릭 '컴포넌트 교체' 대상 자리
  const [q, setQ] = useState(view.k === 'results' ? view.q : '');
  const search = () => { if (q.trim()) setView({ k: 'results', q: q.trim() }); };
  const boxIn = (
    <>
      {mySearch && <span className="g4-sbm"><i>🔍</i>{mySearch.name}</span>}
      <input value={q} placeholder={view.k === 'home' ? '' : '검색'} spellCheck="false" aria-label="Google 검색" autoFocus={view.k === 'home'}
        onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(); }} />
      <span className="gg-tools"><i>🎙️</i><i>📷</i></span>
    </>
  );

  if (view.k === 'home') return (
    <div className="gg">
      <div className="gg-top"><span className="sp" /><span className="gg-lk">Gmail</span><span className="gg-lk">Images</span><span className="gg-dots">⣿</span><span className="gg-ava">다</span></div>
      <div className="gg-center">
        <Word size={64} />
        <div className={'gg-box' + (mySearch ? ' mine' : '')}>{boxIn}</div>
        <div className="gg-sug"><button>✦ Create images</button><button>📎 Ask about files</button><button>💡 Brainstorm</button><button onClick={search}>I’m Feeling Lucky</button></div>
        <span className="gg-offer">Google offered in: <i>한국어</i></span>
      </div>
      <div className="gg-foot"><span>South Korea</span><span className="row"><span>About</span><span>Advertising</span><span>Business</span><span>How Search works</span><span className="sp" /><span>Privacy</span><span>Terms</span></span></div>
    </div>
  );

  return (
    <div className="gg">
      <div className="gg-head">
        <button className="gg-logo" onClick={() => { setView({ k: 'home' }); }} aria-label="Google 홈"><Word size={24} /></button>
        <div className={'gg-box sm' + (mySearch ? ' mine' : '')}>{boxIn}</div>
        <span className="sp" /><span className="gg-dots">⣿</span><span className="gg-ava">다</span>
      </div>
      <div className="gg-tabs">{['AI Mode', 'All', 'Images', 'Short videos', 'Videos', 'Shopping', 'News', 'More', 'Tools'].map(t => <button key={t} className={t === 'All' ? 'on' : ''}>{t}</button>)}</div>
      <div className="gg-body">
        <Slot id="gg-filter" label="필터 칩" blk><div className="gg-chips"><button>지금 영업 중</button><button>최고 평점</button><button>가격 ▾</button></div></Slot>
        <div className="gg-loc">📍 성남시 수정구 시흥동 · <i>Choose area</i></div>
        {stockSlot && stockSlot(view.q)}
        <div className="gg-cols">
          <div className="gg-main">
            <div className="gg-ai">
              <span className="gg-ai-h">✦ AI Overview</span>
              <p>판교에서 배달로 주문하기 좋은 샌드위치 집은 <mark>그랑샌드, Subway(운중로·대왕판교로점), 105PASTA, 날쌘카페 판교점, 압구정샌드위치 판교아브뉴프랑점</mark> 등이 있습니다. 자세한 내용은 <mark>그랑샌드 단체주문 안내</mark>에서 확인하실 수 있습니다. <span className="gg-nb">ⓝ Naver Blog +22</span></p>
            </div>
            <div className="gg-sect">주요 매장 정보</div>
            <div className="gg-place-card">
              <span className="gg-ph big" style={{ background: '#2e3a2e' }} />
              <div className="gg-pc-meta">
                <b className="gg-a">그랑샌드</b>
                <span className="gg-sub">5.0 <Star n={5} /> (1)</span>
                <span className="gg-sub">Restaurant</span>
                <span className="gg-sub"><i className="open">Open</i> · 백현동 Pangyoyeok-ro, 136 힐스테이트판교역 그린존 B1111호</span>
                <Slot id="gg-acts" label="매장 버튼 줄"><span className="gg-acts"><i>📞 Call</i><i>🧭 Directions</i><i>🌐 Website</i></span></Slot>
                <Chips item="그랑샌드" />
              </div>
            </div>
            <button className="gg-more">Show more ▾</button>
            <div className="gg-res">
              <span className="gg-src"><i className="fav">b</i><span><b>{BLOG1.src}</b><small>{BLOG1.sub}</small></span></span>
              <a className="gg-t">{BLOG1.t}</a>
              <p className="gg-d">{BLOG1.d} <i className="rm">Read more</i></p>
              <span className="gg-ph" style={{ background: BLOG1.ph }} />
              <Chips item={BLOG1.t} />
            </div>
            <div className="gg-sect">장소</div>
            <Slot id="gg-map" label="지도" blk><div className="gg-map">{PINS.map(([y, x, t]) => <span key={t} className="gg-pin" style={{ top: y + '%', left: x + '%' }}>{t}</span>)}<small>Map data ©2026 TMap Mobility</small></div></Slot>
            {PLACES.map(pl => (
              <div key={pl.n} className="gg-pl">
                <div className="gg-pl-meta">
                  <b className="gg-a">{pl.n}</b>
                  <span className="gg-sub">{pl.r} <Star n={pl.r} /> ({pl.c}){pl.won && <> · {pl.won}</>} · {pl.kind}</span>
                  {pl.addr && <span className="gg-sub">{pl.addr}</span>}
                  {pl.closed && <span className="gg-sub"><i className="closed">Closed</i> · {pl.closed.split('· ')[1]}</span>}
                  <span className="gg-sub">{pl.etc?.join(' · ')}{pl.deliv && <> <b className="deliv">{pl.deliv}</b></>}</span>
                  <Chips item={pl.n} />
                </div>
                <span className="gg-ph" style={{ background: pl.ph }} />
              </div>
            ))}
            <button className="gg-more">More places ›</button>
            {ORGANIC.map(r => (
              <div key={r.t} className="gg-res">
                <span className="gg-src"><i className="fav">{r.ic}</i><span><b>{r.src}</b><small>{r.sub}</small></span></span>
                <a className="gg-t">{r.t}</a>
                <p className="gg-d">{r.d} <i className="rm">Read more</i></p>
                {r.ph && <span className="gg-ph" style={{ background: r.ph }} />}
                <Chips item={r.t} />
              </div>
            ))}
            {!hasComps && <p className="g4-empty dark">홈(브라우저 첫 화면)에서 빈칸을 그려 컴포넌트를 만들면, 결과마다 끼워져요.</p>}
          </div>
          <div className="gg-side">
            {SIDE.map(s => (
              <div key={s.t} className="gg-card">
                <span className="gg-src"><i className="fav">{s.src === '블로그' ? 'b' : 'ⓝ'}</i><b>{s.src}</b></span>
                <a className="gg-t sm">{s.t}</a>
                <p className="gg-d sm">{s.d}</p>
                <span className="gg-ph sm" style={{ background: s.ph }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
