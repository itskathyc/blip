// 버전 4 · 구매버튼 세트 설계기 — 전부 '하나의 피그마 캔버스'에서 (2026-12-09)
// · 용어 없이: 실제 버튼들이 그대로 놓이고, 누르면 '오른쪽 슬라이더'로 수정(모서리 둥글게 · 폰트 색깔 · 배경 색깔),
//   텍스트는 더블클릭해서 바꾼다. 버튼 하나하나에서 선이 뻗어 다음 단계(선물 · 결제 · 찜)를 잇는다.
// · 적용 전/후는 따로 띄우지 않는다 — 마지막 '확정'을 누르면 미리보기로 뜨고, 거기서 선반에 담는다.
import { useLayoutEffect, useRef, useState } from 'react';

const CARDS = ['현대카드', '국민카드', '카카오페이', '토스'];
const G_AT = { x: 630, y: 20 }, P_AT = { x: 630, y: 390 }, H_AT = { x: 630, y: 740 };
/* 슬라이더 값 → 색: 맨 왼쪽 흰색 — 무지개 — 맨 오른쪽 먹색 */
const col = v => { v = +v; return v <= 6 ? '#ffffff' : v >= 354 ? '#17181a' : `hsl(${v}, 72%, 46%)`; };
const SL = [['rv', '모서리 둥글게', 0, 26], ['fv', '폰트 색깔', 0, 360], ['bv', '배경 색깔', 0, 360]];

export default function BuyFlow(props) {
  const { onBack, onDone } = props;
  const cv = useRef(null), hR = useRef(null), gR = useRef(null), bR = useRef(null);
  /* 버튼 셋의 생김새: 텍스트 · 모서리 · 폰트색 · 배경색 (슬라이더 값) */
  const [st, setSt] = useState({
    h: { t: '♡', rv: 9, fv: 360, bv: 0 },
    g: { t: '선물하기', rv: 9, fv: 221, bv: 0 },
    b: { t: '구매하기', rv: 9, fv: 0, bv: 10 },
  });
  const [sel, setSel] = useState(null); // 누른 버튼 — 오른쪽에 슬라이더가 뜬다
  const [edit, setEdit] = useState(null); // 더블클릭해 텍스트 수정 중인 버튼
  const [pv, setPv] = useState(false); // '확정' → 적용 전/후 미리보기
  const [gNode, setGNode] = useState('dim'); // 선물하기 가지: dim | edit | default | custom
  const [pNode, setPNode] = useState(null); // 구매하기 가지 (선물이 이어지면 제안)
  const [hNode, setHNode] = useState(null); // ♡ 가지 (결제가 이어지면 제안)
  const [addr, setAddr] = useState('');
  const [loadBtn, setLoadBtn] = useState(false);
  const [card, setCard] = useState(null);
  const [limit, setLimit] = useState('');
  const [drawer, setDrawer] = useState('');
  const [an, setAn] = useState(null); // 각 버튼의 실제 위치 → 선의 출발점
  useLayoutEffect(() => {
    const r = cv.current?.getBoundingClientRect(); if (!r || !hR.current || !gR.current || !bR.current) return;
    const pt = el => { const b = el.getBoundingClientRect(); return { x: b.right - r.left + 3, y: b.top - r.top + b.height / 2 }; };
    setAn({ h: pt(hR.current), g: pt(gR.current), b: pt(bR.current) });
  }, [st, edit]);
  const btnStyle = k => {
    const s = st[k], bg = col(s.bv), fg = col(s.fv);
    return {
      background: bg, color: fg, borderRadius: +s.rv,
      border: bg === '#ffffff' ? `1.5px solid ${fg}` : '1.5px solid transparent',
      padding: k === 'h' ? '9px 13px' : '10px 16px',
      font: "700 13px/1 'Helvetica Neue', 'Apple SD Gothic Neo', sans-serif", cursor: 'pointer', whiteSpace: 'nowrap',
    };
  };
  const accent = k => { const s = st[k], bg = col(s.bv); return bg === '#ffffff' ? col(s.fv) : bg; };
  const gDone = gNode === 'default' || gNode === 'custom';
  const pDone = pNode === 'default' || pNode === 'custom';
  const hDone = hNode === 'default' || hNode === 'custom';
  const link = (which, how) => { // 하나가 이어지면 다음 가지를 제안
    if (which === 'g') { setGNode(how); if (!pNode) setPNode('dim'); }
    else if (which === 'p') { setPNode(how); if (!hNode) setHNode('dim'); }
    else setHNode(how);
  };
  const bind = [
    gNode === 'custom' ? `선물 주소 = ${addr.trim() || '직접 입력'}${loadBtn ? ' · 주소 불러오기 버튼' : ''}` : '선물 = 기본',
    pNode === 'custom' ? `결제 = ${card || '카드 미지정'}${limit.trim() ? ` · 한도 ${limit.trim()}` : ''}` : '결제 = 기본',
    hNode === 'custom' ? `찜 = ‘${drawer.trim() || '내 서랍'}’` : '찜 = 기본',
  ].join(' / ');
  const finish = () => { // 설계값을 구조로 저장 — 빵마켓(가짜 쇼핑몰)이 읽어 그대로 작동
    const data = {
      gift: { t: st.g.t, c: accent('g'), r: +st.g.rv },
      buy: { t: st.b.t, c: accent('b'), r: +st.b.rv },
      g: { mode: gNode, addr: addr.trim(), loadBtn },
      p: { mode: pNode, card, limit: limit.trim() },
      h: { mode: hNode, drawer: drawer.trim() },
    };
    try { localStorage.setItem('blip.g4.buyset', JSON.stringify(data)); } catch { /* 저장 못 해도 됨 */ }
    onDone(bind);
  };
  const wire = (a, b) => `M${a.x} ${a.y} C ${a.x + 70} ${a.y}, ${b.x - 70} ${b.y}, ${b.x} ${b.y}`;

  const Ask = ({ at, title, sub, onDef, onEdit }) => (
    <div className="g4f-ask" style={{ left: at.x, top: at.y }}>
      <b>{title}</b><small>{sub || '건드리지 않으면 기본으로 들어가요'}</small>
      <span><button className="g4-ch sm" onClick={onDef}>기본으로 연결</button>
      <button className="g4-ch sm" onClick={onEdit}>내가 수정</button></span>
    </div>
  );

  return (
    <div className="g4f">
      <div className="g4f-head">
        <button className="g4f-back" onClick={onBack} aria-label="돌아가기">‹</button>
        <b>내 구매버튼 세트</b><span className="g4c-by">또람 만듦 · 컴포넌트 — 전부 이 캔버스 안에서</span>
      </div>

      <div className="g4f-canvas" ref={cv}>
        <svg className="g4f-wire" viewBox="0 0 880 960" preserveAspectRatio="none" aria-hidden="true">
          {an && <>
            <path d={wire(an.g, { x: G_AT.x, y: G_AT.y + 70 })} />
            <circle cx={an.g.x} cy={an.g.y} r="3.5" /><circle cx={G_AT.x} cy={G_AT.y + 70} r="3.5" className="end" />
            {pNode && <>
              <path d={wire(an.b, { x: P_AT.x, y: P_AT.y + 70 })} />
              <circle cx={an.b.x} cy={an.b.y} r="3.5" /><circle cx={P_AT.x} cy={P_AT.y + 70} r="3.5" className="end" />
            </>}
            {hNode && <>
              <path d={wire(an.h, { x: H_AT.x, y: H_AT.y + 60 })} />
              <circle cx={an.h.x} cy={an.h.y} r="3.5" /><circle cx={H_AT.x} cy={H_AT.y + 60} r="3.5" className="end" />
            </>}
          </>}
        </svg>

        {/* 버튼 세트 — 용어 없이 실제 버튼 그대로. 누르면 선택, 더블클릭이면 텍스트 수정 */}
        <div className="g4f-node glass" style={{ left: 12, top: 40, width: 348 }}>
          <span className="g4f-row figma">
            {['h', 'g', 'b'].map(k => {
              const ref = k === 'h' ? hR : k === 'g' ? gR : bR;
              return edit === k ? (
                <input key={k} className="g4f-ed" autoFocus defaultValue={st[k].t} aria-label="버튼 텍스트"
                  onBlur={e => { const v = e.target.value.trim(); setSt(s => ({ ...s, [k]: { ...s[k], t: v || s[k].t } })); setEdit(null); }}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} />
              ) : (
                <button key={k} ref={ref} className={'part' + (sel === k ? ' sel' : '')} style={btnStyle(k)}
                  onClick={() => setSel(k)} onDoubleClick={() => { setSel(k); setEdit(k); }}>{st[k].t}</button>
              );
            })}
          </span>
          <small className="g4f-sub">버튼을 누르면 오른쪽에서 수정 · 텍스트는 더블클릭</small>
        </div>

        {/* 누른 버튼의 수정 — 오른쪽 슬라이더 */}
        {sel && (
          <div className="g4f-node" style={{ left: 378, top: 40, width: 218 }}>
            <span className="g4f-nh">‘{st[sel].t}’ 수정</span>
            {SL.map(([key, label, min, max]) => (
              <label key={key} className="g4f-sl">
                <small>{label}{key !== 'rv' && <i className="g4f-dot" style={{ background: col(st[sel][key]) }} />}</small>
                <input type="range" min={min} max={max} value={st[sel][key]} aria-label={label} className={key === 'rv' ? '' : 'hue'}
                  onChange={e => { const v = e.target.value; setSt(s => ({ ...s, [sel]: { ...s[sel], [key]: v } })); }} />
              </label>
            ))}
            <small className="g4f-sub">텍스트는 버튼을 더블클릭해서 바꿔요</small>
          </div>
        )}

        {/* 선물하기 → 받는 사람 · 기본 주소 (쪼개 재구성한 화면) */}
        <div className={'g4f-node' + (gNode === 'dim' ? ' dim' : '')} style={{ left: G_AT.x, top: G_AT.y, width: 238 }}>
          <span className="g4f-nh">🎁 {st.g.t} → 받는 사람 · 주소</span>
          {gNode === 'edit' ? (
            <div className="g4f-form">
              <input value={addr} spellCheck="false" placeholder="디폴트 주소 — 예) 느꾸맨 집, 서울 마포구 …" aria-label="디폴트 주소" onChange={e => setAddr(e.target.value)} />
              <button className={'g4-ch sm' + (loadBtn ? ' on' : '')} onClick={() => setLoadBtn(b => !b)}>＋ 주소 불러오기 버튼 만들기</button>
              <button className="g4c-make sm" onClick={() => link('g', 'custom')}>이대로 연결</button>
            </div>
          ) : (
            <div className="g4f-ui">
              <span className="g4f-part"><i>정보</i>받는 사람 <b>{gNode === 'custom' ? '느꾸맨' : '고르기'}</b></span>
              <span className="g4f-part"><i>입력</i>{gNode === 'custom' ? (addr.trim() || '직접 입력') : '주소 — 기본'}</span>
              {(gNode !== 'custom' || loadBtn) && <span className="g4f-part"><i>버튼</i>{gNode === 'custom' ? '주소 불러오기' : '대화방에서 선택'}</span>}
            </div>
          )}
          {gDone && <span className="g4f-ok">✓ {gNode === 'default' ? '기본 설정으로 들어가요' : `${addr.trim() || '직접 입력'}${loadBtn ? ' · 주소 불러오기 버튼' : ''}`}</span>}
        </div>
        {gNode === 'dim' && <Ask at={{ x: G_AT.x, y: G_AT.y + 196 }} title="연결할까요?" onDef={() => link('g', 'default')} onEdit={() => setGNode('edit')} />}

        {/* 구매하기 → 결제 설정 */}
        {pNode && (
          <>
            <div className={'g4f-node' + (pNode === 'dim' ? ' dim' : '')} style={{ left: P_AT.x, top: P_AT.y, width: 238 }}>
              <span className="g4f-nh">{st.b.t} → 결제 설정</span>
              {pNode === 'edit' ? (
                <div className="g4f-form">
                  <span className="g4f-cards">{CARDS.map(x => (
                    <button key={x} className={'g4-ch sm' + (card === x ? ' on' : '')} onClick={() => setCard(x)}>{x}</button>
                  ))}</span>
                  <input value={limit} spellCheck="false" placeholder="한도 — 예) 1회 100,000원" aria-label="결제 한도" onChange={e => setLimit(e.target.value)} />
                  <button className="g4c-make sm" onClick={() => link('p', 'custom')}>이대로 연결</button>
                </div>
              ) : (
                <div className="g4f-ui">
                  <span className="g4f-part"><i>결제</i>{pNode === 'custom' ? (card || '기본 결제') : '간편결제'}</span>
                  {pNode !== 'custom' && <span className="g4f-part"><i>결제</i>일반결제</span>}
                  <span className="g4f-part"><i>금액</i>총 결제 금액 <b>18,900원</b></span>
                  {pNode === 'custom' && limit.trim() && <span className="g4f-part"><i>규칙</i>한도 {limit.trim()}</span>}
                </div>
              )}
              {pDone && <span className="g4f-ok">✓ {pNode === 'default' ? '기본 결제로 들어가요' : `${card || '카드 미지정'}${limit.trim() ? ` · 한도 ${limit.trim()}` : ''}`}</span>}
            </div>
            {pNode === 'dim' && <Ask at={{ x: P_AT.x, y: P_AT.y + 186 }} title="다음 단계 — 연결할까요?" sub="늘 쓰는 카드 · 한도를 정할 수 있어요" onDef={() => link('p', 'default')} onEdit={() => setPNode('edit')} />}
          </>
        )}

        {/* ♡ → 찜 서랍 */}
        {hNode && (
          <>
            <div className={'g4f-node' + (hNode === 'dim' ? ' dim' : '')} style={{ left: H_AT.x, top: H_AT.y, width: 238 }}>
              <span className="g4f-nh">♡ → 찜 서랍</span>
              {hNode === 'edit' ? (
                <div className="g4f-form">
                  <input value={drawer} spellCheck="false" placeholder="서랍 이름 — 예) 빵서관" aria-label="찜 서랍 이름" onChange={e => setDrawer(e.target.value)} />
                  <button className="g4c-make sm" onClick={() => link('h', 'custom')}>이대로 연결</button>
                </div>
              ) : (
                <div className="g4f-ui">
                  <span className="g4f-part"><i>정보</i>담길 곳 <b>{hNode === 'custom' ? `‘${drawer.trim() || '내 서랍'}’` : '기본 찜 목록'}</b></span>
                </div>
              )}
              {hDone && <span className="g4f-ok">✓ {hNode === 'default' ? '기본 찜 목록' : `‘${drawer.trim() || '내 서랍'}’ 서랍으로`}</span>}
            </div>
            {hNode === 'dim' && <Ask at={{ x: H_AT.x, y: H_AT.y + 126 }} title="마지막 — 연결할까요?" sub="찜이 담길 서랍을 정할 수 있어요" onDef={() => link('h', 'default')} onEdit={() => setHNode('edit')} />}
          </>
        )}

        {gDone && pDone && hDone && (
          <div className="g4f-done" style={{ left: 12, top: 260, width: 348 }}>
            <b>구매버튼 세트가 완성됐어요</b>
            <small>{bind}</small>
            <button className="g4c-make sm" onClick={() => setPv(true)}>확정</button>
          </div>
        )}
      </div>

      {/* 확정 → 마지막 미리보기: 적용 전 / 적용 후를 여기서만 보여준다 */}
      {pv && (
        <div className="g4s-dim" onClick={e => { if (e.target === e.currentTarget) setPv(false); }}>
          <div className="g4s-sheet g4f-pv">
            <b>미리보기 — 빵마켓에 끼우면</b>
            <small className="g4f-sub">적용 전</small>
            <span className="g4m-ui"><i className="mi-sq">♡</i><i className="mi-sq">🔔</i><i className="mi-main">🛒 장바구니 담기</i></span>
            <small className="g4f-sub">적용 후</small>
            <span className="g4m-ui">{['h', 'g', 'b'].map(k => <i key={k} style={btnStyle(k)}>{st[k].t}</i>)}</span>
            <small className="g4f-sub">{bind}</small>
            <span className="g4m-tools">
              <button className="g4c-make sm" onClick={finish}>선반에 담기</button>
              <button className="g4-ch sm" onClick={() => setPv(false)}>더 다듬기</button>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
