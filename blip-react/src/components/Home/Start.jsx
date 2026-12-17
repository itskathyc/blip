// 생산자 화면 시작페이지 (2026-12-14 · 폴더): 히스토리 루트 = 폴더.
// 폴더에 올리면 안의 기록 캡쳐가 빼꼼 올라오고, 그 위에서 스크롤하면 기록 ~10개를 위아래로 넘겨봄.
// 클릭하면 오른쪽에 풀 히스토리 목록(읽기 전용) — 첫 화면에선 ＋·− 없음, 더하고 빼는 건 만들기([00 맥락])에서.
import { Fragment, useEffect, useRef, useState } from 'react';
import { startMake, setCtxTrail, setBriefDraft, runBrief, openPurpose, setPurList, savedFilters } from '../Make/store';
import { ROUTES, VOYAGE, NEXT, NEXT_WORDS, flowSteps } from './startData';
import StepView, { Timeline, useChatSent } from './StepView';
import CreateBtn from './CreateBtn';
import BlockStudio, { scriptAsk, fitsNeeds } from './FilterBlocks';
import { fdDefault, loadFd, saveFd, FD_BLANK, FD_GIFT, MCPS, SCOPE, fitsScope, enablerOf, eul } from './FilterStudio';
import '../Make/Make.css';
import './Start.css';

// 선언 문장이 히스토리 루트와 닿는지 (낱말 하나라도 겹치면 그 루트가 선언의 맥락)
const routeOf = t => {
  const words = t.toLowerCase().split(/[\s·,+]+/).filter(w => w.length >= 2);
  return ROUTES.find(h => { const hay = (h.t + ' ' + h.k).toLowerCase(); return words.some(w => hay.includes(w)); }) || null;
};

// 남의 루트를 보고 오면 내 계획에 끼워 넣기 (12-16): 태현의 네덜란드 걸음 → 내 '네덜란드 여행 계획' 어디에
//   내 계획에 없던 것(항공 · 관광 · 법 · 맛집) = 새 걸음 · 이미 있는 맥락(숙소 · 쿠켄호프 · 공항 이동) = 그 걸음 아래 ㄴ 줄
const TH_INTO = { mine: 'nl', from: 'vy-th', at: { st0: { after: 'st2' }, st1: { under: 'st4' }, st2: { after: 'st4' }, st3: { under: 'st2' }, st4: { under: 'st3' }, st5: { after: 'end' }, st6: { after: 'end' } } };
const thStep = id => { const r = VOYAGE.find(x => x.id === TH_INTO.from), i = +id.slice(2); return r && { ...r.flow[i], id: 'th' + i, from: r.who, fromAva: r.ava }; };
const withTh = (seen, list) => {
  let out = [...list];
  seen.filter(id => TH_INTO.at[id]?.after).forEach(id => {
    const st = thStep(id), aft = TH_INTO.at[id].after;
    if (aft === 'end') { const k = out.findIndex(x => !/^(st|th)/.test(x.id)); out.splice(k < 0 ? out.length : k, 0, st); return; } // 내가 담은 걸음보다 앞
    let k = out.findIndex(x => x.id === aft); while (k >= 0 && out[k + 1]?.id?.startsWith('th')) k++; // 같은 자리에 먼저 끼운 것 다음
    out.splice(k + 1, 0, st);
  });
  return out;
};
const DECK = ['pt', 'hj', 'fu', 'nl'].map(id => ROUTES.find(r => r.id === id)); // 맨 앞 = 1/8일 파티준비 (12-15 데모 기준) · 블립 제안

const declare = t => {
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '선언 · ' + t, kind: 'make', ctx: 'work' } }));
  startMake(t);
  // 카드의 가장 처음은 늘 맥락: 선언과 닿는 히스토리가 있으면 그 걸음들을 바탕으로 깔아줌
  const r = routeOf(t);
  if (r) setCtxTrail({ t: r.t, guess: t, declared: true, steps: flowSteps(r), extras: r.extras, flowLen: r.flow.length, around: r.around });
};

// 루트에서 바로 만들기: 확인 버튼 없이 짐작한 목적으로 실행까지 — 맥락은 [00 맥락]에서, 목적은 아래 프롬프트에서 고침
const create = (r, steps) => {
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '맥락에서 만들기 · ' + r.t, kind: 'make', ctx: 'work' } }));
  startMake(r.guess);
  setBriefDraft('di', r.intent);
  setCtxTrail({ t: r.t, guess: r.guess, steps, extras: r.extras, flowLen: r.flow.length, around: r.around, persona: r.persona, digs: r.digs, gen: r.gen, comps: r.comps, more: r.more, detail: r.detail });
  setPurList(r.lines || [r.guess]); // intention 줄 = 목적 불릿 (같은 목록)
  runBrief(r.guess, r.intent);
  openPurpose(true); // 12-14: 다음 화면은 intention부터 — 엮은 방식 → 의도 확인
};
export const createFromRoute = create; // 생산자2(목업 iframe)의 create도 같은 길로 (Root가 message로 받음)

/* 검색창 소화 (12-14): Enter → 버튼과 같은 뱀 — 입력창 윤곽이 불룩 밀리며 왼→오로 지나가고,
   지나간 글자는 그 불룩한 자리로 빨려 들어감. 다 삼키면 선언 */

// 대표 이미지 = 사진이 있는 걸음(룩 · 인스타 · 유튜브 · 웹)부터, 없으면 첫 화면
const VIS = ['shot', 'look', 'ig', 'yt', 'web', 'nv', 'bl'];
const heroOf = h => { const all = [...h.flow, ...(h.extras || [])].filter(x => x.v); return VIS.map(k => all.find(x => x.v.k === k)).find(Boolean) || all[0] || null; };

/* 왼쪽 레일 (12-16): 생산화면과 같은 레일을 첫 화면에도 — 홈만 열려 있고 나머지는 create하면 열림 */
function Rail({ cur }) {
  const items = [['01', '화면설계', '컴포넌트 · 연동 · 생성'], ['02', '맥락설계', '컴포넌트별 콘텐츠']];
  return (
    <nav className="mkr" aria-label="생성 단계">
      <button className="mkr-home on" aria-current="page" title="홈">
        <span className="n"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" /></svg></span>
        <span className="tx"><b>홈</b></span>
      </button>
      <button className="mkr-brand lock" disabled title="create하면 열려요"><span className="n">I</span><span className="tx"><b>intention</b><small>{cur?.guess || '무엇을 만들지 고르면 열려요'}</small></span></button>
      {items.map(([n, t, d]) => (
        <button key={n} className="lock" disabled title="create하면 열려요"><span className="n">{n}</span><span className="tx"><b>{t}</b><small>{d}</small></span></button>
      ))}
    </nav>
  );
}

/* 히스토리 앱 아이콘 — 대표 화면을 작게 잘라 둥근 네모 안에 · 누르면 위 Create Journey 카드가 바뀜 */
function AppIcon({ h, on, pick, grab, moving }) {
  const st = heroOf(h);
  return (
    <button className={'g6-app' + (on ? ' on' : '') + (moving ? ' g6-mv' : '')} data-ord={h.id} onPointerDown={e => { e.preventDefault(); grab(e, h); }} onClick={() => pick(h)} aria-pressed={on} title={h.t + ' · 끌어서 순서 바꾸기'}>
      {/* 아이콘 (12-16): h.ico가 있으면 그것 — 이미지 경로면 사진, 아니면 이모지 · 없으면 대표 화면을 작게 */}
      <span className={'g6-ico' + (h.ico ? ' g6-icoset' : '')}>{h.ico
        ? (h.ico.startsWith('/') ? <img src={h.ico} alt="" draggable="false" /> : <span className="g6-icoemo">{h.ico}</span>)
        : st && <span className="g6-icoin"><StepView step={st} /></span>}</span>
      <span className="g6-apt">{h.who ? <><b>{h.who}</b>{h.t.replace(h.who + '의 ', '')}</> : h.t.replace(/ 루트$/, '')}</span>
    </button>
  );
}

// 필터 문장 채우기 — 맥락설계의 '[이름]이 말한 것만 보기'를 그 필터에 걸린 사람 이름으로 (조사까지)
const bat = w => { const c = (w || '').slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0; };
const fill = (label, n) => label.replace(/\[이름\](이|가|은|는|을|를)?/g, (_, j) => n + (!j ? '' : (j === '이' || j === '가') ? (bat(n) ? '이' : '가') : (j === '은' || j === '는') ? (bat(n) ? '은' : '는') : (bat(n) ? '을' : '를')));

const candsOf = (cur, pov, w) => {
  const out = [];
  if (w) {
    const hit = NEXT_WORDS.find(([re]) => re.test(w));
    const c = hit ? hit[1](w) : { s: 'gg', a: `‘${w}’ 검색`, v: { k: 'gg', q: w, res: [[`${w} — 후기 모음`, '블로그 · 카페 · 최근 3개월'], [`${w} 추천 리스트`, `${cur.t} 맥락으로 좁힘`]] } };
    out.push({ ...c, why: `더 볼 것 · “${w}”` + (pov !== '나' ? ` — ${pov}의 기록과 함께` : '') });
  }
  const bank = NEXT[cur.id] || {};
  out.push(...(bank[pov] || []), ...(pov !== '나' ? bank.나 || [] : []));
  if (!out.length) out.push({ s: 'gg', a: `${cur.guess} — 다음 검색`, why: `목적 · ${cur.guess}`, v: { k: 'gg', q: cur.guess, res: [[`${cur.guess} 다음 단계`, '비슷한 흐름의 사람들이 다음에 본 것'], [`${cur.guess} 체크리스트`, '빠뜨린 것 찾기']] } });
  return out;
};

/* LLM 에이전트 (12-16): 오른쪽 아래 반. 맥락 = 지금 왼쪽에 띄운 콘텐츠(걸음).
   시연이라 실제 LLM을 부르지 않고, 그 콘텐츠의 데이터(표 · 대화 · 메모)에서 답함 — 못 찾으면 다음 콘텐츠를 찾아 왼쪽에 띄움 */
const won = n => n.toLocaleString('ko-KR');
// 이 기록에 나오는 사람들 = 관점 후보 (나 + 대화 속 이름 + 문자 상대 + Voyage 주인)
/* [+] 다음 걸음 (12-16): 히스토리 맨 아래 ——[+]—— → 무엇을 볼지 쓰면 페이지 추천(왼쪽) → 그 안에서 행동하면 히스토리에 담김.
   기존 맥락과 이어지면 그 걸음 아래(ㄴ)로 들어가며 그 걸음이 눌리고, 새 맥락이면 맨 아래 새 걸음으로. */
const KU_ITEMS = [
  { n: '[컬리] 파티 핑거푸드 플래터 (6종) 24p', p: 29900, was: 34900, off: 14, rv: '999+', bg: '#efe3f5', e: '🍢', tag: 'Kurly Only' },
  { n: '[하코야] 생크림 생일 케이크 2호', p: 32000, rv: '2,140', bg: '#fbe9ee', e: '🎂', tag: '샛별배송' },
  { n: '[존쿡 델리미트] 바비큐 폭립 500g', p: 18900, was: 22900, off: 17, rv: '999+', bg: '#f4dccb', e: '🍖' },
  { n: '[KF365] 샤인머스캣 1.5kg', p: 19900, rv: '999+', bg: '#e6f2d9', e: '🍇' },
  { n: '[미쉐린 셰프] 트러플 감자튀김 400g', p: 8900, was: 10900, off: 18, rv: '812', bg: '#f6e7c4', e: '🍟' },
  { n: '[컬리] 미니 카나페 크래커 세트', p: 12900, rv: '503', bg: '#f1e8dc', e: '🧀' },
  { n: '[라라스윗] 저당 아이스크림 파티팩', p: 15900, was: 19800, off: 20, rv: '1,203', bg: '#e8eef9', e: '🍨' },
  { n: '[하이볼 키트] 무알콜 칵테일 6종', p: 13900, rv: '377', bg: '#e2f1f3', e: '🍹' },
];
const YT_VIDS = [
  { t: '10명 생일파티 게임 BEST 7 | 준비물 거의 없이 1시간 순삭', ch: '파티플래너 하루', ava: '🎈', views: '48만회', ago: '3개월 전', dur: '12:41', bg: 'linear-gradient(135deg,#ff9a8b,#ff6a88)', e: '🎲', desc: '몸으로 말해요 · 라이어게임 · 초성퀴즈 — 순서대로 하면 분위기 안 식어요', tags: ['#생일파티게임', '#홈파티'] },
  { t: '파티룸에서 하기 좋은 레크리에이션 | 9명 기준 진행표 공유', ch: 'MC 도윤', ava: '🎤', views: '21만회', ago: '1개월 전', dur: '9:05', bg: 'linear-gradient(135deg,#7f7fd5,#86a8e7)', e: '🎤', desc: '30분 단위 진행표 · 상품 없이도 되는 벌칙', tags: ['#레크리에이션'] },
  { t: '마피아 게임 처음 하는 사람도 바로 하는 법 (카드 없이)', ch: '보드게임 카페 주인', ava: '🃏', views: '93만회', ago: '1년 전', dur: '7:32', bg: 'linear-gradient(135deg,#232526,#414345)', e: '🕵️', desc: '폰 하나로 직업 나누기 · 사회자 대본', tags: ['#마피아게임'] },
  { t: '생일 주인공 울리는 깜짝 이벤트 5가지', ch: '이벤트 장인', ava: '🎁', views: '35만회', ago: '2주 전', dur: '6:18', bg: 'linear-gradient(135deg,#f7971e,#ffd200)', e: '🎉', desc: '롤링페이퍼 영상 · 케이크 등장 타이밍', tags: ['#깜짝이벤트'] },
];
const ggPage = q => ({ s: 'gg', a: `Google — ${q}`, v: { k: 'gg', q, res: [[`${q} — 추천 모음`, '블로그 · 후기 모아보기'], [`${q} — 이번 주 인기`, '최근 1주 · 저장 많은 순']] } });
const PLUS = [
  { re: /컬리|마켓|장보|음식|간식|마트|식재료|과일|케이크|안주/, ctx: s => s.find(x => x.v?.k === 'cp' || /장보기|음식/.test(x.a)),
    page: q => ({ s: 'ku', a: '마켓컬리 — 파티음식', v: { k: 'ku', q: q.replace(/마켓\s?컬리|컬리|에서|띄워\S*|보여\S*/g, '').trim() || '파티음식', items: KU_ITEMS } }) },
  { re: /게임|이벤트|레크|놀이|유튜브|마피아|퀴즈/, newName: '파티 이벤트 콘텐츠',
    page: () => ({ s: 'yt', a: '유튜브 — 파티 게임', v: { k: 'ytl', q: '생일파티 게임 9명', vids: YT_VIDS } }) },
  { re: /옷|룩|원피스|드레스|코디/, ctx: s => s.find(x => /파티룩/.test(x.a)), page: ggPage },
  { re: /날짜|일정|시간|약속/, ctx: s => s.find(x => x.v?.k === 'cal'), page: ggPage },
  { re: /회비|입금|정산|송금/, ctx: s => s.find(x => x.v?.k === 'gsheet'), page: ggPage },
];
// ctxSel: 'auto' | 걸음 id | 'new'
const plusOf = (steps, q, ctxSel) => {
  const r = PLUS.find(x => x.re.test(q));
  const step = { ...(r ? r.page(q) : ggPage(q)), id: 'nx' + Date.now() };
  const hit = ctxSel === 'auto' ? r?.ctx?.(steps) : ctxSel !== 'new' ? steps.find(x => x.id === ctxSel) : null;
  const attach = hit ? { sid: hit.id, name: hit.a.split(' — ')[0] } : { newName: (ctxSel === 'new' || !r?.newName ? q.replace(/(의\s*)?관점에서|띄워\S*|보여\S*/g, '').trim() : r.newName) || q };
  return { step, attach };
};
const ro = w => { const c = (w || '').charCodeAt(w.length - 1) - 0xac00; const j = c >= 0 && c < 11172 ? c % 28 : 0; return !j || j === 8 ? '로' : '으로'; }; // 받침 따라 로/으로
const PLUS_CHIPS = ['마켓컬리에서 파티음식', '파티 게임 유튜브', '생일 케이크'];

const peopleOf = h => {
  const ns = new Set(['나']);
  if (h.who) ns.add(h.who);
  [...h.flow, ...(h.extras || [])].forEach(x => { (x.v?.msgs || []).forEach(([w]) => { if (w !== 'me' && w !== 'them') ns.add(w); }); if (x.v?.app === 'sms') ns.add(x.v.room); });
  return [...ns];
};
const answerOf = (cur, st, q, pov = '나') => {
  const v = st?.v;
  if (v?.k === 'gsheet') {
    const ci = v.cols.findIndex(c => /입금액|회비/.test(c));
    if (ci >= 0) {
      const paid = v.rows.filter(r => r[ci]), unpaid = v.rows.filter(r => !r[ci]);
      const sum = paid.reduce((a, r) => a + (+String(r[ci]).replace(/[^0-9]/g, '') || 0), 0);
      if (/미입금|안\s?낸|안\s?냈|누가|누구|빠진/.test(q)) return { t: `미입금 ${unpaid.length}명 — ${unpaid.map(r => r[0] + (r[3] ? `(${r[3]})` : '')).join(', ')}`, look: { col: ci, rows: unpaid.map(r => v.rows.indexOf(r)), what: `‘${v.cols[ci]}’ 빈칸 찾는 중` } };
      if (/문자|메시지|알림|독촉|보내|공지/.test(q)) return { t: `미입금 ${unpaid.length}명(${unpaid.map(r => r[0]).join(' · ')})에게 보낼 문자 초안이에요:`, draft: `[1/8 파티] 회비 ${paid[0]?.[ci] || ''}원 입금 부탁드려요 🙏 모임통장으로 1/6까지! 이미 보냈으면 말씀해 주세요.` };
      if (/합계|총|얼마|모인|잔액/.test(q)) return { t: `${won(sum)}원입니다.`, look: { col: ci, rows: paid.map(r => v.rows.indexOf(r)), what: `‘${v.cols[ci]}’ 열 ${paid.length}칸 더하는 중` } };
      return `‘${v.title}’ — ${v.foot || `${v.rows.length}행`}. ‘미입금자’ · ‘합계’ · ‘문자 보내줘’처럼 물어보세요.`;
    }
  }
  // 화면 캡쳐(파티룩 보기) — 'OO의 관점에서 XX' → 다음 화면(상품 상세)을 띄우고, 이 걸음 안에 하위 불릿으로
  if (v?.k === 'shot' && v.pages.length > (v.tapTo ?? 0) + 1) {
    const m = /^\s*(.+?)(?:의|이|가)?\s*(?:관점|눈|시선|입장)(?:에서|으로|로)?\s*(.*)$/.exec(q);
    const who = m ? m[1].trim() : pov;
    const what = (m ? m[2] : q).replace(/\s*(보여\s*줘|찾아\s*줘|볼래|보기|추천해\s*줘)\s*[.!?]*$/, '').trim() || '다른 것';
    return { t: `${who}의 관점으로 ‘${what}’ — 다음 페이지를 띄웠어요. 파티룩 보기 안에 담았어요.`, sub: { label: `${who} 관점으로 알고리즘 세팅 · ${what}`, page: v.pages.length - 1 } };
  }
  if (v?.k === 'chat' && /요약|정리|뭐라|무슨/.test(q)) {
    const ms = v.msgs.filter(m => m[0] !== 'me').slice(-3).map(m => `${m[0] === 'them' ? v.room : m[0]}: ${m[1]}`);
    return `‘${v.room}’ 최근 — ${ms.join(' / ')}`;
  }
  const c = candsOf(cur, pov, q)[0];
  return { t: `‘${c.a}’ — 위 히스토리에 더했어요.`, next: c };
};
// 받은 파일 한 줄 요약 — 표(CSV · TSV · 텍스트)는 실제로 읽어 행 · 열을 셈, 사진 · 그 밖은 이름 · 크기
const kb = n => (n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + 'KB' : (n / 1024 / 1024).toFixed(1) + 'MB');
const fileNote = async ({ f }) => {
  if (f.type.startsWith('image/')) return `🖼 ‘${f.name}’ 사진 받았어요 (${kb(f.size)}).`;
  if (/\.(csv|tsv|txt|md)$/i.test(f.name) || f.type.startsWith('text/')) {
    try {
      const rows = (await f.text()).split(/\r?\n/).filter(l => l.trim());
      if (/\.(csv|tsv)$/i.test(f.name) && rows.length) { const head = rows[0].split(/\.tsv$/i.test(f.name) ? '\t' : ','); return `📊 ‘${f.name}’ — ${rows.length - 1}행 · 열 ${head.length}개 (${head.slice(0, 4).join(', ')}${head.length > 4 ? ' …' : ''})`; }
      return `📄 ‘${f.name}’ — ${rows.length}줄 읽었어요.`;
    } catch { /* 못 읽으면 아래로 */ }
  }
  return `📄 ‘${f.name}’ 받았어요 (${kb(f.size)}).`;
};
/* ＋ 꾹 누르기 (12-16): 다음 제안 설계 — 에이전트 자리에 잠깐 뜨는 [관점]의 관점에서 [무엇]에 대하여 */
const FILTER_ASK = '어떤걸 필터로 만들어드릴까요?'; // 필터 설계 중 에이전트의 첫 말

function PlanForm({ people, onGo, onClose }) {
  const [pov, setPov] = useState('나');
  const [topic, setTopic] = useState('');
  const t = useRef(null);
  useEffect(() => { t.current?.focus(); }, []);
  const go = () => { if (topic.trim()) onGo(pov.trim() || '나', topic.trim()); };
  return (
    <div className="g6-plan" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
      <div className="g6-planh"><b>＋ 다음 제안 설계</b><button onClick={onClose} aria-label="닫기">✕</button></div>
      <div className="g6-planr">
        <span className="k">관점</span>
        <div className="ppl">{people.map(n => <button key={n} className={pov === n ? 'on' : ''} onClick={() => setPov(n)}>{n}</button>)}</div>
        <input value={people.includes(pov) ? '' : pov} onChange={e => setPov(e.target.value)} placeholder="직접 — 예: 파티 이벤트 기획" spellCheck="false" aria-label="관점 직접 입력" />
      </div>
      <div className="g6-planr s">
        <b>{pov || '나'}</b><span>의 관점에서</span>
        <input ref={t} value={topic} onChange={e => setTopic(e.target.value)} placeholder="무엇" spellCheck="false" aria-label="무엇에 대하여"
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) go(); }} />
        <span>에 대하여</span>
        <button className="go" disabled={!topic.trim()} onClick={go}>제안 받기</button>
      </div>
    </div>
  );
}

/* 패널 없는 에이전트 (12-17) — 콘텐츠 왼쪽 아래에 떠 있음
   (1) 상황에 바로 반응: 밖에서 blip:agentsay 가 오면 말풍선이 그 자리에 뜨고 잠시 뒤 사라짐 (올려두면 머무름)
   (2) 관점으로 대답: '✦ [나]의 관점에서 묻기' → 관점을 고르고 물으면 그 사람의 눈으로 답함 */
function Whisper({ cur, step, ask, onAdd, onSub }) {
  const [msgs, setMsgs] = useState([]); // { id, t, saw, pov, draft, busy }
  const [open, setOpen] = useState(false);
  const [pov, setPov] = useState('나');
  const [q, setQ] = useState('');
  const hold = useRef(false), inp = useRef(null), n = useRef(0);
  const push = m => { const id = ++n.current; setMsgs(o => [...o.filter(x => !x.busy), { ...m, id }].slice(-3)); return id; };
  const drop = id => setMsgs(o => o.filter(x => x.id !== id));
  const later = (id, ms = 9000) => { const tick = () => (hold.current ? setTimeout(tick, 1500) : drop(id)); setTimeout(tick, ms); };
  useEffect(() => {
    const on = e => later(push({ t: e.detail.t, saw: e.detail.saw }));
    addEventListener('blip:agentsay', on); return () => removeEventListener('blip:agentsay', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) inp.current?.focus(); }, [open]);
  const people = peopleOf(cur);
  const send = () => {
    const t = q.trim(); if (!t) return; setQ('');
    const a = ask ? ask(t) : answerOf(cur, step, t, pov), r = typeof a === 'string' ? { t: a } : a;
    const what = r.look?.what || (step ? `‘${step.a}’ 화면 보는 중` : '기록 보는 중');
    push({ busy: 1, saw: what, pov });
    if (r.look) dispatchEvent(new CustomEvent('blip:agentlook', { detail: r.look }));
    setTimeout(() => {
      if (r.next) onAdd(r.next);
      if (r.sub) onSub(step.id, r.sub);
      later(push({ t: r.t, draft: r.draft, saw: what.replace(/ 보는 중$/, ' 봄').replace(/ 찾는 중$/, ' 찾음').replace(/ 더하는 중$/, ' 더함'), pov, q: t }), 14000);
    }, r.look ? 1300 : 700);
  };
  return (
    <div className="g10" onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; }}>
      {msgs.map(m => (
        <div key={m.id} className={'g10-b' + (m.busy ? ' busy' : '')}>
          <div className="g10-h">
            <span>✦{m.pov && m.pov !== '나' ? <b>{m.pov}의 관점</b> : m.pov ? <b>나의 관점</b> : null}{m.saw && <small>👀 {m.saw}{m.busy && '…'}</small>}</span>
            {!m.busy && <button onClick={() => drop(m.id)} aria-label="닫기">✕</button>}
          </div>
          {m.q && <em>“{m.q}”</em>}
          {m.t && <p>{m.t}</p>}
          {m.draft && <blockquote>{m.draft}</blockquote>}
        </div>
      ))}
      {open ? (
        <div className="g10-ask" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
          <div className="g10-pov">{people.map(x => <button key={x} className={pov === x ? 'on' : ''} onClick={() => { setPov(x); inp.current?.focus(); }}>{x}</button>)}
            <input value={people.includes(pov) ? '' : pov} onChange={e => setPov(e.target.value)} placeholder="직접 입력" spellCheck="false" aria-label="관점 직접 입력" /></div>
          <div className="g10-in"><span><b>{pov || '나'}</b>의 관점에서</span>
            <input ref={inp} value={q} onChange={e => setQ(e.target.value)} placeholder={ask ? '필터를 말로 고치기' : step ? `‘${step.a}’에 대해 묻기` : '묻기'} spellCheck="false" aria-label="에이전트에게 말하기"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) send(); }} />
            <button onClick={() => setOpen(false)} aria-label="닫기">✕</button></div>
        </div>
      ) : <button className="g10-pill" onClick={() => setOpen(true)} title="관점을 골라 물어봐요">✦ <b>{pov}</b>의 관점에서 묻기</button>}
    </div>
  );
}

function Agent({ cur, step, onAdd, onSub, ask, onHide, plan }) {
  const [msgs, setMsgs] = useState([]);
  const [q, setQ] = useState('');
  const list = useRef(null);
  const [busy, setBusy] = useState(null); // 화면을 보는 중 — 무엇을 보는지
  // 파일 추가 (12-16): ＋ 버튼 · 붙여넣기 · 끌어 놓기 → 입력칸 위 칩. 보내면 대화에 같이 올라가고 에이전트가 읽음
  const [files, setFiles] = useState([]); // [{ id, f, url(사진) }]
  const [over, setOver] = useState(false);
  const pick = useRef(null);
  // ＋ 메뉴 (12-16): 파일 추가 · 관점 변경. 관점을 고르면 ＋ 자리가 그 사람 이름이 되고, 이후 대화는 그 사람의 눈으로
  const [menu, setMenu] = useState(null); // null | 'root' | 'pov'
  const [pov, setPov] = useState('나');
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menu) return undefined;
    const h = e => { if (!menuRef.current?.contains(e.target)) setMenu(null); };
    addEventListener('pointerdown', h); return () => removeEventListener('pointerdown', h);
  }, [menu]);
  const choosePov = n => { setMenu(null); if (n === pov) return; setPov(n); setMsgs(m => [...m, { t: n === '나' ? '다시 내 관점으로 볼게요.' : `이제 ${n}의 관점으로 볼게요. 무엇을 볼까요?`, saw: `관점 변경 · ${n}` }]); };
  const addFiles = fl => { const a = [...(fl || [])].map(f => ({ id: f.name + f.size + Math.random(), f, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : null })); if (a.length) setFiles(o => [...o, ...a]); };
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy]);
  // 밖(타임라인 +1)에서 에이전트에게 말을 시킴 — blip:agentsay {t, saw}
  useEffect(() => {
    const on = e => setMsgs(m => [...m, { t: e.detail.t, saw: e.detail.saw }]);
    addEventListener('blip:agentsay', on);
    return () => removeEventListener('blip:agentsay', on);
  }, []);
  const send = async text => {
    const t = (text ?? q).trim(); if ((!t && !files.length) || busy) return;
    const att = files; setFiles([]);
    if (att.length) {
      setMsgs(m => [...m, { me: 1, t, att }]); setQ('');
      setBusy(`파일 ${att.length}개 읽는 중`);
      const lines = await Promise.all(att.map(fileNote));
      setTimeout(() => { setMsgs(m => [...m, { t: lines.join('\n') + (t ? `\n‘${t}’ — 이 파일을 맥락에 넣고 볼게요.` : '\n무엇을 해볼까요?'), saw: `파일 ${att.length}개 읽음` }]); setBusy(null); }, 700);
      return;
    }
    const a = ask ? ask(t) : answerOf(cur, step, t, pov), r = typeof a === 'string' ? { t: a } : a; // 필터 설계 중엔 설계에 대한 말로 받음
    setMsgs(m => [...m, { me: 1, t }]); setQ('');
    // 브라우저(왼쪽 화면)를 보면서 답함: 먼저 볼 곳을 짚고(왼쪽 표에 하이라이트) → 잠시 뒤 답
    const what = r.look?.what || (step ? `‘${step.a}’ 화면 보는 중` : '기록 보는 중');
    setBusy(what);
    if (r.look) dispatchEvent(new CustomEvent('blip:agentlook', { detail: r.look }));
    setTimeout(() => {
      if (r.next) onAdd(r.next);
      if (r.sub) onSub(step.id, r.sub);
      setMsgs(m => [...m, { t: r.t, draft: r.draft, saw: what }]);
      setBusy(null);
    }, r.look ? 1300 : 700);
  };
  // 첫 인사 아래 제안 칩은 없앰 (12-16) — 인사 한 줄만
  return (
    <div className={'g6-agent' + (over ? ' over' : '')}
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
      onDrop={e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}>
      {over && <div className="g6-agdrop">여기 놓으면 파일이 추가돼요</div>}
      <div className="g6-agh"><b>✦ Agent</b>{step && <span className="g6-agctx" title="지금 왼쪽에 띄운 콘텐츠가 맥락이에요">📎 {step.a}</span>}{onHide && <button className="g6-pmin" onClick={onHide} title="Agent 숨기기" aria-label="Agent 숨기기">—</button>}</div>
      <div className="g6-agl" ref={list}>
        {!msgs.length && <p className="g6-agm ai">{ask ? FILTER_ASK : step ? `‘${step.a}’를 보고 있어요. 무엇을 도와드릴까요?` : `‘${cur.t}’ 기록을 같이 볼게요.`}</p>}
        {msgs.map((m, i) => (
          <div key={i} className={'g6-agm' + (m.me ? ' me' : ' ai')}>
            {m.saw && <small className="g6-agsaw">👀 {m.saw.replace(/ 보는 중$/, ' 봄').replace(/ 중$/, '')}</small>}
            {m.att && <div className="g6-agatt">{m.att.map(x => x.url ? <img key={x.id} src={x.url} alt={x.f.name} title={x.f.name} /> : <span key={x.id} className="g6-agfile">📄 {x.f.name}</span>)}</div>}
            {m.t && <p>{m.t}</p>}
            {m.draft && <blockquote className="g6-agdraft">{m.draft}</blockquote>}
          </div>
        ))}
        {busy && <div className="g6-agm ai g6-agbusy"><small className="g6-agsaw">👀 {busy}<i>…</i></small></div>}
      </div>
      {plan && <PlanForm {...plan} />}
      {files.length > 0 && (
        <div className="g6-agpend">{files.map(x => (
          <span key={x.id} className="g6-agchip" title={x.f.name}>
            {x.url ? <img src={x.url} alt="" /> : <i>📄</i>}<b>{x.f.name}</b>
            <button onClick={() => setFiles(o => o.filter(y => y.id !== x.id))} aria-label={x.f.name + ' 빼기'}>×</button>
          </span>
        ))}</div>
      )}
      <div className="g6-agin">
        <input ref={pick} type="file" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
        <span className="g6-agplus" ref={menuRef}>
          <button className={'g6-agadd' + (pov !== '나' ? ' who' : '')} onClick={() => setMenu(m => (m ? null : 'root'))} aria-expanded={!!menu}
            aria-label={pov !== '나' ? `관점: ${pov} — 바꾸기` : '파일 추가 · 관점 변경'} title={pov !== '나' ? `${pov}의 관점으로 보는 중 — 누르면 메뉴` : '파일 추가 · 관점 변경'}>{pov !== '나' ? pov : '＋'}</button>
          {menu === 'root' && (
            <span className="g6-agmenu" role="menu">
              <button role="menuitem" onClick={() => { setMenu(null); pick.current?.click(); }}><i>📎</i>파일 추가</button>
              <button role="menuitem" onClick={() => setMenu('pov')}><i>👁</i>관점 변경<small>{pov}</small></button>
            </span>
          )}
          {menu === 'pov' && (
            <span className="g6-agmenu" role="menu">
              <b className="g6-agmh">누구의 관점으로 볼까요?</b>
              {peopleOf(cur).map(n => <button key={n} role="menuitemradio" aria-checked={n === pov} className={n === pov ? 'on' : ''} onClick={() => choosePov(n)}><i>{n === pov ? '✓' : ''}</i>{n}</button>)}
            </span>
          )}
        </span>
        <input value={q} onPaste={e => { if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); } }} onChange={e => setQ(e.target.value)} placeholder="에이전트에게 말하기" spellCheck="false" aria-label="에이전트에게 말하기"
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) send(); }} />
        <button onClick={() => send()} disabled={!q.trim() && !files.length} aria-label="보내기">↑</button>
      </div>
    </div>
  );
}

/* 필터 끌어 놓기 (12-16) — Filter 아이콘을 위 미리보기(콘텐츠)에 놓으면 그 콘텐츠만 걸러 보여줌.
   '[00]가 말한 것만 보기'는 대화(카톡 · 문자)에만 놓을 수 있고, 놓으면 [00]를 그 대화에 있는 사람 중에서 고름 */
const isSpk = f => /\[이름\]|말한|발언|한\s?말/.test(f.label); // [이름]이 있으면 사람을 고르는 필터
// 기본 필터 (12-16) — 맨 앞 ＋ 다음에 늘 놓임
//   '[ ]가 한 말만' = 대화(카톡 · 문자)에 놓고 [ ]를 그 대화 사람 중에서 고름
//   '선물하기 버튼 추가' · '가격대 고정' = 쇼핑 화면(웹)에 놓으면 그 화면 위에 붙음
const BASE_F = [
  { id: 'f-spk', label: '[이름]가 한 말만' },
  { id: 'f-gift', label: '선물하기 버튼 추가', ico: '🎁' },
  { id: 'f-price', label: '가격대 고정', ico: '₩', range: '1만~3만원' },
];
const SHOP_K = ['shot', 'web', 'look', 'cp'];
const genLabel = f => f.label.replace(/\[이름\](이|가|은|는|을|를)?/g, (_, j) => '[00]' + (j ? ((j === '이' || j === '가') ? '가' : (j === '은' || j === '는') ? '는' : '를') : ''));
const spkOf = st => {
  const v = st?.v; if (!v || v.k !== 'chat') return null;
  if (v.app === 'sms') return [v.room, '나'];
  return [...new Set(v.msgs.map(m => m[0]).filter(w => w !== 'me' && w !== 'them')), '나'];
};
// 걸음 종류 → 화면 유형 (필터 적용 범위 = 연결(MCP)이 필요한 값을 그 화면이 주는지)
const KIND_SCOPE = { cp: 'shop', shot: 'shop', look: 'shop', web: 'shop', ku: 'shop', gm: 'map', nv: 'map', nvdir: 'map', stay: 'stay', chat: 'chat', yt: 'video', ytl: 'video', ig: 'video' };
const fdOf = f => loadFd(f.id) || (f.id === 'f-gift' ? FD_GIFT : null);
const fitsOn = (f, st) => {
  if (isSpk(f)) return !!spkOf(st)?.length;
  const fd = fdOf(f);
  if (fd?.script) return !!KIND_SCOPE[st?.v?.k] && fitsNeeds(fd.needs, KIND_SCOPE[st?.v?.k]); // 블록으로 설계한 필터: 끼운 조건 · 연결이 필요한 값을 그 화면이 주면
  if (fd?.mcp) return fitsScope(fd.mcp, KIND_SCOPE[st?.v?.k]);
  return SHOP_K.includes(st?.v?.k);
};
const whyNot = (f, st) => { // 못 놓는 이유 + 가능하게 하는 연결
  if (isSpk(f)) return '대화(카톡 · 문자)에만';
  const fd = fdOf(f), sc = KIND_SCOPE[st?.v?.k];
  if (fd?.script) { const miss = (fd.needs || []).filter(n => !fitsNeeds([n], sc)).map(n => n.replace('|', ' 또는 ')); return miss.length ? `이 화면엔 ${miss.join(', ')}이 없어요` : '이 화면 유형엔 못 써요'; }
  if (!fd?.mcp) return '쇼핑 화면(웹)에만';
  const en = sc && enablerOf(sc, fd.verb);
  return `${MCPS[fd.mcp].t} 연결로는 ${SCOPE[sc]?.t || '이 화면'}에 못 써요${en && en !== fd.mcp ? ` — 🔌 ${eul(MCPS[en].t)} 연결하면 가능` : ''}`;
};
const whoKey = (st, n) => (n === '나' ? 'me' : st.v.app === 'sms' && n === st.v.room ? 'them' : n);
const filtered = (st, ap) => (ap && isSpk(ap) ? { ...st, v: { ...st.v, only: ap.names.map(n => whoKey(st, n)) } } : st); // 거르는 건 대화 화면이 — 시간 · 순서는 원래대로

/* 걸린 필터 고치기 (12-16) — 오른쪽 걸음 아래 'ㄴ … 필터 적용' 줄을 우클릭하면 그 자리에서
   가격대 고정: [   ]원 ~ [   ]원 적용 · [ ]가 한 말만: 그 대화 사람 고르기 · ✕ = 필터 빼기 */
function SubEdit({ ap, pool, onApply, onOff, onClose }) {
  const [mn, setMn] = useState(ap.min ?? 0), [mx, setMx] = useState(ap.max ?? 0), [ns, setNs] = useState(ap.names || []);
  const num = t => +String(t).replace(/[^0-9]/g, '') || 0;
  const ok = () => { onApply(ap.min != null ? { min: mn, max: mx } : { names: ns }); onClose(); };
  const key = e => { if (e.nativeEvent.isComposing) return; if (e.key === 'Enter') ok(); if (e.key === 'Escape') onClose(); };
  return (
    <div className="g6-sed" onKeyDown={key}>
      {ap.min != null ? (<>
        <span>{ap.label}</span>
        <input autoFocus value={mn.toLocaleString('ko-KR')} inputMode="numeric" aria-label="최소 가격" onChange={e => setMn(num(e.target.value))} />원 ~
        <input value={mx.toLocaleString('ko-KR')} inputMode="numeric" aria-label="최대 가격" onChange={e => setMx(num(e.target.value))} />원
      </>) : isSpk(ap) ? (<>
        {pool.map(n => { const on = ns.includes(n); return <button key={n} className={'g6-sedn' + (on ? ' on' : '')} onClick={() => setNs(on && ns.length > 1 ? ns.filter(x => x !== n) : on ? ns : [...ns, n])}>{on && '✓ '}{n}</button>; })}
        <span>{fill(ap.label, '').replace(/^\s*/, '')}</span>
      </>) : <span>{ap.label}</span>}
      {(ap.min != null || isSpk(ap)) && <button className="g6-sedok" onClick={ok}>적용</button>}
      <button className="g6-sedx" onClick={() => { onOff(); onClose(); }} aria-label="필터 빼기" title="필터 빼기">✕</button>
    </div>
  );
}

export default function Start() {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('history'); // history = 내 기록 · voyage = 다른 사람의 경험 · filter = 내 필터(스킬셋처럼 아이콘)
  const [src, setSrc] = useState('history'); // 위 카드가 고르는 목록 — Filter 탭을 봐도 그대로
  const [drag, setDrag] = useState(null); // 끌고 있는 필터
  const [over, setOver] = useState(false); // 미리보기 위에 있는지
  const [ask, setAsk] = useState(null); // 놓은 뒤 [00] 고르기 모달 — { f, key, names }
  const [applied, setApplied] = useState({}); // 콘텐츠(기록id:걸음id) → { label, name }
  const [sel, setSel] = useState(ROUTES[0].id);
  const [vi, setVi] = useState(null); // Voyage 미리보기 — 지금 보는 콘텐츠 순번
  const [view, setView] = useState(false); // Voyage View = 카드 전체로 크게 보기
  const [sug, setSug] = useState(null); // > next 제안 — 왼쪽 미리보기에 뜸
  const [added, setAdded] = useState({}); // ✓ 담은 제안 = 그 기록의 다음 걸음
  const inp = useRef(null);
  // 왼쪽(미리보기) : 오른쪽(히스토리) 비율 — 가운데 손잡이를 끌어 조절 · 두 번 누르면 반반 · 기억함
  const cardRef = useRef(null);
  const [split, setSplit] = useState(() => { const v = +localStorage.getItem('blip.g6.split2'); return v >= 25 && v <= 75 ? v : 75; });
  useEffect(() => { try { localStorage.setItem('blip.g6.split2', String(split)); } catch { /* 저장 못 해도 됨 */ } }, [split]);
  const splitDown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = cardRef.current.getBoundingClientRect();
    const mv = ev => setSplit(Math.round(Math.max(25, Math.min(75, (ev.clientX - r.left) / r.width * 100)) * 10) / 10);
    const t = e.currentTarget;
    const up = () => { t.removeEventListener('pointermove', mv); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up); document.body.classList.remove('g6-splitting'); };
    t.addEventListener('pointermove', mv); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
    document.body.classList.add('g6-splitting');
  };
  // 오른쪽 패널 (12-16): 히스토리 ↕ Agent 비율 · 하나씩 숨기기 · 통째로 숨기기(풀화면) — 숨긴 자리엔 다시 띄우는 띠/탭
  const [pane, setPane] = useState(() => { try { return { hist: true, agent: true, full: false, ...JSON.parse(localStorage.getItem('blip.g6.pane')) }; } catch { return { hist: true, agent: true, full: false }; } });
  useEffect(() => { try { localStorage.setItem('blip.g6.pane', JSON.stringify(pane)); } catch { /* 저장 못 해도 됨 */ } }, [pane]);
  // eslint-disable-next-line no-unused-vars -- Agent 패널을 되살리면 다시 씀 (12-17 제거)
  const showPane = p => setPane(o => { const n = { ...o, ...p }; if (!n.hist && !n.agent) return { hist: true, agent: true, full: true }; return n; }); // 둘 다 끄면 = 풀화면
  const [vsp, setVsp] = useState(() => { const v = +localStorage.getItem('blip.g6.vsplit'); return v >= 15 && v <= 85 ? v : 50; });
  useEffect(() => { try { localStorage.setItem('blip.g6.vsplit', String(vsp)); } catch { /* 저장 못 해도 됨 */ } }, [vsp]);
  // eslint-disable-next-line no-unused-vars -- Agent 패널을 되살리면 다시 씀 (12-17 제거)
  const vDown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const t = e.currentTarget, body = t.parentElement.getBoundingClientRect();
    t.setPointerCapture(e.pointerId);
    const mv = ev => setVsp(Math.round(Math.max(15, Math.min(85, (ev.clientY - body.top) / body.height * 100))));
    const up = () => { t.removeEventListener('pointermove', mv); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up); document.body.classList.remove('g6-vsplitting'); };
    t.addEventListener('pointermove', mv); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
    document.body.classList.add('g6-vsplitting');
  };
  // 걸음 이름 (12-16): 기본은 콘텐츠(웹) 이름만 — ' — ' 뒤 설명은 뺌. 우클릭으로 다시 지은 이름은 기록마다 기억
  const [labels, setLabels] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g6.labels')) || {}; } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem('blip.g6.labels', JSON.stringify(labels)); } catch { /* 저장 못 해도 됨 */ } }, [labels]);
  // 내가 ＋로 만든 필터 (12-16) — 기억함
  const [myF, setMyF] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g6.myfilters')) || []; } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('blip.g6.myfilters', JSON.stringify(myF)); } catch { /* 저장 못 해도 됨 */ } }, [myF]);
  // 남의 필터(태현 등) 우클릭 → 내 필터로 가져오기 (12-16): 그때 처음 아래 Filter 에 생김
  useEffect(() => {
    const h = e => { const { label, ico } = e.detail || {}; if (!label) return; setMyF(o => (o.some(x => x.label === label) ? o : [...o, { id: 'f-im' + Date.now(), label, ico }])); };
    addEventListener('blip:importfilter', h); return () => removeEventListener('blip:importfilter', h);
  }, []);
  // 필터 설계 (12-16): 필터 우클릭 → '필터 설계' → 왼쪽 넓은 화면이 설계 앱으로
  const [fmenu, setFmenu] = useState(null); // { f, x, y }
  const [design, setDesign] = useState(null); // { f, fd, dirty }
  useEffect(() => { if (!fmenu) return; const h = () => setFmenu(null); addEventListener('click', h); return () => removeEventListener('click', h); }, [fmenu]);
  const openDesign = f => { setFmenu(null); setDesign({ f, fd: loadFd(f.id) || fdDefault(f), dirty: false }); dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: FILTER_ASK, saw: `필터 설계 · ${f.label}` } })); };
  const newDesign = () => { setDesign({ f: null, fd: FD_BLANK(), dirty: false }); setPane(o => ({ ...o, full: false, agent: true })); dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: FILTER_ASK, saw: '새 필터' } })); };
  const saveDesign = () => {
    const fd = { ...design.fd, isNew: false };
    if (design.fd.isNew) setMyF(o => [...o, { id: fd.id, label: fd.name.trim(), ico: fd.el.ico }]); // 저장하면 그때 아래 Filter 에 생김
    saveFd(fd); setDesign(d => ({ ...d, f: { id: fd.id, label: fd.name.trim(), ico: fd.el.ico }, fd, dirty: false }));
  };
  const setFd = fn => setDesign(d => ({ ...d, fd: typeof fn === 'function' ? fn(d.fd) : fn, dirty: true }));
  const askDesign = design && (t => { const r = scriptAsk(design.fd, t); if (r.fd) setFd(r.fd); return { t: r.t, look: { what: r.saw } }; });
  const filters = [...BASE_F, ...myF, ...savedFilters()].filter((f, i, a) => a.findIndex(x => x.label === f.label) === i);
  const on = q.trim().length > 0;
  // 아이콘 순서 (12-16): 기본은 날짜 최신순(데이터 순서) — 끌어서 마음대로 옮기면 그 순서를 기억. 새 기록은 맨 앞
  const [order, setOrder] = useState(() => { try { return JSON.parse(localStorage.getItem('blip.g6.order')) || {}; } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem('blip.g6.order', JSON.stringify(order)); } catch { /* 저장 못 해도 됨 */ } }, [order]);
  const [mvId, setMvId] = useState(null);
  const sortBy = (list, ids) => (ids ? [...list].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : list);
  const pool = sortBy(src === 'voyage' ? VOYAGE : DECK, order[src]);
  const grab = (e, h) => {
    if (e.button !== 0) return;
    const key = src, base = src === 'voyage' ? VOYAGE : DECK, x0 = e.clientX, y0 = e.clientY;
    let moving = false;
    const mv = ev => {
      if (!moving) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; moving = true; setMvId(h.id); document.body.classList.add('g6-ordering'); }
      const to = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-ord]')?.dataset.ord;
      if (!to || to === h.id) return;
      setOrder(o => {
        const ids = sortBy(base, o[key]).map(x => x.id), from = ids.indexOf(h.id), at = ids.indexOf(to);
        if (from < 0 || at < 0) return o;
        ids.splice(from, 1); ids.splice(at, 0, h.id);
        return { ...o, [key]: ids };
      });
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moving) return;
      setMvId(null); document.body.classList.remove('g6-ordering');
      const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); }; // 옮긴 뒤 놓을 때의 클릭은 고르기가 아님
      addEventListener('click', swallow, true); setTimeout(() => removeEventListener('click', swallow, true), 80);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const hits = on ? pool.filter(h => (h.t + ' ' + h.k).toLowerCase().includes(q.trim().toLowerCase())) : pool;
  const cur = hits.find(h => h.id === sel) || hits[0] || null;
  const [thSeen, setThSeen] = useState([]); // 본 태현 걸음 (st0…) — 본 순서대로 내 계획에 끼움
  const steps0 = cur ? [...flowSteps(cur), ...(added[cur.id] || [])] : [];
  const steps = cur?.id === TH_INTO.mine ? withTh(thSeen, steps0) : steps0;
  const thSubs = sid => (cur?.id === TH_INTO.mine ? thSeen.filter(id => TH_INTO.at[id]?.under === sid).map(id => { const st = thStep(id); return { id: st.id, label: `${st.fromAva} ${st.from} · ${st.a}`, step: st }; }) : []);
  // 하위 불릿 (12-16): 걸음 안에서 에이전트로 더 본 것 {기록:걸음: [{id, label, page}]} · subOn = 지금 보는 하위 불릿
  const [subList, setSubList] = useState({});
  const [subOn, setSubOn] = useState(null); // { sid: 걸음 id, id }
  const nameOf = f => labels[cur?.id + ':' + f.id] || f.a.split(' — ')[0];
  // 단톡방에 쓴 말 → 다른 걸음에 +1 (12-16): '9일로 옮기자'처럼 날짜를 바꾸자는 말이면
  //   문자(파티룸 사장님) +1 → 에이전트: 사장님께도 알리세요 · 캘린더 +1 → 에이전트: 파티일자를 옮길까요?
  const chats = useChatSent();
  const [seen, setSeen] = useState({}); // 이미 누른 +1 — '글 시각:걸음 id'
  const move = (() => {
    const kk = steps.find(x => x.v?.app === 'kakao'); if (!kk) return null;
    const hit = [...(chats[kk.v.room] || [])].reverse().find(x => /(\d{1,2})\s*일로\s*(옮|바꾸|바꿔|변경|미루|미뤄|하자)/.test(x.t)); if (!hit) return null;
    const d = +/(\d{1,2})\s*일로/.exec(hit.t)[1], mo = +(/(\d{1,2})\s*월/.exec(hit.t)?.[1] || /(\d{1,2})\/\d/.exec(cur?.t || '')?.[1] || 1);
    return { at: hit.at, md: `${mo}/${d}` };
  })();
  const badges = {};
  if (move) {
    const say = t => dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t, saw: '단톡방 · 방금 쓴 글' } }));
    const sms = steps.find(x => x.v?.app === 'sms'), cal = steps.find(x => x.v?.k === 'cal');
    const mark = id => setSeen(o => ({ ...o, [move.at + ':' + id]: 1 }));
    if (sms && !seen[move.at + ':' + sms.id]) badges[sms.id] = { title: '단톡방에서 날짜가 바뀌었어요', onClick: () => { mark(sms.id); say('파티룸 사장님께도 변경된 날짜를 알리세요.'); } };
    if (cal && !seen[move.at + ':' + cal.id]) badges[cal.id] = { title: '단톡방에서 날짜가 바뀌었어요', onClick: () => { mark(cal.id); say(`파티일자를 ${move.md} 로 옮길까요?`); } };
  }
  const rename = (f, t) => setLabels(o => { const n = { ...o }, k = cur.id + ':' + f.id; if (t) n[k] = t; else delete n[k]; return n; }); // 비우면 원래 이름
  const hero = cur && heroOf(cur);
  const pick = h => { setSel(h.id); setVi(null); setView(false); setSug(null); };
  const vy = !!cur?.who; // Voyage = 남의 기록 — 미리보기를 ‹ › 로 넘겨봄
  // 왼쪽 미리보기 (12-16): 오른쪽 히스토리에서 걸음을 누르면 아래로 펼치지 않고 왼쪽에 크게 · History는 처음엔 대표 이미지
  const vsteps = steps.filter(x => x.v);
  const vdef = vy ? 0 : Math.max(0, vsteps.findIndex(x => x.a === hero?.a));
  const vidx = Math.min(vi ?? vdef, vsteps.length - 1);
  const vcur = vsteps[vidx] || null;
  const go = d => { setSug(null); setVi(Math.max(0, Math.min(vsteps.length - 1, vidx + d))); };
  // 지금 미리보기에 뜬 콘텐츠 + 거기 놓은 필터
  const shown = sug ? sug.step : vcur;
  useEffect(() => {
    const id = vcur?.id;
    if (cur?.id !== TH_INTO.from || !id || sug || !TH_INTO.at[id] || thSeen.includes(id)) return;
    const t = setTimeout(() => {
      setThSeen(o => (o.includes(id) ? o : [...o, id]));
      const mine = ROUTES.find(r => r.id === TH_INTO.mine), w = TH_INTO.at[id], st = thStep(id);
      const nm = sid => mine.flow[+sid.slice(2)].a;
      dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: `${st.fromAva} ${st.from}의 ‘${st.a}’ — 내 ‘${mine.t}’에 ${w.under ? `‘${nm(w.under)}’ 아래 끼워뒀어요` : w.after === 'end' ? '맨 아래에 더했어요' : `‘${nm(w.after)}’ 다음에 끼워뒀어요`}.`, saw: `${st.from}의 루트 · ${st.a}` } }));
    }, 1200);
    return () => clearTimeout(t);
  }, [cur?.id, vcur?.id, sug]); // eslint-disable-line react-hooks/exhaustive-deps
  const apKey = cur && shown ? cur.id + ':' + shown.id : '';
  const ap = applied[apKey];
  const subCur = shown && subOn?.sid === shown.id ? [...thSubs(shown.id), ...(subList[cur?.id + ':' + shown.id] || [])].find(x => x.id === subOn.id) : null;
  const shownF0 = shown && ap ? filtered(shown, ap) : shown;
  // 가격대 고정 필터 → 쿠팡 화면이면 실제로 그 범위 상품만 (lens)
  const shownF = shownF0 && ap?.min != null && shownF0.v?.k === 'cp' ? { ...shownF0, v: { ...shownF0.v, lens: { min: ap.min, max: ap.max || Infinity, unk: false } } } : shownF0;
  const shownG = shownF && shownF.v?.k === 'cp' && ap && /선물하기/.test(ap.label) ? { ...shownF, v: { ...shownF.v, gift: true } } : shownF; // 쿠팡은 상세 페이지 구매하기 옆에 선물하기가 생김
  const shownV = subCur?.step ? subCur.step : shownG && subCur ? { ...shownG, v: { ...shownG.v, page: subCur.page } } : shownG; // ＋로 이어 담은 페이지는 그 페이지 그대로
  // 걸음 아래 하위 줄 (12-16): ㄴ 걸린 필터 ('OO 필터 적용') → ㄴ 에이전트로 세팅한 관점 ('OO 관점으로 알고리즘 세팅')
  const won = n => (n || 0).toLocaleString('ko-KR');
  const fLabel = a => (a.min != null ? `${a.label} ${won(a.min)}원 ~ ${won(a.max)}원` : isSpk(a) ? fill(a.label, a.names.join(', ')) : a.label);
  const [subEdit, setSubEdit] = useState(null); // 우클릭으로 고치는 중인 필터 줄 (기록:걸음)
  const subs = {};
  steps.forEach(f => {
    const go = () => { setSug(null); setVi(vsteps.findIndex(y => y.id === f.id)); };
    const a = applied[cur?.id + ':' + f.id];
    const key = cur?.id + ':' + f.id;
    const fl = a ? [{ id: 'flt', label: `${fLabel(a)} 적용`, onClick: () => { go(); setSubOn(null); }, onCtx: () => { go(); setSubOn(null); setSubEdit(key); },
      editor: subEdit === key && <SubEdit ap={a} pool={spkOf(f) || []} onClose={() => setSubEdit(null)}
        onApply={r => setApplied(o => ({ ...o, [key]: { ...o[key], ...r } }))} onOff={() => setApplied(o => { const n = { ...o }; delete n[key]; return n; })} /> }] : [];
    const l = [...thSubs(f.id), ...(subList[cur?.id + ':' + f.id] || [])].map(x => ({ ...x, on: subOn?.id === x.id, onClick: () => { go(); setSubOn({ sid: f.id, id: x.id }); } }));
    // 그 사람의 필터 — 내 Filter 에는 없음, 우클릭 → 내 필터로 가져오기
    const tf = (f.v?.tf || []).map(x => { const has = myF.some(m => m.label === x.label); return { id: 'tf-' + x.id, label: `${f.v.who || cur?.who} 필터 · ${x.label}${has ? ' ✓' : ''}`, onClick: () => { go(); setSubOn(null); }, onCtx: () => { go(); setSubEdit(key + ':' + x.id); },
      editor: subEdit === key + ':' + x.id && (
        <div className="g6-sed g6-tfm" onClick={e => e.stopPropagation()}>
          <b>{x.ico} {x.label}</b>
          <button disabled={has} onClick={() => { dispatchEvent(new CustomEvent('blip:importfilter', { detail: { label: x.label, ico: x.ico } })); setSubEdit(null); }}>{has ? '✓ 이미 내 필터' : '⤓ 내 필터로 가져오기'}</button>
          <button className="x" onClick={() => setSubEdit(null)} aria-label="닫기">✕</button>
        </div>) }; });
    if (fl.length || l.length || tf.length) subs[f.id] = [...fl, ...tf, ...l];
  });
  const addSub = (sid, x) => { const it = { ...x, id: 'sb' + Date.now() }; setSubList(o => ({ ...o, [cur.id + ':' + sid]: [...(o[cur.id + ':' + sid] || []), it] })); setSubOn({ sid, id: it.id }); };
  const fits = drag && fitsOn(drag, shown);
  const dropP = {
    onDragOver: e => { if (!drag) return; setOver(true); if (fits) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } },
    onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); },
    onDrop: e => { e.preventDefault(); setOver(false); if (fits) { if (isSpk(drag)) setAsk({ f: drag, key: apKey, names: spkOf(shown) }); else setApplied(o => ({ ...o, [apKey]: { label: drag.label, names: [], ...(drag.range ? { min: 10000, max: 30000 } : {}) } })); } setDrag(null); },
  };
  const dropUi = drag && (
    <div className={'g6-drop' + (fits ? ' ok' : ' no') + (over ? ' over' : '')}>
      <span>{fits ? `놓으면 이 ${isSpk(drag) ? '대화' : '화면'}에 ‘${genLabel(drag)}’` : `여기엔 적용할 수 없어요 — ${whyNot(drag, shown)}`}</span>
    </div>
  );
  const giftUi = ap && /선물하기/.test(ap.label) && shown?.v?.k !== 'cp' && <button className="g6-gift" onClick={() => { const fd = fdOf({ id: 'f-gift' }), m = MCPS[fd?.mcp]; dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: fd?.mcp === 'errand' ? `🛵 심부름 대행으로 여기 있는 가게에서 사서 보낼까요? 가게와 받는 사람을 골라 주세요 — 받는 사람은 단톡방 사람들 중에서 골라도 돼요.` : '선물하기를 눌렀어요 — 받는 사람을 고를까요?', saw: `필터 · 선물하기 버튼${m ? ' · 🔌 ' + m.t : ''}` } })); }}>🎁 선물하기</button>;
  const apUi = null; // 필터 값은 위 줄 대신 오른쪽 걸음 아래 'ㄴ … 적용' 줄에 (12-16)
  // 제안된 콘텐츠 안에서 무언가 하면(누르기 · 입력) 그 콘텐츠가 오른쪽 히스토리 다음 걸음으로 쌓임 — 담기 버튼 없음
  // ＋로 추천된 페이지는 두 번 이상 써봐야(누르기 · Enter) 히스토리에 남음 — 한 번은 그냥 둘러보기
  const act = e => {
    if (!sug) return;
    if (!sug.attach) { take(); return; }
    if (e.type === 'keydown' && e.key !== 'Enter') return;
    const n = (sug.n || 0) + 1;
    if (n >= 2) take(); else setSug({ ...sug, n });
  };
  // 에이전트에게 쓴 말로 찾은 콘텐츠 → 바로 위 히스토리 다음 걸음으로 (관점 · 입력 줄 대신, 12-16)
  const addStep = c => { if (!cur) return; setAdded(o => ({ ...o, [cur.id]: [...(o[cur.id] || []), { ...c, id: 'ag' + Date.now(), d: '방금', r: c.why }] })); setSug(null); setVi(vsteps.length); };
  const take = () => {
    if (!sug || !cur) return;
    const say = t => dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t, saw: '히스토리 · ＋' } }));
    if (sug.attach?.sid) { // 이어지는 맥락 → 그 걸음 아래로 · 그 걸음이 눌림
      const { sid, name } = sug.attach, it = { id: 'sb' + Date.now(), label: sug.step.a.replace(' — ', ' · '), step: sug.step };
      setSubList(o => ({ ...o, [cur.id + ':' + sid]: [...(o[cur.id + ':' + sid] || []), it] }));
      setVi(vsteps.findIndex(y => y.id === sid)); setSubOn({ sid, id: it.id }); setSug(null);
      say(`‘${name}’ 맥락에 이어서 담았어요 — ${it.label}`); return;
    }
    if (sug.attach?.newName) { // 새 맥락 → 맨 아래 새 걸음
      const st = { ...sug.step, a: sug.attach.newName, d: '방금', r: sug.step.a.replace(' — ', ' · ') };
      setAdded(o => ({ ...o, [cur.id]: [...(o[cur.id] || []), st] })); setVi(vsteps.length); setSug(null);
      say(`새 맥락 ‘${sug.attach.newName}’ — 히스토리에 더했어요.`); return;
    }
    setAdded(o => ({ ...o, [cur.id]: [...(o[cur.id] || []), { ...sug.step, d: '방금', r: sug.why }] })); setVi(vsteps.length); setSug(null);
  };
  // ——[+]—— (12-16): 누르면 바로 다음 추천 페이지가 왼쪽에 — 입력 · 맥락 고르기 없음. 다시 누르면 다른 추천
  const [plusI, setPlusI] = useState(0);
  const [plan, setPlan] = useState(false); // ＋ 꾹 → 에이전트 자리에 설계 폼
  const press = useRef({ t: 0, long: false });
  const plusDown = () => { press.current.long = false; clearTimeout(press.current.t); press.current.t = setTimeout(() => { press.current.long = true; setPlan(true); setPane(o => ({ ...o, agent: true, full: false })); }, 500); };
  const plusUp = () => clearTimeout(press.current.t);
  const planGo = (pov, topic) => {
    const r = plusOf(steps, topic, 'auto'); setSubOn(null);
    setSug({ step: r.step, why: topic, pov, attach: r.attach, n: 0 }); setPlan(false);
    dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t: `${pov}의 관점에서 ‘${topic}’에 대한 페이지를 띄웠어요. 두 번 이상 써보면 ${r.attach.sid ? `‘${r.attach.name}’에 담겨요` : `새 맥락 ‘${r.attach.newName}’${ro(r.attach.newName)} 남아요`}.`, saw: '＋ 다음 제안 설계' } }));
  };
  const nextPlus = () => { if (!cur) return; const q = PLUS_CHIPS[plusI % PLUS_CHIPS.length]; setPlusI(i => i + 1); const r = plusOf(steps, q, 'auto'); setSubOn(null); setSug({ step: r.step, why: q, attach: r.attach, n: 0 }); };
  const tail = cur && !vy && (
    <div className="g6-plus">
      {sug?.attach?.newName && <div className="g6-ghost"><i>＋</i>{sug.attach.newName}<small>두 번 이상 써보면 추가</small></div>}
      <button className={'g6-plusbtn' + (plan ? ' on' : '')} onPointerDown={plusDown} onPointerUp={plusUp} onPointerLeave={plusUp} onContextMenu={e => e.preventDefault()}
        onClick={() => { if (press.current.long) { press.current.long = false; return; } nextPlus(); }}
        title="누르면 다음 추천 · 꾹 누르면 다음 제안 설계" aria-label="다음 걸음 추천"><i>＋</i></button>
    </div>
  );
  const sugUi = sug?.attach && (
    <div className="g6-sugbar">
      <b>추천</b>{sug.pov && <small className="pov">{sug.pov}의 관점 · {sug.why}</small>}
      <span>{sug.n ? '한 번 더 쓰면 ' : '두 번 이상 써보면 '}{sug.attach.sid ? <><em>‘{sug.attach.name}’</em>에 담겨요</> : <>새 맥락 <em>‘{sug.attach.newName}’</em>{ro(sug.attach.newName)} 남아요</>}</span>
      <button className="nx" onClick={nextPlus}>다른 추천 ›</button>
      <button onClick={() => setSug(null)} aria-label="추천 닫기">✕</button>
    </div>
  );
  return (
    <>
      <Rail cur={cur} />
      <div className="g5 g6" onKeyDown={e => { if (e.key === 'Escape') { setQ(''); inp.current?.focus(); } }}>

        {/* Create Journey (12-16): 대표 이미지 한 장 + 오른쪽 히스토리 상세 — 스크롤 · 다른 기록 미리보기 없음 */}
        <section ref={cardRef} className={'g6-card' + (vy && view ? ' g6-viewing' : '') + (cur && pane.full && !(vy && view) ? ' g6-full' : '')} key={cur?.id || 'new'} style={{ '--g6s': split + '%' }}>
          {cur && pane.full && !(vy && view) && (
            <button className="g6-reopen" onClick={() => setPane({ hist: true, agent: true, full: false })} title="히스토리 다시 보기">‹<span>히스토리</span></button>
          )}
          {cur && !pane.full && !(vy && view) && (
            <div className="g6-split" role="separator" aria-orientation="vertical" aria-label="왼쪽 오른쪽 비율" aria-valuenow={Math.round(split)} aria-valuemin={25} aria-valuemax={75} tabIndex={0}
              title="끌어서 비율 조절 · 두 번 누르면 반반 ↔ 오른쪽 최소"
              onPointerDown={splitDown} onDoubleClick={() => setSplit(s => (s >= 74 ? 50 : 75))}
              onKeyDown={e => { if (e.key === 'ArrowLeft') setSplit(s => Math.max(25, s - 2)); if (e.key === 'ArrowRight') setSplit(s => Math.min(75, s + 2)); }} />
          )}
          {cur && !(vy && view) && <Whisper key={cur.id} cur={cur} step={shown && { ...shown, a: nameOf(shown) }} ask={askDesign} onAdd={addStep} onSub={addSub} />}
          {cur ? (<>
            {design ? <div className="g6-hero g6-vhero g7-host"><BlockStudio key={design.f?.id || 'new'} fd={design.fd} setFd={setFd} dirty={design.dirty} onSave={saveDesign} onClose={() => setDesign(null)} /></div> : vy ? (
              <div className="g6-hero g6-vhero" {...dropP}>
                <div className="g6-vscr" key={shown?.id || vidx} onClickCapture={act} onKeyDownCapture={act}><StepView step={shownV} /></div>{apUi}{giftUi}{sugUi}{dropUi}
                {/* < 트리 타워 슈 케이크 저장 > 홈파티 테이블 세팅 브이로그 > 쿠팡 — ‹ › 로 다음 콘텐츠 */}
                <nav className="g6-vnav" aria-label="콘텐츠 넘기기">
                  <button onClick={() => go(-1)} disabled={vidx <= 0} aria-label="이전">‹</button>
                  <span className="g6-vcrumb">
                    {vsteps.map((x, i) => (
                      <span key={i}>{i > 0 && <i>›</i>}<b className={i === vidx ? 'on' : ''} onClick={() => setVi(i)} role="button" tabIndex={0}>{nameOf(x)}</b></span>
                    ))}
                  </span>
                  <button onClick={() => go(1)} disabled={vidx >= vsteps.length - 1} aria-label="다음">›</button>
                </nav>
              </div>
            ) : <div className="g6-hero g6-vhero" {...dropP}><div className="g6-vscr" key={shown?.id || vidx} onClickCapture={act} onKeyDownCapture={act}>{shownV && <StepView step={shownV} />}</div>{apUi}{giftUi}{sugUi}{dropUi}</div>}
            {!pane.full && <div className="g6-body">
              {/* 오른쪽 위아래 (12-16): 위 = 히스토리 · 아래 = LLM 에이전트 — 가운데 손잡이로 비율, — 로 숨기기, ⇥ 로 오른쪽 통째로 숨기기 */}
              {<div className="g6-top" style={{ flex: '1 1 0' }}>
              {/* 위: 제목 + 오른쪽 위 > create (Voyage는 > View) */}
              <div className="g6-bh">
                <div className="g6-bt">
                  <span className="g6-kick">{cur.who ? <>Voyage · <b>{cur.who}</b></> : 'Create Journey'}</span>
                  <h2 className="g6-tt">{cur.t}</h2>
                </div>
                {vy && <button className="g6-view" onClick={() => setView(v => !v)}>{view ? '닫기' : '> View'}</button>}
                <span className="g6-pctl">
                  <button className="g6-pmin" onClick={() => setPane(o => ({ ...o, full: true }))} title="오른쪽 숨기기 — 화면 풀로 보기" aria-label="화면 풀로 보기">⇥</button>
                </span>
                {/* > create 버튼 — 화면에서 숨김 (12-16, 주석 처리). 되살리려면 위 줄을 아래로 바꿈:
                {vy ? <button className="g6-view" …>…</button> : <CreateBtn className="g6-cr" onDone={() => create(cur, steps)} />} */}
              </div>
              <div className="g6-tl"><Timeline steps={steps} extras={[]} flowLen={cur.flow.length} readOnly onPick={f => { const i = vsteps.findIndex(x => x.id === f.id); if (i >= 0) { setSug(null); setVi(i); setSubOn(null); } }} picked={sug ? sug.attach?.sid || null : vcur?.id} tail={tail}
                nameOf={nameOf} onRename={rename} badges={badges} subs={subs} /></div>
              </div>}
              {/* Agent 패널 제거 (12-17) — 오른쪽은 히스토리만. ＋ 꾹 누르기 설계 폼은 히스토리 아래에 잠깐 뜸 */}
              {plan && <div className="g6-planbox"><PlanForm people={peopleOf(cur)} onGo={planGo} onClose={() => setPlan(false)} /></div>}
            </div>}
          </>) : (
            <div className="g6-new">
              <span className="g6-kick">Create Journey</span>
              <h2 className="g6-tt">{on ? `‘${q.trim()}’ 선언하기` : '맞는 기록이 없어요'}</h2>
              <p className="g6-m">{on ? '아직 기록이 없어요. 지금 친 문장이 그대로 목적이 되고, 계획부터 블립이 그려 보여줍니다.' : '필터를 끄면 다시 보여요.'}</p>
              {on && <span className="g5-enter" onClick={() => declare(q.trim())} role="button" tabIndex={0}><i>⏎</i>Enter로 시작</span>}
            </div>
          )}
        </section>

        {/* 아래 (12-16): History · Voyage · Filter 탭 — Filter를 누르면 내 필터가 스킬셋처럼 아이콘으로 */}
        <div className="g6-rh">
          <div className="g6-tabs" role="tablist">
            {/* 검색 (12-16): 맨 위 검색창 대신 — 누른 탭 바로 오른쪽에 작은 검색칸, 옆 탭들은 밀려남 · 기록에 없는 말 + Enter = 선언 */}
            {[['history', 'History'], ['voyage', 'Voyage'], ['filter', 'Filter']].map(([k, t]) => (
              <Fragment key={k}>
                <button role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''}
                  onClick={() => { if (tab !== k) setQ(''); setTab(k); if (k !== 'filter') setSrc(k); setTimeout(() => inp.current?.focus(), 0); }}>{t}</button>
                {tab === k && (
                  <label className="g6-tsearch">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
                    <input ref={inp} value={q} spellCheck="false" aria-label={t + ' 검색'}
                      onChange={e => setQ(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && q.trim() && tab !== 'filter' && !hits.length) declare(q.trim()); }} />
                  </label>
                )}
              </Fragment>
            ))}
          </div>
        </div>
        {tab === 'filter' ? (
          <div className="g6-apps" role="listbox" aria-label="Filter">
            {/* 맨 앞 ＋ = 새 필터 — 이름(기준 한 문장)을 쓰고 Enter · '[이름]'을 넣으면 사람을 고르는 필터 */}
            <div className="g6-app g6-fapp g6-fnew">
              <button className={'g6-ico g6-fico' + (design?.fd.isNew ? ' on' : '')} onClick={newDesign} aria-label="새 필터 만들기" title="새 필터 — 왼쪽 넓은 칸에서 설계"><span className="g6-fplus">＋</span></button>
              <span className="g6-apt">새 필터</span>
            </div>
            {filters.filter(f => !on || genLabel(f).includes(q.trim())).map(f => {
              return (
                <button key={f.id} className={'g6-app g6-fapp' + (drag?.id === f.id ? ' dg' : '')} draggable
                  onDragStart={e => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', f.id); setDrag(f); }}
                  onDragEnd={() => { setDrag(null); setOver(false); }}
                  onContextMenu={e => { e.preventDefault(); setFmenu({ f, x: e.clientX, y: e.clientY }); }}
                  title="끌어서 위 콘텐츠에 놓아요 · 우클릭하면 필터 설계">
                  <span className="g6-ico g6-fico">
                    {f.ico ? <span className="g6-fem">{f.ico}</span> : <>
                      <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M4 5.5h16v10H9l-4 3.5v-3.5H4z" /><path d="M8 9.5h8M8 12.5h5" strokeLinecap="round" /></svg>
                      {isSpk(f) && <b>[00]</b>}
                    </>}
                  </span>
                  <span className="g6-apt">{genLabel(f)}</span>
                </button>
              );
            })}
            {fmenu && (
              <div className="g7-fmenu" style={{ left: fmenu.x, top: fmenu.y }} onClick={e => e.stopPropagation()}>
                <button onClick={() => openDesign(fmenu.f)}>✎ 필터 설계</button>
              </div>
            )}
          </div>
        ) : (
          <div className="g6-apps" role="listbox" aria-label={tab === 'voyage' ? 'Voyage' : 'History'}>
            {hits.map(h => <AppIcon key={h.id} h={h} on={cur?.id === h.id} pick={pick} grab={grab} moving={mvId === h.id} />)}
            {!hits.length && <span className="g6-fnone">아직 없어요</span>}
          </div>
        )}
        {/* [00] 고르기 — 그 대화에 있는 사람만 */}
        {ask && (
          <div className="g6-ask" onClick={() => setAsk(null)}>
            <div className="g6-askb" onClick={e => e.stopPropagation()} role="dialog" aria-label="[00] 고르기">
              <b>[00]를 선택해주세요</b>
              <small>{genLabel(ask.f)} — 이 대화에 있는 사람 중에서, 여러 명 골라도 돼요</small>
              <div className="g6-askn">
                {ask.names.map(n => {
                  const on = (ask.pick || []).includes(n);
                  return <button key={n} className={on ? 'on' : ''} aria-pressed={on} onClick={() => setAsk(a => ({ ...a, pick: on ? a.pick.filter(x => x !== n) : [...(a.pick || []), n] }))}>{on && '✓ '}{n}</button>;
                })}
              </div>
              <button className="ok" disabled={!ask.pick?.length} onClick={() => { setApplied(o => ({ ...o, [ask.key]: { label: ask.f.label, names: ask.pick } })); setAsk(null); }}>적용{ask.pick?.length ? ` · ${ask.pick.length}명` : ''}</button>
              <button className="cx" onClick={() => setAsk(null)}>취소</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
