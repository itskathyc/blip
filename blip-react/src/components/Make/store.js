// 만들기 흐름 상태 — App 밖에 두고 useMake()로 구독 (App.jsx는 시작·표시만)
import { useSyncExternalStore } from 'react';
import { Q, WHO, WHYT, SCOPET, CANDS, BG, STAGES, FORM, REASONS, TEND, SUB, SOURCE_OF, STAGE_TPL, STAGE_DEFAULT, PHOTOS, DIGS, isReel, Q_REEL, REEL_PLAN_LOGS, STAGES_REEL, SUB_REEL, FACTS, CLIPS, REEL_LINES } from './makeData';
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
    stages: ST.filter(s => !s.opt || s.id === (reel ? 'rtrans' : 'thumb')).map(s => ({ ...s, logs: s.logs || [], on: !s.opt, status: 'wait', shown: 0, skip: false, pick: null, own: '' })),
    places: reel ? REEL_LINES.map(l => ({ ...l, pick: true, line0: l.line, lineSt: null, stars: 0, memo: '', reel: 1 }))
      : CANDS.map((c, i) => ({ ...c, pick: null, line0: c.line, lineSt: null, stars: 0, memo: '', bg: BG[i % BG.length] })),
    facts: FACTS.map(f => ({ ...f, pick: null })), dur: {}, speed: 1,
    form: { type: null, stars: null, len: null, own: '' }, flags: [], titles: [], title: null,
    log: [], focus: 0, cell: null, alts: null, ask: null, dig: 'hist', webQ: '', web: [],
    micro: Object.fromEntries(ST.map(st => [st.id, { nodes: SB[st.id].nodes.map(([id, t]) => ({ id, t })), edges: SB[st.id].edges.map(e => e.slice()) }])),
    ownVals: {},
    qt: {}, qOff: [], extraQ: [],
    src: null, collect: [], pf: { on: [], custom: [] }, psel: [], csel: [],
  };
  S.macro = chainOf(S.stages.filter(x => x.on).map(x => x.id));
  emit();
  runT = setInterval(() => { S.pshown++; emit(); if (S.pshown >= S.planLogs.length) { clearInterval(runT); runT = null; setTimeout(() => {
    S.phase = 'plan';
    // 홈에서 영상을 넣고 왔으면: 바로 '수집'을 열고 그 영상을 왼쪽에 띄움
    if (S.media?.video) { const i = coverList(S).findIndex(c => c.id === 'source'); if (i >= 0) { S.focus = i; S.src = 'clips'; } }
    emit();
  }, 450); } }, 750);
}
export function closeMake() { clearInterval(runT); runT = null; S = null; emit(); }
export const PLAN_LOGS = ['다인의 지난 글 48편 읽는 중', '저장한 콘텐츠 32개의 패턴 보는 중', '목적을 짐작하는 중', '목적에 맞춰 작업 단계를 짰어요'];

/* ---------- 도우미 ---------- */
export const coverList = M => [{ id: 'purpose', t: '목적', ag: '블립', c: '#2b2a27', uses: '①–⑤' }, ...M.stages];
const chainOf = ids => ['purpose', ...ids, 'out'].slice(1).map((b, i, a) => [i ? a[i - 1] : 'purpose', b]);
// 실행 순서 = 큰 단계 연결을 따라감 (목적에서 이어지지 않은 단계는 건너뜀)
export const onStages = () => { const ids = S.stages.filter(s => s.on).map(s => s.id); return topo(['purpose', ...ids, 'out'], S.macro, 'purpose').filter(i => ids.includes(i)).map(i => S.stages.find(s => s.id === i)); };
export const linked = id => reach(S.macro, 'purpose').has(id);
export const microRun = id => { const g = S.micro[id]; return topo(['in', ...g.nodes.map(n => n.id), 'out'], g.edges, 'in').filter(i => i !== 'in' && i !== 'out'); };
export const microOn = (sid, nid) => !S.micro[sid] || reach(S.micro[sid].edges, 'in').has(nid);
// 수집에서 끊긴 출처의 후보는 보이지 않음
export const visible = p => p.own || !Object.entries(SOURCE_OF).some(([nid, f]) => f(p) && !microOn('gather', nid));
export const P = id => S.places.find(p => p.id === id);
export const kept = () => S.places.filter(p => p.pick === true && (!S.micro || visible(p)));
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
const count = () => (S.qOff?.includes('count') ? 99 : parseInt(S.own.count, 10) || +S.pur.count);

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
    check: [`④ ${count()}곳, ⑤ ${purText('care')} 기준에 어긋나는 걸 찾아요.`, '고칠지 · 그대로 둘지 · 직접 고치기'],
    music: ['① 보는 사람이 머무는 시간을 늘리려고 짧은 음악을 깔아요.', '곡 고르기 · 원하는 분위기 적기'],
    thumb: ['① 피드에서 처음 눈에 띄는 한 장을 정해요.', '표지 고르기 · 직접 구성 적기'],
    trans: ['① 다른 나라 독자도 읽게 옮겨요.', '언어 고르기 · 직접 적기'],
    publish: [`① ${purText('who')}이(가) 처음 볼 제목을 정해요.`, '제목 직접 쓰기 · 후보 고르기'],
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
export function setFocus(i) { S.focus = i; S.src = null; emit(); } // 단계를 고르면 왼쪽은 늘 절차 슬라이더부터
export function openCell(id) { S.cell = S.cell === id ? null : id; emit(); }
export function setPur(k, v) {
  if (QX[k].multi) S.pur.care = S.pur.care.includes(v) ? S.pur.care.filter(x => x !== v) : [...S.pur.care, v];
  else S.pur[k] = v;
  S.own[k] = '';
  if (S.phase === 'work') rec({ pid: '_all', where: `기준 ${QX[k].n}`, kind: 'decide', q: QX[k].t, a: label(k, v), tend: QX[k].multi ? (S.pur.care.includes(v) ? `care:${v}` : null) : `${k}:${v}` });
  emit();
}
export function setOwnPur(k, t) {
  S.own[k] = t.trim();
  if (S.phase === 'work' && S.own[k]) rec({ pid: '_all', where: `기준 ${QX[k].n}`, kind: 'own', q: QX[k].t, a: `직접: ${S.own[k]}`, tend: 'own-words' });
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
  } else { // 넣을 때: 마무리(또는 완성본) 바로 앞에 끼움
    const tgt = S.stages.find(x => x.id === 'publish' && x.on && x.id !== id) ? 'publish' : 'out';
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
  if (s.id === 'publish') {
    const n = kept().length;
    S.titles = S.pur.why === 'travel' ? [`빵 때문에 떠날 ${n}개의 아침`, '다음 비행기는 빵이 정해요', `${S.topic} · ${n}곳`] : S.pur.why === 'archive' ? ['내가 먹은 세계의 빵', `빵 일기 · ${n}개 도시`, '여권보다 빵 사진이 많아요'] : ['나라별 빵 교과서', `빵으로 보는 ${n}개 나라`, `${S.topic} · 공부 노트`];
    if (!S.title) S.title = S.titles[0];
    S.titleDraft = S.title;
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
  if (s.choose) return { ok: !!s.pick, need: s.pick ? `${s.choose.t}: ${s.pick}` : `${s.choose.t}을(를) 골라 주세요` };
  if (id === 'publish') return { ok: !!(S.title || '').trim(), need: '제목이 정해지면 완성이에요' };
}
export function see(id) { S.stages.find(s => s.id === id).status = 'open'; S.cell = id; emit(); }
export function approve(id) {
  const s = S.stages.find(x => x.id === id); if (!ready(s).ok) return;
  if (id === 'script' && kept().some(p => !p.lineSt)) { kept().forEach(p => { if (!p.lineSt) p.lineSt = 'auto'; }); rec({ where: s.t, kind: 'skip', q: '안 본 줄', a: '블립 초안 그대로', auto: true }); }
  if (id === 'gather') S.places.forEach(p => { if (p.pick === null) p.pick = false; });
  if ((id === 'publish' || id === 'render') && S.titleDraft && S.titleDraft !== S.title) pickTitle(S.titleDraft, true);
  s.status = 'done'; S.alts = null; S.ask = null;
  dispatchEvent(new CustomEvent('blip:act', { detail: { label: `${s.t} · 승인`, kind: 'make', ctx: 'work' } }));
  next();
}
export function reopen(id) { const s = S.stages.find(x => x.id === id); s.status = 'open'; S.cell = id; emit(); }

/* ---------- 단계 안의 결정 (직접 조작이 기본) ---------- */
export function keep(pid, v) {
  const p = P(pid); if (p.pick === v) { p.pick = null; emit(); return; }
  p.pick = v; const isRec = recs().rec.includes(pid);
  rec({ pid, where: `${p.n} · 수집`, kind: 'decide', q: `${p.n} · ${p.b}${isRec ? ' (기준에 맞아 추천)' : ' (기준 밖)'}`, a: v ? '넣기' : '안 넣기', tend: v && !isRec && !p.own ? 'not-rec' : !v && isRec ? 'cut-rec' : null });
  emit();
}
export function addPlace(text, from) {
  const t = (text || '').trim(); if (!t && !from) return;
  const [n, b = '대표 빵'] = t.split(/\s*[·,/]\s*/);
  const id = 'own' + Date.now();
  const base = from || { n, b, lon: 0, lat: 0, line: `${n} ${b}.`, alts: [`${n}의 ${b}.`, `${b} 한 입, ${n}.`, `${n}에선 ${b}.`] };
  S.places.unshift({ srcN: 2, ...base, id: from?.id || id, own: !from, pick: true, line0: base.line, lineSt: null, stars: 0, memo: '', bg: BG[S.places.length % BG.length], nomap: !from && !base.lon });
  rec({ pid: from?.id || id, where: `${base.n} · 수집`, kind: 'decide', q: from ? '히스토리에서 꺼냄' : '직접 추가', a: `${base.n} · ${base.b} 넣기`, tend: 'add-own' });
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
  if (a.pid) { const p = P(a.pid); if (p) { p.pick = true; rec({ pid: p.id, where: `${p.n} · 수집`, kind: 'decide', q: '검색해서 찾음', a: '넣기', tend: 'not-rec' }); emit(); } return; }
  if (a.k === 'memo' && a.to) { setMemo(a.to, a.t.replace(/[“”]/g, '')); return; }
  if (a.set) { setForm('type', a.set); return; }
  if (a.k === 'phrase' && s.id === 'script') {
    const p = (S.alts && P(S.alts)) || kept().find(x => x.lineSt !== 'mine') || kept()[0];
    if (p) editLine(p.id, p.line.replace(/\.$/, '') + ', ' + a.t + '.', '밋밋해', { kind: 'ask', req: `히스토리에서 “${a.t}” 넣기` });
    return;
  }
  if (a.k === 'phrase' && s.id === 'publish') { setTitleDraft(a.t); return; }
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
export function addStage(name) {
  const t = name.trim(); if (!t) return;
  const T = STAGE_TPL.find(x => x.re.test(t)) || STAGE_DEFAULT;
  const id = 'c' + Date.now();
  const st = { id, t, ag: T.ag === '다인' ? '다인' : T.ag, c: T.c, uses: T.first ? '①' : '', custom: true, on: true, status: 'wait', shown: 0, skip: false, pick: null, own: '',
    logs: [], choose: { ...T.choose, t: T.choose.t || t } };
  const nodes = T.nodes.map((nt, i) => ({ id: id + 'n' + i, t: nt }));
  S.micro[id] = { nodes, edges: [['in', nodes[0].id], ...nodes.slice(1).map((n, i) => [nodes[i].id, n.id]), [nodes[nodes.length - 1].id, 'out']] };
  if (T.first) { // 목적 바로 다음 (다른 단계보다 먼저)
    S.stages.unshift(st);
    const post = S.macro.filter(e => e[0] === 'purpose').map(e => e[1]);
    S.macro = S.macro.filter(e => e[0] !== 'purpose'); S.macro.push(['purpose', id]); post.forEach(b => S.macro.push([id, b]));
  } else {
    const at = S.stages.findIndex(x => x.id === 'publish');
    S.stages.splice(at < 0 ? S.stages.length : at, 0, st);
    const tgt = S.stages.find(x => x.id === 'publish' && x.on) ? 'publish' : 'out';
    const pre = S.macro.filter(e => e[1] === tgt).map(e => e[0]);
    S.macro = S.macro.filter(e => e[1] !== tgt); pre.forEach(a => S.macro.push([a, id])); S.macro.push([id, tgt]);
  }
  rec({ pid: '_all', where: '단계', kind: 'wire', q: '다인이 넣은 과정', a: t, tend: 'add-step' });
  S.focus = coverList(S).findIndex(c => c.id === id);
  emit();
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
export function removeQ(k) { S.qOff = [...S.qOff, k]; rec({ pid: '_all', where: `목적 ${QX[k].n}`, kind: 'decide', q: qTitle(k), a: '뺌', tend: 'cut-step' }); emit(); }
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
  rec({ pid: '_all', where: `${{ photo: '수집 · 내 사진첩', saved: '수집 · 저장 기록', web: '수집 · 웹', clip: '수집 · 영상' }[entry.kind]}`, auto: entry.auto, kind: 'decide', q: '직접 골라 모음', a: entry.title, tend: entry.kind === 'photo' ? 'add-own' : null });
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
  rec({ pid: '_all', where: '수집 · 사진 필터', kind: 'own', q: '필터 추가', a: t, tend: 'own-words' });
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
    gather({ kind: 'saved', key: d.key, title: d.title, places: DIGS.find(x => x.key === d.key)?.picks || [] });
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
      const hit = ev => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.mk-cdig');
      const mv = ev => {
        if (!g) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          g = document.createElement('div'); g.className = 'mk-ghost'; g.textContent = label();
          document.body.appendChild(g); document.body.classList.add('mk-dragging');
          getSelection()?.removeAllRanges();
        }
        g.style.left = ev.clientX + 14 + 'px'; g.style.top = ev.clientY + 14 + 'px';
        const t = hit(ev);
        document.querySelectorAll('.mk-cdig').forEach(el => el.classList.toggle('over', el === t));
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
        if (!g) return;
        g.remove(); document.body.classList.remove('mk-dragging');
        document.querySelectorAll('.mk-cdig.over').forEach(el => el.classList.remove('over'));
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
  titles: ['제목'], cover: ['표지'], ready: ['발행'],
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
