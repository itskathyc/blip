// 버전 4 · 재료(컴포넌트) 캔버스 (2026-12-09) — 화면 가로폭을 넓게 쓰는 피그마식 캔버스.
// 윗줄 세 패널: ① 상황 입력 ② 방금 본 사이트로부터 ③ 내가 만든 것
// 아랫줄: 확인(용어 없이 실제 생김새로 — 통 그룹 / 버튼 하나 이미지로 고름) → 만들기 노드.
import { useEffect, useState } from 'react';

const COLORS = ['#f04646', '#17181a', '#2f6fed', '#2e7d4f', '#f5a623'];
/* 미리 정의된 자리 — 들어오면 바로 제안되는 버튼들 */
const SUGS = ['구매하기 버튼', '햄버거 버튼 속 재료를 밖으로', '검색창', '좋아요 버튼', '별점 줄'];
/* 빵마켓에 '새로 넣는' 버튼 — 만들면 우클릭 '컴포넌트 배치'로 화면에 넣는다 */
export const FEATS = ['할인가능한 방법 알아보기', '브랜드 대표 인터뷰 보러가기', '리뷰 사진만 모아보기', '원재료 · 알레르기 한눈에', '재구매 주기 알림 받기'];
const FEAT_RE = /할인|인터뷰|리뷰 사진|원재료|알레르기|재구매/;
/* 방금 본 사이트 → 그 사이트에서 바꿀 만한 자리 */
const SITE_SUGS = {
  '빵마켓': ['구매하기 버튼', '배송비', '별점 줄', '검색창'],
  'YouTube': ['구독 버튼', '좋아요 버튼', '저장 버튼', '검색창'],
  'Google': ['검색창'],
};
/* 햄버거를 밖으로 꺼냈을 때 고르는 네비바 디자인 5 */
const NAVS = [
  { id: 'row', t: '한 줄로 다 꺼냄' },
  { id: 'icon', t: '아이콘 + 라벨' },
  { id: 'two', t: '큰 글씨 두 줄' },
  { id: 'bottom', t: '아래 고정 바' },
  { id: 'rail', t: '옆 고정 레일' },
];
const MENU = ['홈', '빵 지도', '빵서관', '리뷰', '설정'];
const ICONS = [['🏠', '홈'], ['🗺️', '지도'], ['📚', '빵서관'], ['✍️', '리뷰'], ['⚙️', '설정']];

/* 자리 사전 (시연): 질의 · 캡처 · 우클릭 슬롯 → 실제 생김새 조각 [모양, 내용] */
const TARGETS = [
  [/구매|장바구니|하트|알림|buy/i, { label: '구매 버튼 영역', group: true, ui: [['sq', '♡'], ['sq', '🔔'], ['main', '🛒 장바구니 담기']], one: ['main', '장바구니 담기'], core: '장바구니 담기', buyFlow: true }],
  [/햄버거|네비|메뉴|밖으로/i, { label: '네비게이션 바', nav: true, ui: [['sq', '☰']], core: '메뉴' }],
  [/좋아요|like/i, { label: '좋아요 버튼', group: true, ui: [['pill', '👍 1.2만'], ['pill', '👎']], one: ['pill', '👍 좋아요'], core: '👍 좋아요' }],
  [/검색|search/i, { label: '검색창', ui: [['inp', '검색어를 입력해주세요']], core: '검색' }],
  [/배송/i, { label: '배송비 줄', ui: [['txt2', '배송비 3,000원 (4만원 이상 무료)']], core: '배송비' }],
  [/저장|save/i, { label: '저장 버튼', ui: [['pill', '🔖 저장']], core: '저장' }],
  [/별점|리뷰|rate/i, { label: '별점 줄', ui: [['txt', '★ 4.8 · 리뷰 1,204']], core: '★ 4.8' }],
  [/구독/i, { label: '구독 버튼', ui: [['main', '구독']], core: '구독' }],
  [/공유/i, { label: '공유 버튼', ui: [['pill', '↗ 공유']], core: '공유' }],
];
const find = q => {
  if (FEATS.includes(q) || FEAT_RE.test(q)) return { label: q, add: true, ui: [['feat', '✦ ' + q]], core: q };
  const hit = TARGETS.find(([re]) => re.test(q));
  return hit ? hit[1] : { label: q, ui: [['pill', q]], core: q };
};
/* 미니 렌더 — 용어가 아니라 그 컴포넌트의 생김새를 그대로 */
const Mini = ({ parts }) => (
  <span className="g4m-ui">{parts.map(([k, t], i) => <i key={i} className={'mi-' + k}>{t}</i>)}</span>
);

export default function Mat(props) {
  const { seed, onComp, onBuyFlow, made = [], from } = props;
  const [q, setQ] = useState(seed || '');
  const [cap, setCap] = useState(false); // 캡처를 붙였나
  const [target, setTarget] = useState(null); // 확인 노드
  const [pick, setPick] = useState(null); // 'group' | 'one' | 'nav'
  const [name, setName] = useState('');
  const [t, setT] = useState(''); // 버튼 텍스트
  const [c, setC] = useState('#17181a');
  const [nav, setNav] = useState(null); // 고른 네비바 디자인
  const [when, setWhen] = useState(''); // 이 컴포넌트를 언제 띄울까
  const [skip, setSkip] = useState(''); // 언제 띄우지 말까
  const understand = text => {
    const tg = find((text || '').trim() || '구매버튼');
    setTarget(tg); setPick(null); setNav(null); setWhen(''); setSkip('');
    setName(tg.add ? tg.label : '내 ' + tg.label); setT(tg.core || tg.label);
  };
  useEffect(() => { if (seed) { setQ(seed); understand(seed); } }, [seed]);
  const go = s => { setQ(s); setCap(false); understand(s); };
  const make = () => {
    if (!name.trim()) return;
    const bind = pick === 'nav'
      ? `자리 = 네비게이션 바 · 디자인 ‘${NAVS.find(d => d.id === nav)?.t}’ · 숨은 메뉴 5개 밖으로`
      : target.add
        ? `빵마켓 상품 페이지 · 새 버튼${t.trim() ? ` · 텍스트 ‘${t.trim()}’` : ''}`
        : `자리 = ${target.label} · ${target.group ? (pick === 'one' ? '버튼 하나만' : '통으로 그룹 전체') : '이 자리 그대로'}${t.trim() ? ` · 텍스트 ‘${t.trim()}’` : ''}`;
    const rules = `${when.trim() ? ` · 띄울 때 ‘${when.trim()}’` : ''}${skip.trim() ? ` · 안 띄울 때 ‘${skip.trim()}’` : ''}`;
    onComp(name.trim(), null, bind + rules);
    setQ(''); setCap(false); setTarget(null); setPick(null); setNav(null); setWhen(''); setSkip('');
  };
  /* 노출 규칙 — 컴포넌트를 언제 띄우고, 언제 띄우지 않을지 */
  const WhenCtl = (
    <>
      <small className="g4c-k">이 컴포넌트를 언제 띄울까요?</small>
      <input className="g4m-q" value={when} spellCheck="false" aria-label="언제 띄울까요" placeholder="예) 쇼핑몰에서 빵 살 때" onChange={e => setWhen(e.target.value)} />
      <small className="g4c-k">언제 띄우지 말까요?</small>
      <input className="g4m-q" value={skip} spellCheck="false" aria-label="언제 띄우지 말까요" placeholder="예) 선물 고르는 중일 땐 말고" onChange={e => setSkip(e.target.value)} />
    </>
  );

  return (
    <div className="g4m">
      <svg className="g4m-wire" viewBox="0 0 880 620" preserveAspectRatio="none" aria-hidden="true">
        {target && <><path d="M162 268 L 162 310" /><circle cx="162" cy="268" r="3.5" /><circle cx="162" cy="310" r="3.5" className="end" /></>}
        {target && pick && !(target.buyFlow && pick === 'group') && <><path d="M312 380 L 330 380" /><circle cx="312" cy="380" r="3.5" /><circle cx="330" cy="380" r="3.5" className="end" /></>}
      </svg>

      {/* ① 상황 입력 */}
      <div className="g4f-node glass g4m-n" style={{ left: 12, top: 20, width: 300 }}>
        <span className="g4f-nh">상황 입력</span>
        <input className="g4m-q" value={q} spellCheck="false" placeholder="예) 구매버튼 — 치거나, 상황을 적어 주세요" aria-label="상황 입력"
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) understand(q); }} />
        <span className="g4m-tools">
          <button className="g4-ch sm" onClick={() => { setQ('구매버튼'); setCap(true); understand('구매버튼'); }}>📎 캡처 붙이기</button>
          <button className="g4-ch sm" onClick={() => understand(q)}>찾기</button>
        </span>
        <small className="g4c-k">이런 자리부터</small>
        <span className="g4m-sug">{SUGS.map(s => <button key={s} className="g4-ch sm" onClick={() => go(s)}>{s}</button>)}</span>
        {cap && <img className="g4m-cap" src="/g4/buy-before.png" alt="붙인 캡처 — 레거시 구매 버튼" />}
      </div>

      {/* ② 방금 본 사이트로부터 */}
      <div className="g4f-node glass g4m-n" style={{ left: 330, top: 20, width: 260 }}>
        <span className="g4f-nh">방금 본 사이트로부터</span>
        {from ? (
          <>
            <span className="g4m-site">{from === '빵마켓' ? '🛍️' : from === 'YouTube' ? '▶' : '🔍'} {from}</span>
            <span className="g4m-sug">{(SITE_SUGS[from] || []).map(s => <button key={s} className="g4-ch sm" onClick={() => go(s)}>{s}</button>)}</span>
          </>
        ) : (
          <small className="g4m-hint">레거시 웹을 열어 보고 오거나, 그 자리에서 우클릭해 들어오면 바로 알아봐요</small>
        )}
        <small className="g4c-k">빵마켓에 새로 넣기</small>
        <span className="g4m-sug">{FEATS.map(s => <button key={s} className="g4-ch sm" onClick={() => go(s)}>{s}</button>)}</span>
      </div>

      {/* ③ 내가 만든 것 */}
      <div className="g4f-node glass g4m-n" style={{ left: 608, top: 20, width: 260 }}>
        <span className="g4f-nh">내가 만든 것</span>
        {made.length ? (
          <span className="g4m-sug">{made.map(m => <span key={m.id} className="g4-comp shelf"><i>{m.e}</i>{m.name}</span>)}</span>
        ) : (
          <small className="g4m-hint">아직 없어요 — 상황을 입력해 첫 컴포넌트를 만들어 보세요</small>
        )}
      </div>

      {/* 확인 — 용어 없이, 찾은 컴포넌트의 생김새를 그대로 보여주고 고른다 */}
      {target && (
        <div className="g4f-node g4m-n" style={{ left: 12, top: 310, width: 300 }}>
          <span className="g4f-nh">확인 — {target.label}</span>
          {!pick && (target.add ? (
            <div className="g4m-askrow">
              <Mini parts={target.ui} />
              <p>자리를 바꾸는 게 아니라 <b>빵마켓에 새로 넣는 버튼</b>이에요 — 이대로 만들까요?</p>
              <span><button className="g4-ch sm" onClick={() => setPick('one')}>네, 새 버튼</button></span>
            </div>
          ) : target.nav ? (
            <div className="g4m-askrow">
              <Mini parts={target.ui} />
              <p>메뉴 5개(홈 · 빵 지도 · 빵서관 · 리뷰 · 설정)가 <b>이 버튼 속에</b> 숨어 있어요 — 밖으로 꺼낼까요?</p>
              <span><button className="g4-ch sm" onClick={() => setPick('nav')}>다 꺼내기</button></span>
            </div>
          ) : target.group ? (
            <div className="g4m-askrow">
              <p>어디까지 바꿀까요?</p>
              <button className="g4m-opt" onClick={() => { setPick('group'); if (target.buyFlow) onBuyFlow(); }}>
                <Mini parts={target.ui} />
                <small>통으로 — 그룹 전체</small>
              </button>
              <button className="g4m-opt" onClick={() => setPick('one')}>
                <Mini parts={[target.one]} />
                <small>이 버튼 하나만</small>
              </button>
            </div>
          ) : (
            <div className="g4m-askrow">
              <Mini parts={target.ui} />
              <p>이 모습 그대로 찾았어요 — 바꿀까요?</p>
              <span><button className="g4-ch sm" onClick={() => setPick('one')}>이대로 바꾸기</button></span>
            </div>
          ))}
          {pick && (
            <>
              <Mini parts={pick === 'one' && target.one ? [target.one] : target.ui} />
              <span className="g4f-ok">✓ {pick === 'nav' ? '재료를 밖으로 — 디자인을 고르세요' : target.group ? (pick === 'one' ? '이 버튼 하나만 바꾸기' : '통으로 그룹 전체 바꾸기') : '이 자리 바꾸기'}</span>
            </>
          )}
        </div>
      )}

      {/* 네비바 디자인 5 — 햄버거 속 재료를 밖으로 */}
      {target && pick === 'nav' && (
        <div className="g4f-node g4m-n" style={{ left: 330, top: 300, width: 250 }}>
          <span className="g4f-nh">네비바 디자인 5</span>
          <div className="g4m-navs">
            {NAVS.map(d => (
              <button key={d.id} className={'g4m-navo' + (nav === d.id ? ' on' : '')}
                onClick={() => { setNav(d.id); setName('다 꺼낸 네비바 — ' + d.t); }}>
                <small>{d.t}</small>
                <span className={'g4m-navp ' + d.id}>
                  {d.id === 'icon'
                    ? ICONS.map(([e, m]) => <i key={m}>{e} {m}</i>)
                    : (d.id === 'two' ? MENU.slice(0, 4) : MENU).map(m => <i key={m}>{m}</i>)}
                </span>
              </button>
            ))}
          </div>
          <input className="g4m-q" value={name} spellCheck="false" aria-label="컴포넌트 이름" placeholder="이름" onChange={e => setName(e.target.value)} />
          {WhenCtl}
          <button className="g4c-make sm" disabled={!nav || !name.trim()} onClick={make}>만들기</button>
        </div>
      )}

      {/* 만들기 노드 — 선으로 이어진다 */}
      {target && pick && pick !== 'nav' && (
        <div className="g4f-node g4m-n" style={{ left: 330, top: 340, width: 230 }}>
          <span className="g4f-btn" style={{ background: c }}>{t.trim() || target.core}</span>
          <input className="g4m-q" value={t} spellCheck="false" aria-label="버튼 텍스트" placeholder="버튼 텍스트" onChange={e => setT(e.target.value)} />
          <span className="g4f-sws">{COLORS.map(x => <button key={x} className={'g4f-sw' + (c === x ? ' on' : '')} style={{ background: x }} aria-label={'색 ' + x} onClick={() => setC(x)} />)}</span>
          <input className="g4m-q" value={name} spellCheck="false" aria-label="컴포넌트 이름" placeholder="이름" onChange={e => setName(e.target.value)} />
          {WhenCtl}
          <button className="g4c-make sm" disabled={!name.trim()} onClick={make}>만들기</button>
        </div>
      )}
    </div>
  );
}
