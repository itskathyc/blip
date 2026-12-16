// '웹에서 찾기' 탭 = 레거시 웹 (12-14).
// 첫 화면 = 마인드맵: 가운데 지금 맥락(폴더), 둘레에 사이트들. 사이트를 누르면 그 사이트의 콘텐츠가 퍼지고,
// 콘텐츠를 누르면 그 안의 내용이 다시 퍼짐 → '열기'나 잎을 누르면 그 사이트 페이지 그대로(주소줄 · 사이트 헤더 · 본문).
// 클래스는 lw- 접두사.
import { useMemo, useState } from 'react';
import MindMap from './MindMap';
import StepView from './StepView';
import { ROUTES, XMAS, relatedOf } from './startData';
import './LegacyWeb.css';

const X = n => `center/cover no-repeat url(/demo/xmas/${n}.jpg)`;
const XI = n => `/demo/xmas/${n}.jpg`;
// 마켓 상품 페이지 (케이크 케이스)
const SHOP = [
  { a: '스노우 브라우니 케이크 1호', v: { k: 'shop', photo: XI('snowbrownie'), bg: X('snowbrownie'), brand: '오븐하우스', sub: '진한 초코 위에 눈처럼 덮은 슈가파우더', price: '32,000원', was: '38,000원', off: '15%', ship: '샛별배송 · 23시 전 주문 시 내일 아침 7시 전 도착', seller: '오븐하우스', pack: '냉장 (종이포장)', unit: '1개', size: '1호 (지름 15cm) · 4~6인', allergy: '밀 · 우유 · 계란 · 대두 함유', revs: [['서아맘', '아이들이 초코라 다 먹었어요'], ['12월 구매', '눈 장식이 사진에 예뻐요']] } },
  { a: '컵케이크 트리 세트 (18구)', v: { k: 'shop', photo: XI('cupcaketree'), bg: X('cupcaketree'), brand: '하루베이크', sub: '하나씩 떼어 먹는 트리 모양 컵케이크', price: '45,900원', was: '51,000원', off: '10%', ship: '샛별배송 · 12/18~12/24 날짜 지정', seller: '하루베이크', pack: '냉장 (종이포장)', unit: '1세트 (18개)', size: '컵케이크 18개 · 18인', allergy: '밀 · 우유 · 계란 함유 · 견과류 없음', revs: [['유치원 교사', '반 아이들 나눠주기 딱 좋아요'], ['파티준비', '견과류 없는 거 확인하고 샀어요']] } },
  { a: '마블 스노우 생크림 케이크 2호', v: { k: 'shop', photo: XI('marblesnow'), bg: X('marblesnow'), brand: '구름제과', sub: '마블 시트에 생크림 눈송이', price: '41,000원', was: '', off: '', ship: '택배배송 · 12/23 도착 보장', seller: '구름제과', pack: '냉동 (스티로폼)', unit: '1개', size: '2호 (지름 18cm) · 6~8인', allergy: '밀 · 우유 · 계란 함유', revs: [['겨울', '생크림이 안 달아요']] } },
  { a: '스프링클 홀리데이 케이크', v: { k: 'shop', photo: XI('sprinkle'), bg: X('sprinkle'), brand: '달콤공방', sub: '알록달록 스프링클 — 아이 생일 · 파티용', price: '29,500원', was: '33,000원', off: '10%', ship: '샛별배송 · 23시 전 주문 시 내일 아침 7시 전 도착', seller: '달콤공방', pack: '냉장 (종이포장)', unit: '1개', size: '1호 · 4~6인', allergy: '밀 · 우유 · 계란 · 땅콩 함유', revs: [['초등맘', '색이 예뻐서 애들이 좋아해요']] } },
];
const SITES = [ // 마인드맵 둘레 — 사이트 순서
  { s: 'ig', t: '인스타그램', icon: '📷' }, { s: 'yt', t: '유튜브', icon: '▶️' }, { s: 'nv', t: '네이버 지도', icon: '📍' },
  { s: 'shop', t: '마켓', icon: '🛒' }, { s: 'gg', t: 'Google', icon: '🔎' }, { s: 'web', t: '블로그 · 웹', icon: '🌐' },
];
const siteOf = st => (st.v?.k === 'nvdir' ? 'nv' : st.v?.k === 'shop' ? 'shop' : st.s);

// 맥락 → 이 맥락에서 닿는 레거시 웹 (사이트별 콘텐츠)
const webOf = ctx => {
  const cake = /케이크|cake/i.test(ctx.guess || ctx.t || '');
  const r = cake ? XMAS : ROUTES.find(x => x.t === ctx.t);
  const pool = r ? [...r.flow, ...(r.extras || []), ...(r.around?.before || []), ...(r.around?.after || []), ...(r.digs || []).map(d => d.step).filter(Boolean)]
    : relatedOf(ctx.guess || '');
  if (cake) pool.push(...SHOP.map(x => ({ s: 'shop', d: '마켓', ...x })));
  const seen = new Set();
  const all = pool.filter(x => x.v && !seen.has(x.a) && seen.add(x.a));
  return {
    title: cake ? '크리스마스 케이크' : (r?.guess || ctx.guess || '지금 맥락'),
    sites: SITES.map(S => ({ id: S.s, t: S.t, icon: S.icon, flow: all.filter(x => siteOf(x) === S.s).slice(0, 6) })).filter(S => S.flow.length),
  };
};
const urlOf = st => {
  const v = st.v || {};
  return { ig: `instagram.com/${v.who || ''}`, yt: `youtube.com/watch?v=${encodeURIComponent(v.title || '').slice(0, 18)}`, nv: `map.naver.com/p/search/${v.q || st.a}`, nvdir: 'map.naver.com/p/directions', gg: `google.com/search?q=${v.q || ''}`, web: v.host || 'blog', shop: `market.example/goods/${v.brand || ''}` }[v.k] || '';
};

function ShopPage(v) {
  const [n, setN] = useState(1);
  const won = Number((v.price || '0').replace(/[^0-9]/g, ''));
  return (
    <div className="lw-shop">
      <header className="lw-sh">
        <div className="lw-sh-top"><span>회원가입</span><span>로그인</span><span>고객센터</span></div>
        <div className="lw-sh-mid"><b className="lw-logo">마켓</b><span className="lw-sh-tabs"><b>마켓</b><i>뷰티</i></span><label className="lw-sh-q"><input placeholder="검색어를 입력해주세요" readOnly /><i>⌕</i></label><span className="lw-sh-ic">📍 ♡ 🛒</span></div>
        <nav className="lw-sh-nav"><b>☰ 카테고리</b><span>신상품</span><span>베스트</span><span>알뜰쇼핑</span><span>특가/혜택</span><em>샛별 · 하루 배송안내</em></nav>
      </header>
      <section className="lw-pd">
        <div className="lw-pd-img"><img src={v.photo} alt="" /></div>
        <div className="lw-pd-info">
          <div className="lw-pd-ship">샛별배송</div>
          <h1>[{v.brand}] {v.name}</h1>
          <p className="lw-pd-sub">{v.sub}</p>
          <div className="lw-pd-price">{v.off && <em>{v.off}</em>}<b>{v.price.replace('원', '')}</b><span>원</span></div>
          {v.was && <s className="lw-pd-was">{v.was}</s>}
          <dl className="lw-pd-tbl">
            <dt>배송</dt><dd>{v.ship}</dd>
            <dt>판매자</dt><dd>{v.seller}</dd>
            <dt>포장타입</dt><dd>{v.pack}</dd>
            <dt>판매단위</dt><dd>{v.unit}</dd>
            <dt>중량/용량</dt><dd>{v.size}</dd>
            <dt>알레르기정보</dt><dd>{v.allergy}</dd>
            <dt>상품선택</dt><dd><span className="lw-pd-opt">{v.name}<span className="lw-pd-qty"><button onClick={() => setN(x => Math.max(1, x - 1))}>−</button>{n}<button onClick={() => setN(x => x + 1)}>＋</button></span></span></dd>
          </dl>
          <div className="lw-pd-sum">총 상품금액 : <b>{(won * n).toLocaleString()}</b>원</div>
          <div className="lw-pd-btns"><button className="lw-ghost">♡</button><button className="lw-ghost">🔔</button><button className="lw-cart">장바구니 담기</button></div>
        </div>
      </section>
      {v.revs?.length > 0 && <section className="lw-rv"><h3>상품 후기</h3>{v.revs.map(([w, t]) => <div key={t}><b>{w}</b><p>{t}</p></div>)}</section>}
    </div>
  );
}

export default function LegacyWeb({ ctx, onPut }) {
  const W = useMemo(() => webOf(ctx), [ctx]);
  const [page, setPage] = useState(null); // 연 콘텐츠(step) — null이면 마인드맵
  const [put, setPut] = useState(new Set());
  const putIt = st => { onPut({ s: st.s === 'shop' ? 'web' : st.s, d: '웹에서 찾음', a: st.a, r: st.r || st.v?.sub || '', v: st.v, id: 'lw' + Date.now() }); setPut(p => new Set([...p, st.a])); };
  const stepsOf = S => S.flow.map((f, i) => ({ ...f, id: S.id + i }));
  const dock = (S, st) => st && (
    <div className="mm5-dock lw-dock" key={st.id}>
      <span className="lw-dth" style={{ background: st.v?.bg || '#eee' }}>{st.v?.img || ''}</span>
      <span className="mm5-dt"><b>{st.a}</b><small>{S.t} · {urlOf(st)}</small></span>
      <button className="lw-open" onClick={() => setPage(st)}>열기 ↗</button>
      <button className="lw-put" disabled={put.has(st.a)} onClick={() => putIt(st)}>{put.has(st.a) ? '✓ 넣었어요' : '⤵ 이 자리에 넣기'}</button>
    </div>
  );

  return (
    <div className="lw">
      <div className="lw-bar">
        <span className="lw-dots"><i /><i /><i /></span>
        <button className="lw-nav" disabled={!page} onClick={() => setPage(null)} aria-label="뒤로">‹</button>
        <div className="lw-url">{page ? <><i>🔒</i>{urlOf(page)}</> : <span className="lw-ph">{W.title} — 웹에서 퍼뜨려 보기</span>}</div>
        {page && <button className="lw-put" disabled={put.has(page.a)} onClick={() => putIt(page)}>{put.has(page.a) ? '✓ 넣었어요' : '⤵ 이 자리에 넣기'}</button>}
      </div>
      <div className="lw-view">
        {W.sites.length === 0 && <div className="lw-empty">아직 닿는 웹이 없어요</div>}
        {W.sites.length > 0 && <div className="lw-map" hidden={!!page}><MindMap routes={W.sites} center={{ t: W.title, ic: '⌕' }} stepsOf={stepsOf} sub={S => `${S.flow.length}개`} dock={dock} onLeaf={setPage} radii={[190, 200, 130]} /></div>}
        {page && (page.v.k === 'shop'
          ? <ShopPage {...page.v} name={page.a} />
          : <div className="lw-page"><StepView step={page} /></div>)}
      </div>
    </div>
  );
}
