/* 필터 설계 (12-16) — 필터 하나를 '선언 한 문장 + 화면(프레임) + 연결(프로토타입) + 흐름(워크플로)'으로 설계하는 앱.
   · 선언: [화면 유형]의 [부분]에서 [기준 요소] 옆에 [새 요소]를 [동작] — 빈칸은 GUI(드롭다운 · 캔버스에서 짚기), 안 되면 오른쪽 에이전트에게 말로
   · 동작 3가지: 표시 조건 · 요소 삽입 · 값 변환
   · 적용 대상은 사이트가 아니라 화면 유형(쇼핑몰 · 메신저 …) — 쿠팡 · W컨셉은 미리보기 샘플일 뿐
   · 요소 삽입이면: 누르면 어떤 화면이 뜨고(대상 화면) 어떤 정보가 채워지는지(데이터 연결)까지 여기서 정함
   · 저장하면 실제 화면(쿠팡 상세 등)이 이 설계대로 동작 — localStorage blip.g7.fd + 'blip:fdesign' */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/* ── 설계 데이터 ── */
export const VERB = [['show', '표시 조건', '조건에 맞는 것만 보여요'], ['insert', '요소 삽입', '화면에 버튼 · 라벨을 더해요'], ['map', '값 변환', '보이는 값을 바꿔 보여줘요']];
export const SCOPE = {
  shop: { t: '쇼핑몰', parts: { list: '상품 목록', detail: '상품 상세', cart: '장바구니' }, samples: ['쿠팡', 'W컨셉'] },
  chat: { t: '메신저', parts: { room: '대화방', list: '대화 목록' }, samples: ['카카오톡', '문자'] },
  stay: { t: '숙소 예약', parts: { list: '숙소 목록', detail: '숙소 상세' }, samples: ['아고다', '에어비앤비'] },
  map: { t: '지도', parts: { list: '장소 목록', detail: '장소 상세' }, samples: ['구글 지도', '네이버 지도'] },
  video: { t: '영상', parts: { feed: '피드', watch: '영상 보기' }, samples: ['유튜브', '인스타그램'] },
};
export const ANCHOR = { buy: '구매 버튼', price: '가격', title: '상품명', photo: '사진' };
export const POS = { right: '오른쪽', left: '왼쪽', below: '아래 줄' };
export const SRC = {
  to: { t: '받는 사람', ops: { room: '단톡방 · 1/8 생일파티 참여자', unpaid: '엑셀 · 입금자 명단의 미입금자', contacts: '연락처 전체', manual: '직접 입력' } },
  item: { t: '상품', ops: { page: '이 페이지의 상품 (이름 · 사진 · 가격)' } },
  qty: { t: '수량', ops: { page: '상세 페이지에서 고른 수량', one: '1개 고정' } },
  msg: { t: '메시지 카드', ops: { ctx: '맥락으로 자동 작성 (에이전트)', tpl: '템플릿 · 생일 축하', blank: '빈칸' } },
  addr: { t: '배송지', ops: { them: '받는 사람이 직접 입력 (카톡 링크)', me: '내 주소로' } },
  pay: { t: '결제', ops: { site: '원래 사이트 결제', later: '나중에 결제' } },
};
/* 🔌 연결 (MCP) (12-16): 버튼 · 변환이 실제로 무엇으로 일하는지. 적용 범위는 이름이 아니라 연결이 정함 —
   연결이 필요로 하는 값(needs)을 그 화면 유형이 주면(PROVIDES) 적용 가능 */
export const MCPS = {
  site: { t: '이 사이트 기본 기능', ico: '🛒', sub: '그 사이트의 구매 · 배송', needs: ['구매/배송'], tool: 'checkout', args: ['상품', '수량', '받는 사람'] },
  errand: { t: '심부름 대행', ico: '🛵', sub: '가게에서 사서 가져다줌', needs: ['물건|가게'], tool: 'create_errand', args: ['물건 · 가게', '받는 사람', '배송지'] },
  kakao: { t: '카카오톡 보내기', ico: '💬', sub: '메시지 · 링크 보내기', needs: [], tool: 'send_message', args: ['받는 사람', '메시지'] },
  fx: { t: '환율', ico: '💱', sub: '실시간 환율 · 세금', needs: ['가격'], tool: 'convert_currency', args: ['가격', '통화'] },
  cal: { t: '캘린더', ico: '📅', sub: '내 일정 비교', needs: ['날짜 표현'], tool: 'check_free', args: ['날짜 · 시간'] },
  agent: { t: '에이전트', ico: '✦', sub: '오른쪽 LLM에게 맡김', needs: [], tool: 'ask', args: ['이 화면'] },
};
export const PROVIDES = { shop: ['물건', '가격', '구매/배송'], map: ['가게', '장소', '가격'], stay: ['가격', '장소'], chat: ['사람', '날짜 표현'], video: ['콘텐츠'] };
export const fitsScope = (mcp, scope) => (MCPS[mcp]?.needs || []).every(n => n.split('|').some(x => (PROVIDES[scope] || []).includes(x)));
const lack = (mcp, scope) => (MCPS[mcp]?.needs || []).filter(n => !n.split('|').some(x => (PROVIDES[scope] || []).includes(x))).map(n => n.replace('|', ' · '));
// 이 화면 유형을 가능하게 해주는 다른 연결 (✗ 옆 힌트) — 필터 성격에 맞는 연결만 (삽입 → 심부름 / 변환 → 환율 · 캘린더)
const ENABLE = { insert: ['errand'], map: ['fx', 'cal'], show: [] };
export const enablerOf = (scope, verb = 'insert') => (ENABLE[verb] || []).find(k => fitsScope(k, scope));
const bat = w => { const c = (w || '').charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 !== 0; };
export const eul = w => w + (bat(w) ? '을' : '를');
export const imyeon = w => w + (bat(w) ? '이면' : '면');
// 연결 상태 (데모 MCP — 연결 버튼으로 켬) — localStorage blip.g7.mcpon
const MCP_ON0 = { site: true, kakao: true, cal: true, agent: true };
export const mcpOn = () => { try { return { ...MCP_ON0, ...JSON.parse(localStorage.getItem('blip.g7.mcpon') || '{}') }; } catch { return MCP_ON0; } };
export const useMcpOn = () => {
  const [on, setOn] = useState(mcpOn);
  useEffect(() => { const h = () => setOn(mcpOn()); addEventListener('blip:mcpon', h); return () => removeEventListener('blip:mcpon', h); }, []);
  const connect = k => { try { localStorage.setItem('blip.g7.mcpon', JSON.stringify({ ...mcpOn(), [k]: true })); } catch { /* 저장 못 해도 됨 */ } dispatchEvent(new Event('blip:mcpon')); };
  return [on, connect];
};
const PEOPLE = { room: ['수진', '민호', '지우', '도윤', '하늘', '은지', '태현', '서연'], unpaid: ['은지', '태현', '서연'], contacts: ['엄마', '수진', '민호', '김대리', '하늘', '서연'], manual: [] };
const MSG = { ctx: '1/9 생일파티에서 같이 먹어요 🎉 미리 보내둘게!', tpl: '생일 축하해! 🎂', blank: '' };

export const FD_GIFT = {
  id: 'f-gift', name: '선물하기 버튼 추가', verb: 'insert', scope: 'shop', part: 'detail', anchor: 'buy', pos: 'right', mcp: 'site',
  el: { label: '선물하기', ico: '🎁', style: 'line' },
  link: { trigger: 'tap', action: 'open', screen: 'gift', motion: 'up' },
  blocks: [{ k: 'to', on: true, src: 'room' }, { k: 'item', on: true, src: 'page' }, { k: 'qty', on: true, src: 'page' }, { k: 'msg', on: true, src: 'ctx' }, { k: 'addr', on: true, src: 'them' }, { k: 'pay', on: true, src: 'site' }],
  after: { agent: true, share: false },
};
// ＋ 새 필터 (12-16): 아무것도 없는 빈칸 — 동작 · 화면 유형을 고르면 그때 나머지 칸이 열림
export const FD_BLANK = () => ({ id: 'mf' + Date.now(), isNew: true, blank: true, name: '', verb: null, scope: null, part: null, rule: '', el: { label: '', ico: '', style: 'line' } });
const fillBlank = fd => ({
  ...fd, blank: false, mcp: '', part: Object.keys(SCOPE[fd.scope].parts)[fd.scope === 'shop' ? 1 : 0], anchor: 'buy', pos: 'right',
  el: { label: fd.el.label, ico: fd.el.ico || '＋', style: 'line' }, link: { trigger: 'tap', action: '', screen: 'gift', motion: 'up' },
  blocks: FD_GIFT.blocks.map(b => ({ ...b, on: false })), after: { agent: false, share: false },
});
const guessVerb = l => (/추가|버튼|붙/.test(l) ? 'insert' : /만$|고정|이상|이하|이내|만\s/.test(l) ? 'show' : 'map');
export const fdDefault = f => (f.id === 'f-gift' ? FD_GIFT : {
  id: f.id, name: f.label, verb: guessVerb(f.label), scope: /한 말|\[이름\]/.test(f.label) ? 'chat' : /운하|평점|취소|1박|호스트/.test(f.label) ? 'stay' : 'shop',
  part: /한 말|\[이름\]/.test(f.label) ? 'room' : 'list', anchor: 'price', pos: 'right', rule: f.label,
  el: { label: f.label.replace(/\s*(버튼)?\s*추가$/, ''), ico: f.ico || '＋', style: 'line' }, link: { trigger: 'tap', action: 'agent', screen: 'gift', motion: 'up' }, blocks: FD_GIFT.blocks, after: { agent: true, share: false },
});
export const loadFd = id => { try { return JSON.parse(localStorage.getItem('blip.g7.fd') || '{}')[id] || null; } catch { return null; } };
export const saveFd = fd => {
  try { const all = JSON.parse(localStorage.getItem('blip.g7.fd') || '{}'); all[fd.id] = fd; localStorage.setItem('blip.g7.fd', JSON.stringify(all)); } catch { /* 저장 못 해도 됨 */ }
  dispatchEvent(new CustomEvent('blip:fdesign', { detail: fd }));
};
export const useFd = id => {
  const [fd, setFd] = useState(() => loadFd(id) || (id === 'f-gift' ? FD_GIFT : null));
  useEffect(() => { const h = e => { if (e.detail?.id === id) setFd(e.detail); }; addEventListener('blip:fdesign', h); return () => removeEventListener('blip:fdesign', h); }, [id]);
  return fd;
};
export const sentence = fd => (fd.verb === 'insert'
  ? `${SCOPE[fd.scope].t}의 ${SCOPE[fd.scope].parts[fd.part]}에서 ${ANCHOR[fd.anchor]} ${POS[fd.pos]}에 ${fd.el.label} 버튼을 삽입`
  : fd.verb === 'show' ? `${SCOPE[fd.scope].t}의 ${SCOPE[fd.scope].parts[fd.part]}에서 ‘${fd.rule}’에 맞는 것만 표시` : `${SCOPE[fd.scope].t}의 ${SCOPE[fd.scope].parts[fd.part]}에서 ‘${fd.rule}’ 값으로 바꿔 보여줌`);

/* 오른쪽 에이전트에게 말로 (GUI로 안 될 때) — 규칙 기반 */
export const designAsk = (fd, q) => {
  const b = (k, src) => ({ ...fd, blocks: fd.blocks.map(x => (x.k === k ? { ...x, on: true, src } : x)) });
  if (/미입금|안\s?낸|입금\s?안/.test(q)) return { fd: b('to', 'unpaid'), t: '받는 사람을 ‘입금자 명단의 미입금자’(은지 · 태현 · 서연)로 연결했어요.', saw: '필터 설계 · 데이터 연결' };
  if (/단톡|참여자|파티\s?사람/.test(q)) return { fd: b('to', 'room'), t: '받는 사람을 ‘1/8 생일파티’ 단톡방 참여자 8명으로 연결했어요.', saw: '필터 설계 · 데이터 연결' };
  if (/내\s?주소|우리\s?집/.test(q)) return { fd: b('addr', 'me'), t: '배송지를 내 주소로 바꿨어요. 받는 사람이 따로 입력하지 않아요.', saw: '필터 설계 · 데이터 연결' };
  if (/메시지|카드|문구/.test(q)) return { fd: b('msg', 'ctx'), t: `메시지는 맥락으로 자동 작성할게요 — “${MSG.ctx}”`, saw: '필터 설계 · 메시지' };
  if (/1개|하나만/.test(q)) return { fd: b('qty', 'one'), t: '수량은 1개로 고정했어요.', saw: '필터 설계 · 데이터 연결' };
  if (/목록|리스트|카드마다/.test(q)) return { fd: { ...fd, part: 'list' }, t: '상품 목록의 카드마다 선물하기 버튼을 넣도록 바꿨어요.', saw: '필터 설계 · 선언' };
  if (/공유|단톡방에\s?알/.test(q)) return { fd: { ...fd, after: { ...fd.after, share: true } }, t: '보낸 뒤 단톡방에도 알리도록 흐름에 넣었어요.', saw: '필터 설계 · 흐름' };
  if (/에이전트|맡겨/.test(q)) return { fd: { ...fd, link: { ...fd.link, action: 'agent' } }, t: '누르면 화면 대신 저에게 맡기도록 바꿨어요.', saw: '필터 설계 · 연결' };
  return { t: '이 설계에서 바꿀 수 있는 건: 받는 사람(단톡방 · 미입금자) · 메시지 · 배송지 · 수량 · 목록에도 넣기 · 단톡방 공유예요. 말로 알려 주세요.', saw: '필터 설계' };
};

/* ── 누르면 뜨는 화면: 선물 보내기 — 설계의 블록 · 데이터 연결대로 채워짐 (실제 쿠팡 상세에서도 이걸 씀) ── */
export const GiftScreen = ({ fd, item, qty = 1, sel, onSel, onSend, onClose, live }) => {
  const blk = fd.blocks.filter(x => x.on);
  const srcOf = k => fd.blocks.find(x => x.k === k)?.src;
  const pool = PEOPLE[srcOf('to')] || [];
  const [to, setTo] = useState(pool.slice(0, 1));
  const [msg, setMsg] = useState(MSG[srcOf('msg')] ?? '');
  useEffect(() => { setTo((PEOPLE[srcOf('to')] || []).slice(0, 1)); setMsg(MSG[srcOf('msg')] ?? ''); }, [fd]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = srcOf('qty') === 'one' ? 1 : qty;
  const pick = (e, k) => { if (onSel) { e.stopPropagation(); onSel(k); } };
  const cls = k => 'g7-gb' + (sel === k ? ' sel' : '');
  return (
    <div className={'g7-gs' + (live ? ' live' : '')}>
      <div className="g7-gsh"><b>{fd.el.ico} {fd.el.label}</b>{onClose && <button onClick={onClose} aria-label="닫기">✕</button>}</div>
      {blk.map(x => {
        if (x.k === 'to') return (
          <div key="to" className={cls('to')} onClick={e => pick(e, 'to')}><small>받는 사람 <i>← {SRC.to.ops[x.src]}</i></small>
            {x.src === 'manual' ? <input placeholder="이름 또는 전화번호" /> : <div className="g7-ppl">{pool.map(n => <button key={n} className={to.includes(n) ? 'on' : ''} onClick={e => { e.stopPropagation(); setTo(t => (t.includes(n) ? t.filter(y => y !== n) : [...t, n])); }}>{n}</button>)}</div>}
          </div>);
        if (x.k === 'item') return (
          <div key="item" className={cls('item') + ' g7-gi'} onClick={e => pick(e, 'item')}>
            <span style={{ background: item?.bg || '#eee' }}>{item?.e || '📦'}</span>
            <div><small>상품 <i>← 이 페이지</i></small><b>{item?.n || '이 페이지의 상품'}</b><em>{item ? (item.p * q).toLocaleString('ko-KR') + '원' : '가격'}{fd.blocks.find(y => y.k === 'qty')?.on && ` · ${q}개`}</em></div>
          </div>);
        if (x.k === 'qty') return null;
        if (x.k === 'msg') return (
          <div key="msg" className={cls('msg')} onClick={e => pick(e, 'msg')}><small>메시지 카드 <i>← {SRC.msg.ops[x.src]}</i></small><textarea value={msg} onChange={e => setMsg(e.target.value)} rows={2} placeholder="메시지를 써요" /></div>);
        if (x.k === 'addr') return (
          <div key="addr" className={cls('addr')} onClick={e => pick(e, 'addr')}><small>배송지 <i>← {SRC.addr.ops[x.src]}</i></small><p>{x.src === 'them' ? '받는 사람에게 카톡 링크가 가고, 주소는 받는 사람이 직접 써요' : '내 기본 배송지 · 서울 마포구 …'}</p></div>);
        if (x.k === 'pay') return (
          <div key="pay" className={cls('pay')} onClick={e => pick(e, 'pay')}><small>결제 <i>← {SRC.pay.ops[x.src]}</i></small><p>{x.src === 'site' ? '쿠페이 · 등록된 카드' : '보낸 뒤 결제 링크'}</p></div>);
        return null;
      })}
      <button className="g7-gsend" disabled={blk.some(x => x.k === 'to') && !to.length && srcOf('to') !== 'manual'} onClick={e => { e.stopPropagation(); onSend?.({ to, msg, q }); }}>
        {to.length > 1 ? `${to.length}명에게 보내기` : `${to[0] || ''}${to[0] ? '에게 ' : ''}선물 보내기`}
      </button>
    </div>
  );
};
const Done = ({ fd, r }) => (
  <div className="g7-done"><span>✓</span><b>{r ? `${r.to.join(', ') || '받는 사람'}에게 보냈어요` : '보냈어요'}</b>
    <small>{fd.blocks.find(x => x.k === 'addr' && x.on)?.src === 'them' ? '주소 입력 링크를 카톡으로 보냈어요' : '내 주소로 배송돼요'}</small>
    {fd.after.agent && <em>✦ 에이전트에게 알림</em>}{fd.after.share && <em>K 단톡방에 공유</em>}
  </div>
);

/* ── 캔버스 첫 프레임: 이 화면 유형의 '상품 상세' 골격 (샘플 사이트 겉모습만 바뀜) ── */
const SAMPLE_ITEM = { n: '하림 치킨너겟 1kg + 치킨텐더 500g 세트', p: 15900, bg: '#f3c89a', e: '🍗' };
export const Detail = ({ fd, sample, pick, onPick, sel, onSel, onTap }) => {
  const zone = (k, body) => (
    <div className={'g7-z' + (fd.anchor === k ? ' anc' : '') + (pick ? ' pickable' : '')} onClick={pick ? e => { e.stopPropagation(); onPick(k); } : undefined} data-z={ANCHOR[k]}>{body}</div>
  );
  const ins = (
    <button className={'g7-ins ' + fd.el.style + (sel === 'el' ? ' sel' : '')} onClick={e => { e.stopPropagation(); if (onTap) onTap(); else onSel?.('el'); }}>{fd.el.ico} {fd.el.label || '버튼'}</button>
  );
  const at = k => fd.verb === 'insert' && fd.part === 'detail' && fd.anchor === k;
  const w = sample === 'W컨셉';
  return (
    <div className={'g7-pg' + (w ? ' w' : '')}>
      <div className="g7-pgh">{w ? <b className="g7-wc">W CONCEPT</b> : <b className="g7-cpl">coupang</b>}<span /></div>
      <div className="g7-pgb">
        {zone('photo', <div className="g7-ph" style={{ background: SAMPLE_ITEM.bg }}>{w ? '👗' : SAMPLE_ITEM.e}</div>)}
        <div className="g7-pgi">
          {zone('title', <b className="g7-tt">{w ? '새틴 슬립 롱원피스' : SAMPLE_ITEM.n}</b>)}
          {at('title') && ins}
          {zone('price', <b className="g7-pr">{w ? '29,900원' : '15,900원'}</b>)}
          {at('price') && ins}
          {zone('buy', (
            <div className={'g7-btns' + (fd.pos === 'below' ? ' col' : '')}>
              {at('buy') && fd.pos === 'left' && ins}
              <span className="g7-lk">♡</span><span className="g7-by">구매하기</span>
              {at('buy') && fd.pos !== 'left' && ins}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export const ListFrame = ({ fd, sel, onSel, onTap }) => (
  <div className="g7-pg">
    <div className="g7-pgh"><b className="g7-cpl">coupang</b><span /></div>
    <div className="g7-lst">{['🍗', '🧀', '🍟', '🥤'].map((e, i) => (
      <div key={e}><span>{e}</span><small>상품 {i + 1}</small>{fd.verb === 'insert' && <button className={'g7-ins sm ' + fd.el.style + (sel === 'el' ? ' sel' : '')} onClick={ev => { ev.stopPropagation(); if (onTap) onTap(); else onSel?.('el'); }}>{fd.el.ico} {fd.el.label || '버튼'}</button>}</div>
    ))}</div>
  </div>
);

/* 지도 · 장소 상세 샘플 — 주요 행동 영역(길찾기 · 저장) 옆에 삽입 */
export const MapFrame = ({ fd, sel, onSel, onTap }) => (
  <div className="g7-pg">
    <div className="g7-pgh"><b className="g7-gml">Google 지도</b><span /></div>
    <div className="g7-mapc"><span className="pin">📍</span></div>
    <div className="g7-mapi">
      <b className="g7-tt">Winkel 43</b><small>4.5 ★★★★★ (9,812) · 사과파이 · 요르단</small>
      <div className={'g7-btns' + (fd.pos === 'below' ? ' col' : '')}>
        {fd.verb === 'insert' && fd.pos === 'left' && <button className={'g7-ins ' + fd.el.style + (sel === 'el' ? ' sel' : '')} onClick={e => { e.stopPropagation(); if (onTap) onTap(); else onSel?.('el'); }}>{fd.el.ico} {fd.el.label || '버튼'}</button>}
        <span className="g7-mb">↗ 길찾기</span><span className="g7-mb">☆ 저장</span>
        {fd.verb === 'insert' && fd.pos !== 'left' && <button className={'g7-ins ' + fd.el.style + (sel === 'el' ? ' sel' : '')} onClick={e => { e.stopPropagation(); if (onTap) onTap(); else onSel?.('el'); }}>{fd.el.ico} {fd.el.label || '버튼'}</button>}
      </div>
    </div>
  </div>
);
/* 🔌 연결 고르기 — 목록 · 상태(연결됨 / 연결) · 필요한 값 */
function McpList({ fd, up, compact }) {
  const [on, connect] = useMcpOn();
  const [busy, setBusy] = useState('');
  return (
    <div className={'g7-mcps' + (compact ? ' compact' : '')}>
      {Object.entries(MCPS).map(([k, m]) => (
        <div key={k} className={'g7-mcp' + (fd.mcp === k ? ' on' : '') + (on[k] ? '' : ' off')} role="button" tabIndex={0} onClick={() => on[k] && up({ mcp: k })}>
          <i>{m.ico}</i>
          <span><b>{m.t}</b><small>{m.sub}{m.needs.length ? ` · 필요: ${m.needs.map(n => n.replace('|', ' 또는 ')).join(', ')}` : ''}</small></span>
          {on[k] ? <em className="ok">{fd.mcp === k ? '✓ 사용 중' : '연결됨'}</em>
            : <button onClick={e => { e.stopPropagation(); setBusy(k); setTimeout(() => { connect(k); setBusy(''); up({ mcp: k }); }, 600); }}>{busy === k ? '연결 중…' : '연결'}</button>}
        </div>
      ))}
    </div>
  );
}
function McpPick({ fd, up }) {
  const [open, setOpen] = useState(false);
  const m = MCPS[fd.mcp];
  useEffect(() => { if (!open) return; const h = () => setOpen(false); addEventListener('click', h); return () => removeEventListener('click', h); }, [open]);
  return (
    <span className="g7-mpick" onClick={e => e.stopPropagation()}>
      <button className={'g7-bl' + (m ? '' : ' empty')} onClick={() => setOpen(o => !o)}>{m ? <>🔌 {m.ico} {m.t}</> : '🔌 연결 고르기'} ▾</button>
      {open && <div className="g7-mpop"><McpList fd={fd} up={p => { up(p); setOpen(false); }} /></div>}
    </span>
  );
}

/* ── 앱 ── */
const Sel = ({ v, ops, on, cls = '', ph }) => (
  <select className={'g7-bl ' + cls + (v ? '' : ' empty')} value={v ?? ''} onChange={e => on(e.target.value)}>
    {ph && <option value="" disabled>{ph}</option>}
    {Object.entries(ops).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
  </select>
);
/* 빈 필터 — 이름 · 동작 · 화면 유형 빈칸만. 둘 다 고르면 설계 화면이 열림 */
function BlankStudio({ fd, setFd, onClose }) {
  const up = p => setFd(o => { const n = { ...o, ...p }; return n.verb && n.scope ? fillBlank(n) : n; });
  return (
    <div className="g7 g7-blank">
      <header className="g7-top">
        <button className="g7-back" onClick={onClose} aria-label="필터 설계 닫기">‹</button>
        <span className="g7-kick">새 필터</span>
        <input className="g7-nm" value={fd.name} onChange={e => up({ name: e.target.value })} placeholder="필터 이름" spellCheck="false" aria-label="필터 이름" autoFocus />
        <div className="g7-seg">{VERB.map(([k, t, d]) => <button key={k} className={fd.verb === k ? 'on' : ''} title={d} onClick={() => up({ verb: k })}>{t}</button>)}</div>
        <span className="sp" />
        <button className="g7-save" disabled>저장</button>
      </header>
      <div className="g7-decl">
        <span className="g7-dk">선언</span>
        <Sel v={fd.scope} ph="화면 유형" ops={Object.fromEntries(Object.entries(SCOPE).map(([k, x]) => [k, x.t]))} on={v => up({ scope: v })} /><span>의</span>
        <select className="g7-bl empty" disabled value=""><option value="">부분</option></select><span>에서</span>
        <select className="g7-bl empty" disabled value=""><option value="">{fd.verb === 'insert' ? '무엇을 어디에' : fd.verb ? '어떤 조건' : '무엇을'}</option></select>
        <span>{fd.verb ? VERB.find(x => x[0] === fd.verb)[1] : '[ 동작 ]'}</span>
      </div>
      <div className="g7-cv g7-empty" />
      <footer className="g7-flow" />
    </div>
  );
}
export default function FilterStudio(props) {
  return props.fd.blank ? <BlankStudio {...props} /> : <Studio {...props} />;
}
function Studio({ f, fd, setFd, onClose, onSave, dirty }) {
  const [mode, setMode] = useState('design'); // design · proto
  const [sel, setSel] = useState('el'); // el · link · screen · to/msg/… · after
  const [sample, setSample] = useState(SCOPE[fd.scope].samples[0]);
  const [pick, setPick] = useState(false); // 캔버스에서 기준 요소 짚기
  const [run, setRun] = useState(0); // 프로토타입: 0 상세 → 1 화면 → 2 완료
  const [res, setRes] = useState(null);
  // 캔버스 맞춤 (피그마의 Zoom to fit) — 프레임 줄이 캔버스보다 넓으면 줄여 보여줌
  const cv = useRef(null), row = useRef(null);
  const [z, setZ] = useState(1);
  useLayoutEffect(() => {
    const fit = () => { if (!cv.current || !row.current) return; const w = row.current.scrollWidth; setZ(Math.min(1, (cv.current.clientWidth - 8) / w)); };
    fit(); const ro = new ResizeObserver(fit); if (cv.current) ro.observe(cv.current); return () => ro.disconnect();
  }, [mode, fd.link.action, fd.verb, fd.part]);
  const up = p => setFd(o => ({ ...o, ...p }));
  const upB = (k, p) => setFd(o => ({ ...o, blocks: o.blocks.map(x => (x.k === k ? { ...x, ...p } : x)) }));
  const ins = fd.verb === 'insert';
  const opens = ins && fd.link.action === 'open';
  useEffect(() => { setSample(SCOPE[fd.scope].samples[0]); }, [fd.scope]);
  const send = r => { setRes(r); setRun(2); if (fd.after.agent) dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: `프로토타입 — ${r.to.join(', ') || '받는 사람'}에게 ‘${SAMPLE_ITEM.n.split(' ')[0]}…’ 선물을 보냈다고 가정했어요.${fd.after.share ? ' 단톡방 공유 문구도 준비했어요.' : ''}`, saw: '필터 설계 · 프로토타입' } })); };
  const tap = () => { if (fd.link.action === 'agent') dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: `${fd.el.label}를 눌렀어요 — 받는 사람을 고를까요?`, saw: '필터 설계 · 프로토타입' } })); else if (fd.link.action === 'open') setRun(1); };
  const first = fd.scope === 'map' ? <MapFrame fd={fd} sel={sel} onSel={setSel} /> : fd.part === 'list' ? <ListFrame fd={fd} sel={sel} onSel={setSel} /> : <Detail fd={fd} sample={sample} pick={pick} onPick={k => { up({ anchor: k }); setPick(false); }} sel={sel} onSel={setSel} />;

  return (
    <div className="g7" onClick={() => setPick(false)}>
      {/* 위: 이름 · 모드 · 저장 */}
      <header className="g7-top">
        <button className="g7-back" onClick={onClose} aria-label="필터 설계 닫기">‹</button>
        <span className="g7-kick">필터 설계</span>
        {fd.isNew ? <input className="g7-nm" value={fd.name} onChange={e => up({ name: e.target.value })} placeholder="필터 이름" spellCheck="false" aria-label="필터 이름" />
          : <b className="g7-name"><i>{fd.el.ico}</i>{fd.name}</b>}
        <div className="g7-seg">{VERB.map(([k, t, d]) => <button key={k} className={fd.verb === k ? 'on' : ''} title={d} onClick={() => up({ verb: k })}>{t}</button>)}</div>
        <span className="sp" />
        <div className="g7-mode"><button className={mode === 'design' ? 'on' : ''} onClick={() => setMode('design')}>설계</button><button className={mode === 'proto' ? 'on' : ''} onClick={() => { setMode('proto'); setRun(0); setRes(null); }}>▶ 프로토타입</button></div>
        <button className="g7-save" disabled={!dirty || (fd.isNew && !fd.name.trim())} title={fd.isNew && !fd.name.trim() ? '이름을 먼저 지어요' : ''} onClick={onSave}>{dirty ? '저장' : '저장됨'}</button>
      </header>

      {/* 선언 — 빈칸 문장 (처음 이 필터가 무엇인지 정하는 곳) */}
      <div className="g7-decl">
        <span className="g7-dk">선언</span>
        <Sel v={fd.scope} ops={Object.fromEntries(Object.entries(SCOPE).map(([k, s]) => [k, s.t]))} on={v => up({ scope: v, part: Object.keys(SCOPE[v].parts)[v === 'shop' ? 1 : 0] })} /><span>의</span>
        <Sel v={fd.part} ops={SCOPE[fd.scope].parts} on={v => up({ part: v })} /><span>에서</span>
        {ins ? <>
          {fd.part === 'detail' && <>
            <span className="g7-pickw"><Sel v={fd.anchor} ops={ANCHOR} on={v => up({ anchor: v })} /><button className={'g7-pick' + (pick ? ' on' : '')} title="캔버스에서 짚어 고르기" onClick={e => { e.stopPropagation(); setPick(p => !p); setMode('design'); }}>◎</button></span>
            <Sel v={fd.pos} ops={POS} on={v => up({ pos: v })} /><span>에</span>
          </>}
          {fd.part === 'list' && <span>카드마다</span>}
          <input className="g7-bl in" value={fd.el.label} placeholder="버튼 이름" onChange={e => up({ el: { ...fd.el, label: e.target.value } })} size={Math.max(6, fd.el.label.length + 1)} /><span>버튼을 삽입 · 누르면</span>
          <Sel v={fd.link.action} ph="무엇을 할지" ops={{ open: '‘선물 보내기’ 화면 열기', agent: '에이전트에게 맡기기', site: '원래 사이트의 선물하기로' }} on={v => up({ link: { ...fd.link, action: v } })} />
        </> : <>
          <input className="g7-bl in" value={fd.rule || ''} onChange={e => up({ rule: e.target.value })} size={Math.max(8, (fd.rule || '').length + 1)} />
          <span>{fd.verb === 'show' ? '에 맞는 것만 표시' : '값으로 바꿔 보여줌'}</span>
        </>}
        <span>· 무엇으로</span><McpPick fd={fd} up={up} />
        {fd.mcp && !fitsScope(fd.mcp, fd.scope) && <span className="g7-warn" title={`${SCOPE[fd.scope].t}에는 ${lack(fd.mcp, fd.scope).join(', ')}이 없어요`}>⚠ 이 연결로는 {SCOPE[fd.scope].t}에 못 써요</span>}
        <span className="g7-dsrc">맞는 화면 · {fd.mcp ? Object.keys(SCOPE).filter(k => fitsScope(fd.mcp, k)).map(k => SCOPE[k].t).join(' · ') || '없음' : '연결을 고르면 정해져요'}</span>
      </div>

      {mode === 'design' ? (
        <div className="g7-main">
          {/* 왼쪽: 구성(레이어) */}
          <aside className="g7-lay">
            <b>구성</b>
            <button className={sel === 'el' ? 'on' : ''} onClick={() => setSel('el')}><i>▢</i>{ins ? `${fd.el.label} 버튼` : '조건'}</button>
            {ins && <>
              <button className={sel === 'link' ? 'on' : ''} onClick={() => setSel('link')}><i>↝</i>누르면 · 연결</button>
              {opens && <>
                <button className={sel === 'screen' ? 'on' : ''} onClick={() => setSel('screen')}><i>▭</i>선물 보내기 화면</button>
                {fd.blocks.map(x => <button key={x.k} className={'sub' + (sel === x.k ? ' on' : '') + (x.on ? '' : ' off')} onClick={() => setSel(x.k)}><i>{x.on ? '◆' : '◇'}</i>{SRC[x.k].t}</button>)}
              </>}
              {opens && <button className={sel === 'after' ? 'on' : ''} onClick={() => setSel('after')}><i>⚑</i>보낸 뒤</button>}
            </>}
            <button className={sel === 'mcp' ? 'on' : ''} onClick={() => setSel('mcp')}><i>🔌</i>{MCPS[fd.mcp] ? MCPS[fd.mcp].t : '연결 고르기'}</button>
            <b>적용 가능한 화면</b>
            {Object.entries(SCOPE).map(([k, x]) => { const ok = !fd.mcp || fitsScope(fd.mcp, k), en = !ok && enablerOf(k, fd.verb); return (
              <button key={k} className={'g7-fit' + (fd.scope === k ? ' on' : '') + (ok ? ' ok' : ' no')} onClick={() => up({ scope: k, part: Object.keys(x.parts)[k === 'shop' ? 1 : 0] })}
                title={ok ? '' : `${lack(fd.mcp, k).join(', ')} 없음${en ? ` — ${eul(MCPS[en].t)} 연결하면 가능` : ''}`}>
                <i>{ok ? '✓' : '✗'}</i><span>{x.t}{!ok && <small>{lack(fd.mcp, k).join(', ')} 없음{en && <> · 🔌 {imyeon(MCPS[en].t)} ✓</>}</small>}</span>
              </button>); })}
            <b>미리보기 샘플</b>
            {SCOPE[fd.scope].samples.map(s => <button key={s} className={sample === s ? 'on' : ''} onClick={() => setSample(s)}><i>◐</i>{s}</button>)}
            <small>샘플은 확인용 — 필터는 {SCOPE[fd.scope].t} 전체에 맞아요</small>
          </aside>

          {/* 가운데: 캔버스 — 프레임 + 프로토타입 연결선 */}
          <div className={'g7-cv' + (pick ? ' picking' : '')} ref={cv}>
            <span className="g7-zoom">{Math.round(z * 100)}%</span>
            {pick && <div className="g7-pickbar">기준이 될 요소를 눌러 고르세요 · {Object.values(ANCHOR).join(' · ')}</div>}
            <div className="g7-row" ref={row} style={{ zoom: z }}>
              <figure className={'g7-fr' + (sel === 'el' ? ' sel' : '')}>
                <figcaption>{SCOPE[fd.scope].parts[fd.part]} · {sample}</figcaption>
                {first}
              </figure>
              {opens && <>
                <div className={'g7-wire' + (sel === 'link' ? ' sel' : '')} onClick={() => setSel('link')} role="button"><svg viewBox="0 0 120 40" preserveAspectRatio="none"><path d="M2 20 C40 20 80 20 112 20" /><path d="M106 13 L114 20 L106 27" /></svg><span>{fd.link.trigger === 'tap' ? '누르면' : '길게 누르면'}</span><small>{fd.link.motion === 'up' ? '아래에서 올라옴' : '바로 전환'}</small></div>
                <figure className={'g7-fr' + (sel === 'screen' ? ' sel' : '')} onClick={() => setSel('screen')}>
                  <figcaption>선물 보내기 · 누르면 뜨는 화면</figcaption>
                  <GiftScreen fd={fd} item={SAMPLE_ITEM} qty={2} sel={sel} onSel={setSel} />
                </figure>
                <div className={'g7-wire' + (sel === 'after' ? ' sel' : '')} onClick={() => setSel('after')} role="button"><svg viewBox="0 0 120 40" preserveAspectRatio="none"><path d="M2 20 C40 20 80 20 112 20" /><path d="M106 13 L114 20 L106 27" /></svg><span>보내기 누르면</span></div>
                <figure className={'g7-fr sm' + (sel === 'after' ? ' sel' : '')} onClick={() => setSel('after')}>
                  <figcaption>완료</figcaption>
                  <Done fd={fd} />
                </figure>
              </>}
            </div>
          </div>

          {/* 오른쪽: 속성 */}
          <aside className="g7-ins-p">
            {sel === 'el' && (ins ? <>
              <b>버튼</b>
              <label>글자<input value={fd.el.label} onChange={e => up({ el: { ...fd.el, label: e.target.value } })} /></label>
              <label>아이콘<input value={fd.el.ico} onChange={e => up({ el: { ...fd.el, ico: e.target.value } })} /></label>
              <label>모양<Sel v={fd.el.style} ops={{ line: '외곽선', fill: '채움', text: '글자만' }} on={v => up({ el: { ...fd.el, style: v } })} /></label>
              {fd.part === 'detail' && <>
                <label>기준<Sel v={fd.anchor} ops={ANCHOR} on={v => up({ anchor: v })} /></label>
                <label>위치<Sel v={fd.pos} ops={POS} on={v => up({ pos: v })} /></label>
              </>}
            </> : <>
              <b>조건</b>
              <label>문장<input value={fd.rule || ''} onChange={e => up({ rule: e.target.value })} /></label>
              <p className="g7-hint">값이 필요한 빈칸(사람 · 가격 등)은 적용할 때 고르게 돼요.</p>
            </>)}
            {sel === 'link' && <>
              <b>연결 (프로토타입)</b>
              <label>언제<Sel v={fd.link.trigger} ops={{ tap: '누르면', hold: '길게 누르면' }} on={v => up({ link: { ...fd.link, trigger: v } })} /></label>
              <label>동작<Sel v={fd.link.action} ph="무엇을 할지" ops={{ open: '화면 열기', agent: '에이전트에게 맡기기', site: '원래 사이트로' }} on={v => up({ link: { ...fd.link, action: v } })} /></label>
              {opens && <label>화면<Sel v={fd.link.screen} ops={{ gift: '선물 보내기' }} on={v => up({ link: { ...fd.link, screen: v } })} /></label>}
              {opens && <label>전환<Sel v={fd.link.motion} ops={{ up: '아래에서 올라옴', cut: '바로 전환' }} on={v => up({ link: { ...fd.link, motion: v } })} /></label>}
            </>}
            {sel === 'screen' && <>
              <b>선물 보내기 화면</b>
              <p className="g7-hint">켜고 끄고 순서를 바꿔요. 각 칸을 누르면 어떤 정보로 채울지 정해요.</p>
              {fd.blocks.map((x, i) => (
                <div key={x.k} className="g7-brow">
                  <input type="checkbox" checked={x.on} onChange={e => upB(x.k, { on: e.target.checked })} />
                  <span onClick={() => setSel(x.k)}>{SRC[x.k].t}</span>
                  <button disabled={!i} onClick={() => setFd(o => { const b = [...o.blocks]; [b[i - 1], b[i]] = [b[i], b[i - 1]]; return { ...o, blocks: b }; })} aria-label="위로">↑</button>
                </div>
              ))}
            </>}
            {SRC[sel] && (() => { const x = fd.blocks.find(y => y.k === sel); return <>
              <b>{SRC[sel].t}</b>
              <label className="row"><input type="checkbox" checked={x.on} onChange={e => upB(sel, { on: e.target.checked })} /> 화면에 넣기</label>
              <span className="g7-lb">채울 정보</span>
              <div className="g7-srcs">{Object.entries(SRC[sel].ops).map(([k, t]) => <button key={k} className={x.src === k ? 'on' : ''} onClick={() => upB(sel, { src: k })}>{t}</button>)}</div>
              {sel === 'to' && <p className="g7-hint">미리 채워질 사람 · {(PEOPLE[x.src] || []).join(', ') || '없음 — 직접 입력'}</p>}
              {sel === 'msg' && x.src === 'ctx' && <p className="g7-hint">“{MSG.ctx}”</p>}
            </>; })()}
            {sel === 'mcp' && <>
              <b>🔌 연결 (MCP)</b>
              <p className="g7-hint">이름이 아니라 연결이 적용 범위를 정해요. 바꾸면 왼쪽 ‘적용 가능한 화면’이 바로 바뀌어요.</p>
              <McpList fd={fd} up={up} compact />
              {MCPS[fd.mcp] && <>
                <span className="g7-lb">보낼 값 · {MCPS[fd.mcp].tool}()</span>
                <div className="g7-args">{MCPS[fd.mcp].args.map(a => <div key={a}><span>{a}</span><em>← {/받는 사람/.test(a) ? SRC.to.ops[fd.blocks?.find(b => b.k === 'to')?.src] || '받는 사람 칸' : /배송지/.test(a) ? '받는 사람이 입력' : /메시지/.test(a) ? '메시지 카드' : /날짜/.test(a) ? '화면의 날짜 표현' : /통화|가격/.test(a) ? '화면의 가격' : '이 페이지'}</em></div>)}</div>
              </>}
            </>}
            {sel === 'after' && <>
              <b>보낸 뒤 (흐름)</b>
              <label className="row"><input type="checkbox" checked={fd.after.agent} onChange={e => up({ after: { ...fd.after, agent: e.target.checked } })} /> 에이전트에게 알리기</label>
              <label className="row"><input type="checkbox" checked={fd.after.share} onChange={e => up({ after: { ...fd.after, share: e.target.checked } })} /> 단톡방에 공유</label>
            </>}
            <p className="g7-llm">✦ GUI로 안 되는 건 오른쪽 에이전트에게 말로 — 예: “받는 사람은 미입금자만”</p>
          </aside>
        </div>
      ) : (
        /* 프로토타입: 실제처럼 눌러 보기 */
        <div className="g7-proto">
          <div className="g7-dev">
            {run === 0 && (fd.scope === 'map' ? <MapFrame fd={fd} onTap={tap} /> : fd.part === 'list' ? <ListFrame fd={fd} onTap={tap} /> : <Detail fd={fd} sample={sample} onTap={tap} />)}
            {run >= 1 && <div className="g7-dim">{fd.scope === 'map' ? <MapFrame fd={fd} /> : fd.part === 'list' ? <ListFrame fd={fd} /> : <Detail fd={fd} sample={sample} />}</div>}
            {run === 1 && <div className={'g7-sheet ' + fd.link.motion}><GiftScreen live fd={fd} item={SAMPLE_ITEM} qty={2} onSend={send} onClose={() => setRun(0)} /></div>}
            {run === 2 && <div className={'g7-sheet ' + fd.link.motion}><Done fd={fd} r={res} /><button className="g7-again" onClick={() => { setRun(0); setRes(null); }}>처음부터</button></div>}
          </div>
          <p className="g7-ptip">{run === 0 ? `${fd.el.label} 버튼을 눌러 보세요` : run === 1 ? '채워진 정보를 확인하고 보내 보세요' : '설계대로 끝까지 동작했어요'}</p>
        </div>
      )}

      {/* 아래: 흐름 (워크플로) — 선언을 한 줄 노드로 */}
      <footer className="g7-flow">
        <span className="n t">{SCOPE[fd.scope].t} · {SCOPE[fd.scope].parts[fd.part]}</span><i>→</i>
        {ins ? <>
          <span className="n">{fd.el.ico} {fd.el.label} 삽입</span><i>→</i>
          <span className="n">{fd.link.trigger === 'tap' ? '누르면' : '길게 누르면'}</span><i>→</i>
          <span className="n">{fd.link.action === 'open' ? '선물 보내기 화면' : fd.link.action === 'agent' ? '에이전트' : fd.link.action === 'site' ? '원래 사이트' : '?'}</span>
          {opens && <><i>→</i><span className="n">채움 · {fd.blocks.filter(x => x.on).map(x => SRC[x.k].t).join(' · ')}</span><i>→</i><span className="n">보내기</span></>}
          {MCPS[fd.mcp] && <><i>→</i><span className="n m">🔌 {MCPS[fd.mcp].t} · {MCPS[fd.mcp].tool}</span></>}
          {fd.after.agent && <><i>→</i><span className="n a">✦ 에이전트 알림</span></>}
          {fd.after.share && <><i>→</i><span className="n">단톡방 공유</span></>}
        </> : <><span className="n">{fd.verb === 'show' ? '표시 조건' : '값 변환'} · {fd.rule}</span>{MCPS[fd.mcp] && <><i>→</i><span className="n m">🔌 {MCPS[fd.mcp].t} · {MCPS[fd.mcp].tool}</span></>}</>}
        <span className="sp" />
        <small>{f && `내 Filter · ${f.label}`}</small>
      </footer>
    </div>
  );
}
