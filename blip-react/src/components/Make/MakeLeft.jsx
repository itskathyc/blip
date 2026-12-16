// 왼쪽: 계획 중엔 '앨범 커버처럼 넘어가는 단계 슬라이더', 작업 중엔 '작업에 필요한 것 같이 찾기'(히스토리 · 인터넷)
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMake, savedV3, makeAsset, setMake, MAKE_MODES, ackReflow, briefLine, coverList, setFocus, toggleStage, setSkip, setDig, webSearch, takeAsset, curStage, addStage, moveStage, setSrc, toggleFilter, addFilter, togglePhoto, P, pointerDrag, copyGather, toggleClip, dropStage, closeTarget, setTgtText, setTgtCond, toggleFind, makeTarget, ackFresh, setMapApp, askLog, askBlip, setBriefDraft, runBrief, purBullets, purSet, purAdd, purDel } from './store';
import { MAP_APPS, DOTS, MW, MH, px, py, HIST, PHOTO_FILTERS, PHOTOS, DIGS, ENG_SAVED, WEB_HITS, CLIPS, TGT_KEYS, TGT_EXAMPLE, TGT_FINDS } from './makeData';
import Slide from '../Slide/Slide';
import { DAIN } from '../Wow/breadData';
import './Make.css';


function Mini({ id }) {
  // 커버 안 회색 미리보기: 이 단계가 무엇을 만들어 낼지
  const g = 'rgba(255,255,255,.55)';
  const m = {
    purpose: <g fill={g}><rect x="14" y="20" width="72" height="6" rx="3" /><rect x="14" y="32" width="56" height="6" rx="3" /><rect x="14" y="44" width="64" height="6" rx="3" /></g>,
    gather: <g fill={g}>{[[20, 22], [40, 34], [62, 20], [78, 40], [30, 48], [54, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" />)}</g>,
    form: <g fill="none" stroke={g} strokeWidth="3"><rect x="14" y="14" width="30" height="40" rx="4" /><rect x="52" y="14" width="34" height="18" rx="4" /><rect x="52" y="36" width="34" height="18" rx="4" /></g>,
    script: <g fill={g}><rect x="14" y="16" width="70" height="5" rx="2.5" /><rect x="14" y="28" width="52" height="5" rx="2.5" /><rect x="14" y="40" width="64" height="5" rx="2.5" /><rect x="14" y="52" width="40" height="5" rx="2.5" /></g>,
    check: <g fill="none" stroke={g} strokeWidth="3" strokeLinecap="round"><path d="M16 22l5 5 9-10M16 44l5 5 9-10" /><path d="M40 22h44M40 44h34" /></g>,
    music: <g fill={g}>{[10, 22, 16, 30, 12, 26, 18, 8, 24].map((h, i) => <rect key={i} x={14 + i * 8} y={38 - h / 2} width="4" height={h} rx="2" />)}</g>,
    trans: <text x="50" y="44" textAnchor="middle" fontSize="26" fontWeight="800" fill={g}>Aa あ</text>,
    __add: <g fill="none" stroke="#bdbab1" strokeWidth="4" strokeLinecap="round"><path d="M50 18v32M34 34h32" /></g>,
  };
  if (!m[id]) return <svg viewBox="0 0 100 68" className="mk-mini" aria-hidden="true"><g fill={g}><circle cx="50" cy="34" r="14" /></g></svg>;
  return <svg viewBox="0 0 100 68" className="mk-mini" aria-hidden="true">{m[id]}</svg>;
}

// 커버 상태 아이콘 — 블립 제안 / 직접 / 맡김 / 내 과정
// 모든 단계는 다인이 직접 함. 커버에 붙는 표시는 둘뿐: 블립이 제안만 한 단계(아직 빠짐) · 다인이 넣은 단계
const MODE = {
  sug: { i: '✦', t: '블립 제안', d: '블립이 더하면 좋겠다고 고른 단계예요. ＋ 넣기를 누르면 들어가요' },
  own: { i: '✎', t: '내 과정', d: '다인이 직접 넣은 단계' },
};
const modeOf = s => (!s.on ? 'sug' : s.custom ? 'own' : null);
const EXAMPLES = ['친구들 페르소나로 앱 시뮬레이션', '타겟 오디언스 설정', '빵집에 전화해서 확인', '사진 촬영'];

/* 누구를 위해가 확정돼서 바뀐 단계: 처음 한 번은 커버가 붉게 바뀌며 무엇이 바뀌었는지 말하고, 그 뒤엔 모서리에 작은 표시만 남음 */
function Cause({ M, s }) {
  const cs = M.changes.filter(x => x.sid === s.id);
  if (!cs.length) return null;
  const p = M.people.find(x => x.id === cs[0].by);
  return <span className="mk-cv-by" title={cs.map(c => c.did).join('\n')}><i>{p?.e.join('')}</i>{cs[0].kind === 'add' ? '새로' : '바뀜'}</span>;
}
const toLabel = to => (to.kind === 'node' ? `재료 방식에 ‘${to.node}’ 추가` : to.kind === 'trans' ? '번역 단계가 생겨요' : `‘${to.after}’로 바뀜`);

/* 왼쪽 · 조건에 맞는 타겟 디깅: 말로 적으면 칸으로 나뉘고, 블립이 찾은 것마다 흐름에서 무엇이 바뀌는지 미리 보여줌 */
function TargetDig({ M }) {
  const t = M.tgt, ks = Object.keys(t.conds), finds = ks.length ? TGT_FINDS : [];
  const chg = finds.filter(x => x.to && t.finds.includes(x.id));
  return (
    <div className="mk-left src mk-tg">
      <div className="mk-src-h"><b>🎯 조건에 맞는 타겟</b><button className="mk-src-x" onClick={closeTarget} aria-label="닫기">×</button></div>
      <div className="mk-tg-in">
        <textarea value={t.text} onChange={e => setTgtText(e.target.value)} placeholder="어떤 사람들인지 말로 적어 주세요" spellCheck="false" rows={2} aria-label="타겟 조건" autoFocus />
        {!t.text && <button className="ex" onClick={() => setTgtText(TGT_EXAMPLE)}>예: {TGT_EXAMPLE}</button>}
      </div>
      <div className="mk-tg-slots">
        {TGT_KEYS.map(k => (
          <label key={k} className={t.conds[k] ? 'on' : ''}>
            <span className="k">{k}</span>
            <span className="v"><i>{t.conds[k]?.e || ''}</i><input value={t.conds[k]?.v || ''} placeholder="____" onChange={e => setTgtCond(k, e.target.value)} spellCheck="false" aria-label={k} /></span>
          </label>
        ))}
      </div>
      {finds.length > 0 && <div className="mk-tg-finds">
        <span className="mk-k">블립이 찾은 것 · 남길 것만 체크</span>
        {finds.map(x => { const on = t.finds.includes(x.id); return (
          <button key={x.id} className={'mk-tg-f' + (on ? ' on' : '')} onClick={() => toggleFind(x.id)} aria-pressed={on}>
            <span className="ck" />
            <span className="b"><b>{x.t}</b><em>{x.s}</em>{x.to && <span className="to">→ {toLabel(x.to)}</span>}</span>
            <span className="src">{x.src}</span>
          </button>); })}
      </div>}
      <div className="mk-src-bar on">
        <span>{ks.length ? `확정하면 흐름에서 ${chg.length}가지가 바뀌어요` : '조건을 적으면 블립이 같이 찾아요'}</span>
        <button className="mk-btn" disabled={!ks.length} onClick={makeTarget}>이 타겟 만들기</button>
      </div>
    </div>
  );
}

/* 목적 상세 = 불릿 목록 (12-11): 더블클릭하면 그 자리에서 다시 타이핑 · 오른쪽 ×로 빼기 · 아래 ＋로 추가 */
export function PurBullets() {
  const [edit, setEdit] = useState(null); // 편집 중 불릿 id
  const items = purBullets();
  const save = (id, v) => { purSet(id, v); setEdit(null); };
  return (
    <div className="mk-purlist">
      {items.map(x => (
        <div key={x.id} className="mk-purli">
          <i>•</i>
          {edit === x.id
            ? <input autoFocus defaultValue={x.t} spellCheck="false" aria-label="목적 항목"
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) save(x.id, e.currentTarget.value);
                  if (e.key === 'Escape') { if (!x.t) purDel(x.id); setEdit(null); }
                }}
                onBlur={e => save(x.id, e.currentTarget.value)} />
            : <span onDoubleClick={() => setEdit(x.id)} title="더블클릭하면 고칠 수 있어요">{x.t}</span>}
          <button className="x" onClick={() => purDel(x.id)} aria-label="이 항목 빼기" title="빼기">×</button>
        </div>
      ))}
      {!items.length && <small className="mk-purempty">아직 목적 항목이 없어요 — ＋로 적어요</small>}
      <button className="mk-puradd" onClick={() => setEdit(purAdd())} title="항목 추가">＋</button>
    </div>
  );
}

function Covers({ M }) {
  const list = coverList(M);
  const f = Math.min(M.focus, list.length - 1), cur = list[f];
  const wheelT = useRef(0);
  const [adding, setAdding] = useState(false);
  const dragX = useRef(null);
  useEffect(() => {
    const key = e => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight') setFocus(Math.min(list.length - 1, f + 1));
      if (e.key === 'ArrowLeft') setFocus(Math.max(0, f - 1));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [f, list.length]);
  const onWheel = e => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 8 || Date.now() - wheelT.current < 220) return;
    wheelT.current = Date.now();
    setFocus(Math.max(0, Math.min(list.length - 1, f + (d > 0 ? 1 : -1))));
  };
  // 가운데 커버를 좌우로 끌면 순서가 바뀜
  const grab = e => {
    if (cur.id === 'ctx' || e.button !== 0) return;
    dragX.current = e.clientX;
    const mv = ev => { const dx = ev.clientX - dragX.current; if (Math.abs(dx) > 110) { moveStage(cur.id, dx > 0 ? 1 : -1); dragX.current = ev.clientX; } };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); dragX.current = null; };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  const planning = M.phase === 'planrun';
  const rf = id => (M.reflow?.fresh && M.reflow.notes[id]) || null; // '반영' 뒤 바뀐 점
  const fresh = id => M.changes.some(c => c.sid === id && c.fresh) || !!rf(id);
  const anyFresh = M.changes.some(c => c.fresh);
  useEffect(() => { if (anyFresh) { const t = setTimeout(ackFresh, 4200); return () => clearTimeout(t); } }, [anyFresh]);
  useEffect(() => { if (M.reflow?.fresh) { const t = setTimeout(ackReflow, 6000); return () => clearTimeout(t); } }, [M.reflow?.fresh, M.reflow?.at]);
  const on = list.filter(s => s.on);
  const add = v => { if (v.trim()) { addStage(v); setAdding(false); } };
  const [cm, setCm] = useState(null); // 커버 우클릭 메뉴
  const [drop, setDrop] = useState(null); // 단계 빼기 전에 묻기
  const [purOpen, setPurOpen] = useState(false); // 목적 줄 아래 불릿 목록
  useEffect(() => { const c = () => setCm(null); addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, []);
  return (
    <div className="mk-left">
      <div className="mk-left-h">
        {/* '이렇게 진행해도 될까요?' 문구는 뺌 (12-14 사용자 요청) */}
        {planning && <b>시작하기 전에 계획부터 세울게요</b>}
        {planning && <span className="mk-sub mk-mono">{M.planLogs[Math.min(M.pshown, M.planLogs.length - 1)]}…</span>}
      {!planning && (
        <div className="mk-addwrap">
          <button className={'mk-addbtn' + (adding ? ' on' : '')} onClick={() => setAdding(a => !a)}>＋ 추가할 단계</button>
          {adding && (
            <div className="mk-addpop">
              <button className="mk-addpop-x" onClick={() => setAdding(false)} aria-label="닫기" title="닫기">×</button>
              <input autoFocus placeholder="과정 이름 · Enter" spellCheck="false" aria-label="추가할 단계"
                onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) add(e.currentTarget.value); if (e.key === 'Escape') setAdding(false); }} />
              <div className="mk-addex">{EXAMPLES.map(x => <button key={x} onClick={() => add(x)}>{x}</button>)}</div>
              <span className="mk-sub">이름에 맞춰 블립이 그 단계 안의 작은 일까지 짜 줘요</span>
            </div>
          )}
        </div>
      )}
      </div>
      <div className="mk-flow" onWheel={onWheel}>
        {list.map((s, i) => {
          const d = i - f, ad = Math.abs(d);
          const dealt = !planning || i - (M.ctx ? 1 : 0) <= M.pshown * 2;
          const md = modeOf(s), b = MODE[md];
          const lock = s.id !== 'ctx' && !M.brief?.done; // 목적(하단 줄)에서 실행하기 전엔 회색으로 잠김
          const style = {
            transform: `translateX(${d === 0 ? 0 : Math.sign(d) * (110 + (ad - 1) * 50)}px) translateZ(${d === 0 ? 0 : -150}px) rotateY(${d === 0 ? 0 : -Math.sign(d) * 52}deg)`,
            zIndex: 50 - ad, opacity: dealt ? (ad > 4 ? 0 : 1) : 0,
          };
          if (s.id === 'ctx') return (
            /* [00 맥락] — 맥락 확인에서 넘어온 카드. 확인한 뒤에도 맨 앞에 늘 남음 */
            <button key="ctx" className={'mk-cover ctxcard' + (d === 0 ? ' center' : '')} style={{ ...style, '--c': s.c }}
              onClick={() => (d === 0 ? null : setFocus(i))} aria-label="맥락 카드" aria-current={d === 0}>
              <span className="mk-cv-n">00</span>
              <span className="mk-cv-t">맥락</span>
              <span className="mk-cv-bars"><i /><i /><i /></span>
              <span className="mk-cv-a">{M.ctx.steps.length ? `${M.ctx.steps.length}걸음 · 히스토리` : '아직 빈 맥락'}</span>
            </button>
          );
          return (
            <button key={s.id} className={'mk-cover' + (fresh(s.id) ? ' fresh' : '') + (d === 0 ? ' center' : '') + (md === 'sug' ? ' off' : '') + (s.custom ? ' own' : '') + (lock ? ' lock' : '') + (lock && M.brief?.busy ? ' busy' : '') + (M.brief?.done ? ' lit' : '')} style={{ ...style, '--c': s.c }}
              onClick={() => (d === 0 ? null : setFocus(i))} onPointerDown={d === 0 && !lock ? grab : undefined}
              title={lock ? '아래 목적 줄에서 의도를 적고 실행해 주세요' : undefined} onContextMenu={e => { if (!s.on) return; e.preventDefault(); setCm({ id: s.id, x: e.clientX, y: e.clientY }); }} aria-label={`${s.t} 단계${b ? " · " + b.t : ""}`} aria-current={d === 0}>
              <span className="mk-cv-n">{s.on ? String(on.findIndex(x => x.id === s.id) + (M.ctx ? 1 : 0)).padStart(2, '0') : '—'}</span>
              <span className="mk-cv-t">{s.t}</span>
              <Mini id={s.id} />
              {fresh(s.id) ? <span className="mk-cv-msg">{[...M.changes.filter(c => c.sid === s.id && c.fresh).map(c => c.did), rf(s.id)].filter(Boolean).join(' · ')}</span>
                : <span className="mk-cv-a">{s.was && <s>{s.was}</s>}{briefLine(M, s) && <em className="mk-cv-d">{briefLine(M, s)}</em>}{s.ag}</span>}
              {s.by && <Cause M={M} s={s} />}
              {b && <span className={'mk-cv-b ' + md} title={b.d}>{b.i} {b.t}</span>}
              {s.skip && s.on && <span className="mk-cv-b auto" title="우클릭으로 바꿀 수 있어요">블립에게 맡김</span>}
            </button>
          );
        })}
        {/* 가운데 카드 위: 빼기 · 넣기 (아래 설명 칸 대신) */}
        {!planning && cur.id !== 'ctx' && M.brief?.done && (
          <div className="mk-cv-acts" onPointerDown={e => e.stopPropagation()}>
            {cur.on
              ? <button className="mk-ch no" disabled={cur.status !== 'wait'} onClick={() => setDrop(cur)} title={cur.status === 'wait' ? '이 단계 빼기' : '이미 시작한 단계는 뺄 수 없어요'}>− 빼기</button>
              : <><button className="mk-ch on" onClick={() => toggleStage(cur.id)}>＋ 넣기</button>
                  <button className="mk-ch no" onClick={() => setDrop(cur)} title="이 제안 빼기">− 빼기</button></>}
          </div>
        )}
      </div>
      {cm && (() => { const st = M.stages.find(x => x.id === cm.id); return (
        <div className="mk-ctx fixed" style={{ left: cm.x, top: cm.y }} onPointerDown={e => e.stopPropagation()}>
          <button onClick={() => { setSkip(st.id, !st.skip); setCm(null); }}>{st.skip ? '맡김 취소 · 직접 하기' : '블립에게 실행 맡기기'}<small>{st.t}</small></button>
        </div>); })()}
      {drop && createPortal(
        <div className="mk-modal-bg" onPointerDown={e => { if (e.target === e.currentTarget) setDrop(null); }} onKeyDown={e => { if (e.key === 'Escape') setDrop(null); }}>
          <div className="mk-modal" role="alertdialog" aria-modal="true" aria-labelledby="mk-drop-t">
            <b id="mk-drop-t">‘{drop.t}’ 단계를 뺄까요?</b>
            <p>슬라이더와 작업 흐름에서 빠져요. 필요하면 ‘＋ 추가할 단계’로 다시 넣을 수 있어요.</p>
            <div className="bt"><button autoFocus onClick={() => setDrop(null)}>취소</button><button className="danger" onClick={() => { dropStage(drop.id); setDrop(null); }}>빼기</button></div>
          </div>
        </div>, document.body)}
      {/* 목적은 카드가 아니라 슬라이더 하단 (12-11): 지금 목적 한 줄 + 고치는 프롬프트 창.
          목적 줄을 누르면 보드가 아니라 바로 아래로 불릿 목록이 펼쳐짐 — 더블클릭 고침 · ＋ 추가 · × 빼기 */}
      {!planning && (
        <div className="mk-fixbar">
          <button className="mk-fix-cur" onClick={() => setPurOpen(o => !o)} title="누르면 아래로 목적 상세가 펼쳐져요" aria-expanded={purOpen}>
            <span className="k">목적</span><b>{M.brief?.dt || M.brief?.title || M.topic || '아직 없음'}</b>
            {M.brief?.busy === 'run' && <em>설계 중…</em>}
            <i className="chev">{purOpen ? '▴' : '▾'}</i>
          </button>
          {purOpen && <PurBullets />}
          <input placeholder="목적 고치기 — 새로 적고 Enter" spellCheck="false" aria-label="목적 고치기"
            onKeyDown={e => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              const t = e.currentTarget.value.trim(); if (!t) return;
              setBriefDraft('dt', t);
              runBrief(t, (M.brief?.di || '').trim() || t); // 의도가 아직 없으면 선언 문장이 곧 의도
              e.currentTarget.value = '';
            }} />
        </div>
      )}
      {!planning && (
        <div className="mk-legend"><em>커버를 좌우로 끌면 순서가 바뀌어요</em></div>
      )}
    </div>
  );
}

function Dig({ M, onSearch }) {
  const s = curStage();
  const hist = (s && !M.study && HIST[s.id]) || []; // 영어 공부 주제면 빵 히스토리는 안 꺼냄
  return (
    <div className="mk-dig">
      <div className="mk-dig-h">
        <b>{s ? `‘${s.t}’에 필요한 것 같이 찾기` : '작업이 끝났어요'}</b>
        <span className="mk-seg sm" role="tablist">
          <button className={M.dig === 'hist' ? 'on' : ''} onClick={() => setDig('hist')}>내 히스토리</button>
          <button className={M.dig === 'web' ? 'on' : ''} onClick={() => setDig('web')}>인터넷</button>
        </span>
      </div>
      {M.dig === 'hist'
        ? (hist.length
          ? <div className="mk-assets">{hist.map((a, i) => (
              <button key={i} className="mk-asset" onClick={() => takeAsset(a)} title="지금 단계에 넣기">
                <span className="t">{a.t}</span><span className="s">{a.s}</span><span className="go">＋ 넣기</span>
              </button>))}</div>
          : <span className="mk-sub">이 단계에서 꺼낼 히스토리가 없어요.</span>)
        : (
          <div className="mk-web">
            <input placeholder="예: 포르투 빵 · 베트남 아침" defaultValue={M.webQ} spellCheck="false" aria-label="인터넷 검색"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { webSearch(e.currentTarget.value); onSearch?.(e.currentTarget.value); } }} />
            <div className="mk-assets">{M.web.map((a, i) => (
              <button key={i} className="mk-asset" onClick={() => takeAsset(a)}><span className="t">{a.t}</span><span className="s">{a.s}</span><span className="go">＋ 넣기</span></button>))}</div>
            {M.webQ && <span className="mk-sub">아래 디깅 화면에도 ‘{M.webQ}’ 결과를 띄웠어요.</span>}
          </div>
        )}
    </div>
  );
}

/* ---------- 수집 · 직접 디깅: 왼쪽 가운데가 소스 화면으로 바뀌고, 단계 슬라이더는 위로 ---------- */
const SRC_T = { photos: '내 사진첩', saved: '저장 기록', resv: '예약 · 방문 기록', web: '웹 서핑', ask: '블립에게 묻기', make: '만들기', maps: '지도 서비스' };
const SRC_REEL = { clips: '영상 · 블립 화면' };
const LABEL = d => (d.kind === 'ask' ? (d.rows.length === 1 ? d.rows[0].shop : `빵집 ${d.rows.length}곳`) : d.kind === 'resv' ? `예약 · 방문 ${d.rows.length}건` : d.kind === 'photo' ? `사진 ${d.ids.length}장` : d.kind === 'clip' ? `블립 화면 ${d.ids.length}개` : d.title);
const drag = data => pointerDrag(() => data, () => LABEL(data));
// ⌘C: 지금 고른 것을 복사 → 오른쪽 '모은 것'에서 ⌘V
function useCopy(get) {
  useEffect(() => {
    const k = e => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'c' || e.target.closest?.('input, textarea')) return;
      const d = get(); if (!d) return;
      e.preventDefault(); copyGather(d);
      dispatchEvent(new CustomEvent('blip:toast', { detail: { text: `${LABEL(d)} 복사 · 오른쪽 ‘모은 것’에서 ⌘V` } }));
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });
}
const stars = n => (n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '');

function Photos({ M }) {
  const [adding, setAdding] = useState(false);
  const filters = [...PHOTO_FILTERS, ...M.pf.custom];
  const on = filters.filter(f => M.pf.on.includes(f.id));
  let list = PHOTOS.filter(p => on.every(f => !f.test || f.test(p)));
  if (on.some(f => f.sort)) list = list.slice().sort(on.find(f => f.sort).sort);
  const groupF = on.find(f => f.group);
  const groups = groupF ? [...new Set(list.map(groupF.group))].map(g => [g, list.filter(p => groupF.group(p) === g)]) : [[null, list]];
  const sel = PHOTOS.filter(p => M.psel.includes(p.id));
  useCopy(() => (M.psel.length ? { kind: 'photo', ids: M.psel } : null));
  return (
    <div className="mk-src-body">
      <div className="mk-filters">
        {filters.map(f => <button key={f.id} className={'mk-ch' + (M.pf.on.includes(f.id) ? ' on' : '')} onClick={() => toggleFilter(f.id)}>{f.t}</button>)}
        {adding
          ? <input className="mk-own mk-fadd" autoFocus placeholder="예: 일본만 · 5점 준 곳 · 아침 빵 · Enter" spellCheck="false"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { addFilter(e.currentTarget.value); setAdding(false); } if (e.key === 'Escape') setAdding(false); }} onBlur={() => setAdding(false)} />
          : <button className="mk-ch add" onClick={() => setAdding(true)}>＋ 필터 추가</button>}
      </div>
      <div className="mk-photos">
        {groups.map(([g, ps]) => (
          <div key={g || 'all'} className="mk-pgroup">
            {g && <b className="mk-pg-h">{g} <span>{ps.length}</span></b>}
            <div className="mk-pgrid">
              {ps.map(p => (
                <button key={p.id} className={'mk-photo' + (M.psel.includes(p.id) ? ' on' : '')} style={{ background: p.bg }} onClick={() => togglePhoto(p.id)}
                  {...drag({ kind: 'photo', ids: M.psel.includes(p.id) ? M.psel : [p.id] })}>
                  <img src={p.img} alt="" draggable={false} />
                  <span className="cap"><b>{p.city}</b>{p.visited ? <i>{stars(p.rating)}</i> : <i className="ig">인스타 저장 {p.saves}번</i>}</span>
                  <span className="dt">{p.date}</span>
                  {M.psel.includes(p.id) && <span className="ck">✓</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
        {!list.length && <span className="mk-sub">이 필터에 맞는 사진이 없어요</span>}
      </div>
      <div className="mk-drag-hint">{sel.length ? `${sel.length}장을 끌어 오른쪽 ‘모은 것’에 놓거나 ⌘C → ⌘V` : '사진을 끌어 오른쪽 ‘모은 것’에 놓아요 · 눌러서 여러 장 고르기'} →</div>
    </div>
  );
}

/* 저장 기록: 여러 장을 한 번에 펼쳐 둠 (크게 · 가운데). 카드를 끌어 오른쪽 '모은 것'에 놓거나 눌러 고른 뒤 ⌘C */
function SavedCard({ d, on, took, pick }) {
  const ref = useRef(null);
  const [w, setW] = useState(312);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={'mk-svg-it' + (on ? ' on' : '')} onClick={pick}>
      <div className="mk-sv-card" ref={ref} {...drag({ kind: 'saved', key: d.key, title: d.tile.title })} title="끌어서 오른쪽 ‘모은 것’에 놓기">
        <span className="mk-sv-saved">{took ? '✓ 모았어요' : '✓ 저장됨'}</span>
        <div className="mk-sv-scale" style={{ transform: `scale(${w / 390})` }}><Slide layer={d.tile.cover} play /></div>
      </div>
      <div className="mk-sv-info">
        <b>{d.tile.title}</b><span className="mk-sub">{d.tile.by}</span>
        <div className="mk-cd-picks">{d.picks.map(pk => { const id = typeof pk === 'string' ? pk : pk.id, p = P(id); return <span key={id} className="mk-tag src">{p ? `${p.n} · ${p.b}` : `${pk.n} · ${pk.b}`}</span>; })}</div>
      </div>
    </div>
  );
}
/* 블립 3 피드에서 저장한 글 — 저장 기록 맨 앞 (리믹스 재료) */
function SavedPost({ d, on, took, pick }) {
  return (
    <div className={'mk-svg-it v3' + (on ? ' on' : '')} onClick={pick}>
      <div className="mk-sv-card v3" {...drag({ kind: 'saved', key: d.key, title: d.title })} title="끌어서 오른쪽 ‘모은 것’에 놓기">
        <span className="mk-sv-saved">{took ? '✓ 모았어요' : d.kind ? `✓ 저장됨 · ${d.kind}` : '✓ 저장됨 · 블립 3'}</span>
        <div className="mk-v3p">
          <div className="h"><span className="av">{d.ava}</span><span><b>{d.title}</b><small>@{d.by} · {d.kind ? d.kind : `문장 ${d.quotes.length}개`}</small></span></div>
          {d.quotes.map((q, i) => <div key={i} className="q"><b>{q.en}</b><small>{q.ko}</small><em>{q.src}{q.orig ? ' · 📄 원문' : ''}</em></div>)}
        </div>
      </div>
    </div>
  );
}
function Saved({ M, contents }) {
  const v3 = savedV3().map(x => ({ ...x, key: 'v3-' + x.id, v3: true }));
  // 영어 공부 주제면 빵 저장 기록은 빼고 영어 콘텐츠로 (12-07)
  const rest = M.study ? ENG_SAVED.map(x => ({ ...x, key: x.id, v3: true, quotes: x.items.map(q => ({ ...q, src: x.kind })) }))
    : DIGS.map(d => ({ ...d, tile: contents?.find(t => t.key === d.key) })).filter(d => d.tile);
  const list = [...v3, ...rest];
  const [i, setI] = useState(0);
  const d = list[Math.min(i, list.length - 1)];
  useCopy(() => (d ? { kind: 'saved', key: d.key, title: d.v3 ? d.title : d.tile.title } : null));
  if (!d) return <div className="mk-src-body"><span className="mk-sub">저장한 콘텐츠가 없어요</span></div>;
  return (
    <div className="mk-src-body saved">
      <div className="mk-svg">
        {list.map((x, j) => x.v3 ? <SavedPost key={x.key} d={x} on={j === i} took={M.collect.some(c => c.key === x.key)} pick={() => setI(j)} /> : <SavedCard key={x.key} d={x} on={j === i} took={M.collect.some(c => c.key === x.key)} pick={() => setI(j)} />)}
      </div>
      <div className="mk-drag-hint">카드를 끌어 오른쪽 ‘모은 것’에 놓아요 · 눌러 고르고 ⌘C도 돼요 →</div>
    </div>
  );
}

/* ---------- 예약 · 방문 기록: 네이버 예약 '예약·방문 내역'처럼. 버전3 빵지도(DAIN)와 같은 곳 · 같은 방문 횟수 (데모용 가상 기록) ---------- */
const DOW = '일월화수목금토';
const fmt = d => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} (${DOW[d.getDay()]}) ${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
// 예약 서비스: 네이버 예약 · 캐치테이블 · 피클 (12-07) — 기록을 서비스마다 나눠 담음 (데모용)
const SVC = { naver: { n: '네이버 예약', lg: 'N', c: '#03c75a' }, catch: { n: '캐치테이블', lg: 'C', c: '#ff4d1f' }, pickle: { n: '피클', lg: 'P', c: '#5bb318' } };
const SVC_IDS = ['naver', 'catch', 'pickle'];
const RESV = (() => {
  const shop = x => (x.addr.includes(' · ') ? x.addr.split(' · ')[0] : `${x.n} ${x.b}`), where = x => (x.addr.includes(' · ') ? x.addr.split(' · ').slice(1).join(' · ') : x.addr);
  const row = (x, i, done, d) => ({ svc: SVC_IDS[i % 3], id: 'rv' + i, n: x.n, b: x.b, lon: x.lon, lat: x.lat, line: x.line, emo: x.emo, shop: shop(x), addr: where(x), v: x.v, s: x.s, done, when: fmt(d), ppl: 1 + (i % 3 === 0) });
  const up = DAIN.places.filter(x => x.want).map((x, i) => row(x, 100 + i, false, new Date(2027, i * 2 + 1, 6 + i * 5, 8 + (i % 3), i % 2 ? 30 : 0)));
  const past = DAIN.places.filter(x => !x.want).map((x, i) => row(x, i, true, new Date(2026, 10 - i * 2, 22 - (i * 7) % 20, 7 + (i % 4), (i * 15) % 60)));
  return [...up, ...past];
})();
const PER = 9;
function Resv() {
  const [tab, setTab] = useState('all');
  const [svc, setSvc] = useState('all'); // 서비스: 전체 · 네이버 예약 · 캐치테이블 · 피클
  const [pg, setPg] = useState(0);
  const [sel, setSel] = useState([]);
  const pool = RESV.filter(r => svc === 'all' || r.svc === svc);
  const list = pool.filter(r => tab === 'all' || (tab === 'done') === r.done);
  const S1 = SVC[svc];
  const pages = Math.max(1, Math.ceil(list.length / PER)), page = list.slice(pg * PER, pg * PER + PER);
  const rows = RESV.filter(r => sel.includes(r.id));
  useCopy(() => (rows.length ? { kind: 'resv', rows } : null));
  const tg = id => setSel(v => (v.includes(id) ? v.filter(x => x !== id) : [...v, id]));
  return (
    <div className="mk-src-body nv">
      <div className="mk-nv">
        <div className="mk-nv-svc">{[['all', '전체'], ...SVC_IDS.map(k => [k, SVC[k].n])].map(([k, t]) => (
          <button key={k} className={svc === k ? 'on' : ''} onClick={() => { setSvc(k); setPg(0); }} style={k !== 'all' ? { '--sc': SVC[k].c } : undefined}>
            {k !== 'all' && <i>{SVC[k].lg}</i>}{t} <em>{RESV.filter(r => k === 'all' || r.svc === k).length}</em></button>))}</div>
        <div className="mk-nv-top"><span className="lg" style={S1 ? { background: S1.c } : undefined}>{S1 ? S1.lg : '✓'}</span><b>{S1 ? S1.n : '예약 전체'}</b><span className="sp" /><span className="me">dain_bread 님</span></div>
        <div className="mk-nv-h"><h4>예약 · 방문 내역</h4><span className="mk-sub">버전3 빵지도와 같은 곳들이에요 · 가상 기록</span></div>
        <div className="mk-nv-tabs">{[['all', '전체', pool.length], ['up', '예약', pool.filter(r => !r.done).length], ['done', '방문 완료', pool.filter(r => r.done).length]].map(([k, t, n]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setPg(0); }}>{t} <em>{n}</em></button>))}</div>
        <div className="mk-nv-list">
          {page.map(r => (
            <div key={r.id} className={'mk-nv-it' + (sel.includes(r.id) ? ' on' : '')} onClick={() => tg(r.id)} {...drag({ kind: 'resv', rows: sel.includes(r.id) ? rows : [r] })}>
              <span className="nv-th">{r.emo}<i className="nv-svc" style={{ background: SVC[r.svc].c }} title={SVC[r.svc].n}>{SVC[r.svc].lg}</i></span>
              <div className="nv-bd">
                <span className={'nv-st ' + (r.done ? 'done' : 'up')}>{r.done ? '이용완료' : '예약확정'}</span>
                <b>{r.shop}</b>
                <small>{r.n} · {r.b}</small>
                <span className="nv-dt">{r.when} · {r.ppl}명{r.done && r.v > 1 ? ` · ${r.v}번째 방문` : ''}</span>
                <div className="nv-ac">{r.done ? <><span>리뷰 쓰기</span><span>다시 예약</span></> : <><span>예약 변경</span><span>길찾기</span></>}</div>
              </div>
              {sel.includes(r.id) && <span className="nv-ck">✓</span>}
            </div>))}
        </div>
        <div className="mk-nv-pg">
          <button disabled={!pg} onClick={() => setPg(pg - 1)} aria-label="이전 페이지">‹</button>
          {Array.from({ length: pages }, (_, i) => <button key={i} className={pg === i ? 'on' : ''} onClick={() => setPg(i)}>{i + 1}</button>)}
          <button disabled={pg >= pages - 1} onClick={() => setPg(pg + 1)} aria-label="다음 페이지">›</button>
        </div>
      </div>
      <div className="mk-drag-hint">{sel.length ? `${sel.length}건 골랐어요 · ` : ''}내역을 끌어 오른쪽 ‘모은 것’에 놓아요 · 눌러 고르고 ⌘C도 돼요 →</div>
    </div>
  );
}

/* ---------- 재료 · 지도 서비스: '어떤 지도를 띄울까요?' 지도마다 미리보기 (다인의 빵지도 곳들이 그 지도에서 어떻게 보이는지) ---------- */
const MAP_LOOK = {
  google: { img: '/make-maps/google.jpg', c: '#1a73e8', bar: '#fff', ink: '#3c4043', title: '여기서 검색', btn: '경로', pin: '#ea4335', land: '#e8eaed', fits: x => !/서울/.test(x.n) },
  kakao: { c: '#fee500', bar: '#fee500', ink: '#191919', title: '카카오맵', btn: '길찾기', pin: '#3c7cf5', land: '#eef0ea', fits: x => /서울/.test(x.n) },
  baidu: { c: '#3385ff', bar: '#3385ff', ink: '#fff', title: '百度地图', btn: '路线', pin: '#f04848', land: '#eef2f7', fits: () => false },
  naver: { img: '/make-maps/naver.jpg', c: '#03c75a', bar: '#03c75a', ink: '#fff', title: '네이버 지도', btn: '예약 · 리뷰', pin: '#03c75a', land: '#eef3ee', fits: x => /서울/.test(x.n) },
};
function MapPick({ M }) {
  const all = DAIN.places;
  return (
    <div className="mk-src-body maps">
      <h4 className="mk-mp-q">어떤 지도를 띄울까요?</h4>
      <span className="mk-sub">주소 · 길찾기 · 리뷰를 이 지도에서 가져와요. 다인의 빵지도 {all.length}곳이 지도마다 이렇게 보여요.</span>
      <div className="mk-mp-grid">
        {['google', 'naver', 'kakao', 'baidu'].map(id => MAP_APPS.find(m => m.id === id)).filter(Boolean).map(m => { // 구글맵 · 네이버맵을 먼저 (실제 화면 미리보기)
          const L = MAP_LOOK[m.id], fit = all.filter(L.fits), p = fit[0] || all[0], on = M.mapApp === m.id;
          return (
            <button key={m.id} className={'mk-mp' + (on ? ' on' : '')} onClick={() => setMapApp(m.id)} aria-pressed={on} style={{ '--mc': L.c }}>
              <div className={'pv' + (L.img ? ' img' : '')} style={{ background: L.land }}>
                {L.img ? <img src={L.img} alt={`${m.n} 화면`} draggable={false} /> : <>
                <div className="bar" style={{ background: L.bar, color: L.ink }}>{m.id === 'google' ? <span className="srch">🔍 {L.title}</span> : <b>{L.title}</b>}</div>
                <svg viewBox={`0 0 ${MW} ${MH}`} aria-hidden="true">
                  <g fill="#cfd3cc">{DOTS.map(([x, y], i) => (i % 2 ? null : <circle key={i} cx={x} cy={y} r="2.4" />))}</g>
                  {all.map(x => <circle key={x.id} cx={px(x.lon)} cy={py(x.lat)} r={L.fits(x) ? 9 : 6} fill={L.fits(x) ? L.pin : '#b9bcb6'} stroke="#fff" strokeWidth="2.5" />)}
                </svg></>}
                <div className="sheet">
                  <span className="t"><b>{p.addr.includes(' · ') ? p.addr.split(' · ')[0] : `${p.n} ${p.b}`}</b><small>{p.n} · {p.b}</small></span>
                  <span className="go" style={{ background: L.c, color: m.id === 'kakao' ? '#191919' : '#fff' }}>{L.btn}</span>
                </div>
                {!fit.length && <span className="none">다인의 곳이 이 지도 지역에 없어요</span>}
              </div>
              <div className="info">
                <i>{m.e}</i><span><b>{m.n}</b><small>{m.what}</small></span>
                <em className={fit.length ? '' : 'z'}>{fit.length}/{all.length}곳 잘 보여요</em>
                {on && <span className="ck">✓</span>}
              </div>
            </button>);
        })}
      </div>
    </div>
  );
}

/* ---------- 재료 · 추가정보 찾기: 블립(LLM)에게 묻고, 찾은 곳을 끌어 오른쪽 '모은 것'으로 ---------- */
const ASK_EX = '더현대 입점해있는 빵집 리스트';
function AskBlip({ M }) {
  const [t, setT] = useState('');
  const [sel, setSel] = useState([]);
  const box = useRef(null);
  const log = askLog();
  useEffect(() => { box.current?.scrollTo(0, 1e6); }, [log.length]);
  const allRows = log.flatMap(m => m.rows || []), rows = allRows.filter(r => sel.includes(r.id));
  useCopy(() => (rows.length ? { kind: 'ask', rows } : null));
  const took = id => M.collect.some(c => c.kind === 'ask' && c.places?.some(p => (p.id || p) === id));
  const send = v => { askBlip(v); setT(''); };
  return (
    <div className="mk-src-body ask">
      <div className="mk-ask-log" ref={box}>
        {!log.length && <div className="mk-ask-hi"><span className="av">✦</span><b>무엇을 더 찾아볼까요?</b><span className="mk-sub">내 데이터에 없는 곳을 블립이 찾아 줘요. 찾은 곳은 끌어서 오른쪽 ‘모은 것’에 놓아요.</span>
          <button onClick={() => send(ASK_EX)}>{ASK_EX}</button></div>}
        {log.map((m, i) => m.me
          ? <div key={i} className="b me"><p>{m.t}</p></div>
          : <div key={i} className="b bl"><span className="av">✦</span><div className="bd"><p>{m.t}</p>
              {m.rows && <>
                <div className="rows">{m.rows.map((r, j) => (
                  <div key={r.id} className={'mk-ask-r' + (sel.includes(r.id) ? ' on' : '') + (took(r.id) ? ' took' : '')} onClick={() => setSel(v => (v.includes(r.id) ? v.filter(x => x !== r.id) : [...v, r.id]))}
                    {...drag({ kind: 'ask', rows: sel.includes(r.id) ? rows : [r] })} title="끌어서 오른쪽 ‘모은 것’에 놓기">
                    <span className="n">{j + 1}</span><span className="e">{r.emo}</span>
                    <span className="t"><b>{r.shop}</b><small>{r.b} · {r.fl}</small><small className="ln">{r.line}</small></span>
                    {took(r.id) ? <em>✓ 모았어요</em> : sel.includes(r.id) && <em className="ck">✓</em>}
                  </div>))}</div>
                <div className="all" {...drag({ kind: 'ask', rows: m.rows })}>⠿ {m.rows.length}곳 모두 끌어 놓기</div>
                <span className="src">데모용 가상 목록 · 실제 입점 정보와 다를 수 있어요</span>
              </>}
            </div></div>)}
      </div>
      <div className="mk-ask-in">
        <textarea value={t} rows={1} placeholder={`블립에게 묻기 · 예) ${ASK_EX}`} spellCheck="false" aria-label="블립에게 묻기"
          onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(t); } }} />
        <button disabled={!t.trim()} onClick={() => send(t)} aria-label="보내기">↑</button>
      </div>
    </div>
  );
}

// 웹 서핑 필터 (자리 · 아직 동작 없음, 12-09)
const WEB_FLT = [['기간', ['기간 · 전체', '최근 1년', '최근 1개월']], ['출처', ['출처 · 전체', '블로그', '뉴스', '지도 · 리뷰']], ['지역', ['지역 · 전 세계', '유럽', '아시아', '한국']]];
function Web({ M, contents }) {
  const [q, setQ] = useState('');
  const [doc, setDoc] = useState(null);
  const hits = q ? WEB_HITS(q) : [];
  const tile = doc?.key && contents?.find(t => t.key === doc.key);
  const took = doc && M.collect.some(c => c.key === doc.key && c.kind === 'web');
  useCopy(() => (doc ? { kind: 'web', key: doc.key, title: doc.t, picks: doc.picks } : null));
  return (
    <div className="mk-src-body web">
      <div className="mk-br">
        <div className="mk-br-bar">
          {doc && <button className="mk-br-back" onClick={() => setDoc(null)} aria-label="뒤로">‹</button>}
          <input placeholder="검색하거나 주소 입력" defaultValue={q} spellCheck="false" aria-label="웹 검색"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { setQ(e.currentTarget.value.trim()); setDoc(null); } }} />
          <div className="mk-br-flt">{WEB_FLT.map(([k, opts]) => <select key={k} aria-label={k} defaultValue={opts[0]}>{opts.map(o => <option key={o}>{o}</option>)}</select>)}</div>
        </div>
        <div className="mk-br-page">
          {!q && <div className="mk-br-empty">찾고 싶은 걸 위에 적어 보세요</div>}
          {q && !doc && (
            <div className="mk-br-hits">
              <span className="mk-sub">‘{q}’ 검색 결과</span>
              {hits.map(h => (
                <button key={h.t} className="mk-br-hit" onClick={() => setDoc(h)} {...drag({ kind: 'web', key: h.key, title: h.t, picks: h.picks })}>
                  <span className="d">{h.d}</span><b>{h.t}</b><span className="s">{h.s}</span>
                </button>
              ))}
            </div>
          )}
          {doc && (
            <div className="mk-br-doc" {...drag({ kind: 'web', key: doc.key, title: doc.t, picks: doc.picks })} title="끌어서 오른쪽 ‘모은 것’에 놓기">
              {tile ? <div className="mk-br-scale"><Slide layer={tile.cover} play /></div> : <div className="mk-br-empty">{doc.t}</div>}
            </div>
          )}
        </div>
      </div>
      {q && <div className="mk-drag-hint">{took ? '✓ 모았어요' : '결과나 페이지를 끌어 ‘콘텐츠 애셋’에 놓아요'}</div>}
    </div>
  );
}

function Clips({ M }) {
  const [more, setMore] = useState(!M.media?.video); // 영상을 올리고 왔으면 그 영상만, 블립 화면은 접어 둠
  useCopy(() => (M.csel.length ? { kind: 'clip', ids: M.csel } : null));
  return (
    <div className="mk-src-body">
      <div className="mk-clips">
        {M.media?.video && (
          <button className={'mk-clip up' + (M.csel.includes('upload') ? ' on' : '')} onClick={() => toggleClip('upload')} {...drag({ kind: 'clip', ids: M.csel.includes('upload') ? M.csel : ['upload'] })}>
            <video src={M.media.video} autoPlay muted loop playsInline /><span>내가 올린 영상</span>{M.csel.includes('upload') && <i className="ck">✓</i>}
          </button>
        )}
        {M.media?.video && <button className="mk-ch mk-more" onClick={() => setMore(m => !m)}>{more ? '블립 화면 접기' : `블립 화면 ${CLIPS.length}개 더 보기`}</button>}
        {more && CLIPS.map(c => (
          <button key={c.id} className={'mk-clip' + (M.csel.includes(c.id) ? ' on' : '')} onClick={() => toggleClip(c.id)} {...drag({ kind: 'clip', ids: M.csel.includes(c.id) ? M.csel : [c.id] })}>
            <img src={c.img} alt="" draggable={false} /><span>{c.t}</span>{M.csel.includes(c.id) && <i className="ck">✓</i>}
          </button>
        ))}
      </div>
      <div className="mk-drag-hint">실제 블립 화면이에요 · 끌어 오른쪽 ‘모은 것’에 놓거나 여러 개 고른 뒤 ⌘C → ⌘V →</div>
    </div>
  );
}

/* 재료 · 만들기 (12-07): 이미지 만들기 · 영상 제작 · 기능 제작 → 만든 것은 재료로 */
// 이미지 만들기 · 쓸 툴 (AI 브라우저에서 에이전트 고르듯) · 화풍 (보고 고름)
const GEN_TOOLS = [
  { id: 'nano', n: '나노바나나', by: 'Google', d: '내 사진을 그대로 살려 고치기 · 같은 빵을 여러 장면에', c: '#f6c344' },
  { id: 'gpt', n: 'GPT Image', by: 'OpenAI', d: '긴 지시도 잘 따르고 글자를 정확히 넣어요', c: '#10a37f' },
  { id: 'mj', n: 'Midjourney', by: 'Midjourney', d: '분위기 · 화풍이 풍부한 그림', c: '#5b5bd6' },
  { id: 'flux', n: 'Flux', by: 'Black Forest Labs', d: '사진처럼 사실적인 장면', c: '#222' },
  { id: 'ideo', n: 'Ideogram', by: 'Ideogram', d: '포스터 · 타이포 레이아웃', c: '#e5484d' },
];
const GEN_STYLES = [
  { id: 'mine', n: '내 블로그 톤', d: '지난 글 48편에서', bg: '#f3ead8', f: 'sepia(.25) saturate(1.1)' },
  { id: 'film', n: '필름 사진', bg: '#d9c7a8', f: 'sepia(.45) contrast(1.1)' },
  { id: 'water', n: '수채화', bg: 'linear-gradient(135deg,#e0f0ff,#fde8f0)', f: 'saturate(.7) brightness(1.1) blur(.4px)' },
  { id: 'pen', n: '펜 드로잉', bg: '#fbfaf7', f: 'grayscale(1) contrast(1.8)' },
  { id: 'clay', n: '3D 클레이', bg: 'linear-gradient(135deg,#ffd6a5,#ffadad)', f: 'saturate(1.5) contrast(1.05)' },
  { id: 'poster', n: '빈티지 포스터', bg: '#e8d5b5', f: 'sepia(.6) hue-rotate(-12deg) contrast(1.25)' },
  { id: 'pastel', n: '파스텔', bg: '#fde2f3', f: 'saturate(.55) brightness(1.15)' },
  { id: 'mono', n: '흑백 매거진', bg: '#2a2a2a', f: 'grayscale(1) contrast(1.2) brightness(1.1)' },
];
function ToolPick({ tool, setTool }) {
  const [open, setOpen] = useState(false), t = GEN_TOOLS.find(x => x.id === tool);
  return (
    <div className="mk-tp">
      <small>사용할 툴</small>
      <button className={'mk-tp-cur' + (open ? ' on' : '')} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <i style={{ background: t.c }}>{t.n[0]}</i><span><b>{t.n}</b><small>{t.by} · {t.d}</small></span><em>⌄</em>
      </button>
      {open && <div className="mk-tp-ls" role="listbox">{GEN_TOOLS.map(x => (
        <button key={x.id} role="option" aria-selected={x.id === tool} className={x.id === tool ? 'on' : ''} onClick={() => { setTool(x.id); setOpen(false); }}>
          <i style={{ background: x.c }}>{x.n[0]}</i><span><b>{x.n}</b><small>{x.by} · {x.d}</small></span>{x.id === tool && <em>✓</em>}
        </button>))}</div>}
    </div>
  );
}
/* 만들기 · 업로드 영역 (12-07): 끌어 놓거나 눌러서 고름. 이미지는 참고 · 영상은 바로 재료 · 기능은 쓸 데이터/코드 */
function Upload({ accept, title, hint, files, onAdd, onRemove }) {
  const ref = useRef(null);
  const [over, setOver] = useState(false);
  const take = list => { const fs = [...list].filter(f => !accept || accept.split(',').some(a => a.trim().endsWith('/*') ? f.type.startsWith(a.trim().slice(0, -1)) : f.name.toLowerCase().endsWith(a.trim()))); if (fs.length) onAdd(fs.map(f => ({ id: f.name + f.size + Date.now(), n: f.name, type: f.type, url: URL.createObjectURL(f) }))); };
  return (
    <div className={'mk-up' + (over ? ' over' : '')} onClick={() => ref.current?.click()} role="button" tabIndex={0}
      onDragOver={e => { e.preventDefault(); e.stopPropagation(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); e.stopPropagation(); setOver(false); take(e.dataTransfer.files); }}>
      <input ref={ref} type="file" multiple hidden accept={accept} onChange={e => { take(e.target.files); e.target.value = ''; }} />
      {!files.length
        ? <span className="mk-up-e"><i>⤒</i><b>{title}</b><small>{hint}</small></span>
        : <div className="mk-up-ls" onClick={e => e.stopPropagation()}>
            {files.map(f => (
              <span key={f.id} className="mk-up-f">
                {f.type.startsWith('image/') ? <img src={f.url} alt="" /> : f.type.startsWith('video/') ? <video src={f.url} muted /> : <i>📄</i>}
                <small>{f.n}</small>
                <button onClick={() => onRemove(f.id)} aria-label={f.n + ' 빼기'}>×</button>
              </span>))}
            <button className="mk-up-more" onClick={() => ref.current?.click()}>＋</button>
          </div>}
    </div>
  );
}

const FN_IO = [['지금 열린 곳만', '영업시간 → 지도 표시'], ['빵 고르기 퀴즈', '취향 질문 3개 → 추천'], ['동선 짜기', '고른 곳 → 걷는 순서']];
function MakeOwn({ M }) {
  const mode = M.makeMode || 'img';
  const [q, setQ] = useState(''), [opt, setOpt] = useState(0), [busy, setBusy] = useState(false), [out, setOut] = useState(null), [pick, setPick] = useState([]);
  const [tool, setTool] = useState('nano'), [sty, setSty] = useState('mine'), [cnt, setCnt] = useState(4);
  const st = GEN_STYLES.find(x => x.id === sty), tl = GEN_TOOLS.find(x => x.id === tool);
  const [ups, setUps] = useState([]); // 이 탭에 올린 파일
  const addUps = fs => setUps(u => [...u, ...fs]), rmUp = id => setUps(u => u.filter(f => f.id !== id));
  useEffect(() => { setQ(''); setOpt(0); setOut(null); setPick([]); setBusy(false); setUps([]); }, [mode]);
  const run = () => { setBusy(true); setOut(null); setTimeout(() => { setBusy(false); setOut(q.trim()); }, 1100); };
  const take = (title, rest) => { if (makeAsset({ mode, title, ...rest })) { setOut(null); setQ(''); setPick([]); } };
  const photos = PHOTOS.slice(0, 12);
  const made = M.collect.filter(c => c.kind === { img: 'gen', vid: 'vid', fn: 'fn' }[mode]);
  const enter = e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && q.trim()) { e.preventDefault(); run(); } };
  return (
    <div className="mk-src-body mk-mo">
      <div className="mk-mo-tabs">{MAKE_MODES.map(([k, e, t]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMake(k)}><i>{e}</i>{t}</button>)}</div>
      {mode === 'img' && <>
        <ToolPick tool={tool} setTool={setTool} />
        <Upload accept="image/*" title="참고 이미지 업로드" hint="끌어 놓거나 눌러서 고르기 · 이 느낌으로 만들어요" files={ups} onAdd={addUps} onRemove={rmUp} />
        {ups.length > 0 && <div className="mk-up-take">{ups.map(f => <button key={f.id} onClick={() => take(f.n, { gen: { bg: '#f2f2f2', img: f.url, f: 'none', tool: '업로드' } })}>{f.n.slice(0, 14)} · 재료로 ＋</button>)}</div>}
        <label><small>어떤 이미지?</small><textarea rows={3} value={q} onChange={e => setQ(e.target.value)} onKeyDown={enter} placeholder="예: 아침 햇살 속 파리 빵집 진열대, 크루아상이 가득" spellCheck="false" /></label>
        <small className="mk-mo-hd">화풍 · 마음에 드는 걸 골라요</small>
        <div className="mk-sty">{GEN_STYLES.map(x => (
          <button key={x.id} className={sty === x.id ? 'on' : ''} onClick={() => setSty(x.id)} aria-pressed={sty === x.id}>
            <span className="pv" style={{ background: x.bg }}><img src={PHOTOS[1].img} alt="" style={{ filter: x.f }} /></span>
            <b>{x.n}</b>{x.d && <small>{x.d}</small>}
          </button>))}</div>
        <div className="mk-cnt"><span><b>다른 버전</b><small>같은 명령으로 몇 장 만들지</small></span>
          <button onClick={() => setCnt(n => Math.max(1, n - 1))} disabled={cnt <= 1} aria-label="하나 줄이기">−</button><output>{cnt}</output><button onClick={() => setCnt(n => Math.min(8, n + 1))} disabled={cnt >= 8} aria-label="하나 늘리기">＋</button></div>
        <button className="mk-btn" disabled={!q.trim() || busy} onClick={run}>{busy ? `${tl.n}로 만드는 중…` : `✦ ${tl.n}로 만들기${ups.length ? ` · 참고 ${ups.length}장` : ''}`}</button>
        {out && <><small className="mk-mo-hd">{tl.n} · {st.n} · {cnt}장 — 마음에 드는 걸 눌러 재료로</small><div className="mk-mo-gen">{Array.from({ length: cnt }, (_, i) => PHOTOS[(i * 3 + 1) % PHOTOS.length]).map((ph, i) => (
          <button key={i} style={{ background: st.bg }} onClick={() => take(`${out} · ${st.n}`, { gen: { bg: st.bg, img: ph.img, f: st.f, tool: tl.n } })}><img src={ph.img} alt="" style={{ filter: st.f }} /><em>재료로 ＋</em></button>))}</div></>}
      </>}
      {mode === 'vid' && <>
        <Upload accept="image/*,video/*" title="사진 · 영상 업로드" hint="내 사진이나 찍어 둔 영상을 끌어 놓아요" files={ups} onAdd={fs => { addUps(fs); setPick(x => [...x, ...fs.filter(f => f.type.startsWith('image/')).map(f => f.id)]); }} onRemove={rmUp} />
        {ups.some(f => f.type.startsWith('video/')) && <div className="mk-up-take">{ups.filter(f => f.type.startsWith('video/')).map(f => <button key={f.id} onClick={() => take(`올린 영상 · ${f.n}`, { imgs: [], video: f.url })}>🎞️ {f.n.slice(0, 14)} · 재료로 ＋</button>)}</div>}
        <small className="mk-mo-hd">영상에 넣을 사진 · {pick.length}장 골랐어요</small>
        <div className="mk-mo-ph">{[...ups.filter(f => f.type.startsWith('image/')).map(f => ({ id: f.id, img: f.url, bg: '#f2f2f2' })), ...photos].map(p => <button key={p.id} className={pick.includes(p.id) ? 'on' : ''} onClick={() => setPick(x => (x.includes(p.id) ? x.filter(y => y !== p.id) : [...x, p.id]))} style={{ background: p.bg }}><img src={p.img} alt="" />{pick.includes(p.id) && <i>{pick.indexOf(p.id) + 1}</i>}</button>)}</div>
        <div className="mk-mo-chips">{['15초', '30초', '60초'].map((t, i) => <button key={t} className={opt === i ? 'on' : ''} onClick={() => setOpt(i)}>{t}</button>)}</div>
        <label><small>어떤 느낌? (선택)</small><input value={q} onChange={e => setQ(e.target.value)} placeholder="예: 빵 굽는 소리로 시작, 잔잔하게" spellCheck="false" /></label>
        <button className="mk-btn" disabled={!pick.length} onClick={() => { const sel = [...ups.filter(f => f.type.startsWith('image/')).map(f => ({ id: f.id, img: f.url, bg: '#f2f2f2' })), ...photos].filter(p => pick.includes(p.id)); take(`${sel.length}장 · ${['15초', '30초', '60초'][opt]} 영상${q.trim() ? ' · ' + q.trim() : ''}`, { imgs: sel.map(p => ({ img: p.img, bg: p.bg })) }); }}>🎞️ 영상으로 엮기</button>
      </>}
      {mode === 'fn' && <>
        <label><small>어떤 기능?</small><textarea rows={3} value={q} onChange={e => setQ(e.target.value)} onKeyDown={enter} placeholder="예: 보는 사람 위치에서 지금 열린 빵집만 지도에 보여줘" spellCheck="false" /></label>
        <Upload accept=".csv,.json,.js,.ts,.py,.txt,.xlsx,.pdf" title="데이터 · 코드 업로드" hint="CSV · JSON · 코드 파일 — 기능이 이걸 읽어요" files={ups} onAdd={addUps} onRemove={rmUp} />
        <div className="mk-mo-chips">{FN_IO.map(([t], i) => <button key={t} onClick={() => setQ(FN_IO[i][0] + ' — ' + FN_IO[i][1])}>{t}</button>)}</div>
        <button className="mk-btn" disabled={!q.trim() || busy} onClick={run}>{busy ? '설계하는 중…' : '✦ 기능 설계'}</button>
        {out && <div className="mk-mo-fn">
          <b>⚙️ {out}</b>
          <span><small>받는 것</small>모은 곳 · 보는 사람 위치{ups.length ? ` · 올린 파일 ${ups.map(f => f.n).join(', ')}` : ''}</span>
          <span><small>하는 일</small>{out}</span>
          <span><small>보여주는 것</small>결과 화면의 한 칸 (지도 · 목록)</span>
          <button className="mk-btn" onClick={() => take(out, { fn: { does: out } })}>재료로 넣기</button>
        </div>}
      </>}
      {made.length > 0 && <div className="mk-mo-ls"><span className="mk-k">만든 재료 · {made.length}</span>{made.map(c => <span key={c.id}>{{ gen: '🎨', vid: '🎞️', fn: '⚙️' }[c.kind]} {c.title}</span>)}</div>}
    </div>
  );
}

function Source({ M, contents }) {
  const list = coverList(M);
  return (
    <div className="mk-left src">
      <div className="mk-mini-covers">
        {list.filter(s => s.id === 'ctx' || s.on).map(s => (
          <button key={s.id} className={'mk-mc' + (s.id === 'gather' || s.id === 'source' ? ' on' : '')} style={{ '--c': s.c }} onClick={() => { setSrc(null); setFocus(list.findIndex(x => x.id === s.id)); }}>{s.t}</button>
        ))}
      </div>
      {M.src !== 'web' && <div className="mk-src-h">
        <b>재료 · {(M.kind === 'reel' ? SRC_REEL : SRC_T)[M.src]}</b>
        <span className="mk-seg sm">{Object.entries(M.kind === 'reel' ? SRC_REEL : SRC_T).map(([k, t]) => <button key={k} className={M.src === k ? 'on' : ''} onClick={() => setSrc(k)}>{t}</button>)}</span>
        <button className="mk-src-x" onClick={() => setSrc(null)} aria-label="닫기" title="슬라이더로 돌아가기">×</button>
      </div>}
      {M.src === 'photos' && <Photos M={M} />}
      {M.src === 'saved' && <Saved M={M} contents={contents} />}
      {M.src === 'resv' && <Resv />}
      {M.src === 'maps' && <MapPick M={M} />}
      {M.src === 'ask' && <AskBlip M={M} />}
      {M.src === 'make' && <MakeOwn M={M} />}
      {M.src === 'web' && <Web M={M} contents={contents} />}
      {M.src === 'clips' && <Clips M={M} />}
    </div>
  );
}

export default function MakeLeft({ onSearch, contents }) {
  const M = useMake();
  if (!M) return null;
  if (M.tgt && M.phase !== 'planrun') return <TargetDig M={M} />;
  if (M.src && M.phase !== 'planrun') return <Source M={M} contents={contents} />;
  /* 12-14: 계획 화면의 커버 슬라이더(Covers)는 뺌 — 생성화면 네비는 MakeBoard의 세로 레일(01 히스토리 · 02 맥락 · 03 화면) */
  if (M.phase === 'planrun' || M.phase === 'plan') return null;
  return <Dig M={M} onSearch={onSearch} />;
}
