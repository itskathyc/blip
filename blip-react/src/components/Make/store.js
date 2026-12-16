// 만들기 흐름 상태 — App 밖에 두고 useMake()로 구독 (App.jsx는 시작·표시만)
import { useSyncExternalStore } from 'react';
import { ASK_HITS, MAP_APPS, Q, WHO, WHYT, SCOPET, CANDS, BG, STAGES, FORM, REASONS, TEND, SUB, SOURCE_OF, STAGE_TPL, STAGE_DEFAULT, PHOTOS, DIGS, isReel, Q_REEL, REEL_PLAN_LOGS, STAGES_REEL, SUB_REEL, FACTS, CLIPS, REEL_LINES, PEOPLE, AUD_GUESS, FACE_BG, TGT_DICT, TGT_FINDS, TRAITS, CONNS, SIM_HARNESS } from './makeData';
import { reach, topo, wouldCycle } from './wiring';

let S = null;
export let QX = Q; // 지금 흐름의 목적 질문 (빵지도 · 릴스)
let ver = 0;
const subs = new Set();
const emit = () => { ver++; subs.forEach(f => f()); };
export const useMake = () => { useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => ver); return S; };
export const getMake = () => S;

const now = () => new Date().toTimeString().slice(0, 5);
let runT = null;

/* ---------- 시작 · 끝 ---------- */
export function startMake(topic, media = null) {
  clearInterval(runT);
  const reel = isReel(topic);
  QX = reel ? Q_REEL : Q;
  const guess = Object.fromEntries(Object.entries(QX).map(([k, q]) => [k, q.multi ? q.guess.slice() : q.guess]));
  const ST = reel ? STAGES_REEL : STAGES, SB = reel ? SUB_REEL : SUB;
  S = {
    topic, media, kind: reel ? 'reel' : 'map', phase: 'planrun', pshown: 0, planLogs: reel ? REEL_PLAN_LOGS : PLAN_LOGS,
    pur: guess, own: Object.fromEntries(Object.keys(QX).map(k => [k, ''])), // 직접 적은 목적
    stages: ST.filter(s => !s.opt || (reel && s.id === 'rtrans')).map(s => ({ ...s, logs: s.logs || [], on: !s.opt, status: 'wait', shown: 0, skip: false, pick: null, own: '' })),
    places: reel ? REEL_LINES.map(l => ({ ...l, pick: true, line0: l.line, lineSt: null, stars: 0, memo: '', reel: 1 }))
      : CANDS.map((c, i) => ({ ...c, pick: null, line0: c.line, lineSt: null, stars: 0, memo: '', bg: BG[i % BG.length] })),
    facts: FACTS.map(f => ({ ...f, pick: null })), dur: {}, speed: 1,
    form: { type: null, stars: null, len: null, own: '' }, flags: [], titles: [], title: null,
    log: [], focus: 0, cell: null, alts: null, ask: null, dig: 'hist', webQ: '', web: [],
    micro: Object.fromEntries(ST.map(st => [st.id, { nodes: SB[st.id].nodes.map(([id, t]) => ({ id, t })), edges: SB[st.id].edges.map(e => e.slice()) }])),
    ownVals: {},
    qt: {}, qOff: reel ? [] : ['scope', 'count', 'care'], extraQ: [], careOff: [], careOwn: [], // 어디까지·몇 곳·기준은 '규칙' 단계로 (대화에서 알아들은 값으로 미리 채움)
    aud: AUD_GUESS[reel ? 'reel' : 'map'].slice(), // 누구를 위해 (여러 명)
    design: true, shape: 'app', // 결과 안의 디자인을 보여줄지 · 최종 형태 (앱 / PDF)
    conns: [], nodeSize: {}, sim: {}, resNotes: [], resPos: {}, story: { lines: null, thread: [] }, // 결과 · 보는 사람 설명 // 결과 · 재료 조정 캔버스 // 연결한 앱(MCP) · 노드 크기
    lay: layDefault(), comm: commDefault(), // 결과 · 피그마식 레이아웃 (화면 · 요소 · 연결선) · 커뮤니티 (공유 · 댓글 · 리믹스 · 랭킹)
    mapApp: 'kakao', // 재료 · 지도 서비스 (구글맵 · 카카오맵 · 바이두지도 · 네이버맵) — 주소 · 길찾기 · 리뷰를 여기서 가져옴
    rsel: [], // 재료에서 규칙을 붙이려고 고른 곳
    rules: [], // 규칙 = 기능: { id, where: 'gather'|'check', text, scope: [] (비면 전체), on } — 재료에선 거르고 결과에선 글을 바꿈
    swap: { on: true, slots: ['place', 'bread', 'visits', 'stars', 'memo', 'addr'], who: null }, // 결과 · 다른 사람이 자기 데이터로 보기
    feed: { on: true, cover: 0, layers: true, eye: true, save: true, remix: true }, // 결과 · 피드에 올리기 (캐러셀 · 레이어 슬라이더)
    brief: { title: '', intent: '', dt: topic || '', di: '', att: [], done: false, busy: false, sig: '', ver: 0 }, // 목적 · 제목과 의도 (dt · di = 적는 중, 실행 · 반영 때 title · intent로) — 실행 전엔 다른 카드가 잠김
    gcols: ['mine', 'browse', 'make'], // 재료 묶음: 내 데이터 · 웹 서핑 · 만들기 (+ MCP 추가로 지도 등)
    reflow: null, // 반영: 재료를 바꾸고 다시 누르면 목적 · 결과가 다시 설계됨
    tgt: null, changes: [], chat: {}, // 조건 타겟을 만드는 중 · 타겟 때문에 바뀐 것들 · 목적 대화
    whoFocus: AUD_GUESS[reel ? 'reel' : 'map'][0],
    people: PEOPLE[reel ? 'reel' : 'map'].map(p => ({ ...p, traits: (TRAITS[p.id] || []).map(t => ({ t, src: '짐작' })) })), // 한 줄 얼굴(pin) + 내 연락처
    src: null, collect: [], pf: { on: [], custom: [] }, psel: [], csel: [],
    intentOk: false, // 12-14: create 다음 화면은 intention부터 — 블립이 엮은 방식을 보여주고 '의도가 맞나요?'를 물음
  };
  // 카드의 가장 처음은 늘 맥락 (2026-12-11): 어떤 시작이든 [00 맥락]이 맨 앞 · 첫 화면.
  // 선언이 히스토리와 닿으면 Start가 setCtxTrail로 그 루트의 걸음을 덮어씀 — 아니면 빈 맥락으로 남음.
  S.ctx = { t: '히스토리', guess: topic || '', declared: true, steps: [], extras: [], flowLen: 0, around: null };
  studyStart(topic); // 12-07 '스티브잡스로 영어공부' 같은 주제: 목적 짐작 · 블립 3에서 저장한 글을 재료로
  if (!reel) Object.keys(FORM).forEach(k => { S.form[k] = formRec(k)[0]; }); // 형태 단계가 없으니 블립이 목적에 맞춰 정함 (결과 창에서 바꿈)
  S.macro = chainOf(S.stages.filter(x => x.on).map(x => x.id));
  emit();
  runT = setInterval(() => { S.pshown++; emit(); if (S.pshown >= S.planLogs.length) { clearInterval(runT); runT = null; setTimeout(() => {
    S.phase = 'plan';
    // 홈에서 영상을 넣고 왔으면: 바로 '수집'을 열고 그 영상을 왼쪽에 띄움
    if (S.media?.video) { const i = coverList(S).findIndex(c => c.id === 'source'); if (i >= 0) { S.focus = i; S.src = 'clips'; } }
    emit();
  }, 450); } }, 750);
}
/* 맥락 카드 (2026-12-11): '맥락 확인'에서 넘어온 히스토리 걸음들 — 확인한 뒤에도 슬라이더 맨 앞 [00 맥락]으로 남아 계속 고칠 수 있음 */
export function setCtxTrail(c) { if (!S) return; S.ctx = c; S.focus = 0; emit(); } // 첫 화면도 늘 맥락
export function setCtxSteps(steps) { if (!S?.ctx) return; S.ctx = { ...S.ctx, steps }; emit(); }
// 생산화면 intention의 화면 구성 (12-15): 사각형 컴포넌트 [{id, t, x, y, w, h, from?, add?}] — 끌어 옮기고 크기 바꾸고 제안을 더함
export function setCtxComps(comps) { if (!S?.ctx) return; S.ctx = { ...S.ctx, comps }; emit(); }
// 사용자가 만든 필터는 만들기를 닫아도 남음 (12-16) — 첫 화면 History · Voyage 의 Filter 줄에서 다시 씀
const FKEY = 'blip:filters';
let SAVED = (() => { try { return JSON.parse(localStorage.getItem(FKEY)) || []; } catch { return []; } })();
export const savedFilters = () => SAVED;
export function setCtxFilters(filters) {
  SAVED = [...filters, ...SAVED.filter(x => !filters.some(f => f.id === x.id || f.label === x.label))];
  try { localStorage.setItem(FKEY, JSON.stringify(SAVED)); } catch { /* 저장 안 돼도 화면은 그대로 */ }
  if (!S?.ctx) return; S.ctx = { ...S.ctx, filters }; emit();
} // 02 필터설계 (12-15) — [{ id, label, apply: { [compId]: { p: 이름, on } } }]
export function publishWeb(on) { if (!S) return; S.pub = on; S.finalOn = on; emit(); } // 02 맥락설계에서 Publish → 03 완성본이 생기고 바로 열림 (false = 다시 고치기)
export function openFinal(v = true) { if (!S) return; S.finalOn = v; if (v) S.purFocus = false; emit(); } // 03 완성본 보기
export function setCtxDetail(detail) { if (!S?.ctx) return; S.ctx = { ...S.ctx, detail }; emit(); } // intention 상세정보 입력 칸 [[항목, 내용]]

/* 블립 3 피드에서 저장한 글 (리믹스 재료) — BreadFeed의 keepSaved가 남김 */
const savedPosts = () => { try { return JSON.parse(localStorage.getItem('blip.saved') || '[]'); } catch { return []; } };
const isStudy = t => /영어|잡스|jobs/i.test(t || '');
function studyStart(topic) {
  if (!isStudy(topic)) return;
  S.study = true; // 영어 공부 주제: 저장 기록은 빵 대신 영어 콘텐츠
  S.lay = layStudy(); // 결과: 영상 · 대본 · 핵심 표현
  S.planLogs = ['블립 3에서 저장한 글 읽는 중', '@jimin_home의 잡스 글에서 원문이 있는 문장 찾는 중', '영어 공부에 맞는 목적을 짐작하는 중', '목적에 맞춰 작업 단계를 짰어요'];
  // 의도는 비워 둠 (직접 적음) · 저장한 글은 '내 데이터 › 저장 기록'에서 보임 (12-07)
}
export const savedV3 = () => savedPosts();

// 목적 · 콘텐츠 제목과 의도를 적으면 → 다른 카드에 그 내용이 들어가고 색이 생기며 열림
export function setBrief(title, intent, att = S.brief.att) {
  const t = title.trim(), i = intent.trim(); if (!t || !i) return false;
  const was = S.brief.done;
  Object.assign(S.brief, { title: t, intent: i, att, done: true });
  S.title = t; S.own.why = i;
  rec({ pid: '_all', where: '목적', kind: 'own', q: was ? '제목 · 의도 고침' : '콘텐츠 제목 · 의도', a: `${t} — ${i}${att.length ? ` (+ ${att.map(x => x.n).join(' · ')})` : ''}`, tend: 'own-words' });
  // 의도에 붙인 파일 · 웹은 재료 후보로도 들어감
  att.filter(x => x.k !== 'skill' && !S.collect.some(c => c.att === x.id)).forEach(x => S.collect.push({ id: 'att-' + x.id, att: x.id, kind: x.k === 'file' ? 'saved' : 'web', title: x.n, imgs: [], from: '의도에 붙임' }));
  emit(); return true;
}
// 카드에 들어가는 한 줄 (제목 · 의도에서)
export const briefLine = (M, s) => {
  const b = M.brief; if (!b?.done) return '';
  const T = `‘${b.title}’`;
  const nf = (b.att || []).filter(x => x.k !== 'skill').length, sk = (b.att || []).filter(x => x.k === 'skill');
  if (s.id === 'gather' && nf) return `${T} 재료 · 붙인 자료 ${nf}개`;
  if (s.id === 'check' && sk.length) return `${b.intent} · ${sk[0].n}로 다듬기`;
  return { gather: `${T} 재료 모으기`, check: `${b.intent} · 완성본`, music: `${T} 분위기의 곡`, trans: `${T}를 다른 말로`, rule: `${b.intent} 기준으로 고르기` }[s.id] || `${T} · ${s.t}`;
};
// 의도 칸의 '실행': 잠깐 로딩(의도에 맞춰 아이템을 가져오고 화면을 설계) → 끝나면 다른 카드가 열림
export function setBriefDraft(k, v) { S.brief[k] = v; emit(); }
export const briefReady = () => !!(S?.brief?.dt?.trim() && S.brief.di?.trim());
export function runBrief(title = S.brief.dt, intent = S.brief.di) {
  if (!title.trim() || !intent.trim() || S.brief.busy) return false;
  S.brief.busy = 'run'; emit();
  const me = S;
  setTimeout(() => { if (S !== me) return; S.brief.busy = false; setBrief(title, intent); S.brief.sig = matSig(); S.brief.snap = matSnap(); S.brief.ver = 1; emit(); }, 2200);
  return true;
}
// 재료 상태의 지문 — 실행 · 반영 뒤에 바뀌었는지 (모은 것 · 넣은 곳 · 규칙 · 재료 방식 · 붙인 자료)
const matSnap = () => ({ places: kept().length, cities: new Set(kept().map(p => p.n)).size, collect: S.collect.length, rules: S.rules.filter(r => r.on).length, nodes: S.micro.gather ? S.micro.gather.nodes.length : 0, att: S.brief.att.length });
const matSig = () => JSON.stringify([S.brief.dt.trim(), S.brief.di.trim(), kept().map(p => p.id), S.collect.map(c => c.id), S.rules.filter(r => r.on).map(r => r.id), S.micro.gather?.nodes.map(n => n.id), S.micro.gather?.edges, S.brief.att.map(a => a.id)]);
export const matChanged = () => !!(S?.brief?.ver && !S.brief.busy && matSig() !== S.brief.sig);
// '반영': 바뀐 재료에 맞춰 목적과 결과 화면을 다시 설계 (잠깐 로딩 → 바뀐 점을 카드에 띄움)
export function reflow() {
  if (!matChanged()) return;
  S.brief.busy = 'reflow'; emit();
  const me = S;
  setTimeout(() => {
    if (S !== me) return;
    const a = S.brief.snap || {}, b = matSnap(), d = [];
    const cmp = (k, n, u = '') => { if (a[k] !== b[k]) d.push(`${n} ${a[k] ?? 0}→${b[k]}${u}`); };
    cmp('places', '재료', '곳'); cmp('collect', '모은 것', '개'); cmp('rules', '규칙', '개'); cmp('nodes', '재료 방식', '개');
    const b0 = S.brief;
    if (b0.dt.trim() !== b0.title || b0.di.trim() !== b0.intent) { d.unshift(b0.dt.trim() !== b0.title ? '제목 바뀜' : '의도 바뀜'); setBrief(b0.dt, b0.di); }
    const say = d.length ? d.join(' · ') : '재료 연결이 바뀌었어요';
    // 결과 화면: 도시가 하나뿐이면 '지도'보다 목록이 앞에 · 재료가 3곳 미만이면 '탑3'를 뺌
    const f1 = S.lay.frames.find(f => f.id === 'f1');
    if (f1) {
      const t3 = f1.els.find(e => e.kind === 'top3');
      if (b.places < 3 && t3) f1.els = f1.els.filter(e => e !== t3);
      if (b.places >= 3 && !t3 && a.places < 3) f1.els.push(E('top3'));
    }
    S.reflow = { at: Date.now(), fresh: true, notes: { purpose: `반영 ${S.brief.ver + 1} · ${say}`, check: `${b.places}곳 · ${b.cities}개 도시로 다시 그림` } };
    rec({ pid: '_all', where: '실행 · 반영', kind: 'decide', q: `재료를 바꾸고 다시 반영 (${S.brief.ver + 1}번째)`, a: say, tend: 'reflow' });
    S.brief.busy = false; S.brief.sig = matSig(); S.brief.snap = b; S.brief.ver++;
    emit();
  }, 2000);
}
// 재료 묶음 더하기 · 빼기 — MCP 추가로 지도 서비스 · 캘린더 · 인스타그램 …
export function gcolAdd(id) {
  if (S.gcols.includes(id)) return;
  S.gcols = [...S.gcols, id];
  if (id.startsWith('c:')) { const c = id.slice(2); if (!S.conns.includes(c)) toggleConn(c); }
  rec({ pid: '_all', where: '재료', kind: 'own', q: 'MCP 추가', a: id === 'map' ? '지도 서비스' : id, tend: 'add-own' });
  if (id === 'map') S.src = 'maps';
  emit();
}
export function gcolRemove(id) {
  S.gcols = S.gcols.filter(x => x !== id);
  if (id.startsWith('c:')) { const c = id.slice(2); if (S.conns.includes(c)) toggleConn(c); }
  if ((id === 'map' && S.src === 'maps') || (id === 'browse' && S.src === 'ask') || (id === 'make' && S.src === 'make')) S.src = null;
  rec({ pid: '_all', where: '재료', kind: 'own', q: '재료 묶음 빼기', a: id, tend: 'stage-cut' });
  emit();
}
// 만들기: 내가 직접 만든 재료 (이름 · 도시 · 한 줄) → 모은 것으로
export function makeItem({ n, b, line }) {
  const nn = (n || '').trim(), bb = (b || '').trim(); if (!nn || !bb) return false;
  addPlace(`${nn} · ${bb}`);
  const p = S.places[0]; if (line?.trim()) { p.line = line.trim(); p.line0 = p.line; }
  S.collect = [...S.collect, { id: 'mk' + Date.now(), kind: 'own', title: `${nn} · ${bb}`, places: [p.id], from: '직접 만듦' }];
  emit(); return true;
}
export function ackReflow() { if (S.reflow?.fresh) { S.reflow.fresh = false; emit(); } }
export function briefAtt(x) { S.brief.att = S.brief.att.some(a => a.id === x.id) ? S.brief.att.filter(a => a.id !== x.id) : [...S.brief.att, x]; emit(); }
export function closeMake() { clearInterval(runT); runT = null; S = null; emit(); }
export const PLAN_LOGS = ['다인의 지난 글 48편 읽는 중', '저장한 콘텐츠 32개의 패턴 보는 중', '목적을 짐작하는 중', '목적에 맞춰 작업 단계를 짰어요'];

/* ---------- 도우미 ---------- */
// 카드는 2장 (12-11): 맥락 · 화면설계 — 재료는 맥락 안으로 들어가 카드가 아님 · 목적은 슬라이더 하단 줄 (openPurpose)
export const coverList = M => [...(M.ctx ? [{ id: 'ctx', t: '맥락', ag: '히스토리', c: '#2b2a27' }] : []), ...M.stages.filter(s => !s.gone && s.id !== 'gather')];
export function openPurpose(v = true) { if (!S) return; S.purFocus = v; if (v) S.finalOn = false; emit(); }
// intention 확인 (12-14): 맞아요 → 01 히스토리로 · 고칠게요 → 같은 자리에서 목적 편집
export function confirmIntent(go) { if (!S) return; S.intentOk = true; if (go) { S.purFocus = false; S.focus = 0; } emit(); }
const chainOf = ids => ['purpose', ...ids, 'out'].slice(1).map((b, i, a) => [i ? a[i - 1] : 'purpose', b]);
// 실행 순서 = 큰 단계 연결을 따라감 (목적에서 이어지지 않은 단계는 건너뜀)
export const onStages = () => { const ids = S.stages.filter(s => s.on).map(s => s.id); return topo(['purpose', ...ids, 'out'], S.macro, 'purpose').filter(i => ids.includes(i)).map(i => S.stages.find(s => s.id === i)); };
export const linked = id => reach(S.macro, 'purpose').has(id);
export const microRun = id => { const g = S.micro[id]; return topo(['in', ...g.nodes.map(n => n.id), 'out'], g.edges, 'in').filter(i => i !== 'in' && i !== 'out'); };
export const microOn = (sid, nid) => !S.micro[sid] || reach(S.micro[sid].edges, 'in').has(nid);
// 수집에서 끊긴 출처의 후보는 보이지 않음
export const visible = p => p.own || !Object.entries(SOURCE_OF).some(([nid, f]) => f(p) && !microOn('gather', nid));
export const P = id => S.places.find(p => p.id === id);
export const kept = () => S.places.filter(p => p.pick === true && (!S.micro || visible(p)) && !ruledOut(p)); // 재료 규칙에 걸린 곳은 빠짐
export const curStage = () => onStages().find(s => s.status !== 'done');
const label = (k, v) => QX[k].o[v] ?? v;
export const purText = k => {
  if (S.own[k]) return S.own[k];
  if (k === 'care') return S.pur.care.length ? S.pur.care.map(c => QX.care.o[c]).join(' · ') : '특별한 기준 없이';
  return label(k, S.pur[k]);
};
export function brief() {
  const o = S.own;
  if (S.kind === 'reel') return [['topic', '', S.topic], ...Object.keys(QX).filter(k => !S.qOff.includes(k)).map(k => [k, QX[k].n, purText(k)])];
  return [
    ['who', '①', o.who ? `${o.who}에게` : WHO[S.pur.who]],
    ['why', '②', o.why ? `${o.why}을(를) 위한` : WHYT[S.pur.why]],
    ['topic', '', S.topic],
    ['scope', '③', o.scope || SCOPET[S.pur.scope]],
    ['count', '④', `${o.count || S.pur.count}곳 정도`],
    ['care', '⑤', purText('care')],
  ];
}
const count = () => (S.countOff ? 99 : parseInt(S.own.count, 10) || +S.pur.count); // 사용자가 '몇 곳'을 직접 지웠을 때만 제한 없음

export function match(p) {
  const ok = [], bad = [];
  if (p.own) ok.push('직접 넣은 곳');
  else if (S.qOff.includes('scope')) ok.push(p.ate ? '먹어 본 곳' : '찾은 곳');
  else if (S.own.scope) ok.push(`③ ${S.own.scope}`);
  else if (S.pur.scope === 'ate') (p.ate ? ok : bad).push(p.ate ? '③ 먹어 본 곳' : '③ 먹어 본 곳 아님');
  else if (S.pur.scope === 'mix') p.ate ? ok.push('③ 먹어 본 곳') : p.want ? ok.push('③ 가 보고 싶다고 저장함') : bad.push('③ 저장한 적 없음');
  else ok.push(p.ate ? '③ 먹어 본 곳' : '③ 블립이 찾은 곳');
  (S.qOff.includes('care') ? [] : S.pur.care).forEach(c => {
    if (c === 'morning') (p.morning ? ok : bad).push(p.morning ? '⑤ 아침 빵' : '⑤ 아침 빵 아님');
    if (c === 'queue') (p.queue ? ok : bad).push(p.queue ? '⑤ 줄 서는 곳' : '⑤ 줄 없음');
    if (c === 'source') (p.srcN >= 2 ? ok : bad).push(p.srcN >= 2 ? `⑤ 출처 ${p.srcN}개` : '⑤ 출처 1개뿐');
    if (c === 'photo') (p.img ? ok : bad).push(p.img ? '⑤ 사진 있음' : '⑤ 사진 없음');
  });
  return { ok, bad };
}
export function recs() {
  const fit = S.places.filter(p => visible(p) && !match(p).bad.length).sort((a, b) => match(b).ok.length - match(a).ok.length || (b.ate || 0) - (a.ate || 0));
  const n = count();
  return { rec: fit.slice(0, n).map(p => p.id), over: fit.slice(n).map(p => p.id) };
}
export function formRec(k) {
  const u = S.pur;
  if (k === 'type') return u.why === 'travel' ? ['map', '② 여행지를 고르려면 위치가 한눈에 보여야 해서'] : u.why === 'archive' ? ['cards', '② 먹은 빵을 사진으로 남기기 좋아서'] : ['list', '② 나라별로 비교하기 좋아서'];
  if (k === 'stars') return u.why === 'travel' ? ['yes', '② 어디부터 갈지 고르기 쉬워서'] : ['no', '② 점수보다 기록이 중요해서'];
  return u.who === 'reader' ? ['3', '① 처음 보는 독자에게 설명이 조금 필요해서'] : ['1', '① 짧게 알아보면 돼서'];
}
export function why(id) {
  const w = S.kind === 'reel' ? whyReel(id) : whyMap(id);
  return S.whyOv?.[id] != null ? [S.whyOv[id], w[1]] : w;
}
function whyMap(id) {
  const t = {
    gather: [`③ ${purText('scope')}에서 ④ ${count()}곳을 골라야 해서, 후보를 먼저 모으고 ⑤ 기준에 맞는지 표시해요.`, '넣을 곳 · 직접 추가 · 곳마다 메모'],
    form: [`② ${purText('why')} 콘텐츠라 어떤 모양으로 보여줄지가 중요해요.`, '보여주는 방식 · 별점 · 글 길이 · 직접 정하기'],
    script: [`① ${purText('who')}에게 말 걸듯 곳마다 한 줄씩 써요.`, '문장을 직접 고치기 · 다른 안 · 요청'],
    check: [`완성본을 미리 보고, ④ ${count()}곳 · ⑤ ${purText('care')} 규칙에 어긋나는 걸 찾아요.`, '결과 보기 · 고칠지 · 그대로 둘지'],
    music: ['① 보는 사람이 머무는 시간을 늘리려고 짧은 음악을 깔아요.', '곡 고르기 · 원하는 분위기 적기'],
    trans: ['① 다른 나라 독자도 읽게 옮겨요.', '언어 고르기 · 직접 적기'],
  };
  if (!t[id]) { const c = S.stages.find(x => x.id === id); return [c?.choose?.why || '다인이 직접 넣은 과정이에요.', c?.choose?.t || '결과 직접 적기']; }
  return t[id];
}

/* ---------- 기록 (히스토리 트레일에도 같이) ---------- */
function rec(e) {
  const x = { id: 'l' + S.log.length, at: now(), ...e };
  S.log.unshift(x);
  if (!e.auto) dispatchEvent(new CustomEvent('blip:act', { detail: { label: `${e.where} · ${e.before ? '고침' : e.a}`, kind: 'make', ctx: 'work' } }));
  return x;
}
export const touched = pid => S.log.filter(l => l.pid === pid && !l.auto);
export function tendencies() {
  if (!S) return [];
  const m = {};
  S.log.forEach(l => { if (!l.tend || l.auto) return; [].concat(l.tend).forEach(k => { const t = k.startsWith('skip:') ? `${k.slice(5)}은(는) 블립에 맡겨요` : TEND[k]; if (t) (m[t] ||= []).push(l); }); });
  return Object.entries(m).map(([t, ev]) => ({ t, ev })).sort((a, b) => b.ev.length - a.ev.length);
}
const infer = (a, b) => (/\d/.test(b) && !/\d/.test(a) ? '밋밋해' : b.length < a.length * .8 ? '너무 길어' : '내 말투 아냐');

/* ---------- 계획 ---------- */
export function setFocus(i) { S.focus = i; S.src = null; S.purFocus = false; S.finalOn = false; emit(); } // 단계를 고르면 왼쪽은 늘 절차 슬라이더부터
export function openCell(id) { S.cell = S.cell === id ? null : id; emit(); }
export function setPur(k, v) {
  if (QX[k].multi) S.pur.care = S.pur.care.includes(v) ? S.pur.care.filter(x => x !== v) : [...S.pur.care, v];
  else S.pur[k] = v;
  S.own[k] = '';
  if (S.phase === 'work') rec({ pid: '_all', where: `기준 ${QX[k].n}`, kind: 'decide', q: QX[k].t, a: label(k, v), tend: QX[k].multi ? (S.pur.care.includes(v) ? `care:${v}` : null) : `${k}:${v}` });
  emit();
}
/* 받침에 맞는 조사 */
const jong = w => { const c = (w || '').replace(/[^가-힣A-Za-z0-9]+$/, '').slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };
const ro = w => w + (jong(w) && jong(w) !== 8 ? '으로' : '로'), eul = w => w + (jong(w) ? '을' : '를'), ga = w => w + (jong(w) ? '이' : '가'), nun = w => w + (jong(w) ? '은' : '는');
/* 누구를 위해: 연락처처럼 여러 명. '모든 사람'은 혼자 고르는 칸.
   고르기만 해서는 흐름이 안 바뀜 → 아래 '확정하면 바뀌는 것'을 미리 보고 확정하면 바뀜 */
export const people = () => S.people;
export const personOf = id => S.people.find(p => p.id === id);
export function pinPerson(id) {
  const p = personOf(id);
  if (!p) return;
  p.pin = 1;
  if (!S.aud.includes(id)) toggleAud(id); else { S.whoFocus = id; emit(); }
}
export function newPerson(n, e) {
  const id = 'p' + Date.now();
  S.people.push({ id, n: n.trim(), e: [e], bg: FACE_BG[S.people.length % FACE_BG.length], pin: 1, mine: 1, traits: [] });
  toggleAud(id);
}
export function toggleAud(id) {
  const all = people().find(p => p.all).id;
  if (id === all) S.aud = S.aud.includes(all) ? [] : [all];
  else S.aud = S.aud.includes(id) ? S.aud.filter(x => x !== id) : [...S.aud.filter(x => x !== all), id];
  S.whoFocus = S.aud.includes(id) ? id : S.aud.includes(S.whoFocus) ? S.whoFocus : S.aud[0] || null;
  const sel = people().filter(p => S.aud.includes(p.id));
  const one = sel.length === 1 && sel[0].who;
  if (one) { S.pur.who = one; S.own.who = ''; } else S.own.who = sel.map(p => p.n).join(' · ');
  if (S.phase === 'work') rec({ pid: '_all', where: `기준 ${QX.who.n}`, kind: 'decide', q: QX.who.t, a: sel.map(p => p.n).join(', ') || '아직 없음', tend: one ? `who:${one}` : 'own-words' });
  emit();
}
export function focusWho(id) { S.whoFocus = id; emit(); }
/* 특성: 고른 사람(들)이 어떤 사람인지. 고치고 더할 수 있음 */
export function addTrait(pid, t) { const p = personOf(pid); if (!p || !t.trim()) return; p.traits = [...(p.traits || []), { t: t.trim(), src: '나' }]; emit(); }
export function removeTrait(pid, i) { const p = personOf(pid); p.traits = p.traits.filter((_, j) => j !== i); emit(); }

/* ---------- 수집 · 연결 (MCP) ---------- */
export function toggleConn(id) {
  const c = CONNS.find(x => x.id === id), g = S.micro.gather, nid = 'c_' + id;
  if (!g) return;
  if (S.conns.includes(id)) {
    S.conns = S.conns.filter(x => x !== id);
    g.nodes = g.nodes.filter(n => n.id !== nid); g.edges = g.edges.filter(e => !e.includes(nid));
  } else {
    S.conns = [...S.conns, id];
    const to = ['merge', 'match', 'list'].find(x => g.nodes.some(n => n.id === x)) || 'out';
    g.nodes.splice(g.nodes.findIndex(n => n.id === to), 0, { id: nid, t: `${c.n} · ${c.what}`, conn: c.e });
    g.edges.push(['in', nid], [nid, to]);
  }
  if (S.phase === 'work') rec({ pid: '_all', where: '재료 · 연결', kind: 'wire', q: c.n, a: S.conns.includes(id) ? '연결' : '끊음', tend: 'add-step' });
  emit();
}
/* 실행 전: 사용자가 손대지 않은 목적 칸 (블립 짐작 그대로인 것) */
export function untouched() {
  const out = [], same = (a, b) => a.slice().sort().join() === b.slice().sort().join();
  if (same(S.aud, AUD_GUESS[S.kind])) out.push({ k: 'who', t: QX.who.t === '누구에게 보여줄까요' ? '누구를 위해' : QX.who.t, g: S.people.filter(p => S.aud.includes(p.id)).map(p => p.n).join(' · ') });
  Object.keys(QX).filter(k => k !== 'who' && !S.qOff.includes(k)).forEach(k => {
    const q = QX[k];
    if (k === 'why') { if (!S.own.why && !chatOf('why').length) out.push({ k, t: qTitle(k), g: label(k, S.pur[k]) }); return; }
    if (S.own[k]) return;
    if (q.multi ? (same(S.pur[k], q.guess) && !S.careOwn.length && !S.careOff.length) : S.pur[k] === q.guess) out.push({ k, t: qTitle(k), g: purText(k) });
  });
  S.extraQ.filter(q => !q.v).forEach(q => out.push({ k: q.id, t: q.t || '이름 없는 기준', g: '블립이 정해요' }));
  return out;
}
/* ---------- 시뮬레이션: 친구들 페르소나로 앱 써 보기 ---------- */
export function simToggle(sid, pid) { const m = S.sim[sid]; m.ids = m.ids.includes(pid) ? m.ids.filter(x => x !== pid) : [...m.ids, pid]; m.res = null; emit(); }
export function simNew(sid, n, e, traits) {
  const id = 'p' + Date.now();
  S.people.push({ id, n: n.trim(), e: [e], bg: FACE_BG[S.people.length % FACE_BG.length], mine: 1, persona: 1, traits: traits.split(/[,·\n]/).map(t => t.trim()).filter(Boolean).map(t => ({ t, src: '나' })) });
  S.sim[sid].ids.push(id); S.sim[sid].res = null; emit();
}
export function simRate(sid) { S.sim[sid].rate = !S.sim[sid].rate; emit(); }
export function simHarnessAdd(sid, t) { if (t.trim()) { S.sim[sid].harness.push({ t: t.trim(), on: true }); S.sim[sid].res = null; emit(); } }
export function simHarnessToggle(sid, i) { const h = S.sim[sid].harness[i]; h.on = !h.on; S.sim[sid].res = null; emit(); }
export function simHarnessRemove(sid, i) { S.sim[sid].harness.splice(i, 1); S.sim[sid].res = null; emit(); }
const hash = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export function simRun(sid) {
  const m = S.sim[sid], hs = m.harness.filter(h => h.on);
  m.res = m.ids.map(pid => {
    const p = S.people.find(x => x.id === pid), h = hash(pid + p.n), tr = p.traits?.[0]?.t || p.n;
    return { pid, rate: 58 + (h % 38), pass: hs.map((x, i) => ({ t: x.t, ok: ((h >> (i + 2)) & 3) !== 0 })),
      say: [`‘${tr}’ 그대로 움직였어요. 지도부터 눌렀어요.`, `‘${tr}’라서 평가 화면에서 오래 머물렀어요.`, `‘${tr}’ 때문인지 공유를 먼저 찾았어요.`][h % 3] };
  });
  m.runs = (m.runs || 0) + 1;
  if (S.phase === 'work') rec({ pid: '_all', where: '시뮬레이션', kind: 'decide', q: `페르소나 ${m.ids.length}명`, a: `평균 일치율 ${Math.round(m.res.reduce((a, r) => a + r.rate, 0) / m.res.length)}%`, tend: 'stage-add' });
  emit();
}
/* ---------- 결과 · 재료 조정: 노드로 직접 더하고 빼고 옮김 ---------- */
export function resAdd(t, x, y) {
  const v = t.trim(); if (!v) return;
  if (/[·,/]/.test(v)) { addPlace(v); const p = S.places[0]; S.resPos[p.id] = { x, y }; emit(); return; } // '도시 · 빵' = 재료(곳)로 들어가 결과에도 나옴
  const id = 'rn' + Date.now(); S.resNotes.push({ id, t: v }); S.resPos[id] = { x, y };
  if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 재료 조정', kind: 'own', q: '노드 추가', a: v, tend: 'add-own' });
  emit();
}
export function resMove(id, x, y) { S.resPos[id] = { x, y }; emit(); }
export function resRemove(id) {
  if (S.resNotes.some(n => n.id === id)) S.resNotes = S.resNotes.filter(n => n.id !== id);
  else if (P(id)) keep(id, false);
  emit();
}
/* ---------- 결과 · 보는 사람에게 보일 설명: 블립이 쓰고, 다인이 같이 고침 (Claude에서 같이 작업하듯) ---------- */
const AUD_NAME = { readers: '빵서관 멤버들', all: '모든 사람', me: '나', creators: '크리에이터들', designers: '디자이너들' };
export const audName = () => { const sel = S.people.filter(p => S.aud.includes(p.id)); return sel.length ? sel.map(p => AUD_NAME[p.id] || p.n).join(' · ') : '보는 사람'; };
export const storyTitle = () => `${nun(audName())} 이런 걸 보게 돼요`;
function storyGen(style) {
  const k = kept(), want = k.filter(p => p.want).length, ate = k.length - want;
  const care = [...S.pur.care.map(c => QX.care.o[c]), ...S.careOwn.filter(c => c.on).map(c => c.t)];
  const cs = care.length ? care.join(' · ') : '다인님만의';
  const where = S.pur.scope === 'ate' ? '다녀오셨던 곳들' : S.pur.scope === 'mix' ? '다녀오셨던 곳들과 가고 싶어서 저장한 곳들' : '다녀온 곳과 블립이 찾은 곳들';
  const sel = audName();
  if (style === 'short') return [`${where.replace('다녀오셨던', '다녀온')}을 지도로 봐요.`, `빵집마다 ‘${cs}’ 기준이 보여요.`, `별점 · 한 줄 메모 · 빵 여권 도장.`];
  if (style === 'warm') return [`다인님이 직접 걸어 다닌 ${where.replace('다녀오셨던 곳들', '빵집들')}이 지도 위에 하나씩 꽂혀 있어요.`, `어느 빵집을 눌러도 다인님이 왜 이곳을 골랐는지, ‘${cs}’을 아끼는 마음이 같이 따라와요.`, `빵마다 남긴 별점과 한 줄을 읽다 보면, 다음 여행에 데려갈 빵이 생길 거예요.`];
  if (style === 'detail') return [`다인님이 ${where}을 지도로 볼 수 있어요. 지금 ${k.length}곳${want ? `(다녀온 곳 ${ate} · 가고 싶은 곳 ${want})` : ''}이에요.`, `다인님이 ‘${cs}’ 취향을 가지고 기준을 골랐다는 게 누르는 빵집마다 등장해요. 기준에 맞지 않는데 넣은 곳은 그 이유도 같이 보여요.`, `빵마다 별점과 한 줄 메모가 있고, 모은 빵은 빵 여권에 도장으로 쌓여요.`, `${sel}에게 바로 공유할 수 있어요.`];
  if (style === 'en') return [`See every bakery Dain has visited${S.pur.scope === 'mix' ? ' and saved to visit' : ''} on one map.`, `Each bakery shows why it was picked: ${cs}.`, `Ratings, one-line notes, and a bread passport of stamps.`];
  return [`다인님이 ${where}을 지도로 볼 수 있어요.`, `다인님이 ‘${cs}’ 취향을 가지고 기준을 골랐다는 것이 누르는 빵집마다 등장해요.`, `빵마다 별점과 한 줄 메모가 있고, 모은 빵은 빵 여권 도장으로 쌓여요.`];
}
export const storyLines = () => S.story.lines || storyGen('base');
export function askStory(text) {
  const t = text.trim(); if (!t) return;
  const style = /짧|간단|줄여/.test(t) ? 'short' : /다정|따뜻|친근|감성/.test(t) ? 'warm' : /자세|이유|길게|구체/.test(t) ? 'detail' : /영어|english/i.test(t) ? 'en' : null;
  let core = t.replace(/(고|라고)?\s*(넣어|추가해|써|적어|더해)\s*줘\.?$/, '').trim()
    .replace(/준다$/, '줘요').replace(/한다$/, '해요').replace(/있다$/, '있어요').replace(/된다$/, '돼요').replace(/볼 수 있게$/, '볼 수 있어요');
  if (!/[.!?요]$/.test(core)) core += '.';
  const prop = style ? storyGen(style) : [...storyLines(), core];
  const say = { short: '핵심만 남겨서 짧게 줄여 봤어요.', warm: '다인님 목소리로 조금 더 따뜻하게 써 봤어요.', detail: '숫자와 이유를 넣어 자세하게 써 봤어요.', en: '영어로 옮겨 봤어요.' }[style] || '말씀하신 내용을 한 줄 더했어요.';
  S.story.thread.push({ me: 1, t }, { me: 0, t: say, prop, before: storyLines().slice() });
  if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 설명', kind: 'own', q: '블립에게 요청', a: t, tend: 'own-words' });
  emit();
}
export function applyStory(i) { const m = S.story.thread[i]; S.story.lines = m.prop.slice(); m.done = 'ok'; emit(); }
export function undoStory(i) { const m = S.story.thread[i]; S.story.lines = m.before.slice(); m.done = 'undo'; emit(); }
export function editStoryLine(i, t) { const ls = storyLines().slice(); if (ls[i] === t.trim()) return; ls[i] = t.trim(); S.story.lines = ls.filter(Boolean); if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 설명', kind: 'own', q: '직접 고침', a: t.trim(), tend: 'own-words' }); emit(); }
export function resetStory() { S.story.lines = null; emit(); }
/* ---------- 결과 · 레이아웃 (피그마처럼): 화면(frame) 안에 요소를 쌓고, 요소 → 화면을 선(edge)으로 이음 ---------- */
export const ASSETS = [
  ['cell', '🥐', '빵집칸'], ['btn', '▭', '버튼'], ['map', '🗺️', '지도'], ['img', '🖼️', '사진'], ['stars', '★', '별점'], ['crit', '▤', '기준 막대'],
  ['route', '🧭', '길찾기 지도'], ['place', '📍', '장소 정보'], ['top3', '🏆', '제일 많이 간 탑3'], ['memo', '✎', '한 줄 메모'], ['stat', '#', '숫자 요약'], ['stamps', '◎', '빵 도장'], ['share', '⇪', '공유 버튼'], ['text', 'T', '텍스트'],
  ['video', '▶️', '영상 영역'], ['script', '≡', '대본'], ['expr', '★', '핵심 표현'],
];
let eid = 0;
const E = (kind, x = {}) => ({ id: 'e' + ++eid, kind, ...x });
// 영어 공부 주제: 결과 = 한 화면에 영상 → 아래 대본 → 핵심 표현 (12-07)
function layStudy() {
  return { frames: [{ id: 'f1', t: '1 · 오늘의 문장', x: 0, y: 0, h: 760, els: [E('bar', { t: '스티브잡스로 영어공부' }), E('video'), E('script'), E('expr')] }], links: [] };
}
function layDefault() {
  const cell = E('cell'), rate = E('btn', { t: '평가하기 ›' }), save = E('btn', { t: '평가 저장', pri: 1, wide: 1 });
  return {
    frames: [
      { id: 'f1', t: '1 · 지도', x: 0, y: 0, els: [E('bar', { v: 'title' }), E('map'), E('btn', { t: '📍 핀 가져다 쓰기' }), E('btn', { t: '🧳 내 여행기록 불러오기', conn: 1 }), E('btn', { t: '＋ 새로운 곳 추가하기', pri: 1 }), cell, rate] },
      { id: 'f2', t: '2 · 빵 평가하기', x: 330, y: 0, els: [E('bar', { v: 'bread', back: 1 }), E('img'), E('meta'), E('stars'), E('crit'), E('memo'), save] },
      { id: 'f3', t: '3 · 빵 여권', x: 660, y: 0, els: [E('bar', { t: '나의 빵 여권' }), E('stat'), E('stamps'), E('share')] },
      // 버전3처럼: 빵집칸(빵집 이름 · 도시)을 누르면 지금 내 위치 → 그 빵집 길찾기 (구글 지도 문법: 지도 + 아래 장소 시트)
      { id: 'f4', t: '4 · 길찾기 지도', x: 330, y: 540, els: [E('route'), E('place')] },
    ],
    links: [{ from: cell.id, to: 'f4' }, { from: rate.id, to: 'f2' }, { from: save.id, to: 'f3' }],
  };
}
export const elName = el => (el.t ? el.t.replace(/^[^\p{L}\p{N}]+/u, '').trim() : el.kind === 'bar' ? '맨 위 제목' : el.kind === 'meta' ? '도시 · 방문 여부' : (ASSETS.find(a => a[0] === el.kind)?.[2] || el.kind));
const findEl = id => { for (const f of S.lay.frames) { const i = f.els.findIndex(e => e.id === id); if (i >= 0) return { f, i, el: f.els[i] }; } return null; };
const layRec = (q, a, tend = 'own-words') => { if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 레이아웃', kind: 'own', q, a, tend }); };
export function layRemove(id) {
  const h = findEl(id); if (!h) return;
  h.f.els.splice(h.i, 1); S.lay.links = S.lay.links.filter(l => l.from !== id);
  layRec(`${h.f.t} · 요소 제거`, elName(h.el), 'stage-cut'); emit();
}
export function layAdd(fid, kind, after) {
  const f = S.lay.frames.find(x => x.id === fid); if (!f) return;
  const el = E(kind, kind === 'btn' ? { t: '새 버튼' } : kind === 'text' ? { t: '텍스트' } : {});
  const i = after ? f.els.findIndex(e => e.id === after) : -1;
  f.els.splice(i >= 0 ? i + 1 : f.els.length, 0, el);
  layRec(`${f.t} · 애셋 넣기`, elName(el), 'add-own'); emit(); return el.id;
}
export function layLabel(id, t) { const h = findEl(id); const v = t.trim(); if (!h || !v || v === h.el.t) return; h.el.t = v; layRec('글자 고침', v); emit(); }
export function layLink(id, fid) {
  const h = findEl(id); if (!h || h.f.id === fid) return;
  S.lay.links = [...S.lay.links.filter(l => l.from !== id), { from: id, to: fid }];
  layRec('화면 잇기', `${elName(h.el)} → ${S.lay.frames.find(f => f.id === fid).t}`, 'add-step'); emit();
}
export function layMoveLink(from, to) { // 화살표 꼬리를 다른 요소로 옮김 (그 요소의 기존 화살표는 바뀜)
  const l = S.lay.links.find(q => q.from === from), h = findEl(to); if (!l || !h || h.f.id === l.to) return false;
  S.lay.links = [...S.lay.links.filter(q => q !== l && q.from !== to), { from: to, to: l.to }];
  layRec('화살표 옮김', `${elName(h.el)} → ${S.lay.frames.find(f => f.id === l.to).t}`, 'add-step'); emit(); return true;
}
export function layUnlink(id) { S.lay.links = S.lay.links.filter(l => l.from !== id); layRec('연결 끊기', elName(findEl(id)?.el || {}), 'stage-cut'); emit(); }
export const FRAME_W = 220, FRAME_H = 440; // 모바일 화면 한 장 · 세로 최소값
// 아래 면을 당겨 길이 늘리기 (레이어는 최소 440 · 컴포넌트는 최소 48)
export function layResizeFrame(fid, h) { const f = S.lay.frames.find(q => q.id === fid); if (!f) return; f.h = Math.round(Math.max(f.comp != null ? 48 : FRAME_H, h)); if (f.comp == null) f.w = FRAME_W; emit(); }
// 요소 하나의 크기 · 위치 (피그마처럼). w = 폭(없으면 화면 폭 가득) · h = 높이 · x = 왼쪽에서 띄운 거리
export function laySize(id, o) {
  const h = findEl(id); if (!h) return;
  if (o.w != null) h.el.w = Math.round(Math.max(28, o.w));
  if (o.h != null) h.el.h = Math.round(Math.max(14, o.h));
  if (o.x != null) h.el.x = Math.round(Math.max(0, o.x));
  if (o.full) { delete h.el.w; delete h.el.x; delete h.el.h; }
  emit();
}
// 요소를 같은 화면 안 다른 순서로 · 또는 다른 화면으로 옮김
export function layPlace(id, fid, i) {
  const h = findEl(id), f = S.lay.frames.find(q => q.id === fid); if (!h || !f) return;
  h.f.els.splice(h.i, 1);
  f.els.splice(Math.max(0, Math.min(i, f.els.length)), 0, h.el);
  if (f.id === S.lay.links.find(l => l.from === id)?.to) S.lay.links = S.lay.links.filter(l => l.from !== id); // 자기 화면을 가리키는 화살표는 없앰
  emit();
}
export const layRecEl = (what, id) => { const h = findEl(id); if (h) layRec(`${h.f.t} · ${what}`, elName(h.el)); };
export function layMoveFrame(fid, x, y) { const f = S.lay.frames.find(q => q.id === fid); if (!f) return; f.x = x; f.y = y; emit(); }
// 새 화면(레이어) · 새 컴포넌트 · 아이템 하나로 시작하는 화면. o = { w, h, comp(이름), kind }
export function layAddFrame(x, y, o = {}) {
  const n = S.lay.frames.length + 1, id = 'f' + Date.now();
  // 새 레이어 = 기존 모바일 화면과 같은 크기 (220×440) · 길이는 아래 면을 당겨서 늘림. 컴포넌트만 그린 크기 그대로
  const size = o.comp != null && o.w ? { w: Math.round(Math.max(120, o.w)), h: Math.round(Math.max(48, o.h)) } : { w: FRAME_W, h: FRAME_H };
  const an = o.kind && ASSETS.find(a => a[0] === o.kind)?.[2];
  const f = o.comp != null
    ? { id, t: `◇ ${o.comp || '새 컴포넌트'}`, comp: 1, els: [E('text', { t: o.comp || '새 컴포넌트' })] }
    : { id, t: `${n} · ${an || '새 화면'}`, els: [...(['top3', 'route'].includes(o.kind) ? [] : [E('bar', { t: an || '새 화면' })]), ...(o.kind ? [E(o.kind)] : [])] }; // 자기 머리가 있는 아이템은 제목줄 없이
  S.lay.frames.push({ ...f, x: Math.round(x), y: Math.round(y), ...size });
  layRec(o.comp != null ? '컴포넌트 추가' : '화면 추가', f.t, 'add-step'); emit(); return id;
}
export function layRemoveFrame(fid) {
  const f = S.lay.frames.find(q => q.id === fid); if (!f) return;
  const ids = f.els.map(e => e.id);
  S.lay.frames = S.lay.frames.filter(q => q !== f); S.lay.links = S.lay.links.filter(l => l.to !== fid && !ids.includes(l.from));
  layRec('화면 제거', f.t, 'stage-cut'); emit();
}
export function layRenameFrame(fid, t) { const f = S.lay.frames.find(q => q.id === fid); if (f && t.trim()) { f.t = t.trim(); emit(); } }
/* 블립에게 고쳐 달라고 하기: 레이아웃 요청(빼 줘 · 넣어 줘 · 화면 추가)은 바로 바꾸고 되돌릴 수 있게, 나머지는 보는 사람 설명으로 */
export function askDesign(text, fid) {
  const t = text.trim(); if (!t) return;
  const before = JSON.parse(JSON.stringify(S.lay));
  const all = S.lay.frames.flatMap(f => f.els.map(el => ({ f, el, n: elName(el) })));
  const hit = all.filter(x => x.n && t.includes(x.n)).sort((a, b) => b.n.length - a.n.length)[0];
  const asset = ASSETS.filter(a => t.includes(a[2])).sort((a, b) => b[2].length - a[2].length)[0];
  let say = null;
  if (/빼|지워|제거|없애|삭제/.test(t) && hit) { layRemove(hit.el.id); say = `‘${hit.n}’${eul(hit.n).slice(hit.n.length)} ${hit.f.t.replace(/^\d+ · /, '')} 화면에서 뺐어요.`; }
  else if (/화면/.test(t) && /추가|더|넣|만들/.test(t) && !asset) { const last = S.lay.frames[S.lay.frames.length - 1]; layAddFrame((last?.x || 0) + 330, last?.y || 0); say = '빈 화면을 하나 더 놓았어요. 우클릭으로 애셋을 넣어 보세요.'; }
  else if (/추가|더해|넣어|더하기|하나 더/.test(t) && asset) {
    const said = S.lay.frames.find(q => q.t.replace(/^\d+ · /, '').split(/\s+/).some(w => w.length > 1 && t.includes(w.replace(/하기$/, ''))));
    const f = said || S.lay.frames.find(q => q.id === fid) || S.lay.frames[0]; // 말한 화면 → 고른 화면 → 첫 화면
    if (f) { layAdd(f.id, asset[0]); say = `${f.t.replace(/^\d+ · /, '')} 화면 맨 아래에 ‘${asset[2]}’${eul(asset[2]).slice(asset[2].length)} 넣었어요.`; }
  }
  if (!say) { askStory(t); return; }
  S.story.thread.push({ me: 1, t }, { me: 0, t: say, lay: 1, before, done: 'ok' });
  emit();
}
export function layUndo(i) { const m = S.story.thread[i]; S.lay = m.before; m.done = 'undo'; emit(); }
/* ---------- 결과 · 커뮤니티: 공유 · 댓글 · 리믹스(허용 대상) · 랭킹 ---------- */
function commDefault() { return { share: { on: true, to: 'all', ids: [] }, comment: { on: true, to: 'aud', ids: [] }, remix: { on: false, to: 'aud', ids: [], credit: true }, rank: { on: false } }; }
export function setComm(k, patch) {
  Object.assign(S.comm[k], patch);
  if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 커뮤니티', kind: 'decide', q: { share: '공유', comment: '댓글', remix: '리믹스', rank: '랭킹' }[k], a: S.comm[k].on ? (S.comm[k].to || '허용') : '안 함', tend: 'form-own' });
  emit();
}
export function commPick(k, pid) { const c = S.comm[k]; c.ids = c.ids.includes(pid) ? c.ids.filter(x => x !== pid) : [...c.ids, pid]; emit(); }
export function setShape(v) { S.shape = v; if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 형태', kind: 'decide', q: '최종 형태', a: v === 'pdf' ? 'PDF' : '앱', tend: 'form-own' }); emit(); }
export function toggleDesign() { S.design = !S.design; if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 디자인', kind: 'decide', q: '디자인', a: S.design ? '보여줌' : '필요 없음', tend: S.design ? 'stage-add' : 'stage-cut' }); emit(); }
/* 재료 · 지도 서비스 / 규칙 · 시스템 규칙 / 결과 · 데이터 바꿔 보기 · 피드 (12-04) */
export function setMapApp(v) { S.mapApp = v; if (S.phase === 'work') rec({ pid: '_all', where: '재료 · 지도', kind: 'decide', q: '지도 서비스', a: MAP_APPS.find(m => m.id === v)?.n || v, tend: 'add-step' }); emit(); }
/* 규칙 = 기능 (12-07): 고른 것 + 한 줄. 재료 규칙은 후보를 거르고, 결과 규칙은 고른 화면의 글을 바꿈 */
export function addRule(where, text, scope = []) {
  const t = text.trim(); if (!t) return;
  S.rules = [...S.rules, { id: 'r' + Date.now(), where, text: t, scope: [...scope], on: true }];
  if (where === 'gather') S.rsel = [];
  rec({ pid: '_all', where: where === 'gather' ? '재료 · 규칙' : '결과 · 규칙', kind: 'own', q: scope.length ? `고른 ${scope.length}개에 규칙` : '전체에 규칙', a: t, tend: 'add-step' });
  emit();
}
export function toggleRsel(id) { S.rsel = S.rsel.includes(id) ? S.rsel.filter(x => x !== id) : [...S.rsel, id]; emit(); }
export function toggleRule(id) { S.rules = S.rules.map(r => r.id === id ? { ...r, on: !r.on } : r); emit(); }
export function removeRule(id) { S.rules = S.rules.filter(r => r.id !== id); emit(); }
export function widenRule(id) { S.rules = S.rules.map(r => r.id === id ? { ...r, scope: [] } : r); emit(); }
// 재료 규칙 해석 (데모: 블립이 알아듣는 말) — null = 못 알아들음
const NEG = /빼|제외|말고|아닌|없는/;
const TESTS = [[/먹어\s?본|가\s?본|다녀온/, p => !!p.ate], [/가\s?보고\s?싶/, p => !!p.want], [/아침/, p => !!p.morning], [/줄/, p => !!p.queue],
  [/사진/, p => !!p.img], [/출처|두\s?곳/, p => (p.srcN || 0) >= 2], [/유럽/, p => p.lon > -12 && p.lon < 40 && p.lat > 35], [/아시아/, p => p.lon > 60]];
export function ruleTest(r, p) {
  const hit = TESTS.find(([re]) => re.test(r.text)); if (!hit) return null;
  const ok = hit[1](p); return NEG.test(r.text) ? !ok : ok;
}
export const ruleUnknown = r => (r.where === 'gather' ? !TESTS.some(([re]) => re.test(r.text)) : !/존댓말|반말|짧게|다인/.test(r.text));
// 이 곳을 거른 규칙 (없으면 null)
export const ruledOut = p => S.rules.find(r => r.on && r.where === 'gather' && (!r.scope.length || r.scope.includes(p.id)) && ruleTest(r, p) === false) || null;
// 결과 규칙: 고른 화면(fid)의 한 줄 메모 말투 바꾸기
const FORMAL = [[/길어요\.$/, '깁니다.'], [/구워요\.$/, '굽습니다.'], [/이에요\.$/, '입니다.'], [/예요\.$/, '입니다.'], [/해요\.$/, '합니다.'], [/나요\.$/, '납니다.'], [/어요\.$/, '습니다.']];
export function toneOf(p, fid) {
  if (!p) return undefined;
  const rs = S.rules.filter(r => r.on && r.where === 'check' && (!r.scope.length || r.scope.includes(fid)));
  let t = p.line;
  for (const r of rs) {
    if (/존댓말/.test(r.text)) { const f = FORMAL.find(([re]) => re.test(t)); if (f) t = t.replace(f[0], f[1]); }
    if (/반말|짧게|다인/.test(r.text)) t = p.alts?.[0] || t;
  }
  return t;
}
export function setSwap(patch) { S.swap = { ...S.swap, ...patch }; emit(); }
export function toggleSlot(id) { const on = S.swap.slots.includes(id); S.swap = { ...S.swap, slots: on ? S.swap.slots.filter(x => x !== id) : [...S.swap.slots, id] }; emit(); }
export function setFeed(patch) { S.feed = { ...S.feed, ...patch }; if (S.phase === 'work') rec({ pid: '_all', where: '결과 · 피드', kind: 'decide', q: '피드에 올리기', a: Object.entries(patch).map(([k, v]) => `${k} ${v}`).join(' · '), tend: 'add-step' }); emit(); }
export function linkCard() { S.cardLinked = true; if (S.phase === 'work') rec({ pid: '_all', where: '재료 · 연결', kind: 'wire', q: '카드 결제', a: '연결', tend: 'add-step' }); emit(); }
export function setNodeSize(id, w, h) { S.nodeSize[id] = { w, h }; emit(); }

/* ---------- 조건에 맞는 타겟 ---------- */
const parseTgt = text => { const c = {}; TGT_DICT.forEach(d => { if (d.re.test(text) && !c[d.k]) c[d.k] = { v: d.v, e: d.e }; }); return c; };
export function openTarget() { S.tgt = S.tgt ? null : { text: '', conds: {}, finds: TGT_FINDS.map(f => f.id) }; emit(); }
export function closeTarget() { S.tgt = null; emit(); }
export function setTgtText(t) { S.tgt.text = t; S.tgt.conds = parseTgt(t); emit(); }
export function setTgtCond(k, v) { if (v.trim()) S.tgt.conds[k] = { v: v.trim(), e: S.tgt.conds[k]?.e || '•' }; else delete S.tgt.conds[k]; emit(); }
export function toggleFind(id) { const f = S.tgt.finds; S.tgt.finds = f.includes(id) ? f.filter(x => x !== id) : [...f, id]; emit(); }
const short = c => [c['언제']?.v === '블랙프라이데이' ? '블프' : c['언제']?.v, c['무엇']?.v, c['나이']?.v.replace(/(\d+)–(\d+)대/, '$1$2'), c['어디'] ? c['어디'].v + '인' : null].filter(Boolean).join(' ');
export function makeTarget() {
  const c = S.tgt.conds, ks = Object.keys(c);
  if (!ks.length) return;
  const id = 'tgt' + Date.now(), finds = S.tgt.finds.slice();
  const traits = [...ks.map(k => ({ t: `${k} · ${c[k].v}`, src: '조건' })), ...TGT_FINDS.filter(f => finds.includes(f.id)).map(f => ({ t: f.t, src: '찾음' }))];
  S.people.push({ id, n: short(c) || '조건 타겟', e: ks.slice(0, 3).map(k => c[k].e), bg: '#fff1f2', pin: 1, cond: c, finds, traits });
  S.tgt = null;
  toggleAud(id); // 고르기만 함. 흐름은 '확정'할 때 바뀜
}
/* 이 사람 때문에 흐름에서 바뀔 것 (아직 안 바꿈). key = 어떤 발견 때문인지 */
const digStage = () => S.stages.find(x => ['research', 'gather', 'source'].includes(x.id) && x.on);
const transStage = () => S.stages.find(x => /trans$/.test(x.id));
const applied = (p, key) => S.changes.some(c => c.by === p.id && c.key === key);
export function planOf(p) {
  if (!p.cond) return [];
  return TGT_FINDS.filter(f => f.to && p.finds.includes(f.id) && !applied(p, f.id)).map(f => {
    const to = { ...f.to, key: f.id };
    if (to.kind === 'node') { const st = digStage(); return st && { ...to, sid: st.id, text: `‘${to.node}’ 방식 추가` }; }
    if (to.kind === 'trans') { const st = transStage(); return st?.on ? null : { ...to, sid: st ? st.id : 'new:trans', text: st ? '단계 켜기' : '새 단계 · 영어로 옮기기' }; }
    if (to.kind === 'edit') { const st = S.stages.find(x => x.id === to.sid && x.on) || S.stages.filter(x => x.on).slice(-1)[0]; return st && { ...to, sid: st.id, text: `‘${to.after}’`, was: st.ag }; }
    return null;
  }).filter(Boolean);
}
/* 단계 카드: 확정 전(＋ 더할 것 · − 되돌릴 것)과 확정된 것(✓)을 같이 둠. 확정해도 카드는 남고 언제든 취소 */
export function cards() {
  const g = {};
  const at = (sid, base) => (g[sid] ||= { sid, items: [], ...base });
  const stOf = sid => { const st = S.stages.find(x => x.id === sid); return st ? { t: st.t, c: st.c, ag: st.ag } : { t: '번역', c: '#b5b0e8', ag: '번역 에이전트', isNew: true }; };
  S.people.filter(p => p.cond).forEach(p => {
    const sel = S.aud.includes(p.id);
    S.changes.filter(c => c.by === p.id).forEach(c => at(c.sid, stOf(c.sid)).items.push({ p, mode: sel ? 'done' : 'revert', c, text: sel ? c.text : c.undo, was: sel ? c.was : null }));
    if (sel) planOf(p).forEach(to => at(to.sid, stOf(to.sid)).items.push({ p, mode: 'apply', to, text: to.text, was: to.was }));
  });
  return Object.values(g).map(x => ({ ...x, open: x.items.some(i => i.mode !== 'done') }));
}
export const pending = () => cards().filter(g => g.open);
export function confirmStage(sid) {
  const grp = cards().find(x => x.sid === sid); if (!grp) return;
  grp.items.forEach(it => { if (it.mode === 'apply') applyItem(it.p, it.to); if (it.mode === 'revert') revertChange(it.c); });
  const ch = S.changes.find(c => c.fresh);
  if (ch) { const i = coverList(S).findIndex(c => c.id === ch.sid); if (i >= 0) S.focus = i; }
  emit();
}
export function cancelStage(sid) {
  const grp = cards().find(x => x.sid === sid); if (!grp) return;
  grp.items.filter(it => it.mode === 'done').forEach(it => revertChange(it.c));
  emit();
}
export function confirmAud() { pending().forEach(g => confirmStage(g.sid)); }
export function ackFresh() { if (S.changes.some(c => c.fresh)) { S.changes.forEach(c => { c.fresh = false; }); emit(); } }
function applyItem(p, to) {
  const base = { by: p.id, key: to.key, fresh: true, text: to.text, was: to.was };
  if (to.kind === 'node') {
    const g = S.micro[to.sid], nid = to.sid + 'x' + Date.now(), st = S.stages.find(x => x.id === to.sid);
    g.nodes.push({ id: nid, t: to.node, by: p.id });
    g.edges.push(['in', nid], [nid, g.nodes.some(n => n.id === 'match') ? 'match' : 'out']);
    S.changes.push({ ...base, kind: 'node', sid: to.sid, nid, did: `${st.t} 방식에 ‘${to.node}’${ga(to.node).slice(to.node.length)} 추가됐어요`, undo: `‘${to.node}’ 방식 빼기` });
  } else if (to.kind === 'trans') {
    const st = transStage();
    if (st) { toggleStage(st.id); S.changes.push({ ...base, kind: 'on', sid: st.id, did: '번역 단계가 켜졌어요', undo: '단계 끄기' }); }
    else {
      const sid = addStage('번역', { ag: '번역 에이전트', c: '#b5b0e8', nodes: ['타겟 말투 읽기', '짧게 다듬기', '번역본'], choose: { t: '언어', o: ['영어'], hint: '', why: '타겟의 말로 옮겨요.' } }, p.id);
      S.changes.push({ ...base, kind: 'add', sid, did: '번역 단계가 새로 생겼어요', undo: '단계 빼기' });
    }
  } else if (to.kind === 'edit') {
    const st = S.stages.find(x => x.id === to.sid), r = ro(to.after).slice(to.after.length);
    S.changes.push({ ...base, kind: 'edit', sid: st.id, before: st.ag, did: `${ga(st.t)} ‘${to.after}’${r} 바뀌었어요`, undo: `원래대로 되돌리기 (‘${st.ag}’)` });
    st.was = st.ag; st.ag = to.after;
  }
}
function revertChange(c) {
  const st = S.stages.find(x => x.id === c.sid);
  if (st) {
    if (c.kind === 'node') { const g = S.micro[c.sid]; g.nodes = g.nodes.filter(n => n.id !== c.nid); g.edges = g.edges.filter(e => !e.includes(c.nid)); }
    if (c.kind === 'add') removeStage(st.id);
    if (c.kind === 'on' && st.on && st.status === 'wait') toggleStage(st.id);
    if (c.kind === 'edit') { st.ag = c.before; delete st.was; }
  }
  S.changes = S.changes.filter(x => x !== c);
}

/* 기준을 구체적인 질문으로: 켜고 끄고(예/아니요), 마음에 안 들면 질문째 빼고, 내 질문을 더함 */
export function removeCareQ(v) { S.careOff = [...S.careOff, v]; S.pur.care = S.pur.care.filter(x => x !== v); emit(); }
export function addCareQ(t) { if (t.trim()) { S.careOwn = [...S.careOwn, { t: t.trim(), on: true }]; emit(); } }
export function toggleCareOwn(i) { S.careOwn[i].on = !S.careOwn[i].on; emit(); }
export function removeCareOwn(i) { S.careOwn = S.careOwn.filter((_, j) => j !== i); emit(); }
function removeStage(id) {
  const pre = S.macro.filter(e => e[1] === id).map(e => e[0]), post = S.macro.filter(e => e[0] === id).map(e => e[1]);
  S.macro = S.macro.filter(e => e[0] !== id && e[1] !== id);
  pre.forEach(a => post.forEach(b => { if (!S.macro.some(e => e[0] === a && e[1] === b)) S.macro.push([a, b]); }));
  S.stages = S.stages.filter(x => x.id !== id); delete S.micro[id];
  S.focus = Math.min(S.focus, coverList(S).length - 1);
}

/* ---------- 목적 대화 (무엇을 위한 콘텐츠인가요): 길게 말하고 파일도 올림 ---------- */
export const chatOf = k => (S.chat[k] ||= []); // 블립이 먼저 말하지 않고 입력을 기다림
/* 대화에서 '어디까지 · 몇 곳'도 같이 알아들음 */
function hear(t) {
  const got = [];
  const n = t.match(/(\d+)\s*(곳|개|군데)/);
  if (n && 'count' in S.pur) { S.pur.count = n[1]; S.own.count = Q.count.o[n[1]] ? '' : n[1]; got.push(`${n[1]}곳 정도`); }
  if ('scope' in S.pur) {
    const sc = /가\s?보고\s?싶|가고\s?싶/.test(t) ? 'mix' : /먹어\s?본|가\s?본|다녀온/.test(t) ? 'ate' : /새로운|처음|찾아/.test(t) ? 'any' : null;
    if (sc) { S.pur.scope = sc; S.own.scope = ''; got.push(SCOPET[sc]); }
  }
  return got;
}
export function sayChat(k, t, files = []) {
  t = t.trim(); if (!t && !files.length) return;
  const c = chatOf(k);
  c.push({ me: 1, t, files });
  if (t) S.own[k] = t.length > 28 ? t.slice(0, 28) + '…' : t;
  const got = t && k === 'why' ? hear(t) : [];
  c.push({ me: 0, t: [t && `‘${S.own[k]}’${eul(S.own[k]).slice(S.own[k].length)} 위한 것으로 이해했어요.`, got.length && `${got.join(', ')} 담을게요.`, files.length && `올린 파일 ${files.length}개도 같이 볼게요.`].filter(Boolean).join(' ') });
  if (S.phase === 'work' && t) rec({ pid: '_all', where: `기준 ${QX[k].n}`, kind: 'own', q: QX[k].t, a: `직접: ${S.own[k]}`, tend: 'own-words' });
  emit();
}
export function pickChat(k, v) { chatOf(k).push({ me: 1, t: label(k, v) }, { me: 0, t: '좋아요. 그렇게 갈게요.' }); setPur(k, v); }
export function setOwnPur(k, t) {
  S.own[k] = t.trim();
  if (S.phase === 'work' && S.own[k]) rec({ pid: '_all', where: `기준 ${QX[k].n}`, kind: 'own', q: QX[k].t, a: `직접: ${S.own[k]}`, tend: 'own-words' });
  emit();
}
/* 슬라이더에서 − : 단계를 끄는 게 아니라 아예 뺌 (아직 시작 안 한 단계만) */
export function dropStage(id) {
  const s = S.stages.find(x => x.id === id);
  if (!s || s.status !== 'wait') return;
  if (s.on) toggleStage(id);
  s.gone = true;
  S.focus = Math.min(S.focus, coverList(S).length - 1);
  rec({ pid: '_all', where: '단계', kind: 'mode', q: `${s.t} 단계`, a: '뺌', tend: 'stage-cut' });
  emit();
}
export function toggleStage(id) {
  const s = S.stages.find(x => x.id === id);
  if (s.status !== 'wait') return;
  s.on = !s.on;
  if (!s.on) { // 뺄 때: 앞뒤를 바로 이어 줌
    const pre = S.macro.filter(e => e[1] === id).map(e => e[0]), post = S.macro.filter(e => e[0] === id).map(e => e[1]);
    S.macro = S.macro.filter(e => e[0] !== id && e[1] !== id);
    pre.forEach(a => post.forEach(b => { if (!S.macro.some(e => e[0] === a && e[1] === b)) S.macro.push([a, b]); }));
  } else { // 넣을 때: 완성본 바로 앞에 끼움
    const tgt = 'out';
    const pre = S.macro.filter(e => e[1] === tgt).map(e => e[0]);
    S.macro = S.macro.filter(e => e[1] !== tgt);
    pre.forEach(a => S.macro.push([a, id])); S.macro.push([id, tgt]);
  }
  if (S.phase === 'work') rec({ where: '단계', kind: 'mode', q: `${s.t} 단계`, a: s.on ? '넣음' : '뺌', tend: s.on ? 'stage-add' : 'stage-cut' });
  emit();
}
export function setSkip(id, v) {
  const s = S.stages.find(x => x.id === id); if (s.skip === v) return;
  s.skip = v;
  if (S.phase !== 'work') { emit(); return; }
  rec({ where: s.t, kind: 'mode', q: `${s.t} 단계`, a: v ? '블립에 맡김' : '직접 하기', tend: v ? 'skip:' + s.t : null });
  if (v && (s.status === 'review' || s.status === 'open')) { autoApply(s); s.status = 'done'; next(); return; }
  emit();
}
export function startWork() {
  const diff = Object.keys(QX).filter(k => S.own[k] || (QX[k].multi ? QX[k].guess.slice().sort().join() !== S.pur.care.slice().sort().join() : QX[k].guess !== S.pur[k]));
  diff.forEach(k => rec({ pid: '_all', where: `계획 · 기준 ${QX[k].n}`, kind: 'decide', q: `${QX[k].t} (블립 짐작: ${[].concat(QX[k].guess).map(g => QX[k].o[g]).join(' · ')})`, a: purText(k), tend: S.own[k] ? 'own-words' : QX[k].multi ? S.pur.care.map(c => 'care:' + c) : `${k}:${S.pur[k]}` }));
  const cut = S.stages.filter(s => !s.on && !s.opt).map(s => s.t), add = S.stages.filter(s => s.on && s.opt).map(s => s.t);
  rec({ pid: '_all', where: '계획', kind: 'decide', q: '목적과 작업 단계', a: `${diff.length ? `${diff.length}가지 바꿈` : '짐작대로'}${cut.length ? ` · ${cut.join('·')} 뺌` : ''}${add.length ? ` · ${add.join('·')} 넣음` : ''}`,
    tend: [diff.length ? null : 'guess-ok', `who:${S.pur.who}`, `why:${S.pur.why}`, cut.length ? 'stage-cut' : null, add.length ? 'stage-add' : null].filter(Boolean) });
  onStages().filter(s => s.skip).forEach(s => rec({ where: '계획', kind: 'mode', q: `${s.t} 단계`, a: '블립에 맡김', tend: 'skip:' + s.t }));
  S.phase = 'work'; S.cell = null;
  run();
}

/* ---------- 작업 진행: 단계마다 멈추고 사람을 기다림 ---------- */
function run() {
  const s = curStage(); if (!s || s.status !== 'wait') { if (!s) S.phase = 'done'; emit(); return; }
  s.status = 'run'; s.shown = 0; s.order = microRun(s.id); S.cell = s.id; S.src = null; emit();
  clearInterval(runT);
  runT = setInterval(() => {
    s.shown++; emit();
    if (s.shown >= s.order.length) { clearInterval(runT); runT = null; setTimeout(() => arrive(s), 450); }
  }, 800);
}
function arrive(s) {
  if (s.status !== 'run') return;
  prepare(s);
  if (s.skip) { autoApply(s); s.status = 'done'; next(); } else { s.status = 'review'; emit(); }
}
function next() { setTimeout(run, 400); emit(); }
function prepare(s) {
  if (s.id === 'script' && S.pur.who !== 'reader') S.places.forEach(p => { if (!p.lineSt) { p.line = TX.tone(p); p.line0 = p.line; } });
  if (s.id === 'research' && S.facts.every(f => f.pick === null)) S.facts.forEach(f => { f.rec = !!f.src; });
  if (s.id === 'rcheck') S.flags = [{ id: 'rf1', pid: '_all', q: '0:04 · 자막이 실제 화면의 버튼을 가려요', o: ['고쳐', '그대로'] }, { id: 'rf2', pid: '_all', q: '0:16 · 확대가 노드를 빗나갔어요', o: ['고쳐', '그대로'] }].map(x => ({ ...x, res: null, own: '' }));
  if (s.id === 'render') { S.titles = ['블립, 빈칸 하나로 시작해요', '그리면 만들어지는 앱, 블립', `${purText('len')} 만에 보는 블립`]; if (!S.title) S.title = S.titles[0]; S.titleDraft = S.title; }
  if (s.id === 'check') {
    const k = kept(), f = [];
    if (S.pur.care.includes('source')) k.filter(p => p.srcN < 2).forEach(p => f.push({ id: 'fs-' + p.id, pid: p.id, q: '⑤ ‘출처 확실’과 어긋나요 · 출처 1개뿐', o: ['빼기', '그대로'] }));
    if (S.pur.care.includes('morning')) k.filter(p => !p.morning).forEach(p => f.push({ id: 'fm-' + p.id, pid: p.id, q: '⑤ ‘아침 빵’이 아니에요', o: ['빼기', '그대로'] }));
    if (S.pur.care.includes('photo')) k.filter(p => !p.img).forEach(p => f.push({ id: 'fp-' + p.id, pid: p.id, q: '⑤ ‘사진’ 기준인데 사진이 없어요', o: ['블립이 그림 넣기', '그대로'] }));
    if (k.length !== count()) f.push({ id: 'fc', pid: '_all', q: '', o: ['fit', '그대로'] });
    S.flags = f.map(x => ({ ...x, res: null, own: '' }));
  }
}
function autoApply(s) {
  const id = s.id;
  if (id === 'research') S.facts.forEach(f => { if (f.pick === null) f.pick = !!f.src; });
  if (id === 'source' && !S.collect.length) gather({ kind: 'clip', title: '블립이 고른 장면 3개', imgs: CLIPS.slice(0, 3).map(c => ({ img: c.img, bg: '#fff', cover: 1 })), auto: 1 });
  if (id === 'rscript') kept().forEach(p => { if (!p.lineSt) p.lineSt = 'auto'; });
  if (id === 'rcheck') S.flags.forEach(f => { if (!f.res) applyFlag(f, f.o[0], true); });
  if (id === 'gather') { const r = recs().rec; S.places.forEach(p => { if (p.pick === null) p.pick = r.includes(p.id); }); }
  if (id === 'form') Object.keys(FORM).forEach(k => { if (!S.form[k]) S.form[k] = formRec(k)[0]; });
  if (id === 'script') kept().forEach(p => { if (!p.lineSt) p.lineSt = 'auto'; });
  if (id === 'check') S.flags.forEach(f => { if (!f.res) applyFlag(f, f.o[0], true); });
  if (s.kind === 'sim' && !S.sim[id].res) simRun(id);
  if (s.choose && !s.pick) s.pick = s.choose.o[0] || '블립이 알아서 함';
  rec({ where: s.t, kind: 'skip', q: `${s.t} 단계`, a: '블립이 기준대로 정함', auto: true });
}
export function ready(s) {
  const id = s.id;
  if (id === 'research') { const n = S.facts.filter(f => f.pick).length; return { ok: n >= 1, need: `쓸 사실 ${n}개` }; }
  if (id === 'source') { const n = S.collect.length; return { ok: n >= 1, need: n ? `장면 후보 ${n}묶음 모음` : '왼쪽에서 장면을 끌어다 모아 주세요' }; }
  if (id === 'rscript') { const n = kept().filter(p => !p.lineSt).length; return { ok: true, need: n ? `아직 안 본 줄 ${n} · 승인하면 블립 초안 그대로 가요` : '모든 줄을 봤어요' }; }
  if (id === 'scenes') return { ok: true, need: `장면 ${kept().length}개 · 총 ${kept().reduce((a, p) => a + (S.dur[p.id] || 4), 0)}초` };
  if (id === 'rcheck') { const n = S.flags.filter(f => !f.res).length; return { ok: !n, need: n ? `${n}개 더 정해 주세요` : '다 봤어요' }; }
  if (id === 'render') return { ok: !!(S.titleDraft || S.title || '').trim(), need: '제목이 정해지면 완성이에요' };
  if (id === 'gather') { const n = kept().length, u = S.places.filter(p => p.pick === null).length; return { ok: n >= 1, need: `④ 기준 ${count()}곳 · 지금 ${n}곳 넣음${u ? ` · 정하지 않은 ${u}곳은 넣지 않아요` : ''}` }; }
  if (id === 'form') { const n = ['type', 'stars', 'len'].filter(k => !S.form[k] && !(k === 'type' && S.form.own)).length; return { ok: !n, need: n ? `${n}가지 더 정해 주세요` : '형태가 정해졌어요' }; }
  if (id === 'script') { const n = kept().filter(p => !p.lineSt).length; return { ok: true, need: n ? `아직 안 본 줄 ${n} · 승인하면 블립 초안 그대로 가요` : '모든 줄을 봤어요' }; }
  if (id === 'check') { const n = S.flags.filter(f => !f.res).length; return { ok: !n, need: !S.flags.length ? '기준에 어긋나는 게 없어요' : n ? `${n}개 더 정해 주세요` : '다 봤어요' }; }
  if (s.kind === 'sim') { const m = S.sim[id]; return { ok: m.ids.length > 0, need: m.ids.length ? `페르소나 ${m.ids.length}명${m.res ? ' · 시뮬레이션 끝' : ' · 아직 안 돌림'}` : '시뮬레이션 돌릴 페르소나를 골라 주세요' }; }
  if (s.choose) return { ok: !!s.pick, need: s.pick ? `${s.choose.t}: ${s.pick}` : `${s.choose.t}을(를) 골라 주세요` };
}
export function see(id) { S.stages.find(s => s.id === id).status = 'open'; S.cell = id; emit(); }
export function approve(id) {
  const s = S.stages.find(x => x.id === id); if (!ready(s).ok) return;
  if (id === 'script' && kept().some(p => !p.lineSt)) { kept().forEach(p => { if (!p.lineSt) p.lineSt = 'auto'; }); rec({ where: s.t, kind: 'skip', q: '안 본 줄', a: '블립 초안 그대로', auto: true }); }
  if (id === 'gather') S.places.forEach(p => { if (p.pick === null) p.pick = false; });
  if (id === 'render' && S.titleDraft && S.titleDraft !== S.title) pickTitle(S.titleDraft, true);
  s.status = 'done'; S.alts = null; S.ask = null;
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: `${s.t} · 승인`, kind: 'make', ctx: 'work' } }));
  next();
}
export function reopen(id) { const s = S.stages.find(x => x.id === id); s.status = 'open'; S.cell = id; emit(); }

/* ---------- 단계 안의 결정 (직접 조작이 기본) ---------- */
export function keep(pid, v) {
  const p = P(pid); if (p.pick === v) { p.pick = null; emit(); return; }
  p.pick = v; const isRec = recs().rec.includes(pid);
  rec({ pid, where: `${p.n} · 재료`, kind: 'decide', q: `${p.n} · ${p.b}${isRec ? ' (기준에 맞아 추천)' : ' (기준 밖)'}`, a: v ? '넣기' : '안 넣기', tend: v && !isRec && !p.own ? 'not-rec' : !v && isRec ? 'cut-rec' : null });
  emit();
}
export function addPlace(text, from) {
  const t = (text || '').trim(); if (!t && !from) return;
  const [n, b = '대표 빵'] = t.split(/\s*[·,/]\s*/);
  const id = 'own' + Date.now();
  const base = from || { n, b, lon: 0, lat: 0, line: `${n} ${b}.`, alts: [`${n}의 ${b}.`, `${b} 한 입, ${n}.`, `${n}에선 ${b}.`] };
  S.places.unshift({ srcN: 2, ...base, id: from?.id || id, own: !from, pick: true, line0: base.line, lineSt: null, stars: 0, memo: '', bg: BG[S.places.length % BG.length], nomap: !from && !base.lon });
  rec({ pid: from?.id || id, where: `${base.n} · 재료`, kind: 'decide', q: from ? '히스토리에서 꺼냄' : '직접 추가', a: `${base.n} · ${base.b} 넣기`, tend: 'add-own' });
  emit();
}
export function setMemo(pid, t) {
  const p = P(pid), v = t.trim(); if (p.memo === v) return;
  p.memo = v; if (v) rec({ pid, where: `${p.n} · 메모`, kind: 'own', q: '내 메모', a: v, tend: 'memo' });
  emit();
}
export function setForm(k, v) {
  S.form[k] = v; const f = FORM[k], o = f.o.find(x => x[0] === v), r = formRec(k)[0];
  if (k === 'type') S.form.own = '';
  rec({ pid: '_all', where: `형태 · ${f.t}`, kind: 'decide', q: f.t, a: o[1] + (v === r ? '' : ' (추천과 다름)'), tend: v === r ? `${k}-${v}` : [`${k}-${v}`, 'form-own'] });
  emit();
}
export function setFormOwn(t) {
  const v = t.trim(); if (!v || v === S.form.own) return;
  S.form.own = v; S.form.type = S.form.type || 'list';
  rec({ pid: '_all', where: '형태 · 직접', kind: 'own', q: '보여주는 방식', a: `직접: ${v}`, tend: ['form-own', 'own-words'] });
  emit();
}
export function accept(pid) { const p = P(pid); p.lineSt = 'ok'; rec({ pid, where: `${p.n} · 대본`, kind: 'decide', q: `“${p.line}”`, a: '좋아요', tend: 'accept' }); S.alts = null; emit(); }
export function editLine(pid, b, why, extra = {}) {
  const p = P(pid), a = p.line; b = (b || '').trim(); if (!b || a === b) return;
  p.line = b; p.lineSt = 'mine';
  const w = why || infer(a, b);
  const x = rec({ pid, where: `${p.n} · 대본`, kind: extra.kind || 'edit', before: a, after: b, why: w, dir: REASONS[w], tend: w, guessed: !why, ...extra });
  S.alts = null; if (!why) S.ask = x.id;
  emit();
}
export const TX = {
  short: p => { const s = p.alts.slice().sort((a, b) => a.length - b.length)[0]; return s.length < p.line.length ? s : p.line.split(/[,，]/)[0].replace(/\.?$/, '.'); },
  num: p => p.alts.find(a => /\d/.test(a) && a !== p.line) || p.line.replace(/\.$/, '') + ', 줄 10분.',
  tone: p => p.line.replace(/이에요\.$/, '.').replace(/예요\.$/, '.').replace(/해요\.$/, '해.').replace(/어요\.$/, '어.').replace(/아요\.$/, '아.').replace(/요\.$/, '.'),
};
const TXR = { short: '너무 길어', num: '밋밋해', tone: '내 말투 아냐' };
export function request(pid, text) {
  const v = text.trim(); if (!v) return;
  const p = P(pid), k = /짧|줄여/.test(v) ? 'short' : /숫자|시간|몇/.test(v) ? 'num' : /말투|반말|끊/.test(v) ? 'tone' : null;
  if (k) editLine(pid, TX[k](p), TXR[k], { kind: 'ask', req: v });
  else editLine(pid, p.line.replace(/\.$/, '') + ', ' + v + '.', null, { kind: 'ask', req: v });
}
export function pickAlt(pid, i) { const p = P(pid); editLine(pid, p.alts[i], null, { kind: 'alt', rej: p.alts.filter((_, k) => k !== i) }); }
export function setAlts(pid) { S.alts = S.alts === pid ? null : pid; emit(); }
export function setReason(lid, r) { const l = S.log.find(q => q.id === lid); l.why = r; l.dir = REASONS[r]; l.tend = r; l.guessed = false; S.ask = null; emit(); }
export function setStar(pid, n) { const p = P(pid); p.stars = n; rec({ pid, where: `${p.n} · 별점`, kind: 'decide', q: '별점', a: '★'.repeat(n) + '☆'.repeat(5 - n), tend: n >= 5 ? 'star-high' : n <= 2 ? 'star-low' : null }); emit(); }
export const flagQ = f => (f.id === 'fc' ? `④ 기준은 ${count()}곳인데 지금 ${kept().length}곳이에요` : f.q);
export const flagL = (f, o) => (f.id === 'fc' && o === 'fit' ? `기준을 ${kept().length}곳으로` : o);
function applyFlag(f, o, auto) {
  const p = f.pid === '_all' ? null : P(f.pid), q = flagQ(f), lab = flagL(f, o);
  f.res = lab;
  if (o === '빼기' && p) p.pick = false;
  if (f.id === 'fc' && o === 'fit') { S.pur.count = String(kept().length); S.own.count = ''; }
  rec({ pid: f.pid, where: `${p ? p.n : '전체'} · 점검`, kind: 'decide', q, a: lab, auto, tend: f.id === 'fc' ? (o === '그대로' ? null : 'count-fit') : o === '그대로' ? 'fix-raw' : 'fix-do' });
}
export function fix(fid, o) { applyFlag(S.flags.find(x => x.id === fid), o); emit(); }
export function fixOwn(fid, t) {
  const f = S.flags.find(x => x.id === fid), v = t.trim(); if (!v) return;
  f.res = `직접: ${v}`; f.own = v;
  rec({ pid: f.pid, where: `${f.pid === '_all' ? '전체' : P(f.pid).n} · 점검`, kind: 'own', q: flagQ(f), a: `직접: ${v}`, tend: 'own-words' });
  emit();
}
export function choose(id, v, own) {
  const s = S.stages.find(x => x.id === id); s.pick = v; if (own) s.own = v;
  if (s.choose?.apply) S.own[s.choose.apply] = v; // 예: 타겟 오디언스 → 목적 ①
  rec({ pid: '_all', where: s.t, kind: own ? 'own' : 'decide', q: s.choose.t, a: own ? `직접: ${v}` : v, tend: own ? 'own-words' : null });
  emit();
}
export function setTitleDraft(t) { S.titleDraft = t; emit(); }
export function pickTitle(t, own) { S.title = t; S.titleDraft = t; rec({ pid: '_all', where: '마무리 · 제목', kind: own ? 'own' : 'decide', q: '제목', a: t, tend: own ? 'title-own' : null }); emit(); }

/* ---------- 왼쪽 작업용 디깅 ---------- */
export function setDig(tab) { S.dig = tab; emit(); }
export function webSearch(q) {
  const v = q.trim(); S.webQ = v; if (!v) { S.web = []; emit(); return; }
  const hit = CANDS.filter(c => (c.n + c.b).includes(v) && !P(c.id)?.pick);
  S.web = (hit.length ? hit.map(c => ({ t: `${c.n} · ${c.b}`, s: `공식 출처 ${c.srcN}개`, pid: c.id })) : [
    { t: `${v} · 대표 빵`, s: '관광청 · 공식 출처 2개', add: v },
    { t: `${v} 아침 빵집 3곳`, s: '여행 블로그 · 출처 1개', add: v + ' · 아침 빵' },
  ]);
  emit();
}
export function takeAsset(a) {
  const s = curStage(); if (!s) return;
  if (a.add && typeof a.add === 'object') { if (!P(a.add.id)) addPlace('', a.add); return; }
  if (a.add) { addPlace(a.add); return; }
  if (a.pid) { const p = P(a.pid); if (p) { p.pick = true; rec({ pid: p.id, where: `${p.n} · 재료`, kind: 'decide', q: '검색해서 찾음', a: '넣기', tend: 'not-rec' }); emit(); } return; }
  if (a.k === 'memo' && a.to) { setMemo(a.to, a.t.replace(/[“”]/g, '')); return; }
  if (a.set) { setForm('type', a.set); return; }
  if (a.k === 'phrase' && s.id === 'script') {
    const p = (S.alts && P(S.alts)) || kept().find(x => x.lineSt !== 'mine') || kept()[0];
    if (p) editLine(p.id, p.line.replace(/\.$/, '') + ', ' + a.t + '.', '밋밋해', { kind: 'ask', req: `히스토리에서 “${a.t}” 넣기` });
    return;
  }
}

/* ---------- 노드 다시 엮기 (Weavy처럼) ---------- */
const NAME = id => (id === 'purpose' ? '목적' : id === 'out' ? '완성본' : S.stages.find(s => s.id === id)?.t || id);
export function connect(scope, a, b) {
  const g = scope === 'macro' ? null : S.micro[scope];
  const edges = g ? g.edges : S.macro;
  if (edges.some(e => e[0] === a && e[1] === b)) return 'dup';
  if (wouldCycle(edges, a, b)) return 'cycle';
  if (a === 'out' || b === 'in' || b === 'purpose') return 'bad';
  edges.push([a, b]);
  const nm = id => (g ? g.nodes.find(n => n.id === id)?.t || (id === 'in' ? '입구' : '출구') : NAME(id));
  rec({ pid: '_all', where: g ? `${NAME(scope)} · 연결` : '단계 연결', kind: 'wire', q: `${nm(a)} → ${nm(b)}`, a: '이음', tend: 'rewire' });
  emit(); return 'ok';
}
export function cut(scope, a, b) {
  const g = scope === 'macro' ? null : S.micro[scope];
  if (g) g.edges = g.edges.filter(e => !(e[0] === a && e[1] === b)); else S.macro = S.macro.filter(e => !(e[0] === a && e[1] === b));
  const nm = id => (g ? g.nodes.find(n => n.id === id)?.t || (id === 'in' ? '입구' : '출구') : NAME(id));
  rec({ pid: '_all', where: g ? `${NAME(scope)} · 연결` : '단계 연결', kind: 'wire', q: `${nm(a)} → ${nm(b)}`, a: '끊음', tend: g && SOURCE_OF[a] ? 'cut-' + a : 'rewire' });
  emit();
}
// 재료 · '내 데이터' 우클릭 → 데이터 추가: 내 데이터 묶음에 새 출처 (12-07)
export function addMineData(t) {
  const v = t.trim(); if (!v) return;
  addNode('gather', v);
  const n = S.micro.gather.nodes[S.micro.gather.nodes.length - 1]; if (n) n.mine = true;
  emit();
}
export function addNode(sid, t) {
  const v = t.trim(); if (!v) return;
  const g = S.micro[sid], id = 'u' + Date.now();
  const pre = g.edges.filter(e => e[1] === 'out').map(e => e[0]);
  g.edges = g.edges.filter(e => e[1] !== 'out');
  g.nodes.push({ id, t: v, own: true });
  pre.forEach(a => g.edges.push([a, id])); g.edges.push([id, 'out']);
  rec({ pid: '_all', where: `${NAME(sid)} · 일 추가`, kind: 'wire', q: '다인이 끼운 일', a: v, tend: 'add-step' });
  emit();
}
export function removeNode(sid, id) {
  const g = S.micro[sid], n = g.nodes.find(x => x.id === id); if (!n) return;
  const pre = g.edges.filter(e => e[1] === id).map(e => e[0]), post = g.edges.filter(e => e[0] === id).map(e => e[1]);
  g.edges = g.edges.filter(e => e[0] !== id && e[1] !== id);
  pre.forEach(a => post.forEach(b => { if (!g.edges.some(e => e[0] === a && e[1] === b)) g.edges.push([a, b]); }));
  g.nodes = g.nodes.filter(x => x.id !== id);
  rec({ pid: '_all', where: `${NAME(sid)} · 일 빼기`, kind: 'wire', q: n.t, a: '뺌', tend: SOURCE_OF[id] ? 'cut-' + id : 'cut-step' });
  emit();
}
export function setOwnVal(sid, id, t) {
  const v = t.trim(), n = S.micro[sid].nodes.find(x => x.id === id); if (!v || S.ownVals[id] === v) return;
  S.ownVals[id] = v;
  rec({ pid: '_all', where: `${NAME(sid)} · ${n.t}`, kind: 'own', q: n.t, a: v, tend: 'own-words' });
  if (sid === 'gather' && /[·,/]/.test(v)) addPlace(v); else emit();
}
export function view(id) { S.cell = id; S.src = null; emit(); }

/* ---------- 과정 직접 추가 · 순서 바꾸기 ---------- */
export function addStage(name, T0, by) {
  const t = name.trim(); if (!t) return;
  const T = T0 || STAGE_TPL.find(x => x.re.test(t)) || STAGE_DEFAULT;
  const id = 'c' + Date.now();
  if (T.kind === 'sim') S.sim[id] = { ids: S.people.filter(p => p.id === 'sua' || p.id === 'daegro').map(p => p.id), rate: true, harness: SIM_HARNESS.map(h => ({ t: h, on: true })), res: null };
  const st = { id, t, kind: T.kind, ag: T.ag === '다인' ? '다인' : T.ag, c: T.c, uses: T.first ? '①' : '', custom: !by, by, on: true, status: 'wait', shown: 0, skip: false, pick: null, own: '',
    logs: [], choose: { ...T.choose, t: T.choose.t || t } };
  const nodes = T.nodes.map((nt, i) => ({ id: id + 'n' + i, t: nt }));
  S.micro[id] = { nodes, edges: [['in', nodes[0].id], ...nodes.slice(1).map((n, i) => [nodes[i].id, n.id]), [nodes[nodes.length - 1].id, 'out']] };
  if (T.first) { // 목적 바로 다음 (다른 단계보다 먼저)
    S.stages.unshift(st);
    const post = S.macro.filter(e => e[0] === 'purpose').map(e => e[1]);
    S.macro = S.macro.filter(e => e[0] !== 'purpose'); S.macro.push(['purpose', id]); post.forEach(b => S.macro.push([id, b]));
  } else {
    S.stages.push(st);
    const tgt = 'out';
    const pre = S.macro.filter(e => e[1] === tgt).map(e => e[0]);
    S.macro = S.macro.filter(e => e[1] !== tgt); pre.forEach(a => S.macro.push([a, id])); S.macro.push([id, tgt]);
  }
  if (by) return id; // 타겟이 만든 단계: 포커스는 그대로
  rec({ pid: '_all', where: '단계', kind: 'wire', q: '다인이 넣은 과정', a: t, tend: 'add-step' });
  S.focus = coverList(S).findIndex(c => c.id === id);
  emit();
  return id;
}
export function moveStage(id, d) {
  const i = S.stages.findIndex(x => x.id === id), j = i + d;
  if (i < 0 || j < 0 || j >= S.stages.length) return;
  const s = S.stages[i];
  if (s.status !== 'wait' || S.stages[j].status !== 'wait') return; // 이미 진행된 단계는 그대로
  [S.stages[i], S.stages[j]] = [S.stages[j], S.stages[i]];
  S.macro = chainOf(S.stages.filter(x => x.on).map(x => x.id)); // 순서대로 다시 엮음
  rec({ pid: '_all', where: '단계 순서', kind: 'wire', q: s.t, a: d < 0 ? '앞으로' : '뒤로', tend: 'rewire' });
  S.focus = coverList(S).findIndex(c => c.id === id);
  emit();
}

/* ---------- 목적 카드 직접 고치기 ---------- */
export const qTitle = k => S.qt[k] ?? QX[k].t;
export function setQTitle(k, t) {
  const v = t.trim(); if (!v || v === qTitle(k)) return;
  S.qt[k] = v; rec({ pid: '_all', where: `목적 ${QX[k].n}`, kind: 'own', q: QX[k].t, a: `질문을 고침: ${v}`, tend: 'own-words' }); emit();
}
export function removeQ(k) { if (k === 'count') S.countOff = true; S.qOff = [...S.qOff, k]; rec({ pid: '_all', where: `목적 ${QX[k].n}`, kind: 'decide', q: qTitle(k), a: '뺌', tend: 'cut-step' }); emit(); }
// 다인이 적은 목적 질문에 맞춰 블립이 보기를 띄움 (규칙 기반 데모)
const Q_TPL = [
  { re: /언어|말투|어조|톤|문체|목소리/, o: ['내 평소 말투', '릴스 아담목소리에 맞는', '전문 블로거', '중앙일보 칼럼니스트'] },
  { re: /예산|돈|가격|비용/, o: ['상관없음', '가성비 위주', '한 번쯤은 비싼 곳도'] },
  { re: /언제|시간|계절|요일/, o: ['아침 위주', '주말', '계절 한정'] },
  { re: /길이|분량|얼마나/, o: ['짧게 한 장', '5장 내외', '길게 정리'] },
];
export const qOpts = t => Q_TPL.find(x => x.re.test(t || ''))?.o || [];
export function addQ() { const id = 'q' + Date.now(); S.extraQ = [...S.extraQ, { id, t: '', v: '' }]; S.newQ = id; emit(); return id; }
export function setExtra(id, f, t) {
  const q = S.extraQ.find(x => x.id === id), v = t.trim(); if (!q || q[f] === v) return;
  q[f] = v;
  if (f === 'v' && v) rec({ pid: '_all', where: '목적 · 직접 추가', kind: 'own', q: q.t || '내 목적', a: v, tend: 'own-words' });
  emit();
}
export function removeExtra(id) { S.extraQ = S.extraQ.filter(x => x.id !== id); emit(); }

/* ---------- 수집: 직접 디깅 (사진첩 · 저장 기록 · 웹) → 모은 것 ---------- */
export function setSrc(k) { S.src = k; emit(); }
export function gather(entry) {
  const id = 'g' + Date.now();
  S.collect = [...S.collect, { id, ...entry }]; // 세로판이라 새로 모은 것은 아래로
  (entry.places || []).forEach(pk => {
    const add = typeof pk === 'object' ? pk : null, pid = add ? add.id : pk, p = P(pid);
    if (p) p.pick = true; else if (add) addPlace('', add);
  });
  rec({ pid: '_all', where: `${{ photo: '재료 · 내 사진첩', saved: '재료 · 저장 기록', web: '재료 · 웹', clip: '재료 · 영상' }[entry.kind]}`, auto: entry.auto, kind: 'decide', q: '직접 골라 모음', a: entry.title, tend: entry.kind === 'photo' ? 'add-own' : null });
  emit();
}
export function uncollect(id) { S.collect = S.collect.filter(c => c.id !== id); emit(); }
export function toggleFilter(id) { const on = S.pf.on; S.pf.on = on.includes(id) ? on.filter(x => x !== id) : [...on, id]; emit(); }
const COUNTRIES = ['프랑스', '일본', '한국', '덴마크', '포르투갈', '오스트리아'];
export function addFilter(text) {
  const t = text.trim(); if (!t) return;
  const c = COUNTRIES.find(x => t.includes(x));
  const test = c ? p => p.country === c
    : /5점|만점|최고/.test(t) ? p => p.rating >= 5
    : /안\s*가|못\s*가|가\s*보고/.test(t) ? p => !p.visited
    : /인스타|저장/.test(t) ? p => p.saves > 0
    : /아침/.test(t) ? p => ['paris', 'cph', 'lisbon', 'vienna', 'kyoto', 'lyon', 'bordeaux'].includes(p.place)
    : p => (p.city + p.country).includes(t);
  const id = 'f' + Date.now();
  S.pf.custom = [...S.pf.custom, { id, t, test }]; S.pf.on = [...S.pf.on, id];
  rec({ pid: '_all', where: '재료 · 사진 필터', kind: 'own', q: '필터 추가', a: t, tend: 'own-words' });
  emit();
}
export function togglePhoto(id) { S.psel = S.psel.includes(id) ? S.psel.filter(x => x !== id) : [...S.psel, id]; emit(); }
export function clearPhotos() { S.psel = []; emit(); }

/* 왼쪽에서 끌어다 오른쪽 '모은 것'에 놓기 */
export const DRAG_T = 'application/x-mk-gather';
export function dropGather(raw) {
  let d = raw; if (typeof raw === 'string') { try { d = JSON.parse(raw); } catch { return; } }
  if (!d) return;
  if (d.kind === 'clip') {
    const all = [...(S.media?.video ? [{ id: 'upload', video: S.media.video, t: '내가 올린 영상' }] : []), ...CLIPS];
    const sel = all.filter(c => d.ids.includes(c.id)); if (!sel.length) return;
    gather({ kind: 'clip', title: sel.length === 1 ? sel[0].t : `블립 화면 ${sel.length}개`, imgs: sel.map(c => (c.video ? { video: c.video } : { img: c.img, bg: '#fff', cover: 1 })), clips: sel.map(c => c.id) });
    S.csel = []; emit(); return;
  }
  if (d.kind === 'photo') {
    const sel = PHOTOS.filter(p => d.ids.includes(p.id)); if (!sel.length) return;
    gather({ kind: 'photo', title: `내 사진 ${sel.length}장 · ${[...new Set(sel.map(p => p.city))].join(' · ')}`, imgs: sel.map(p => ({ img: p.img, bg: p.bg })),
      places: [...new Map(sel.map(p => [p.place, p.add || p.place])).values()] });
    S.psel = []; emit();
  } else if (d.kind === 'saved') {
    if (S.collect.some(c => c.key === d.key && c.kind === 'saved')) return;
    const v3 = d.key?.startsWith('v3-') && savedPosts().find(x => 'v3-' + x.id === d.key); // 블립 3에서 저장한 글
    gather(v3 ? { kind: 'saved', key: d.key, title: `${v3.title} · @${v3.by}`, quotes: v3.quotes, places: [] } : { kind: 'saved', key: d.key, title: d.title, places: DIGS.find(x => x.key === d.key)?.picks || [] });
  } else if (d.kind === 'ask') { // 추가정보 찾기에서 블립이 찾은 곳
    const sel = d.rows || []; if (!sel.length) return;
    gather({ kind: 'ask', title: sel.length === 1 ? `${sel[0].shop} · ${sel[0].at}` : `${sel[0].at} 빵집 ${sel.length}곳`,
      places: sel.map(r => ({ id: r.id, n: r.n, b: `${r.shop} ${r.b}`, lon: r.lon, lat: r.lat, want: 1, line: r.line, alts: [r.line, `${r.shop}의 ${r.b}.`, `${r.at}에서 ${r.b}.`] })) });
  } else if (d.kind === 'resv') { // 예약 · 방문 기록 (버전3 빵지도와 같은 곳들). 같은 도시면 있는 후보로, 없으면 새 곳으로
    const sel = d.rows || []; if (!sel.length) return;
    gather({ kind: 'resv', title: sel.length === 1 ? `${sel[0].shop} · ${sel[0].when}` : `예약 · 방문 ${sel.length}건 · ${[...new Set(sel.map(r => r.n))].slice(0, 3).join(' · ')}`,
      places: sel.map(r => S.places.find(p => p.n === r.n)?.id || { id: 'v3' + r.n + r.b, n: r.n, b: r.b, lon: r.lon, lat: r.lat, ate: r.done ? 1 : 0, want: r.done ? 0 : 1, line: r.line, alts: [r.line, `${r.n}의 ${r.b}.`, `${r.b} 한 입.`] }) });
  } else if (d.kind === 'web') {
    if (d.key && S.collect.some(c => c.key === d.key && c.kind === 'web')) return;
    gather({ kind: 'web', key: d.key, title: d.title, places: d.picks || [] });
  }
}

/* 복사 · 붙여넣기: 왼쪽에서 ⌘C → 오른쪽에서 ⌘V */
export function copyGather(d) { S.clip = d; emit(); }
export function pasteGather() { if (S.clip) { dropGather(S.clip); return true; } return false; }

/* 포인터로 끌어 놓기 (브라우저 기본 드래그는 다른 전역 드래그와 겹쳐 놓기가 거절됨) */
export function pointerDrag(getData, label) {
  return {
    onPointerDown: e => {
      if (e.button !== 0) return;
      e.stopPropagation(); // 화면 빈칸선언 · 텍스트 던지기로 번지지 않게
      const x0 = e.clientX, y0 = e.clientY;
      let g = null;
      const hit = ev => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.mk-cdig, .mk-gdrop');
      const mv = ev => {
        if (!g) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          g = document.createElement('div'); g.className = 'mk-dragghost'; g.textContent = label();
          document.body.appendChild(g); document.body.classList.add('mk-dragging');
          getSelection()?.removeAllRanges();
        }
        g.style.left = ev.clientX + 14 + 'px'; g.style.top = ev.clientY + 14 + 'px';
        const t = hit(ev);
        document.querySelectorAll('.mk-cdig, .mk-gdrop').forEach(el => el.classList.toggle('over', el === t));
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
        if (!g) return;
        g.remove(); document.body.classList.remove('mk-dragging');
        document.querySelectorAll('.mk-cdig.over, .mk-gdrop.over').forEach(el => el.classList.remove('over'));
        const eat = c => { c.stopPropagation(); c.preventDefault(); };
        addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 0);
        if (hit(ev)) dropGather(getData());
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    },
  };
}

/* ---------- 릴스: 사실 고르기 · 장면 길이 · 읽는 속도 · 클립 모으기 ---------- */
export function pickFact(id, v) {
  const f = S.facts.find(x => x.id === id); f.pick = f.pick === v ? null : v;
  rec({ pid: '_all', where: '리서치', kind: 'decide', q: f.t + (f.src ? '' : ' (출처 없음)'), a: v ? '쓰기' : '안 쓰기', tend: !f.src && v ? 'not-rec' : !f.src && !v ? 'src-cut' : null });
  emit();
}
export function addFact(t) { const v = t.trim(); if (!v) return; S.facts.push({ id: 'uf' + Date.now(), t: v, src: '다인이 직접 씀', pick: true, own: 1 }); rec({ pid: '_all', where: '리서치', kind: 'own', q: '사실 직접 추가', a: v, tend: 'own-words' }); emit(); }
export function setDur(id, d) { const p = P(id), v = Math.max(2, Math.min(8, d)); S.dur[id] = v; rec({ pid: id, where: `장면 ${p.n}`, kind: 'decide', q: '장면 길이', a: `${v}초` }); emit(); }
export function setSpeed(v) { S.speed = v; emit(); }
export function speedDone() { rec({ pid: '_all', where: '목소리', kind: 'decide', q: '읽는 속도', a: `${S.speed.toFixed(2)}배`, tend: S.speed < 1 ? 'len-3' : 'len-1' }); emit(); }
export function toggleClip(id) { S.csel = S.csel.includes(id) ? S.csel.filter(x => x !== id) : [...S.csel, id]; emit(); }

function whyReel(id) {
  const L = () => purText('len'), R = {
    research: ['② 이 릴스가 말할 사실을 블립 공식 소개에서 찾고, ⑤ 출처가 없는 건 표시해요.', '쓸 사실 고르기'],
    source: ['⑤ 실제 블립 화면이 먼저예요. 녹화 · 스크린샷 · 데모 클립에서 장면 후보를 모아요.', '쓸 장면 끌어다 모으기'],
    rscript: [`① ${purText('who')}에게 ③ ${L()} 안에 말할 대본을 써요. 첫 줄에 '블립'이 나와요.`, '줄마다 바로 고치기'],
    voice: [`④ ${purText('voice')}로 읽고, 단어마다 시작 시각을 잡아요. 자막 · 컷이 전부 여기에 맞춰져요.`, '목소리 · 읽는 속도'],
    music: ['① 보는 사람이 첫 몇 초를 넘기지 않게 음악을 깔아요.', '테이크 고르기 · 분위기 적기'],
    scenes: [`③ ${L()}를 단어 타이밍에 맞춰 장면으로 나누고, ⑤ 실제 화면을 확대해요.`, '장면 순서 · 길이'],
    rcheck: ['2초마다 프레임을 뽑아 펼쳐 보고 겹침 · 오타 · 빈 화면을 찾아요.', '고칠지 그대로 둘지'],
    render: ['60fps로 녹화하고 음량을 맞춘 뒤 썸네일과 제목 후보를 만들어요.', '제목 · 썸네일'],
  };
  if (R[id]) return R[id];
  const c = S.stages.find(x => x.id === id); return [c?.choose?.why || '다인이 직접 넣은 과정이에요.', c?.choose?.t || '결과 직접 적기'];
}

/* ---------- 왼쪽 설명을 고치면 오른쪽 노드가 따라 바뀜 ---------- */
// 노드마다 설명 속에서 그 노드를 가리키는 말. 지운 말의 노드는 빠지고, 새로 쓴 구절은 내 노드로 들어감
const NODE_KW = {
  official: ['공식', '소개', '문서'], link: ['링크', '출처'], rfile: ['리서치 파일', '파일'],
  record: ['녹화'], shots: ['스크린샷'], democlip: ['데모 클립', '데모'], cands: ['후보'],
  hook: ['첫 줄'], flow: ['기능'], short: ['짧', '한 줄'],
  send: ['대본'], tts: ['목소리', '읽고'], timing: ['타이밍', '시작 시각', '단어'],
  mood: ['분위기'], takes: ['테이크'], fade: ['깔'],
  cut: ['장면으로 나누', '나누', '컷'], zoom: ['확대', '실제 화면'], callout: ['가리키'],
  frames: ['프레임', '2초'], sheet: ['펼쳐', '시트'], issues: ['겹침', '오타', '빈 화면'],
  rec60: ['60fps', '녹화'], loud: ['음량'], thumbs: ['썸네일', '제목'],
  photos: ['사진첩'], saved: ['저장'], web: ['웹', '인터넷'], match: ['기준', '맞는지'], list: ['후보', '모으'],
  read: ['성격'], compare: ['비슷한'], propose: ['모양', '형태'],
  tone: ['말투', '말 걸듯'], write: ['한 줄', '곳마다'], draft: ['초안'],
  scan: ['장면'], rules: ['기준'],
};
const kwOf = n => NODE_KW[n.id] || n.t.split(/[\s·]+/).filter(x => x.length > 1);
export function editWhy(sid, text) {
  const v = text.trim(), old = why(sid)[0]; if (!v || v === old) return;
  S.whyOv = { ...(S.whyOv || {}), [sid]: v };
  const g = S.micro[sid];
  const gone = g ? g.nodes.filter(n => !n.own && kwOf(n).some(k => old.includes(k)) && !kwOf(n).some(k => v.includes(k))) : [];
  // 새로 쓴 말 = 원래 설명에 없던 단어들이 이어진 구절
  const oldW = new Set(old.split(/\s+/)), runs = []; let cur = [];
  v.split(/\s+/).forEach(wd => { if (oldW.has(wd)) { if (cur.length) runs.push(cur.join(' ')); cur = []; } else cur.push(wd); });
  if (cur.length) runs.push(cur.join(' '));
  const added = runs.map(r => r.replace(/[,.]$/, '')).filter(r => r.replace(/[^가-힣A-Za-z0-9]/g, '').length > 1 && !(g?.nodes || []).some(n => kwOf(n).some(k => r.includes(k))));
  rec({ pid: '_all', where: `${S.stages.find(x => x.id === sid)?.t} · 설명`, kind: 'edit', before: old, after: v, why: gone.length ? '너무 길어' : '내 말투 아냐', dir: gone.length ? '짧게' : '내 말투로', tend: gone.length ? 'cut-step' : 'own-words', guessed: true });
  gone.forEach(n => removeNode(sid, n.id));
  added.slice(0, 2).forEach(c => addNode(sid, c.length > 14 ? c.slice(0, 14) + '…' : c));
  emit();
  return { gone: gone.map(n => n.t), added };
}

/* ---------- 재료 · 추가정보 찾기: 왼쪽 블립(LLM)에게 묻고, 찾은 곳을 오른쪽 '모은 것'으로 ---------- */
export const askLog = () => (S.askLog ||= []);
export function askBlip(q) {
  const t = q.trim(); if (!t) return;
  const hit = ASK_HITS.find(h => h.re.test(t));
  askLog().push({ me: 1, t }, hit ? { me: 0, t: hit.say, rows: hit.rows } : { me: 0, t: `‘${t}’은 아직 데모에 없는 질문이에요. 예) 더현대 입점해있는 빵집 리스트` });
  if (S.phase === 'work') rec({ pid: '_all', where: '재료 · 추가정보 찾기', kind: 'own', q: '블립에게 물음', a: t, tend: 'add-step' });
  emit();
}

/* ---------- 재료 · 만들기 (12-07): 이미지 만들기 · 영상 제작 · 기능 제작 ---------- */
export const MAKE_MODES = [['img', '🎨', '이미지 만들기'], ['vid', '🎞️', '영상 제작'], ['fn', '⚙️', '기능 제작']];
export function setMake(m) { S.makeMode = m; S.src = 'make'; emit(); }
// 만든 것 → 모은 것 (kind: gen · vid · fn)
export function makeAsset({ mode, title, ...rest }) {
  const t = (title || '').trim(); if (!t) return false;
  const kind = { img: 'gen', vid: 'vid', fn: 'fn' }[mode];
  gather({ kind, title: t, from: '직접 만듦', ...rest });
  rec({ pid: '_all', where: '재료 · 만들기', kind: 'own', q: MAKE_MODES.find(x => x[0] === mode)?.[2], a: t, tend: 'add-own' });
  emit(); return true;
}

/* ---------- 목적 불릿 (12-11): 목적 줄 아래로 펼쳐지는 목록 — 더블클릭 고침 · ＋ 추가 · × 빼기 ----------
   처음 열 때 지금 의도 + 기준에서 씨앗을 만들고, 그 뒤로는 이 목록이 곧 목적 상세 (시연) */
export function purBullets() {
  if (!S) return [];
  if (!S.purList) {
    const items = [];
    if (S.brief?.di?.trim()) items.push(S.brief.di.trim());
    Object.keys(QX).filter(k => k !== 'who' && k !== 'why' && !S.qOff.includes(k)).forEach(k => {
      const t = purText(k); if (t) items.push(`${qTitle(k)} — ${t}`);
    });
    S.purList = items.map((t, i) => ({ id: 'pb' + i, t }));
  }
  return S.purList;
}
export function purSet(id, t) {
  const v = t.trim();
  if (!v) { purDel(id); return; }
  S.purList = S.purList.map(x => (x.id === id ? { ...x, t: v } : x));
  rec({ pid: '_all', where: '목적', kind: 'own', q: '목적 항목 고침', a: v, tend: 'own-words' });
  emit();
}
export function setPurList(lines) { if (!S) return; S.purList = lines.map((t, i) => ({ id: 'pb' + i, t })); emit(); }
export function purPush(t, by = 'own') {
  const v = (t || '').trim(); if (!S || !v) return;
  S.purList = [...purBullets(), { id: 'pb' + Date.now(), t: v, by }];
  rec({ pid: '_all', where: '목적', kind: by === 'dig' ? 'decide' : 'own', q: by === 'dig' ? '추가 디깅' : '의도 더함', a: v, tend: 'own-words' });
  emit();
}
export function purAdd() {
  const x = { id: 'pb' + Date.now(), t: '' };
  S.purList = [...purBullets(), x];
  emit(); return x.id;
}
export function purDel(id) {
  const x = S.purList?.find(i => i.id === id);
  S.purList = (S.purList || []).filter(i => i.id !== id);
  if (x?.t) rec({ pid: '_all', where: '목적', kind: 'decide', q: '목적 항목 뺌', a: x.t, tend: 'cut-step' });
  emit();
}
