// 피드 세 번째 글 '18명 신혼집 가구쇼핑' — 캐러셀 4장
// 1 표지(쇼파 5개 짜깁기) · 2 알로소 모바일 화면 · 3 글로비안(샹들리에 · 50~100만 원 골라 둠) · 4 내가 좋아요한 것 + 공유 · 구매 · 선물
// 좋아요 · 구매하기 · 메뉴 · 필터 · 정렬 · 검색은 (장바구니는 뺌) 블립 안에서 다 작동 (실제 결제는 없음)
import { useState } from 'react';
import { Carousel } from './BreadFeed';
import { ALLOSO, GLOBIAN, ALL, COVER, won } from './shopData';
import './Furniture.css';

const TITLE = '18명 신혼집 가구쇼핑';
const LABELS = [TITLE, 'Alloso', 'GLOBIAN', '좋아요'];
const HeartIc = ({ on }) => <svg viewBox="0 0 24 24" width="22" height="22" fill={on ? '#e0245e' : 'none'} stroke={on ? '#e0245e' : 'currentColor'} strokeWidth="1.7"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;
const Search = ({ w = 20 }) => <svg viewBox="0 0 24 24" width={w} height={w} fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
const User = () => <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
const X = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M5 5l14 14M19 5 5 19" /></svg>;

/* 상품 상세 → 구매하기 (페이지 안 시트) · 장바구니 없음 */
function Detail({ it, liked, onLike, onBuy, onClose }) {
  const [qty, setQty] = useState(1);
  return (
    <div className="fu-sheet-bg" onClick={onClose}>
      <div className="fu-sheet" onClick={e => e.stopPropagation()}>
        <div className="fu-sheet-img"><img src={it.img} alt="" /><button onClick={() => onLike(it.id)} aria-label="좋아요"><HeartIc on={liked} /></button></div>
        <small className="fu-shop">{it.shop}</small>
        <b className="fu-sheet-name">{it.name}</b>
        <div className="fu-sheet-price">{it.was && <s>{won(it.was)}원</s>}<b>{won(it.price)}{it.shop === 'Alloso' ? ' won' : '원'}</b></div>
        <div className="fu-qty"><span>수량</span><button onClick={() => setQty(q => Math.max(1, q - 1))}>−</button><b>{qty}</b><button onClick={() => setQty(q => q + 1)}>+</button></div>
        <div className="fu-sheet-btns one"><button className="pri" onClick={() => onBuy([{ ...it, qty }])}>구매하기</button></div>
      </div>
    </div>
  );
}

/* 2 · 알로소 — 실제 모바일 화면처럼: ☰ 메뉴(COLLECTION · PRODUCT▸하위 · …) · 🔍 검색 · FILTER + 패널 · NEWEST 정렬 · 한 개/두 개 보기 */
const AL_MENU = ['COLLECTION', 'PRODUCT', 'COLOR', 'INSPIRATION', 'Alloso CARE', 'BUSINESS', 'ABOUT'];
const AL_SUB = [
  ['SOFA BY SIZE', [['All', null], ['1 seater', /1인/], ['2 seater', /2인/], ['3 seater', /3인/], ['3.5 seater', /3\.5인/], ['4 seater', /4인/], ['Corner&Lounge', /라운지|모듈/], ['Ottoman', /오토만|푸프/]]],
  ['SOFA BY TYPE', [['All', null], ['Motion', /모션/], ['Recliner', /리클라이너/]]],
  ['TABLE', [['All', /테이블/]]],
  ['ACCESSORIES', [['All', /쿠션|러그/]]],
];
const AL_SORT = ['NEWEST', 'BEST', 'LOW PRICE', 'HIGH PRICE'];
const AL_MIN = 210000, AL_MAX = 23020000;
const matOf = it => (/레더/.test(it.name) ? 'Leather' : 'Fabric');
function Alloso({ likes, onLike, open, onToast }) {
  const [one, setOne] = useState(true);
  const [menu, setMenu] = useState(false);
  const [sub, setSub] = useState(true); // PRODUCT 펼침
  const [cat, setCat] = useState({ t: 'SOFA BY SIZE.', re: null });
  const [q, setQ] = useState(null); // 검색어 (null = 검색창 닫힘)
  const [sort, setSort] = useState(0);
  const [sortOpen, setSortOpen] = useState(false);
  const [flt, setFlt] = useState(false);
  const [f, setF] = useState({ sale: false, mat: [], max: AL_MAX });
  const [draft, setDraft] = useState(f);
  const pass = (it, ff) => (!cat.re || cat.re.test(it.name)) && (!q || it.name.toLowerCase().includes(q.toLowerCase()))
    && (!ff.mat.length || ff.mat.includes(matOf(it))) && it.price <= ff.max && !ff.sale; // 지금 세일 상품 없음
  const list = ALLOSO.items.filter(it => pass(it, f));
  if (sort === 2) list.sort((a, b) => a.price - b.price);
  if (sort === 3) list.sort((a, b) => b.price - a.price);
  if (sort === 1) list.sort((a, b) => (b.id.length - a.id.length) || a.id.localeCompare(b.id)).reverse();
  return (
    <div className="fu-page fu-alloso">
      <header className="fu-al-h"><b className="fu-al-logo">Alloso</b><span><button onClick={() => setQ(x => x == null ? '' : null)} aria-label="검색"><Search w={21} /></button><button onClick={() => setMenu(true)} aria-label="메뉴"><i className="fu-menu" /></button></span></header>
      {q != null && <div className="fu-search"><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search" /><button onClick={() => setQ(null)}>닫기</button></div>}
      <div className="fu-scroll">
        <div className="fu-al-hero" style={{ backgroundImage: `url(${ALLOSO.hero})` }}><b>{cat.t}</b></div>
        <div className="fu-al-bar"><button className="fu-al-ft" onClick={() => { setDraft(f); setFlt(true); }}>FILTER {flt ? '−' : '+'}</button><span><i className={one ? 'on' : ''} onClick={() => setOne(true)} title="한개씩 보기" /><i className={`four${one ? '' : ' on'}`} onClick={() => setOne(false)} title="두개씩 보기" /></span></div>
        <div className="fu-al-sortw">
          <button className="fu-al-sort" onClick={() => setSortOpen(o => !o)}><span>{AL_SORT[sort]}</span><i>{sortOpen ? '⌃' : '⌄'}</i></button>
          {sortOpen && <div className="fu-al-sortlist">{AL_SORT.map((t, k) => <button key={t} className={k === sort ? 'on' : ''} onClick={() => { setSort(k); setSortOpen(false); }}>{t}</button>)}</div>}
        </div>
        {!list.length && <p className="fu-gl-empty">조건에 맞는 상품이 없어요.</p>}
        <div className={`fu-al-list${one ? '' : ' two'}`}>
          {list.map(it => (
            <div key={it.id} className="fu-al-card" onClick={() => open(it)}>
              <div className="fu-al-img"><img src={it.img} alt="" />
                <button onClick={e => { e.stopPropagation(); onLike(it.id); }} aria-label="좋아요"><HeartIc on={likes.includes(it.id)} /></button>
              </div>
              <b>{it.name}</b>
              <span>{won(it.price)} won</span>
            </div>
          ))}
        </div>
      </div>
      {flt && (
        <div className="fu-al-fpanel">
          <header><b>FILTER</b><button onClick={() => setFlt(false)} aria-label="검색필터 닫기"><X /></button></header>
          <div className="fu-al-fbody">
            <label className="fu-al-row"><b>ON SALE</b><input type="checkbox" checked={draft.sale} onChange={e => setDraft(d => ({ ...d, sale: e.target.checked }))} /></label>
            <div className="fu-al-sec"><b>BRAND</b><span className="fu-al-opt on">Alloso</span></div>
            <div className="fu-al-sec"><b>MATERIAL</b>{['Fabric', 'Leather'].map(m => <button key={m} className={`fu-al-opt${draft.mat.includes(m) ? ' on' : ''}`} onClick={() => setDraft(d => ({ ...d, mat: d.mat.includes(m) ? d.mat.filter(x => x !== m) : [...d.mat, m] }))}>{m}</button>)}</div>
            <div className="fu-al-sec"><b>PRICE</b><input type="range" min={AL_MIN} max={AL_MAX} step={10000} value={draft.max} onChange={e => setDraft(d => ({ ...d, max: +e.target.value }))} /><small>{won(AL_MIN)} - {won(draft.max)} won</small></div>
          </div>
          <footer><button onClick={() => setDraft({ sale: false, mat: [], max: AL_MAX })}>Reset</button><button className="pri" onClick={() => { setF(draft); setFlt(false); }}>Done ({ALLOSO.items.filter(it => pass(it, draft)).length})</button></footer>
        </div>
      )}
      {menu && (
        <div className="fu-al-menu">
          <div className="fu-al-menu-top"><button onClick={() => setMenu(false)} aria-label="닫기"><X /></button><button onClick={() => { setMenu(false); setQ(''); }} aria-label="검색"><Search w={22} /></button></div>
          <nav>
            {AL_MENU.map(t => t === 'PRODUCT'
              ? <div key={t}><button className="fu-al-m" onClick={() => setSub(o => !o)}>{t}<i>{sub ? '—' : '+'}</i></button>
                  {sub && <div className="fu-al-subs">{AL_SUB.map(([g, items]) => (
                    <div key={g}><small>{g}</small>{items.map(([n, re]) => <button key={n} onClick={() => { setCat({ t: n === 'All' ? `${g}.` : `${n.toUpperCase()}.`, re }); setMenu(false); }}>{n}</button>)}</div>
                  ))}</div>}
                </div>
              : <button key={t} className="fu-al-m" onClick={() => { setMenu(false); onToast?.(`${t} · 데모에선 상품 목록만 있어요`); }}>{t}</button>)}
          </nav>
          <div className="fu-al-foot">{['LOGIN', 'JOIN', 'SUPPORT'].map(t => <span key={t}>{t}</span>)}</div>
        </div>
      )}
    </div>
  );
}

/* 3 · 글로비안 루이스폴센 — 카테고리 '샹들리에' · 가격 '500,000원 ~ 1,000,000원'이 처음부터 골라져 있음
   실제처럼: ☰ 메뉴(NEW · LIGHTING▸하위 · BRAND … · 공지사항 … · CUSTOMER SERVICE) · 🔍 검색 · 필터 칩 */
const GL_MENU = ['NEW', 'LIGHTING', 'BRAND', 'PROJECT', 'B2B', 'OUTLET', 'SHOWROOM'];
const GL_SUB = [['펜던트', '펜던트'], ['테이블램프', '테이블램프'], ['포터블램프', '포터블램프'], ['플로어램프', '플로어램프'], ['월 램프', '벽등'], ['실링 램프', null], ['샹들리에', '샹들리에']];
const GL_HELP = ['공지사항', '문의하기', '제품후기', '프로모션', '브랜드 소식'];
function Globian({ likes, onLike, open, onToast }) {
  const [cat, setCat] = useState(GLOBIAN.pre.cat);
  const [pr, setPr] = useState(GLOBIAN.pre.price);
  const [menu, setMenu] = useState(false);
  const [sub, setSub] = useState(true);
  const [q, setQ] = useState(null);
  const byCat = GLOBIAN.items.filter(x => (!cat || x.cat === cat) && (!q || x.name.includes(q)));
  const hit = byCat.filter(x => pr == null || (x.price >= GLOBIAN.prices[pr][1] && x.price < GLOBIAN.prices[pr][2]));
  const Card = it => (
    <div key={it.id} className="fu-gl-card" onClick={() => open(it)}>
      <div className="fu-gl-img"><img src={it.img} alt="" />
        <button onClick={e => { e.stopPropagation(); onLike(it.id); }} aria-label="좋아요"><HeartIc on={likes.includes(it.id)} /></button>
      </div>
      <b>{it.name}</b>
      <small>Louis Poulsen 루이스폴센 · {it.size} · 덴마크</small>
      <span><s>{won(it.was)}원</s> <em>{won(it.price)}원</em></span>
    </div>
  );
  const soon = t => { setMenu(false); onToast?.(`${t} · 데모에선 이 페이지만 있어요`); };
  return (
    <div className="fu-page fu-globian">
      <header className="fu-gl-h"><span className="fu-gl-l"><button onClick={() => setMenu(true)} aria-label="메뉴"><i className="fu-menu" /></button><button onClick={() => setQ(x => x == null ? '' : null)} aria-label="검색"><Search /></button></span><b className="fu-gl-logo"><i>G</i>GLOBIAN</b><span className="fu-gl-r"><button onClick={() => onToast?.('로그인 · 데모에선 없어요')} aria-label="내 정보"><User /></button></span></header>
      {q != null && <div className="fu-search"><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="상품 검색" /><button onClick={() => setQ(null)}>닫기</button></div>}
      <div className="fu-scroll">
        <nav className="fu-gl-nav">{GL_MENU.slice(0, 6).map(t => <span key={t}>{t}</span>)}</nav>
        <p className="fu-gl-crumb">BRAND — LOUIS POULSEN</p>
        <div className="fu-gl-filter">
          <div><b>카테고리</b><div className="fu-chips">{GLOBIAN.cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(x => x === c ? null : c)}>{c}</button>)}</div></div>
          <div><b>브랜드</b><div className="fu-chips"><button>루이스폴센</button></div></div>
          <div><b>스타일</b><div className="fu-chips"><button>모던</button></div></div>
          <div><b>가격</b><div className="fu-chips">{GLOBIAN.prices.map(([t], k) => <button key={t} className={pr === k ? 'on' : ''} onClick={() => setPr(x => x === k ? null : k)}>{t}</button>)}</div></div>
        </div>
        <p className="fu-gl-count">검색 결과 <b>{hit.length}</b>개</p>
        {hit.length > 0
          ? <div className="fu-gl-grid">{hit.map(Card)}</div>
          : <>
              <p className="fu-gl-empty">{cat ? `이 가격대의 ${cat}는 지금 없어요.` : '조건에 맞는 상품이 없어요.'}</p>
              {byCat.length > 0 && <>
                <p className="fu-gl-count sub">가격 조건 밖 · {cat || '전체'} {byCat.length}개</p>
                <div className="fu-gl-grid">{byCat.map(Card)}</div>
              </>}
            </>}
      </div>
      {menu && (
        <div className="fu-gl-menu">
          <button className="fu-gl-x" onClick={() => setMenu(false)} aria-label="닫기"><X /></button>
          <nav>
            {GL_MENU.map(t => t === 'LIGHTING'
              ? <div key={t}><button className="fu-gl-m" onClick={() => setSub(o => !o)}>{t}<i>{sub ? '—' : '+'}</i></button>
                  {sub && <div className="fu-gl-subs">{GL_SUB.map(([n, c]) => <button key={n} onClick={() => { if (c) { setCat(c); setMenu(false); } else soon(n); }}>{n}</button>)}</div>}
                </div>
              : <button key={t} className="fu-gl-m" onClick={() => soon(t)}>{t}</button>)}
          </nav>
          <hr />
          <div className="fu-gl-help">{GL_HELP.map(t => <button key={t} onClick={() => soon(t)}>{t}</button>)}</div>
          <b className="fu-gl-cs">CUSTOMER SERVICE</b>
        </div>
      )}
    </div>
  );
}

/* 4 · 내가 좋아요한 것 + 공유하기 · 구매하기 · 선물하기 */
function Likes({ likes, onLike, onBuy, onSend }) {
  const items = ALL.filter(x => likes.includes(x.id));
  const sum = items.reduce((a, x) => a + x.price, 0);
  const [pick, setPick] = useState(null); // '공유' | '선물'
  return (
    <div className="fu-page fu-likes">
      <header className="fu-lk-h"><b>좋아요</b><small>{items.length}개</small></header>
      <div className="fu-scroll">
        {!items.length && <p className="fu-lk-empty">아직 좋아요한 가구가 없어요.<br />옆 장에서 ♡ 를 눌러 보세요.</p>}
        {items.map(it => (
          <div key={it.id} className="fu-lk-row">
            <span className="fu-lk-img"><img src={it.img} alt="" /></span>
            <span className="fu-lk-t"><small>{it.shop}</small><b>{it.name}</b><span>{won(it.price)}원</span></span>
            <button onClick={() => onLike(it.id)} aria-label="좋아요 취소"><HeartIc on /></button>
          </div>
        ))}
      </div>
      <div className="fu-lk-foot">
        {items.length > 0 && <p>합계 <b>{won(sum)}원</b></p>}
        <div className="fu-lk-btns">
          <button disabled={!items.length} onClick={() => setPick('공유')}>공유하기</button>
          <button disabled={!items.length} className="pri" onClick={() => onBuy(items.map(x => ({ ...x, qty: 1 })))}>구매하기</button>
          <button disabled={!items.length} onClick={() => setPick('선물')}>선물하기</button>
        </div>
      </div>
      {pick && (
        <div className="fu-sheet-bg" onClick={() => setPick(null)}>
          <div className="fu-sheet small" onClick={e => e.stopPropagation()}>
            <b className="fu-sheet-name">{pick === '공유' ? '좋아요 리스트 보내기' : '누구에게 선물할까요'}</b>
            <div className="fu-people">{[['지민', '🙋‍♀️'], ['엄마', '👩'], ['체다', '🧀']].map(([n, e]) => (
              <button key={n} onClick={() => { onSend(pick, n, items); setPick(null); }}><span>{e}</span>{n}</button>
            ))}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FurniturePost(props) {
  const { tools, PostTools, onToast } = props;
  const [likes, setLikes] = useState([]);
  const [detail, setDetail] = useState(null);
  const [done, setDone] = useState(null); // 주문 완료 { items, sum }
  const like = id => {
    const on = likes.includes(id);
    onToast?.(on ? '좋아요를 취소했어요' : '좋아요 · 마지막 장에 모였어요');
    setLikes(l => on ? l.filter(x => x !== id) : [...l, id]);
  };
  const buy = items => { setDetail(null); setDone({ items, sum: items.reduce((a, x) => a + x.price * (x.qty || 1), 0) }); };
  const send = (kind, who, items) => onToast?.(kind === '공유' ? `${who}에게 좋아요 ${items.length}개를 보냈어요` : `${who}에게 선물을 보냈어요 · 주소는 ${who}이 입력해요`);
  const common = { likes, onLike: like, open: setDetail, onToast };
  return (
    <article className="bf-post">
      <header className="bf-post-h">
        <span className="bf-ava fu-ava">🛋️</span>
        <span className="bf-who"><b>jimin_home</b><small><i className="bf-appdot">B</i>{TITLE} · 앱</small></span>
        <PostTools id={2} {...tools} />
      </header>
      <div className="fu-wrap">
        <Carousel className="fu-car" labels={LABELS} render={(k, _, thumb) => {
          if (k === 0) return (
            <div className="fu-page fu-cover">
              <div className="fu-collage">{COVER.map((src, i) => <span key={i} className={`c${i}`}><img src={src} alt="" /></span>)}</div>
              <div className="fu-cover-t"><b>{TITLE}</b><small>쇼파 · 조명 · 좋아요 모아 보기</small></div>
            </div>
          );
          if (k === 1) return <Alloso {...common} open={thumb ? () => {} : setDetail} />;
          if (k === 2) return <Globian {...common} open={thumb ? () => {} : setDetail} />;
          return <Likes likes={likes} onLike={like} onBuy={buy} onSend={send} />;
        }} />
        {detail && <Detail it={detail} liked={likes.includes(detail.id)} onLike={like} onBuy={buy} onClose={() => setDetail(null)} />}
        {done && (
          <div className="fu-sheet-bg" onClick={() => setDone(null)}>
            <div className="fu-sheet small fu-done" onClick={e => e.stopPropagation()}>
              <i>✓</i>
              <b className="fu-sheet-name">주문이 완료됐어요</b>
              <small>{done.items.length}개 · {won(done.sum)}원 · 데모라 실제 결제는 없어요</small>
              <button className="pri" onClick={() => setDone(null)}>확인</button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
