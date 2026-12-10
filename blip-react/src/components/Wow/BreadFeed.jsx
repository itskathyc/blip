// 블립 앱 · 첫 화면 = 인스타그램처럼 (스토리 + 피드)
// 피드의 첫 글 = 다인이 만든 앱 '전세계 빵서관'의 완성본. 캐러셀 3장 (지도 · 빵 평가 · 빵 여권)
// '내 데이터로 보기' → 같은 앱, 데이터만 내 것으로
import { useRef, useState } from 'react';
import { DOTS, MW, MH, px, py } from '../Make/makeData';
import { APP, CRIT, DAIN, ME, OTHERS, LENSES, critOf } from './breadData';
import { placeOf, postsOf, tagOf } from './socialData';
import FurniturePost from './FurniturePost';
import KoPost from './KoPost';
import CuratedPost from './CuratedPost';
import { CURATED } from './curatedData';
import './BreadFeed.css';

const PAGES = ['지도', '빵 여권']; // 빵 평가는 슬라이더에 없음 — 지도에서 '평가 ›'를 눌러야 들어감

/* 국내 확대 점 지도 (내 데이터 = 국내 케이크집) */
const KR = [[[126.1, 37.75], [126.7, 37.45], [126.5, 36.8], [126.2, 36.6], [126.55, 36.0], [126.4, 35.2], [126.3, 34.6], [126.6, 34.35], [127.4, 34.65], [128.0, 34.85], [128.6, 34.9], [129.1, 35.1], [129.45, 35.5], [129.55, 36.0], [129.45, 36.8], [129.2, 37.45], [128.7, 38.0], [128.35, 38.6], [127.6, 38.4], [126.9, 38.1], [126.4, 37.9]],
  [[126.15, 33.4], [126.6, 33.56], [126.95, 33.46], [126.85, 33.25], [126.3, 33.2]]];
const inP = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const KW = 400, KH = 300, kx = lon => (lon - 124.2) * 0.793 * 62, ky = lat => (38.75 - lat) * 52;
const KDOTS = [];
for (let lat = 38.7; lat > 33; lat -= 0.1) for (let lon = 125.8; lon < 129.8; lon += 0.1 / 0.793) if (KR.some(P => inP(lon, lat, P))) KDOTS.push([kx(lon), ky(lat)]);
const stars = s => (s ? '★'.repeat(s) + '☆'.repeat(5 - s) : '가 보고 싶음');

/* 앱 한 장 — 위에서 아래로 스크롤 (피드에서는 잘려 보임) */
export function AppPage({ data, i, sel, onPin, onRate, onBack, onRoute, onTag, foot }) {
  const ps = data.places, p = sel || ps[0];
  const ate = ps.filter(x => !x.want);
  return (
    <div className="bf-page">
      <div className="bf-scroll">
        {i === 0 && <>
          <div className="bf-bar"><b>{APP.name}</b><i>⋯</i></div>
          <div className="bf-map">
            {(() => {
              const kr = data.region === 'kr';
              const X = kr ? kx : px, Y = kr ? ky : py, r = kr ? 7 : 8;
              return (
                <svg viewBox={kr ? `0 0 ${KW} ${KH}` : `0 0 ${MW} ${MH}`} aria-hidden="true">
                  <g fill="#d9d6ce">{(kr ? KDOTS : DOTS).map(([x, y], k) => <circle key={k} cx={x} cy={y} r={kr ? 1.5 : 1.9} />)}</g>
                  {ps.map(x => (
                    <g key={x.id} className={onPin ? 'pin on' : 'pin'} onClick={onPin ? () => onPin(x) : undefined}>
                      <circle cx={X(x.lon)} cy={Y(x.lat)} r="16" fill="transparent" />
                      {sel?.id === x.id && <circle cx={X(x.lon)} cy={Y(x.lat)} r={r + 7} fill="rgba(228,87,46,.18)" />}
                      <circle cx={X(x.lon)} cy={Y(x.lat)} r={sel?.id === x.id ? r + 2 : r} fill={x.want ? '#fff' : '#e4572e'} stroke={x.want ? '#e4572e' : '#fff'} strokeWidth="3" />
                    </g>
                  ))}
                </svg>
              );
            })()}
            <span className="bf-cap">핀 {ps.length}개</span>
          </div>
          {/* 지도에서 누른 곳 → 바로 아래에 정보 */}
          {sel && (
            <div className="bf-info">
              <span className="bf-emo">{sel.emo}</span>
              <span className="bf-info-t">
                <b>{sel.b}</b>
                <small>{sel.n} · {sel.want ? '가 보고 싶음' : `${sel.v}번 감 · ${stars(sel.s)}`}</small>
                <span>{sel.line}</span>
                <button className="bf-addr" onClick={() => onRoute?.(sel)} title="지금 내 위치 → 여기 길찾기">
                  <i>📍</i><span>{sel.addr}<em>지금 내 위치 → 여기 길찾기</em></span>
                </button>
              </span>
              {onRate && <button onClick={() => onRate(sel)}>평가 ›</button>}
            </div>
          )}
          <div className="bf-list">
            <b className="bf-list-h">제일 많이 간 탑3</b>
            {[...ate].sort((a, b) => b.v - a.v).slice(0, 3).map((x, k) => (
              <button key={x.id} className={`bf-row${sel?.id === x.id ? ' on' : ''}`} onClick={onPin ? () => onPin(x) : undefined}>
                <span className="bf-rank">{k + 1}</span>
                <span className="bf-emo">{x.emo}</span>
                <span className="bf-row-t"><b>{x.b}</b><small>{x.n}</small></span>
                <em>{x.v}번</em>
              </button>
            ))}
          </div>
        </>}
        {i === 'rate' && <>
          <div className="bf-bar">{onBack ? <button className="bf-back" onClick={onBack} aria-label="지도로 돌아가기">‹</button> : <i>‹</i>}<b>{p.b}</b><i /></div>
          <div className="bf-img"><span>{p.emo}</span></div>
          <div className="bf-meta">{p.n} · {p.want ? '가 보고 싶음' : '먹어 봄'}</div>
          <div className="bf-stars">{p.want ? '☆☆☆☆☆' : stars(p.s)}</div>
          <div className="bf-crit">{CRIT.map((c, k) => <div key={c}><span>{c}</span><span className="bf-sl"><i style={{ width: (p.want ? 0 : critOf(p)[k]) + '%' }} /></span></div>)}</div>
          <div className="bf-memo">{p.line}</div>
          <div className="bf-more"><b>{data.who === '나' ? '내가' : `${data.who}이`} 먹어 본 다른 빵</b>
            {ate.filter(x => x.id !== p.id).slice(0, 4).map(x => <span key={x.id}>{x.emo} {x.b} <small>{x.n}</small></span>)}
          </div>
        </>}
        {i === 1 && <>
          <div className="bf-bar"><b>{data.who === '나' ? '나' : data.who}의 빵 여권</b><i>⇪</i></div>
          <div className="bf-stat">
            <div><b>{new Set(ate.map(x => x.n)).size}</b><span>도시</span></div>
            <div><b>{ate.length}</b><span>빵</span></div>
            <div><b>{ps.filter(x => x.want).length}</b><span>다음에</span></div>
          </div>
          <div className="bf-stamps">{ps.map((x, k) => (
            <button key={x.id} className={`bf-st${x.want ? '' : ' on'}`} style={{ transform: x.want ? 'none' : `rotate(${(k % 3 - 1) * 8}deg)` }} onClick={onTag ? () => onTag(x) : undefined} title={tagOf(x)}><b>{x.b}</b><span>{x.n}</span></button>
          ))}</div>
          {onTag && <small className="bf-st-tip">도장을 누르면 다른 사람들이 다녀온 게시물을 봐요</small>}
        </>}
      </div>
      {foot}
    </div>
  );
}

/* 가로로 넘기는 장들 + 아래 레이어 슬라이더 (점 대신)
   버전 2 왼쪽 슬라이더처럼: 지금 장만 가운데 크게, 양옆은 비스듬히 돌아 겹친 책장 + 그림자.
   누르면 그 장으로 · 누른 채 좌우로 끌면 장이 넘어감 */
const ROT = { gap: 40, step: 10, ry: 58, cur: 1.18, base: .92, shrink: .05, fade: .18 };
const rot = (k, at) => {
  const d = k - at, a = Math.abs(d), sg = Math.sign(d);
  if (!d) return { '--tx': '0px', '--ry': '0deg', '--s': ROT.cur, '--o': 1, zIndex: 50 };
  return { '--tx': sg * (ROT.gap + (a - 1) * ROT.step) + 'px', '--ry': -sg * ROT.ry + 'deg', '--s': ROT.base - a * ROT.shrink, '--o': 1 - (a - 1) * ROT.fade, zIndex: 50 - a };
};
export function Carousel({ render, labels = PAGES, start = 0, className = '', busy, cover }) {
  const [at, setAt] = useState(start);
  const ref = useRef(null);
  const drag = useRef(null); // { x0, at0, moved }
  const onScroll = e => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / el.clientWidth)); };
  const go = (k, instant) => ref.current?.scrollTo({ left: k * ref.current.clientWidth, behavior: instant ? 'auto' : 'smooth' });
  const to = k => { k = Math.max(0, Math.min(labels.length - 1, k)); if (k !== at) { setAt(k); go(k, true); } };
  return (
    <div className={`bf-car ${className}`}>
      <div className="bf-track" ref={el => { ref.current = el; if (el && !el.dataset.init) { el.dataset.init = 1; el.scrollLeft = start * el.clientWidth; } }} onScroll={onScroll}>
        {labels.map((_, k) => <div key={k} className="bf-slide">{render(k, go)}</div>)}
      </div>
      <span className="bf-count">{at + 1}/{labels.length}</span>
      {busy && <div className="bf-busy">{busy}</div>}
      {cover}
      <div className="bf-layers"
        onPointerDown={e => { drag.current = { x0: e.clientX, at0: at, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x0; if (Math.abs(dx) > 6) d.moved = true; if (d.moved) to(d.at0 + Math.round(dx / 34)); }}
        onPointerUp={e => {
          const d = drag.current; drag.current = null;
          if (d && !d.moved) { const hit = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset?.layer); if (hit) to(+hit.dataset.layer); }
        }}
        onPointerCancel={() => { drag.current = null; }}>
        {labels.map((l, k) => (
          <div key={k} data-layer={k} className={`bf-layer${k === at ? ' on' : k < at ? ' gl' : ' gr'}`} style={rot(k, at)} title={l}>
            <div className="bf-layer-in">{render(k, go, true)}</div>
          </div>
        ))}
        <small className="bf-layer-t">{labels[at]}</small>
      </div>
    </div>
  );
}

const Heart = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;
export const RemixIc = ({ s = 23 }) => <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11.5V8a3 3 0 0 1 3-3h8.5l2 2" /><path d="M18.5 2.8V7h-4" /><path d="M19 12.5V16a3 3 0 0 1-3 3H7.5l-2-2" /><path d="M5.5 21.2V17h4" /><path d="M12 9v6M9 12h6" /></svg>;
const Mark = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>;
const Dm = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" /><path d="m7.5 13.5 3-3 2.5 2 3.5-3.5" /></svg>;

const Cam = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M3 8h4l2-3h6l2 3h4v12H3z" /><circle cx="12" cy="13.5" r="3.5" /></svg>;
const Home = () => <svg viewBox="0 0 24 24" width="25" height="25" fill="currentColor"><path d="M12 3 3 10v11h6v-6h6v6h6V10z" /></svg>;
const Search = () => <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
const Plus = () => <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" /></svg>;

// 글 오른쪽 위: ⋯ 대신 저장 · 리믹스 (콘텐츠의 끝은 레이어 슬라이더)
const Eye = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
function PostTools({ id, saved, onSave, onRemix, eye }) {
  const on = saved.includes(id);
  return (
    <span className="bf-tools">
      {eye && <button className={`bf-eye${eye.on ? ' on' : ''}`} onClick={eye.onClick} aria-pressed={eye.on} aria-label="다른 사람 데이터로 보기" title="다른 사람 데이터로 보기"><Eye /></button>}
      <button className={on ? 'on' : ''} onClick={() => onSave(id)} aria-pressed={on} aria-label="저장" title="저장"><Mark /></button>
      <button onClick={() => onRemix(id)} aria-label="리믹스" title="리믹스"><RemixIc /></button>
    </span>
  );
}

// 저장한 글 → 버전 2 만들기 흐름의 재료로 (브라우저에 기록 · 데모라 서버 없음)
function keepSaved(id, on) {
  const post = CURATED.find(p => p.post === id); if (!post) return;
  try {
    const all = JSON.parse(localStorage.getItem('blip.saved') || '[]').filter(x => x.id !== post.id);
    if (on) all.unshift({ id: post.id, by: 'jimin_home', title: post.title, sub: post.sub, ava: post.ava, at: Date.now(),
      quotes: post.quotes ? post.topics.flatMap(t => t.items.map(it => ({ ko: it.name, en: it.meta, src: post.src[it.src]?.n, orig: !!it.orig }))) : [] });
    localStorage.setItem('blip.saved', JSON.stringify(all));
  } catch { /* 저장 못 해도 됨 */ }
}

export function Feed({ onMessages, onRemix, onToast, onProfile }) {
  const [saved, setSaved] = useState([]);
  const [tag, setTag] = useState(null); // 빵 여권 도장 → 해시태그 게시물
  const tools = { saved, onRemix, onSave: id => { const on = saved.includes(id); setSaved(s => on ? s.filter(x => x !== id) : [...s, id]); keepSaved(id, !on); onToast?.(on ? '저장을 취소했어요' : '저장했어요 · 버전 2 만들기의 재료에 떠요'); } };
  return (
    <div className="bf-feed">
      {tag && <TagPage p={tag} onBack={() => setTag(null)} />}
      <header className="bf-top" hidden={!!tag}><span><Cam /></span><b className="bf-logo">Blip</b><span><Heart /><button onClick={onMessages} aria-label="메시지"><Dm /></button></span></header>
      <div className="bf-body" hidden={!!tag}>
        <div className="bf-stories">
          {LENSES.map(s => (
            <div key={s.n} className={`bf-story${s.all ? ' all' : ''}`} onClick={s.n === APP.maker ? onProfile : undefined} style={s.n === APP.maker ? { cursor: 'pointer' } : undefined}>
              <span className="bf-ring"><span>{s.e}</span></span>
              <small>{s.n}</small>
            </div>
          ))}
        </div>

        <BreadPost tools={tools} onProfile={onProfile} onTag={setTag} />

        <KoPost />

        <FurniturePost tools={tools} PostTools={PostTools} onToast={onToast} />

        {CURATED.map(p => <CuratedPost key={p.id} post={p} tools={tools} PostTools={PostTools} onToast={onToast} />)}
      </div>
      <nav className="bf-nav"><Home /><Search /><Plus /><Heart /><span className="bf-me">🙂</span></nav>
    </div>
  );
}

/* 지금 내 위치 → 그 곳: 새 창 대신 콘텐츠 칸 안에서 구글 지도 길찾기 (대중교통) */
const HERE = { lat: 37.5665, lon: 126.978, mine: false }; // 위치 권한이 없으면 서울시청에서 출발
const GStar = ({ n, size = 12 }) => <span className="g-stars" style={{ fontSize: size }}>{[0, 1, 2, 3, 4].map(k => <i key={k} className={k < Math.round(n) ? 'on' : ''}>★</i>)}</span>;
const G_LISTS = [['fav', '❤️', '즐겨찾는 장소', 12], ['want', '🚩', '가고 싶은 장소', 38], ['trip', '🧳', '여행 계획', 5], ['star', '⭐', '별표 표시된 장소', 21]];
function Route({ r, onClose, saved = [], onSave }) {
  const { to, from } = r;
  const src = from && `https://maps.google.com/maps?saddr=${from.lat},${from.lon}&daddr=${to.lat},${to.lon}&dirflg=r&output=embed&hl=ko`;
  const g = placeOf(to);
  const [tab, setTab] = useState('리뷰');
  const [big, setBig] = useState(false); // 시트 끌어올리기
  // 구글 지도 문법의 '저장': 목록을 골라 담음 (즐겨찾는 장소 · 가고 싶은 장소 · 여행 계획 · 별표)
  const [saveOpen, setSaveOpen] = useState(false);
  const setSaved = f => onSave?.(to, f(saved));
  return (
    <div className="bf-route">
      <header>
        <button onClick={onClose} aria-label="닫기">‹</button>
        <span><small>{from ? (from.mine ? '지금 내 위치' : '지금 내 위치 (서울시청 · 위치 권한 없음)') : '내 위치 찾는 중…'}</small><b>→ {to.b}</b></span>
      </header>
      {src ? <iframe title="길찾기" src={src} loading="eager" referrerPolicy="no-referrer-when-downgrade" /> : <div className="bf-route-wait">내 위치 찾는 중…</div>}
      {/* 구글 지도 문법: 아래에서 올라오는 장소 시트 — 개요 · 리뷰 · 정보 */}
      <div className={`g-sheet${big ? ' big' : ''}`}>
        <button className="g-handle" onClick={() => setBig(b => !b)} aria-label={big ? '시트 내리기' : '시트 올리기'}><i /></button>
        <div className="g-body">
          <h4>{to.b}</h4>
          <div className="g-rate"><b>{g.rating}</b><GStar n={+g.rating} /><span>({g.count.toLocaleString('ko-KR')})</span></div>
          <p className="g-sub">{g.kind} · <em>{g.open}</em></p>
          <div className="g-acts">{[['경로', '↱', true], ['시작', '▲'], ['저장', '🔖'], ['공유', '⇪']].map(([t, ic, pri]) => t === '저장'
            ? <button key={t} className={saved.length ? 'on' : ''} onClick={() => setSaveOpen(true)}><i>{saved.length ? '🔖' : ic}</i>{saved.length ? '저장됨' : '저장'}</button>
            : <span key={t} className={pri ? 'pri' : ''}><i>{ic}</i>{t}</span>)}</div>
          <nav className="g-tabs">{['개요', '리뷰', '정보'].map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); setBig(true); }}>{t}</button>)}</nav>
          {tab === '리뷰' && <>
            <div className="g-sum">
              <div className="g-bars">{g.dist.map((d, k) => <div key={k}><small>{5 - k}</small><span><i style={{ width: d + '%' }} /></span></div>)}</div>
              <div className="g-big"><b>{g.rating}</b><GStar n={+g.rating} size={11} /><small>리뷰 {g.count.toLocaleString('ko-KR')}개</small></div>
            </div>
            {g.reviews.map((v, k) => (
              <div key={k} className="g-rev">
                <div className="g-rev-h"><span className="g-ava" style={{ background: v.bg }}>{v.ava}</span><span><b>{v.name}</b><small>{v.meta}</small></span></div>
                <div className="g-rev-s"><GStar n={v.stars} /><small>{v.ago}</small></div>
                <p>{v.text}</p>
              </div>
            ))}
          </>}
          {tab === '개요' && <p className="g-info">📍 {to.addr}<br />🕘 {g.open}<br />🥐 대표 메뉴 · {to.b}</p>}
          {tab === '정보' && <p className="g-info">{to.n}의 {g.kind}. {to.line}</p>}
        </div>
      </div>
      {saveOpen && (
        <div className="g-save-bg" onClick={() => setSaveOpen(false)}>
          <div className="g-save" onClick={e => e.stopPropagation()}>
            <div className="g-save-h"><b>목록에 저장</b><button onClick={() => setSaveOpen(false)}>완료</button></div>
            <p className="g-save-place">{to.b}</p>
            {G_LISTS.map(([id, e, t, n]) => {
              const on = saved.includes(id);
              return (
                <label key={id} className="g-save-row">
                  <span className="g-save-ic">{e}</span>
                  <span><b>{t}</b><small>비공개 · 장소 {n + (on ? 1 : 0)}개</small></span>
                  <input type="checkbox" checked={on} onChange={() => setSaved(v => on ? v.filter(x => x !== id) : [...v, id])} />
                </label>
              );
            })}
            <button className="g-save-new">＋ 새 목록</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* 마지막 레이어 · 내가 저장한 목록 — 구글 지도 '저장'에서 고른 목록별로 */
function SavedPage({ items, onOpen }) {
  return (
    <div className="bf-page">
      <div className="bf-scroll">
        <div className="bf-bar"><b>내가 저장한 목록</b><i /></div>
        {G_LISTS.map(([id, e, t]) => {
          const xs = items.filter(x => x.lists.includes(id));
          if (!xs.length) return null;
          return (
            <section key={id} className="bf-saved">
              <h5><span className="g-save-ic">{e}</span>{t}<small>{xs.length}곳</small></h5>
              {xs.map(({ p }) => (
                <button key={p.id} className="bf-row" onClick={onOpen ? () => onOpen(p) : undefined}>
                  <span className="bf-emo">{p.emo}</span>
                  <span className="bf-row-t"><b>{p.b}</b><small>{p.addr}</small></span>
                  <em className="bf-saved-go">길찾기 ›</em>
                </button>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* 해시태그 — 빵 여권 도장을 누르면 다른 사람들이 다녀온 게시물 (인스타그램 해시태그 화면처럼) */
function TagPage({ p, onBack }) {
  const { total, posts } = postsOf(p);
  const [liked, setLiked] = useState([]);
  return (
    <div className="bf-tag">
      <header className="bf-tag-h"><button onClick={onBack} aria-label="뒤로">‹</button><b>{tagOf(p)}</b><span /></header>
      <div className="bf-tag-body">
        <div className="bf-tag-top">
          <span className="bf-tag-ava">{p.emo}</span>
          <span><b>{tagOf(p)}</b><small>게시물 {total.toLocaleString('ko-KR')}개 · {p.n}</small><button>팔로우</button></span>
        </div>
        {posts.map(x => (
          <article key={x.id} className="bf-tag-post">
            <header><span className="bf-tag-pava" style={{ background: x.bg }}>{x.ava}</span><span><b>{x.handle}</b><small>{p.n}</small></span><i>⋯</i></header>
            <div className="bf-tag-photo" style={{ background: `linear-gradient(160deg, ${x.bg}, #fff 120%)` }}><span style={{ transform: `rotate(${x.tilt}deg)` }}>{x.emo}</span></div>
            <div className="bf-tag-acts"><button onClick={() => setLiked(l => l.includes(x.id) ? l.filter(y => y !== x.id) : [...l, x.id])} aria-label="좋아요" className={liked.includes(x.id) ? 'on' : ''}><Heart /></button></div>
            <p><b>좋아요 {(x.likes + (liked.includes(x.id) ? 1 : 0)).toLocaleString('ko-KR')}개</b></p>
            <p><b>{x.handle}</b> {x.caption.split(/(#\S+)/).map((w, k) => w.startsWith('#') ? <em key={k}>{w}</em> : w)}</p>
            <p className="bf-time">{x.ago}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

/* '내 데이터로 보기' → 같은 앱 그대로, 데이터만 내 것으로 바뀜. 버튼은 '다인의 데이터로 복원'
   👁 → 드롭다운(체다 · 느꾸맨 · 대그) → 고르면 머리 줄이 '체다의 데이터'로, 데이터도 그 사람 것으로 */
function BreadPost({ tools, onProfile, onTag }) {
  const [view, setView] = useState(null); // null = 다인(원본) · '나' · 다른 사람 이름
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(null); // 전환 중 글자
  const [menu, setMenu] = useState(false);
  const [route, setRoute] = useState(null); // { to, from: {lat, lon, mine} }
  const [rate, setRate] = useState(null); // 빵 평가 — 지도에서 '평가 ›'를 눌렀을 때만
  // 구글 지도에서 '저장'한 곳 → 마지막 레이어 '내가 저장한 목록' { id: { p, lists } }
  const [mine, setMine] = useState({});
  const saveTo = (p, lists) => setMine(m => { const n = { ...m }; if (lists.length) n[p.id] = { p, lists }; else delete n[p.id]; return n; });
  const savedList = Object.values(mine);
  const openRoute = to => {
    const go = from => setRoute({ to, from });
    setRoute({ to, from: null });
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => go({ lat: p.coords.latitude, lon: p.coords.longitude, mine: true }), () => go(HERE), { timeout: 4000 });
    else go(HERE);
  };
  const other = OTHERS.find(o => o.who === view);
  const data = view === '나' ? ME : other || DAIN;
  const switchTo = (v, text) => {
    if (busy) return;
    setMenu(false);
    setBusy(text);
    setTimeout(() => { setView(v); setSel(null); setRate(null); setRoute(null); setBusy(null); }, 300);
  };
  const flip = () => view ? switchTo(null, '다인의 데이터로 복원 중') : switchTo('나', '내 데이터 전환중');
  return (
    <article className="bf-post">
      <header className="bf-post-h">
        <button className="bf-ava bf-link" onClick={onProfile} aria-label={`${APP.maker} 계정`}>{APP.ava}</button>
        <span className="bf-who"><button className="bf-link bf-name" onClick={onProfile}>{APP.maker}</button>
          {view
            ? <small className="bf-viewing"><i className="bf-appdot">B</i><b>{view === '나' ? '내 데이터' : `${view}의 데이터`}</b></small>
            : <small><i className="bf-appdot">B</i>{APP.name} · 앱</small>}
        </span>
        <PostTools id={0} {...tools} eye={{ on: menu || !!other, onClick: () => setMenu(m => !m) }} />
        {menu && (
          <div className="bf-drop">
            {OTHERS.map(o => (
              <button key={o.who} className={view === o.who ? 'on' : ''} onClick={() => view === o.who ? setMenu(false) : switchTo(o.who, `${o.who}의 데이터 전환중`)}>
                <span className="bf-drop-ava">{o.ava}</span>
                <span><b>{o.who}</b><small>@{o.handle} · {o.places.length}곳</small></span>
                {view === o.who && <i>✓</i>}
              </button>
            ))}
            {view && <button className="bf-drop-reset" onClick={() => switchTo(null, '다인의 데이터로 복원 중')}>다인의 데이터로 복원</button>}
          </div>
        )}
      </header>
      <Carousel busy={busy} labels={savedList.length ? ['지도', '빵 여권', '저장한 목록'] : undefined} cover={route ? <Route r={route} onClose={() => setRoute(null)} saved={mine[route.to.id]?.lists} onSave={saveTo} />
        : rate && <div className="bf-cover"><AppPage data={data} i="rate" sel={rate} onBack={() => setRate(null)} /></div>} render={(k, go, thumb) => k === 2 ? <SavedPage items={savedList} onOpen={thumb ? undefined : openRoute} /> : (
        <AppPage data={data} i={k} sel={sel} onPin={thumb ? undefined : p => setSel(s => s?.id === p.id ? null : p)} onRate={setRate} onRoute={openRoute} onTag={thumb ? undefined : onTag}
          foot={!thumb && <div className="bf-foot">
            {view === '나' && <small className="bf-src">{ME.src}</small>}
            <button className={`bf-cta${view ? ' back' : ''}`} onClick={flip}>{view ? '다인의 데이터로 복원' : '내 데이터로 보기'}</button>
          </div>} />
      )} />
    </article>
  );
}
