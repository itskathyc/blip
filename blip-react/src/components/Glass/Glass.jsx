// 버전 4 첫 화면 (2026-12-09): 2-2 복제 + 첫 화면이 '하나의 브라우저' — glassy UI
// 빈 곳을 끌어 빈칸을 그리면 '콘텐츠 만들기 · 컴포넌트 만들기'.
// 컴포넌트 만들기 = 전용 생산 페이지(Comp: 재료 · LIBRARY)로 — 목적 · 결과 화면 없음.
// 만든 컴포넌트 · 알고리즘이 브라우저로 여는 레거시웹(YouTube · Google 재구성)에 끼워지고,
// 각 부위를 우클릭하면 맨 아래 '컴포넌트 교체'로 그 자리를 내 컴포넌트와 바꿀 수 있다.
import { useEffect, useRef, useState } from 'react';
import { startMake } from '../Make/store';
import Comp, { CAT } from './Comp';
import Yt from './Yt';
import Gg from './Gg';
import Shop from './Shop';
import './Glass.css';

const YT = (
  <svg viewBox="0 0 28 20" width="34" aria-hidden="true"><rect width="28" height="20" rx="5.5" fill="#ff0033" /><path d="M11.5 6.2v7.6L18.5 10z" fill="#fff" /></svg>
);
const GG = (
  <svg viewBox="0 0 24 24" width="30" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.1 3.57-5.18 3.57-8.81z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.93-2.92l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.94H1.28v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.3 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78z" />
    <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.8l3.44-3.44A11.97 11.97 0 0 0 1.28 6.6l4.02 3.1C6.24 6.88 8.88 4.77 12 4.77z" />
  </svg>
);
const APPS = [
  { t: 'YouTube', page: 'yt', url: 'youtube.com', icon: YT },
  { t: 'Google', page: 'gg', url: 'google.com', icon: GG },
  { t: '빵마켓', page: 'shop', url: 'bread-market.com', icon: <span className="g4-emo">🛍️</span> },
  { t: '전세계 빵지도', url: 'blip://전세계-빵지도', icon: <span className="g4-emo">🥐</span> },
  { t: '내 앱', group: [['🎞️', '빵 사진 필름 감성'], ['🌟', '내 빵으로 스티커'], ['🧊', '냉장고 재료로 요리'], ['✍️', '리뷰 쓰기']] },
];

/* 검색어 → 만든 회사 추론 (시연: 아는 브랜드만) — 하프반 알고리즘용 */
const BRANDS = [
  [/에어팟|아이폰|맥북|아이패드/, '애플', 'AAPL'],
  [/갤럭시|버즈/, '삼성전자', '005930'],
  [/플레이스테이션|플스/, '소니', 'SONY'],
  [/엑스박스|윈도우/, '마이크로소프트', 'MSFT'],
];

export default function Glass({ onExit, exitLabel }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const [box, setBox] = useState(null); // 빈칸 사각형
  const [step, setStep] = useState(null); // null | 'menu'
  const [url, setUrl] = useState('');
  const [page, setPage] = useState(null); // null(홈) | 'yt' | 'gg' | 'comp'(생산 페이지)
  const [yt, setYt] = useState({ k: 'home' }); // YouTube 안의 화면: home | watch | search
  const [gg, setGg] = useState({ k: 'home' }); // Google 안의 화면: home(중앙 검색) | results
  // 만든 컴포넌트 [{id, name, k, bind}] — 생산 페이지에 다녀와도 남게 저장
  const [comps, setComps] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g4.comps') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('blip.g4.comps', JSON.stringify(comps)); } catch { /* 저장 못 해도 됨 */ } }, [comps]);
  // 만든 알고리즘 [{id, name, trig, res, stock, fb}] — fb: 성립 안 되는 경우의 폴백
  const [algos, setAlgos] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g4.algos') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('blip.g4.algos', JSON.stringify(algos)); } catch { /* 저장 못 해도 됨 */ } }, [algos]);
  // 우클릭 '컴포넌트 교체'로 바꾼 자리 {slotId: compId}
  const [swaps, setSwaps] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g4.swaps') || '{}'); } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem('blip.g4.swaps', JSON.stringify(swaps)); } catch { /* 저장 못 해도 됨 */ } }, [swaps]);
  // 우클릭 '컴포넌트 배치'로 화면에 넣은 것 [compId]
  const [placed, setPlaced] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g4.placed') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('blip.g4.placed', JSON.stringify(placed)); } catch { /* 저장 못 해도 됨 */ } }, [placed]);
  const [lastSite, setLastSite] = useState(null); // 방금 본 사이트 — 재료 캔버스의 '방금 본 사이트로부터'
  const [marks, setMarks] = useState({}); // 컴포넌트가 끼워진 곳에서 누른 것
  const [ctx, setCtx] = useState(null); // 우클릭 메뉴 {x, y, slot:{id,label}, pick}
  const [ask, setAsk] = useState(null); // '만들러 가시겠어요?' 모달 — 값은 slot
  const [folder, setFolder] = useState(null);
  const [plus, setPlus] = useState(false); // 내 앱 영역 ＋ → 콘텐츠 · 컴포넌트 만들기
  const [bump, setBump] = useState(null);
  const [spin, setSpin] = useState(false);
  const [hint, setHint] = useState(null);
  const hintT = useRef(null);
  const say = t => { setHint(t); clearTimeout(hintT.current); hintT.current = setTimeout(() => setHint(null), 2800); };

  useEffect(() => {
    const k = e => { if (e.key === 'Escape') { setBox(null); setStep(null); setFolder(null); setCtx(null); setAsk(null); setPlus(false); } };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);

  /* 빈칸선언 — 홈에서만 */
  const down = e => {
    if (page || e.button !== 0 || e.target.closest('.g4-bar, .g4-app, .g4-box, .g4-folder, .g4-hint, .g4-shelf')) return;
    const r = ref.current.getBoundingClientRect();
    drag.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    setBox({ x: drag.current.x, y: drag.current.y, w: 0, h: 0 }); setStep(null);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!drag.current) return;
    const r = ref.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, o = drag.current;
    setBox({ x: Math.min(o.x, x), y: Math.min(o.y, y), w: Math.abs(x - o.x), h: Math.abs(y - o.y) });
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    setBox(b => { if (!b || b.w < 24 || b.h < 24) { setStep(null); return null; } setStep('menu'); return { ...b, w: Math.max(b.w, 300), h: Math.max(b.h, 150) }; });
  };

  /* 콘텐츠 만들기: 첫 화면에서 선언하지 않고 바로 들어감 — 안(2-2 목적 카드)에서 '의도를 입력해주세요' */
  const goContent = () => {
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: '콘텐츠 만들기 · 들어감', kind: 'make', ctx: 'work' } }));
    startMake('');
  };
  /* 컴포넌트 만들기: 전용 생산 페이지로 — 목적 · 결과 없음, 재료 · LIBRARY 둘뿐.
     seed = 우클릭한 자리의 이름: 들어가면 '바꿀 자리'를 바로 알아본다 */
  const [compSeed, setCompSeed] = useState(null);
  const goComp = seed => {
    const s = typeof seed === 'string' ? seed : null;
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: '컴포넌트 만들기 · 생산 페이지' + (s ? ` (${s})` : ''), kind: 'make', ctx: 'work' } }));
    setCompSeed(s); setPage('comp'); setBox(null); setStep(null); setCtx(null); setAsk(null);
  };
  /* 생산 페이지가 부르는 것들 */
  const onComp = (name, k, bind) => {
    setComps(a => (a.some(c => c.name === name) ? a : [...a, { id: 'c' + Date.now(), name, k, bind: bind || '' }]));
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: `컴포넌트 만들기 · ${name}`, kind: 'make', ctx: 'work' } }));
    say(`‘${name}’ 컴포넌트가 생겼어요 — 레거시 웹(YouTube · Google · 빵마켓)에 끼워져요`);
  };
  const onAlgo = (d, fb) => {
    setAlgos(a => (a.some(x => x.name === d.name) ? a : [...a, { id: 'a' + Date.now(), name: d.name, trig: d.trig, res: d.res, stock: d.needsFb, fb }]));
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: `알고리즘 만들기 · ${d.name}${fb ? ` (폴백: ${fb === 'card' ? '회사 없음 카드' : '일반 결과 그대로'})` : ''}`, kind: 'make', ctx: 'work' } }));
    say(d.needsFb ? '알고리즘 적용 — Google에서 ‘에어팟’과 ‘파리 날씨’를 검색해 비교해 보세요' : '알고리즘이 적용됐어요');
  };

  const open = a => {
    if (a.group) { setFolder(a); return; }
    setBump(a.t); setTimeout(() => setBump(null), 320);
    setUrl(a.url);
    if (a.page) { setPage(a.page); setLastSite(a.t); setYt({ k: 'home' }); setGg({ k: 'home' }); setBox(null); setStep(null); }
  };
  const goHome = () => { setPage(null); setUrl(''); setCtx(null); };
  const back = () => {
    if (page === 'yt' && yt.k !== 'home') setYt({ k: 'home' });
    else if (page === 'gg' && gg.k !== 'home') setGg({ k: 'home' });
    else goHome();
  };
  useEffect(() => { // 주소줄 = 지금 보는 곳
    if (page === 'yt') setUrl(yt.k === 'watch' ? 'youtube.com/watch?v=' + yt.id : yt.k === 'search' ? 'youtube.com/results?q=' + yt.q : 'youtube.com');
    if (page === 'gg') setUrl(gg.k === 'results' ? 'google.com/search?q=' + gg.q : 'google.com');
    if (page === 'shop') setUrl('bread-market.com/product/바게트-키트');
    if (page === 'comp') setUrl('blip://컴포넌트');
  }, [page, yt, gg]);
  // 밖(홈 A′ 웹 패널 등)이 지금 보는 화면을 알도록 — '⤵ 이 자리에 넣기'의 재료가 됨
  useEffect(() => { dispatchEvent(new CustomEvent('blip:g4nav', { detail: { page } })); }, [page]);

  /* 하프반 알고리즘 슬롯: 검색 결과 첫 자리 (회사 추론 성공 · 폴백) */
  const stockSlot = q => {
    const stock = algos.find(a => a.stock); if (!stock) return null;
    const brand = BRANDS.find(([re]) => re.test(q));
    if (brand) return <div className="g4-stock dark"><i>📈</i><span><b>{brand[1]} ({brand[2]}) · 증시정보</b><small>‘{q}’를 만든 회사 — ‹여기에 실시간 시세› · 내 알고리즘이 첫 결과로 올림</small></span></div>;
    if (stock.fb === 'card') return <div className="g4-stock none dark"><i>📈</i><span><b>회사를 찾지 못했어요</b><small>‘{q}’에선 만든 회사를 추론할 수 없어요 — 내가 정한 폴백: 회사 없음 카드</small></span></div>;
    return null;
  };
  const mark = (c, item) => {
    const key = c.id + ':' + item;
    setMarks(m => ({ ...m, [key]: !m[key] }));
    if (!marks[key]) say(`‘${c.name}’ — ${item}`);
  };

  const mySearch = comps.find(c => c.k === 'search') || null; // <search-by-me>
  /* 레거시웹 위에 끼워지는 내 컴포넌트 칩 (검색 컴포넌트는 칩이 아니라 검색 슬롯을 차지) */
  const Chips = ({ item }) => (comps.filter(c => c.k !== 'search').length
    ? <span className="g4-comps">{comps.filter(c => c.k !== 'search').map(c => (
        <button key={c.id} className={'g4-comp' + (marks[c.id + ':' + item] ? ' on' : '')} onClick={e => { e.stopPropagation(); mark(c, item); }}>
          <i>{CAT[c.k]?.e || '🧩'}</i>{c.name}
        </button>
      ))}</span>
    : null);
  /* 우클릭 '컴포넌트 교체'의 대상 자리 — 교체되면 자리는 그대로, 껍데기만 내 것 */
  const Slot = ({ id, label, blk, children }) => {
    const c = comps.find(x => x.id === swaps[id]);
    return (
      <span className={'g4-slot' + (c ? ' mine' : '') + (blk ? ' blk' : '')} data-slot={id} data-label={label}>
        {c && <span className="g4-sbm"><i>{CAT[c.k]?.e || '🧩'}</i>{c.name}</span>}
        {children}
      </span>
    );
  };
  const onCtx = e => { // 레거시웹 안 우클릭 → 브라우저 메뉴 재구성. 맨 아래가 자리에 따라 달라진다:
    // 구매 버튼 그룹 = '컴포넌트 교체' · 글자 있는 자리(배송비 등) = '컴포넌트 생성' · 빈 곳 = '컴포넌트 배치'
    e.preventDefault();
    const t = e.target.closest('[data-slot]');
    const slot = t ? { id: t.dataset.slot, label: t.dataset.label } : (page === 'shop' ? null : { id: page + '-area', label: '이 영역' });
    const mode = !slot ? 'place' : (page === 'shop' && slot.id !== 'shop-buy') ? 'make' : 'swap';
    setCtx({ x: Math.min(e.clientX, innerWidth - 248), y: Math.min(e.clientY, innerHeight - 340), slot, mode, pick: false });
  };
  const trAlgo = algos.find(a => /터키어/.test(a.name)) || null; // '우클릭하면 맨 위는 터키어 번역' 알고리즘
  /* 구매버튼 세트: 설계기(BuyFlow)가 저장한 구조 — 어떤 쇼핑사이트(빵마켓)에 들어가도 이걸로 교체 */
  const buySet = comps.some(c => c.name === '내 구매버튼 세트')
    ? (() => {
        try { return JSON.parse(localStorage.getItem('blip.g4.buyset')) || null; } catch { /* 없으면 기본 제안 */ }
        return null;
      })() || { gift: { t: '선물하기', c: '#2f6fed' }, buy: { t: '구매하기', c: '#f04646' }, g: { mode: 'default' }, p: { mode: 'default' }, h: { mode: 'default' } }
    : null;
  /* 빵마켓의 하트 · 알림 · 장바구니 그룹이 실제로 내 세트로 교체됐는지 (우클릭 → 교체 라디오) */
  const buyApplied = comps.find(c => c.id === swaps['shop-buy'])?.name === '내 구매버튼 세트';
  /* 빵마켓용 새 버튼: 만든 뒤 빈 곳 우클릭 → '컴포넌트 배치'로 넣어야 화면에 생긴다 */
  const shopFeats = comps.filter(c => (c.bind || '').startsWith('빵마켓') && placed.includes(c.id));
  const placeable = comps.filter(c => (c.bind || '').startsWith('빵마켓') && !placed.includes(c.id));
  /* 교체 후보: 구매 버튼 그룹에서만 '내 구매버튼 세트', 다른 자리에선 세트 제외 */
  const swapComps = ctx?.slot?.id === 'shop-buy'
    ? comps.filter(c => c.name === '내 구매버튼 세트')
    : comps.filter(c => c.name !== '내 구매버튼 세트');

  return (
    <div className={'g4 win' + (page === 'gg' ? ' dark' : '')} ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="g4-bar">
        {onExit && <button className="g4-exit" onClick={onExit} title="돌아가기">{exitLabel || '✕ 만들기로'}</button>}
        <button className="g4-nav" aria-label="뒤로" disabled={!page} onClick={back}><svg viewBox="0 0 16 16" width="15"><path d="M10.5 3 5.5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <button className="g4-nav" aria-label="앞으로" disabled><svg viewBox="0 0 16 16" width="15"><path d="M5.5 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <button className={'g4-nav' + (spin ? ' spin' : '')} aria-label="새로고침" onClick={() => { setSpin(true); setTimeout(() => setSpin(false), 700); }}>
          <svg viewBox="0 0 16 16" width="15"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 1.8v3h-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button className="g4-nav home" aria-label="홈" title="홈으로" disabled={!page} onClick={goHome}>
          <svg viewBox="0 0 16 16" width="15"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
        </button>
        <input className="g4-url" placeholder="검색하거나 주소 입력" spellCheck="false" value={url} onChange={e => setUrl(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) say('시연용 브라우저예요 — YouTube · Google 아이콘으로 열어 보세요'); }} aria-label="주소" />
        <button className="g4-nav" aria-label="더 보기" onClick={() => say('빈 곳을 끌어 빈칸을 그려 보세요')}>⋯</button>
      </div>

      {!page && (
        <>
          <div className="g4-apps">
            {APPS.map(a => (
              <button key={a.t} className={'g4-app' + (bump === a.t ? ' bump' : '')} onClick={() => open(a)}>
                <span className="g4-tile">
                  {a.group
                    ? <span className="g4-grp">{a.group.map(([e]) => <i key={e}>{e}</i>)}</span>
                    : a.icon}
                </span>
                <span className="g4-nm">{a.t}</span>
              </button>
            ))}
            <button className="g4-app" onClick={() => setPlus(true)}>
              <span className="g4-tile"><span className="g4-plus">＋</span></span>
              <span className="g4-nm">만들기</span>
            </button>
          </div>
          <p className="g4-tip">빈 곳을 끌어 빈칸을 그리면 만들기가 시작돼요</p>
        </>
      )}

      {page === 'comp' && <Comp comps={comps} algos={algos} onComp={onComp} onAlgo={onAlgo} seed={compSeed} from={lastSite} />}

      {page === 'yt' && (
        <div className="g4-page yt-page" onContextMenu={onCtx}>
          <span className="g4-demo">시연용 재구성 — 실제 YouTube 아님</span>
          <Yt view={yt} setView={setYt} Chips={Chips} Slot={Slot} hasComps={comps.length > 0} mySearch={mySearch} />
        </div>
      )}
      {page === 'shop' && (
        <div className="g4-page" onContextMenu={onCtx}>
          <span className="g4-demo">시연용 가짜 쇼핑몰 — 실제 상품 · 가격 아님</span>
          <Shop set={buySet} applied={buyApplied} feats={shopFeats} Chips={Chips} Slot={Slot} mySearch={mySearch} say={say} />
        </div>
      )}
      {page === 'gg' && (
        <div className="g4-page gg-page" onContextMenu={onCtx}>
          <span className="g4-demo">시연용 재구성 — 결과는 실제 검색(판교 샌드위치 배달) 출처</span>
          <Gg view={gg} setView={setGg} Chips={Chips} Slot={Slot} hasComps={comps.length > 0} mySearch={mySearch} stockSlot={stockSlot} />
        </div>
      )}

      {box && !page && step === 'menu' && (
        <div className="g4-box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
          <div className="g4-chips">
            <button className="g4-ch" onClick={goContent}>콘텐츠 만들기</button>
            <button className="g4-ch" onClick={goComp}>컴포넌트 만들기</button>
          </div>
        </div>
      )}
      {box && !page && step !== 'menu' && (
        <div className="g4-box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
      )}

      {ctx && (
        <div className="g4-ctxwrap" onPointerDown={e => { if (e.target === e.currentTarget) setCtx(null); }} onContextMenu={e => { e.preventDefault(); setCtx(null); }}>
          <div className={'g4-ctx' + (page === 'gg' ? ' dark' : '')} style={{ left: ctx.x, top: ctx.y }}>
            {!ctx.pick ? (
              <>
                {trAlgo && <button className="act" onClick={() => { setCtx(null); say('터키어로 번역했어요 — 내 알고리즘이 맨 위에 둔 항목 (시연)'); }}>🇹🇷 터키어 번역<small>내 알고리즘</small></button>}
                {trAlgo && <hr />}
                <button onClick={() => { setCtx(null); back(); }}>뒤로</button>
                <button disabled>앞으로</button>
                <button onClick={() => { setCtx(null); setSpin(true); setTimeout(() => setSpin(false), 700); }}>새로고침</button>
                <hr />
                <button disabled>다른 이름으로 저장…</button>
                <button disabled>인쇄…</button>
                <hr />
                <button disabled>페이지 소스 보기</button>
                <hr />
                {ctx.mode === 'make' ? (
                  <button className="act" onClick={() => { const s = ctx.slot.label; setCtx(null); goComp(s); }}>
                    ＋ 컴포넌트 생성<small>{ctx.slot.label}</small>
                  </button>
                ) : ctx.mode === 'place' ? (
                  <button className="act" onClick={() => setCtx(c => ({ ...c, pick: true }))}>
                    🧩 컴포넌트 배치<small>이 화면에 넣기</small>
                  </button>
                ) : (
                  <button className="act" onClick={() => { if (swapComps.length) setCtx(c => ({ ...c, pick: true })); else { setAsk(ctx.slot); setCtx(null); } }}>
                    🔌 컴포넌트 교체<small>{ctx.slot.label}</small>
                  </button>
                )}
              </>
            ) : ctx.mode === 'place' ? (
              <>
                <b className="g4-ctx-h">컴포넌트 배치 — 이 화면에 넣기</b>
                {placeable.map(c => (
                  <button key={c.id} className="act" onClick={() => {
                    setPlaced(p => [...p, c.id]); setCtx(null);
                    dispatchEvent(new CustomEvent('blip:act', { detail: { label: `컴포넌트 배치 · ${c.name}`, kind: 'make', ctx: 'work' } }));
                    say(`‘${c.name}’ 버튼을 화면에 넣었어요`);
                  }}>✦ {c.name}</button>
                ))}
                {placeable.length === 0 && <button disabled>넣을 새 버튼이 없어요 — 재료에서 만들어 오세요</button>}
                <hr />
                <button className="act" onClick={() => { setCtx(null); goComp(); }}>＋ 새로 만들기</button>
              </>
            ) : (
              <>
                <b className="g4-ctx-h">‘{ctx.slot.label}’ — 무엇으로 보일까요?</b>
                <label className="g4-ctxr">
                  <input type="radio" name="g4-swap" checked={!swaps[ctx.slot.id]}
                    onChange={() => { setSwaps(s => { const n = { ...s }; delete n[ctx.slot.id]; return n; }); say('원래 모습 그대로예요'); }} />
                  <span className="g4-ctxr-b"><b>원래 컴포넌트</b><small>이 사이트가 주는 그대로</small></span>
                </label>
                {swapComps.map(c => (
                  <label key={c.id} className="g4-ctxr">
                    <input type="radio" name="g4-swap" checked={swaps[ctx.slot.id] === c.id}
                      onChange={() => {
                        setSwaps(s => ({ ...s, [ctx.slot.id]: c.id }));
                        dispatchEvent(new CustomEvent('blip:act', { detail: { label: `컴포넌트 교체 · ${ctx.slot.label} → ${c.name}`, kind: 'make', ctx: 'work' } }));
                        say(`‘${ctx.slot.label}’ → ‘${c.name}’으로 교체했어요`);
                      }} />
                    <span className="g4-ctxr-b">
                      <b><i>{CAT[c.k]?.e || '🧩'}</i>{c.name}</b>
                      {c.name === '내 구매버튼 세트' && buySet
                        ? <span className="g4-ctxr-prev"><i className="h">♡</i><i className="g" style={{ borderColor: buySet.gift.c, color: buySet.gift.c }}>🎁 {buySet.gift.t}</i><i className="b" style={{ background: buySet.buy.c }}>{buySet.buy.t}</i></span>
                        : c.bind ? <small>{c.bind}</small> : null}
                    </span>
                  </label>
                ))}
                <hr />
                <button className="act" onClick={() => { const s = ctx.slot.label; setCtx(null); goComp(s); }}>＋ 이 자리에 맞는 컴포넌트 만들기</button>
              </>
            )}
          </div>
        </div>
      )}

      {plus && (
        <div className="g4-folder" onClick={e => { if (e.target === e.currentTarget) setPlus(false); }}>
          <div className="g4-folder-card g4-ask">
            <b>무엇을 만들까요?</b>
            <div className="g4-chips tight">
              <button className="g4-ch sm" onClick={() => { setPlus(false); goContent(); }}>콘텐츠 만들기</button>
              <button className="g4-ch sm" onClick={() => { setPlus(false); goComp(); }}>컴포넌트 만들기</button>
            </div>
          </div>
        </div>
      )}

      {ask && (
        <div className="g4-folder" onClick={e => { if (e.target === e.currentTarget) setAsk(null); }}>
          <div className="g4-folder-card g4-ask">
            <b>아직 만들어둔 컴포넌트가 없어요</b>
            <p>‘{ask.label}’ 자리에 끼우려면 먼저 컴포넌트가 있어야 해요. 만들러 가시겠어요?</p>
            <div className="g4-chips tight">
              <button className="g4-ch sm" onClick={() => goComp(ask.label)}>만들러 가기</button>
              <button className="g4-ch sm plain" onClick={() => setAsk(null)}>나중에</button>
            </div>
          </div>
        </div>
      )}

      {folder && (
        <div className="g4-folder" onClick={e => { if (e.target === e.currentTarget) setFolder(null); }}>
          <div className="g4-folder-card">
            <b>{folder.t}</b>
            <div className="g4-folder-grid">
              {folder.group.map(([e, t]) => <span key={t} className="g4-app sm"><span className="g4-tile sm"><span className="g4-emo">{e}</span></span><span className="g4-nm">{t}</span></span>)}
            </div>
          </div>
        </div>
      )}

      {hint && <div className="g4-hint">{hint}</div>}
    </div>
  );
}
