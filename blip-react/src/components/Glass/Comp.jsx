// 버전 4 · 컴포넌트 생산 페이지 (2026-12-09) — 목적 · 결과 없음. 탭은 '재료'와 'LIBRARY' 둘뿐.
// 재료 = 컴포넌트(UI 교체) · 알고리즘(행동 규칙)을 직접 만드는 화면.
// LIBRARY = 상황별 둘러보기: '무슨 상황'이 탭으로 뜨고, 거기서 쓸 수 있는 타인의 생산물이 제안된다.
// 껍데기와 바인딩은 분리 — 타인의 컴포넌트(껍데기)를 가져와도 끼우는 데이터는 내 것.
import { useState } from 'react';
import BuyFlow from './BuyFlow';
import Mat from './Mat';

/* 부품 카탈로그: 행동 공간이 좁다 — 이름(내 의도)이 정해진 부품에 끼워진다 */
export const CAT = {
  search: { e: '🔍', t: '내 검색창', m: /검색|서치|찾/ },
  save: { e: '🔖', t: '모으기 버튼', m: /저장|담|모으|수집|스크랩|위시/ },
  rate: { e: '★', t: '별점 붙이기', m: /별점|평가|점수|랭킹/ },
  check: { e: '✓', t: '체크리스트', m: /체크|리스트|확인|기준/ },
  pin: { e: '📍', t: '지도에 꽂기', m: /지도|핀|위치|어디/ },
  buy: { e: '🛒', t: '구매버튼 세트', m: /구매|장바구니|선물|결제/ },
  nav: { e: '🧭', t: '네비바', m: /네비|메뉴|햄버거/ },
};
export const infer = t => Object.entries(CAT).find(([, c]) => c.m.test(t))?.[0] || 'save';

/* 알고리즘: 'A를 하면 a가 나와야 한다' 꼴의 행동 규칙 */
export const RULE_RE = /하면|했을 때|하더라도|떠야|나와야|순서|맨 ?위|첫 ?(검색 ?)?결과/;
export const splitRule = t => {
  const m = t.match(/(.*?(?:하면|했을 때|하더라도))\s*(.*)/);
  return m ? [m[1], m[2] || '…'] : ['늘', t];
};
/* 하프반형: 회사를 추론할 수 없는 검색이 있어 폴백 없이는 성립하지 않는다 */
export const needsFallback = t => /검색/.test(t) && /증시|주가|회사/.test(t);

/* LIBRARY — 상황별 둘러보기 (시연용 카탈로그: 개념 문서의 예시들) */
const LIB = [
  { id: 'shop', e: '🛍️', t: '쇼핑할 때', items: [
    { kind: 'comp', k: 'buy', flow: 'buy', name: '내 구매버튼 세트', by: '또람', d: '구매하기 · 장바구니 · 선물하기 — 어떤 쇼핑사이트에서도 레거시 구매버튼 대신 이 세트가 뜬다. 들어가서 Before / After로 직접 설계해요.' },
    { kind: 'comp', k: 'save', name: '위시리스트에 모으기', by: '빵모자', d: '마음에 든 것을 어디서든 한 서랍으로.', bind: '서랍 = 내 위시리스트' },
  ] },
  { id: 'search', e: '🔍', t: '검색할 때', items: [
    { kind: 'algo', name: '검색하면 첫 결과는 그 제품을 만든 회사의 증시정보', short: '첫 결과는 만든 회사의 증시', by: '하프반', d: '무엇을 검색하든 첫 자리에 그 제품을 만든 회사의 시세가 먼저 뜬다.' },
    { kind: 'comp', k: 'search', name: '내 검색창', by: '나', d: '<search> 태그가 있으면 늘 <search-by-me>로 — 자리와 기능은 그대로, 껍데기만 내 것.' },
  ] },
  { id: 'rclick', e: '🖱️', t: '우클릭할 때', items: [
    { kind: 'algo', name: '우클릭하면 맨 위는 터키어 번역', short: '맨 위는 터키어 번역', by: '메르베', d: '복사 · 붙여넣기보다 먼저 — 우클릭 메뉴 맨 위에 언제나 ‘터키어 번역’.' },
  ] },
  { id: 'navi', e: '🧭', t: '돌아다닐 때', items: [
    { kind: 'comp', k: 'nav', name: '다 꺼낸 네비바', by: '할머니', d: '햄버거 버튼 없이 — 메뉴가 늘 전부 밖에 나와 있는 네비바.' },
  ] },
];

export default function Comp(props) {
  const { comps, algos, onComp, onAlgo, seed, from } = props;
  const [tab, setTab] = useState('mat'); // mat 재료 · lib LIBRARY
  const [kind, setKind] = useState('comp'); // comp 컴포넌트 · algo 알고리즘
  const [rule, setRule] = useState('');
  const [fb, setFb] = useState(null); // 성립 안 될 때 고른 폴백
  const [sit, setSit] = useState('shop');
  const [opening, setOpening] = useState(null); // LIBRARY에서 폴백을 정하는 중인 항목
  const [design, setDesign] = useState(false); // 구매버튼 세트 설계기 (Before/After → 흐름 연결)

  const hasComp = n => comps.some(c => c.name === n);
  const hasAlgo = n => algos.some(a => a.name === n);
  const ruleOk = RULE_RE.test(rule);
  const nf = needsFallback(rule);
  const [trig, res] = ruleOk ? splitRule(rule) : ['', ''];

  const makeAlgo = () => {
    if (!ruleOk || (nf && !fb)) return;
    onAlgo({ name: rule.trim(), trig, res, needsFb: nf }, nf ? fb : null);
    setRule(''); setFb(null);
  };
  const getLib = it => {
    if (it.kind === 'comp') { onComp(it.name, it.k, it.bind || ''); return; }
    const f = needsFallback(it.name);
    if (f && opening !== it.name) { setOpening(it.name); setFb(null); return; } // 가져오기 전에 성립 검증
    if (f && !fb) return;
    const [t, r] = splitRule(it.name);
    onAlgo({ name: it.name, trig: t, res: r, needsFb: f }, f ? fb : null);
    setOpening(null); setFb(null);
  };

  return (
    <div className="g4c">
      <div className="g4c-top">
        <span className="g4c-brand"><i>B</i>컴포넌트</span>
        <nav className="g4c-nav">
          <button className={tab === 'mat' ? 'on' : ''} onClick={() => setTab('mat')} aria-current={tab === 'mat' ? 'page' : undefined}>재료</button>
          <button className={tab === 'lib' ? 'on' : ''} onClick={() => setTab('lib')} aria-current={tab === 'lib' ? 'page' : undefined}>LIBRARY</button>
        </nav>
      </div>

      {tab === 'mat' && !design && (
        <div className="g4c-mat">
          <div className="g4c-seg" role="tablist">
            <button className={kind === 'comp' ? 'on' : ''} onClick={() => setKind('comp')}>컴포넌트</button>
            <button className={kind === 'algo' ? 'on' : ''} onClick={() => setKind('algo')}>알고리즘</button>
          </div>
          <p className="g4c-def">{kind === 'comp'
            ? '정의하고 적용하면, 어떤 사이트에 들어가도 레거시 웹의 그 자리가 내 컴포넌트로 교체된다.'
            : '‘A를 하면 a가 나와야 한다’ — 컴포넌트 이상의 UX. 화면이 아니라 행동의 규칙을 정한다.'}</p>

          {kind === 'comp' ? (
            /* 피그마 프로토타입식 캔버스: 상황 입력 · 방금 본 사이트 · 내가 만든 것 → 생김새 확인 → 만들기 */
            <Mat seed={seed} from={from} made={comps.map(c => ({ id: c.id, name: c.name, e: CAT[c.k]?.e || '🧩' }))}
              onComp={(n, k, b) => onComp(n, k || infer(n), b)} onBuyFlow={() => setDesign(true)} />
          ) : (
            <div className="g4c-card">
              <label className="g4c-field"><span className="g4c-k">규칙 — ‘…하면 …나와야 한다’ 꼴로</span>
                <input className="g4c-name" value={rule} placeholder="예) 검색하면 첫 결과는 그 제품을 만든 회사의 증시정보" spellCheck="false"
                  onChange={e => { setRule(e.target.value); setFb(null); }} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) makeAlgo(); }} />
              </label>
              {ruleOk && <span className="g4-rule"><i>{trig}</i><em>→</em><i>{res}</i></span>}
              {nf && (
                <div className="g4c-verify">
                  <p className="g4-warn">⚠ 성립이 안 됩니다 — ‘파리 날씨’처럼 <b>만든 회사를 추론할 수 없는 검색</b>에선 첫 결과를 정할 수 없어요. 그 경우를 정해 주세요.</p>
                  <div className="g4-chips tight">
                    <button className={'g4-ch sm' + (fb === 'card' ? ' on' : '')} onClick={() => setFb('card')}>‘회사 없음’ 카드 보여주기</button>
                    <button className={'g4-ch sm' + (fb === 'pass' ? ' on' : '')} onClick={() => setFb('pass')}>일반 결과 그대로 두기</button>
                  </div>
                </div>
              )}
              <button className="g4c-make" disabled={!ruleOk || (nf && !fb)} onClick={makeAlgo}>규칙 만들기</button>
            </div>
          )}

          {algos.length > 0 && kind === 'algo' && (
            <div className="g4c-mine"><span className="g4c-k">내가 만든 규칙</span>
              {algos.map(a => <span key={a.id} className="g4-comp shelf algo"><i>⚙</i>{a.name.length > 26 ? a.name.slice(0, 26) + '…' : a.name}</span>)}
            </div>
          )}
        </div>
      )}

      {design && (
        <BuyFlow onBack={() => setDesign(false)}
          onDone={b => { onComp('내 구매버튼 세트', 'buy', b); setDesign(false); }} />
      )}
      {tab === 'lib' && !design && (
        <div className="g4c-lib">
          <div className="g4c-sits">{LIB.map(s => (
            <button key={s.id} className={'g4c-sit' + (sit === s.id ? ' on' : '')} onClick={() => { setSit(s.id); setOpening(null); setFb(null); }}>
              <i>{s.e}</i>{s.t}
            </button>
          ))}</div>
          <div className="g4c-grid">
            {LIB.find(s => s.id === sit).items.map(it => {
              const got = it.kind === 'comp' ? hasComp(it.name) : hasAlgo(it.name);
              const verifying = opening === it.name;
              return (
                <div key={it.name} className="g4c-item">
                  <span className="g4c-item-h"><i>{it.kind === 'comp' ? (CAT[it.k]?.e || '🧩') : '⚙'}</i><b>{it.short || it.name}</b></span>
                  <span className="g4c-by">{it.by} 만듦 · {it.kind === 'comp' ? '컴포넌트' : '알고리즘'}</span>
                  <p>{it.d}</p>
                  {it.bind && <small className="g4c-bindnote">바인딩: {it.bind} — 껍데기만 공유돼요</small>}
                  {verifying && (
                    <div className="g4c-verify">
                      <p className="g4-warn">⚠ 성립이 안 됩니다 — 회사를 추론할 수 없는 검색의 경우를 정해야 가져올 수 있어요.</p>
                      <div className="g4-chips tight">
                        <button className={'g4-ch sm' + (fb === 'card' ? ' on' : '')} onClick={() => setFb('card')}>‘회사 없음’ 카드</button>
                        <button className={'g4-ch sm' + (fb === 'pass' ? ' on' : '')} onClick={() => setFb('pass')}>일반 결과 그대로</button>
                      </div>
                    </div>
                  )}
                  {got
                    ? <span className="g4c-got">✓ 내 선반에 있어요</span>
                    : it.flow
                      ? <button className="g4c-get" onClick={() => setDesign(true)}>설계하기</button>
                      : <button className="g4c-get" disabled={verifying && !fb} onClick={() => getLib(it)}>{verifying ? '이대로 가져오기' : '가져오기'}</button>}
                </div>
              );
            })}
          </div>
          <p className="g4c-demo">시연용 카탈로그 — 실제 사용자 · 서비스 아님</p>
        </div>
      )}
    </div>
  );
}
