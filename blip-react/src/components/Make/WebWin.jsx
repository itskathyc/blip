// 컴포넌트 디깅 브라우저 (12-15): 02 맥락설계에서 비어 있는 컴포넌트(예산 · 음식 메뉴 정하기 …)를 누르면 새창(모달)으로 뜨는 레거시 브라우저.
// 첫 화면 = 가운데 검색창 + 그 아래 숏컷(엑셀 연결 · 계좌정보 연결 …) · 맨 위 주소줄(검색어/URL) — 찾은 화면은 '＋ 넣기'로 그 컴포넌트에 들어감.
// '음식 메뉴 정하기'는 처음부터 쿠팡 '파티음식' 검색결과. 클래스는 apw- 접두사.
import { useEffect, useRef, useState } from 'react';
import StepView, { Coupang, CP_ITEMS, cpShown } from '../Home/StepView';
import './WebWin.css';

// ── 블립 필터 (12-15): 사이트가 아니라 내가 가진 기준. 문장 하나로 만들고 → 화면에 끌어다 놓으면 그 사이트에서 계속 뜸.
// 표현은 늘 '문장 칩' 하나. 타입(숫자 범위 · 있음/없음 · 목록)은 블립이 문장에서 읽고, 빈칸 편집 방식만 달라짐. 지금은 숫자 범위(가격).
export const LK = 'blip.lenses'; const PK = 'blip.lensPins';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const won = n => n.toLocaleString('ko-KR');
const DEF_LENS = [{ id: 'l1', text: '30000-50000원 사이', min: 30000, max: 50000, unk: true }];
// 문장 → 가격 범위 ('3만~5만원', '30000-50000원 사이', '2만원 이하', '4만원 이상')
export const parseLens = text => {
  const ns = [...text.matchAll(/(\d[\d,.]*)\s*(만|천)?/g)].map(m => parseFloat(m[1].replace(/,/g, '')) * (m[2] === '만' ? 1e4 : m[2] === '천' ? 1e3 : 1));
  if (!ns.length) return null;
  if (ns.length >= 2) return { min: Math.min(ns[0], ns[1]), max: Math.max(ns[0], ns[1]) };
  return /이상|넘|부터|초과/.test(text) ? { min: ns[0], max: null } : { min: null, max: ns[0] };
};
const hostOf = p => (!p ? '' : p.k === 'cp' ? 'coupang.com' : p.k === 'srch' ? 'google.com' : urlOf(p).split('/')[0]);

const XLS = { k: 'gsheet', xls: true, title: '파티 예산.xlsx', cols: ['항목', '예상 금액', '메모'], rows: [['대관비용', '200,000', '성수 파티룸 · 4시간'], ['참가자 인원', '9명', '확정 7 · 미정 2'], ['참가비 (1인)', '61,000', '총 비용 ÷ 9명'], ['술 값', '120,000', '와인 4병 · 맥주 2박스'], ['음식 값', '150,000', '쿠팡 파티음식 + 케이크'], ['굿즈 비용', '80,000', '고깔 · 풍선 · 포토 소품']], foot: '총 비용 550,000원 · 9명 1/N = 61,100원' };
// 예산 컴포넌트 (12-15): 새창 머리 ‹ › = 같은 타이틀, 다른 웹 화면 3개가 돌아감 (엑셀 → 계좌 구매내역 → 다른 인플루언서 파티 영상)
export const BUDGET = /예산|정산|회비|비용/;
export const SCENES = [
  { t: '엑셀 연결', p: { k: 'xls' } },
  { t: '계좌정보로 구매내역 불러오기', p: { k: 'bankgate' } },
  { t: '다른 인플루언서 파티 정보 보기', p: { k: 'yt' } },
];
const YTV = { k: 'yt', title: '9명 연말 하우스파티 예산 전부 공개 💸 대관 · 술 · 굿즈까지 1/N 정산 이렇게 했어요', ch: '소연의 파티로그', ava: '🥂', subs: '23.4만', views: '31만회', ago: '5일 전', dur: '14:27', img: '🥂', bg: 'linear-gradient(160deg,#6b3a4a,#2a1a22)', cmts: [['partyplanner_j', '대관비 협상 팁 진짜 꿀이에요 평일 할인 받았어요'], ['minji.cheers', '술은 인당 1.5병 기준이 딱 맞더라구요'], ['hello_dain', '굿즈 링크 고정댓글에 있나요?']] };
const BANK = { k: 'bank', bank: '카카오뱅크', name: '1/8 파티 모임통장', acct: '3333-12-3456789', bal: '420,000', members: 9, paid: 4, tx: [['1/3', '성수 파티룸 예약금', '-50,000'], ['1/3', '회비 · 지수', '+30,000'], ['1/2', '회비 · 민재', '+30,000'], ['1/2', '회비 · 하늘', '+30,000'], ['1/1', '회비 · 다인', '+30,000'], ['12/30', '모임통장 개설', '0']] };
const FOOD = /음식|메뉴|먹|요리/;
// 컴포넌트 이름에 맞는 숏컷 — 예산이면 돈 쪽, 음식이면 장보기 쪽
const scOf = name => (FOOD.test(name)
  ? [['🛒', '쿠팡', 'cp'], ['📗', '엑셀 연결', 'xls'], ['🏦', '계좌정보 연결', 'bank']]
  : [['📗', '엑셀 연결', 'xls'], ['🏦', '계좌정보 연결', 'bank']]);
const resOf = q => [
  [`${q} 추천 BEST 10 — 2026년 버전`, `blog.naver.com › ${q}을(를) 준비할 때 꼭 알아야 할 것들. 9명 기준 비용 · 시간 · 실패 안 하는 팁까지 정리했어요.`],
  [`쿠팡 — ‘${q}’ 검색결과`, 'coupang.com › 로켓배송 · 내일 새벽 도착 보장 · 와우회원 할인가. 1,243,120개 상품', 'cp'],
  [`${q} — 나무위키`, `namu.wiki › 개요 · 종류 · 준비 방법 · 관련 문서. ${q}에 대한 설명과 역사.`],
  [`[유튜브] ${q} 이렇게 하면 실패 없음 (9인 기준)`, 'youtube.com › 조회수 12만회 · 3주 전 · 준비물부터 당일 동선까지 한 번에'],
];
const urlOf = p => (!p ? '' : p.k === 'bankgate' ? 'kakaobank.com/login?next=history' : p.k === 'yt' ? 'youtube.com/watch?v=hOusEpArTy9' : p.k === 'cp' ? `coupang.com/np/search?q=${p.q}` : p.k === 'xls' ? `excel.office.com/x/${XLS.title}` : p.k === 'gsheet' ? 'docs.google.com/spreadsheets/d/1a8Qz…/edit' : p.k === 'bank' ? 'kakaobank.com/group-account' : `google.com/search?q=${p.q}`);
// 찾은 화면 → 걸음 (컴포넌트에 들어감)
export const stepOf = (p, id = 'dig' + Date.now()) => {
  if (p.k === 'cp') return { id, s: 'cp', d: '지금', a: `쿠팡 — ${p.q} 검색결과`, r: `디깅${p.picks?.length ? ` · 담은 것 ${p.picks.length}개` : ''}`, v: { k: 'cp', q: p.q, picks: p.picks || [] } };
  if (p.k === 'xls') return { id, s: 'xls', d: '지금', a: `엑셀 — ${XLS.title}`, r: '연동됨 · 여기서 고치면 파일에도 반영', conn: 'xls', v: XLS };
  if (p.k === 'gsheet') return { id, s: 'gg', d: '지금', a: 'Google 시트 — 파티 예산', r: '연동됨 · Drive', conn: 'gsheet', v: { ...XLS, xls: false, title: '파티 예산' } };
  if (p.k === 'yt') return { id, s: 'yt', d: '지금', a: `YouTube — ${YTV.title}`, r: `${YTV.ch} · 디깅`, v: YTV };
  if (p.k === 'bank') return { id, s: 'bank', d: '지금', a: `${BANK.bank} — ${BANK.name}`, r: '연동됨 · 계좌정보', conn: 'bank', v: BANK };
  return { id, s: 'gg', d: '지금', a: `Google — ${p.q}`, r: '디깅', v: { k: 'gg', q: p.q, res: resOf(p.q).map(([t, sn]) => [t, sn]) } };
};

function Srch({ q, onOpen }) {
  return (
    <div className="apw-srch">
      <div className="apw-gbar"><b className="apw-g">G</b><span>{q}</span><i>⌕</i></div>
      <div className="apw-gtabs">{['전체', '이미지', '동영상', '쇼핑', '뉴스', '지도'].map((t, i) => <span key={t} className={i ? '' : 'on'}>{t}</span>)}</div>
      <small className="apw-gn">검색결과 약 1,230,000개 (0.42초)</small>
      {resOf(q).map(([t, sn, k]) => { const [host, body] = sn.split(' › '); return (
        <div key={t} className="apw-gr" role={k ? 'button' : undefined} onClick={k === 'cp' ? () => onOpen({ k: 'cp', q: FOOD.test(q) ? q : '파티음식', picks: [] }) : undefined}>
          <small>{host}</small><b>{t}</b><p>{body}</p>
        </div>); })}
    </div>
  );
}

// 주소줄 오른쪽 한 줄 — 이 사이트에 붙은 필터 칩 (없으면 '＋ 필터' → 필터 모달)
function LensSlot({ host, lens, count, onLib, onPin, onUnpin, onEdit }) {
  const [open, setOpen] = useState(false); // 칩 편집 팝오버
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  const num = k => <input type="text" inputMode="numeric" value={lens[k] == null ? '' : won(lens[k])} placeholder={k === 'min' ? '얼마부터' : '얼마까지'}
    onChange={e => { const v = e.target.value.replace(/[^\d]/g, ''); const n = { ...lens, [k]: v ? +v : null }; onEdit({ ...n, text: `${n.min != null ? won(n.min) + '원' : ''}~${n.max != null ? won(n.max) + '원' : ''} 사이` }); }} aria-label={k === 'min' ? '최소 가격' : '최대 가격'} />;
  return (
    <div className="apw-ln" ref={ref} onDragOver={e => host && e.preventDefault()} onDrop={e => { const id = e.dataTransfer.getData('text/blip-lens'); if (id && host) onPin(id); }}>
      {lens ? (
        <span className="apw-ln-chip">
          <button className="apw-ln-on" onClick={() => setOpen(o => !o)} title={`${host}에서 계속 적용 중`}>
            <i>◐</i><b>{lens.text}</b>{count && <small>{count}</small>}
          </button>
          <button className="apw-ln-x" onClick={onUnpin} aria-label="이 사이트에서 필터 떼기">×</button>
        </span>
      ) : (
        <button className="apw-ln-add" onClick={onLib} disabled={!host} title={host ? '내 필터 · 추천 필터' : '사이트를 열면 필터를 붙일 수 있어요'}>＋ 필터</button>
      )}
      {open && lens && (
        <div className="apw-ln-pop">
          <p className="apw-ln-sent">{num('min')}<span>원 ~</span>{num('max')}<span>원 사이</span></p>
          <label className="apw-ln-ck"><input type="checkbox" checked={lens.unk} onChange={e => onEdit({ ...lens, unk: e.target.checked })} /><span>블립 판정불가 <b>{lens.unk ? '포함' : '제외'}</b></span></label>
          <small className="apw-ln-note">◐ 판정불가 = 옵션마다 가격이 달라 범위 안인지 정할 수 없는 상품</small>
          <small className="apw-ln-note">{host}에 계속 떠요 · 다른 필터로 바꾸려면 × 후 ＋ 필터</small>
        </div>
      )}
    </div>
  );
}

// 추천 필터 — 지금 컴포넌트 · 예산에서 나온 기준 (이유 한 줄)
const recOf = name => (FOOD.test(name)
  ? [['1만~2만원 사이', '음식 값 150,000원 ÷ 9명 기준 한 접시'], ['2만원 이하', '가볍게 여러 개 담기'], ['5만원 이상', '메인 한 판만 크게']]
  : [['6만원 이하', '참가비 1인 61,000원 안에서'], ['10만~20만원 사이', '대관비용 200,000원 기준'], ['3만원 이하', '굿즈 비용 80,000원 쪼개 사기']]);

// ＋ 필터 → 모달: 내가 만들어 둔 필터 + 추천 필터 + 새로 만들기. 끌기 시작하면 모달이 비켜서 화면에 놓을 수 있음
function LensModal({ name, host, lenses, drag, setDrag, onPin, onSave, onClose }) {
  const [txt, setTxt] = useState('');
  const [err, setErr] = useState(false);
  useEffect(() => { const esc = e => e.key === 'Escape' && onClose(); document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, [onClose]);
  const make = text => { const r = parseLens(text); return r && { id: 'l' + Date.now(), text: text.trim(), ...r, unk: true }; };
  const add = e => { e.preventDefault(); const l = make(txt); if (!l) { setErr(true); return; } onSave(l); setTxt(''); setErr(false); };
  const recs = recOf(name).filter(([t]) => !lenses.some(l => l.text === t));
  const chip = (l, sub) => (
    <button key={l.id || l.text} className="apw-lm-chip" draggable
      onDragStart={e => { e.dataTransfer.setData('text/blip-lens', l.id || 'new:' + l.text); setTimeout(() => setDrag(true), 0); }}
      onDragEnd={() => setDrag(false)}
      onClick={() => { const x = l.id ? l : make(l.text); if (!l.id) onSave(x); onPin(x.id); onClose(); }}>
      <i>◐</i><span>{l.text}</span>{sub && <small>{sub}</small>}
    </button>
  );
  return (
    <div className={`apw-lm${drag ? ' away' : ''}`} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="apw-lm-box" role="dialog" aria-label="필터">
        <header><b>필터</b><small>눌러서 {host}에 붙이거나, 화면으로 끌어다 놓아요</small><button onClick={onClose} aria-label="닫기">×</button></header>
        <section><h6>내 필터</h6><div className="apw-lm-list">{lenses.map(l => chip(l))}</div></section>
        {!!recs.length && <section><h6>추천 필터</h6><div className="apw-lm-list rec">{recs.map(([t, why]) => chip({ text: t }, why))}</div></section>}
        <form className={`apw-ln-new${err ? ' err' : ''}`} onSubmit={add}>
          <input value={txt} onChange={e => { setTxt(e.target.value); setErr(false); }} placeholder="새 필터를 문장으로 — 예: 3만~5만원 사이" spellCheck="false" aria-label="새 필터 문장" />
          <button type="submit">만들기</button>
        </form>
        {err && <small className="apw-ln-err">금액이 들어간 문장으로 써 주세요 · 예: 2만원 이하</small>}
      </div>
    </div>
  );
}

export default function WebWin({ name, onPut, scene }) {
  const [lenses, setLenses] = useState(() => load(LK, DEF_LENS));
  const [pins, setPins] = useState(() => load(PK, {})); // { 'coupang.com': lensId } — 한 번 놓으면 그 사이트에 계속
  const [drag, setDrag] = useState(false);
  useEffect(() => { localStorage.setItem(LK, JSON.stringify(lenses)); }, [lenses]);
  useEffect(() => { localStorage.setItem(PK, JSON.stringify(pins)); }, [pins]);
  const [lib, setLib] = useState(false); // ＋ 필터 모달
  // 예산이면 ‹ › 장면(엑셀 · 계좌 · 영상) 중 하나로 시작 · 음식 메뉴면 처음부터 쿠팡
  const [hist, setHist] = useState(() => (scene != null ? [SCENES[scene].p] : FOOD.test(name) ? [{ k: 'cp', q: '파티음식', picks: [] }] : []));
  const [at, setAt] = useState(hist.length - 1); // -1 = 첫 화면
  const [q, setQ] = useState('');
  const page = at >= 0 ? hist[at] : null;
  const open = p => { const h = [...hist.slice(0, at + 1), p]; setHist(h); setAt(h.length - 1); setQ(''); };
  const patch = p => setHist(hist.map((x, i) => (i === at ? { ...x, ...p } : x)));
  const navigate = raw => {
    const s = raw.trim(); if (!s) return;
    const url = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(s) && !/\s/.test(s);
    if (url ? /coupang/.test(s) : (/쿠팡|파티/.test(s) || FOOD.test(s))) return open({ k: 'cp', q: url ? '파티음식' : s, picks: [] });
    open({ k: 'srch', q: url ? s.replace(/^https?:\/\//, '') : s });
  };
  const shortcut = k => open(k === 'cp' ? { k, q: '파티음식', picks: [] } : k === 'srch' ? { k, q: name } : { k });
  const url = urlOf(page);
  const putTxt = `＋ ${name}에 넣기${page?.k === 'cp' && page.picks.length ? ` · 담은 ${page.picks.length}개` : ''}`;
  const host = hostOf(page);
  const lens = lenses.find(l => l.id === pins[host]) || null;
  // 놓을 때 id · 추천 필터는 'new:문장' → 그때 내 필터로 저장
  const pin = id => {
    if (id.startsWith('new:')) { const t = id.slice(4), r = parseLens(t); if (!r) return; const l = lenses.find(x => x.text === t) || { id: 'l' + Date.now(), text: t, ...r, unk: true }; if (!lenses.includes(l)) setLenses(ls => [...ls, l]); id = l.id; }
    setPins(p => ({ ...p, [host]: id }));
  };
  const count = lens && page?.k === 'cp' ? `${cpShown(CP_ITEMS, lens).length}/${CP_ITEMS.length}` : '';
  return (
    <div className="apw">
      {/* 맨 위 = 브라우저 주소줄 (검색어/URL) */}
      <div className="apw-bar">
        <button onClick={() => setAt(a => Math.max(-1, a - 1))} disabled={at < 0} aria-label="뒤로">‹</button>
        <button onClick={() => setAt(a => Math.min(hist.length - 1, a + 1))} disabled={at >= hist.length - 1} aria-label="앞으로">›</button>
        <button onClick={() => setAt(-1)} aria-label="첫 화면" title="첫 화면">⌂</button>
        <form className="apw-url" onSubmit={e => { e.preventDefault(); const el = e.currentTarget.elements.q; navigate(el.value); el.blur(); }}>
          <i>{page ? '🔒' : '⌕'}</i>
          <input name="q" key={url} defaultValue={url} placeholder="검색어 또는 주소 입력" spellCheck="false" aria-label="검색어 또는 주소" />
        </form>
        <LensSlot host={host} lens={lens} count={count} onPin={pin} onLib={() => setLib(true)}
          onUnpin={() => setPins(p => { const n = { ...p }; delete n[host]; return n; })}
          onEdit={l => setLenses(ls => ls.map(x => (x.id === l.id ? l : x)))} />
        {page && page.k !== 'bankgate' && <button className="apw-put" onClick={() => onPut(stepOf(page))}>{putTxt}</button>}
      </div>
      <div className="apw-body" onDragOver={e => drag && page && e.preventDefault()} onDrop={e => { const id = e.dataTransfer.getData('text/blip-lens'); if (id && page) { pin(id); setLib(false); } setDrag(false); }}>
        {drag && page && <div className="apw-ln-drop"><b>여기 놓으면 {host}에서 계속 떠요</b></div>}
        {!page && (
          <div className="apw-start">
            <form className="apw-q" onSubmit={e => { e.preventDefault(); navigate(q); }}>
              <i>⌕</i><input value={q} onChange={e => setQ(e.target.value)} placeholder={`${name}에 넣을 것을 찾아요`} autoFocus spellCheck="false" aria-label="검색" />
              <button type="submit" aria-label="검색">→</button>
            </form>
            <div className="apw-sc">{scOf(name).map(([ic, t, k]) => <button key={t} onClick={() => shortcut(k)}><i className={ic === 'G' ? 'g' : ''}>{ic}</i><span>{t}</span></button>)}</div>
            <small className="apw-hint">찾은 화면은 위 ‘＋ {name}에 넣기’로 이 컴포넌트에 들어가요</small>
          </div>
        )}
        {page?.k === 'cp' && <Coupang q={page.q} picks={page.picks} lens={lens} onPick={id => patch({ picks: page.picks.includes(id) ? page.picks.filter(x => x !== id) : [...page.picks, id] })} />}
        {page?.k === 'srch' && <Srch q={page.q} onOpen={open} />}
        {page?.k === 'bankgate' && (
          <div className="apw-gate">
            <div className="apw-gatebox">
              <b className="apw-gateic">🏦</b>
              <h4>모임통장 구매내역</h4>
              <p>1/8 파티 모임통장에서 나간 돈을 불러와<br />예산 옆에 실제 금액으로 붙여요</p>
              <button onClick={() => open({ k: 'bank' })}>계좌정보로 구매내역 불러오기</button>
              <small>카카오뱅크 · 토스뱅크 · KB국민 · 신한</small>
            </div>
          </div>
        )}
        {page && !['cp', 'srch', 'bankgate'].includes(page.k) && <div className="apw-app"><StepView step={{ v: stepOf(page, 'tmp').v }} /></div>}
      </div>
      {lib && <LensModal name={name} host={host} lenses={lenses} drag={drag} setDrag={setDrag} onPin={pin} onSave={l => setLenses(ls => [...ls, l])} onClose={() => { setLib(false); setDrag(false); }} />}
    </div>
  );
}
