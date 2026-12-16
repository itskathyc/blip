// 오른쪽 노드 판 (Weavy처럼): 위 = 큰 단계 연결 · 아래 = 가운데 커버 단계의 칸이 길게 열림 (작은 일 노드 + 직접 조작)
// 작업이 시작돼도 같은 판에서 노드에 불이 들어오며 진행 → 맨 아래 완성본
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Graph from './Graph';
import Slide from '../Slide/Slide';
import {
  useMake, kept, P, brief, why, match, recs, formRec, ready, see, approve, reopen, setSkip, toggleStage, setFocus,
  setPur, setOwnPur, keep, addPlace, setMemo, setForm, setFormOwn, accept, editLine, request, pickAlt, setAlts, setReason, setStar,
  fix, fixOwn, flagQ, flagL, choose, setTitleDraft, pickTitle, touched, tendencies, coverList,
  visible, view, connect, cut, removeNode, setOwnVal, microOn, linked, addStage, startWork, qTitle, setQTitle, removeQ, addQ, setExtra, removeExtra, qOpts, setSrc, uncollect, ruleTest, dropGather, DRAG_T, pasteGather, QX, pickFact, addFact, setDur, setSpeed, speedDone, people, toggleAud, pinPerson, newPerson, openTarget, focusWho, addTrait, removeTrait, pending, cards, confirmAud, confirmStage, cancelStage, chatOf, sayChat, purText, removeCareQ, addCareQ, toggleCareOwn, removeCareOwn, toggleConn, setNodeSize, untouched, linkCard, simToggle, simNew, simRate, simHarnessAdd, simHarnessToggle, simHarnessRemove, simRun, MAKE_MODES, setMake,   toggleDesign, setShape, ASSETS, elName, layRemove, layAdd, layLabel, layLink, layUnlink, layMoveLink, layMoveFrame, layAddFrame, layRemoveFrame, layRenameFrame, layResizeFrame, runBrief, briefAtt, setBriefDraft, briefReady, reflow, matChanged, ackReflow, gcolAdd, gcolRemove, addMineData, laySize, layPlace, layRecEl, setComm, commPick, audName, setMapApp, setSwap, toggleRsel, addRule, toggleRule, removeRule, widenRule, ruledOut, ruleUnknown, toneOf, toggleSlot, setFeed,
} from './store';
import { getMake, openFinal, setCtxFilters, setCtxSteps, setCtxComps, setCtxDetail, publishWeb, openPurpose, closeMake, confirmIntent, purBullets, purSet, purDel, purPush } from './store';
import CreateBtn from '../Home/CreateBtn';
import MatGen from '../Home/MatGen';
import { FORM, REASONS, BREAD, DOTS, MW, MH, px, py, DIGS, CLIPS, FACES, CONNS, GATHER_GROUPS, SCOPET, MAP_APPS, SLOTS, RULE_HINTS, STUDY } from './makeData';
import { AppPage } from '../Wow/BreadFeed';
import { DAIN, ME, OTHERS } from '../Wow/breadData';
import StepView, { Timeline } from '../Home/StepView';
import LegacyWeb from '../Home/LegacyWeb';
import WebWin, { BUDGET, SCENES } from './WebWin';
import FilterDesign from './FilterDesign';
import { PurBullets } from './MakeLeft';
import { MARK_TXT as G5MARK, relatedOf } from '../Home/startData';
import './Make.css';

const commit = fn => e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); fn(e.currentTarget.value); if (e.currentTarget.tagName === 'INPUT') e.currentTarget.value = ''; } };

/* 폴더 위아래에 그대로 보이는 앞뒤 걸음 (12-14) — 폴더에 붙은 걸음만 부제까지, 나머지는 한 줄 */
function NearRows({ steps, cls }) {
  if (!steps.length) return null;
  return (
    <div className={'g5x-tl mk-webnear ' + cls}>
      {steps.map(f => (
        <div key={f.id} className="g5x-st">
          <i className={'g5-s g5s-' + f.s}>{G5MARK[f.s] || ''}</i>
          <span className="g5x-a"><b>{f.a}</b>{(f.d || f.r) && <small>{[f.d, f.r].filter(Boolean).join(' · ')}</small>}</span>
        </div>
      ))}
    </div>
  );
}

const SRC_TABS = [['omit', '생략된 기록'], ['web', '웹에서 찾기'], ['make', '재료 생성']]; // 생략된 기록 = 웹 앞 폴더 탭

/* 맥락 페이지 재설계 (12-15, 청사진이 있을 때): 왼쪽 = 맥락을 '순서 없이' 컴포넌트로 뜯어 놓음 (사장님 문자 · 참석자 정리는 순서가 필요 없음) ·
   누르면 그 자리에서 위아래로 펼쳐져 데이터를 크게(가로폭은 왼쪽 열에 맞춤) · 오른쪽 = 내가 만든 웹의 레이아웃에 실제 데이터.
   ＋ = 연동(MCP · 플랫폼: Google 캘린더 — 일정 관리 · Google Drive 시트 — 참석자 명단, 둘 다 내 히스토리에 있음 · 시각적 구현) ·
   재료 생성(노션식 todo 리스트 — 히스토리에 없어서 만듦 = 실제 데이터를 입히는 과정) · 웹에서 찾기. 오른쪽 위 = 임시저장 */
const SHEET = { k: 'gsheet', title: '1/8 파티 참석자 명단', cols: ['이름', '참석', '회비', '메모'], rows: [['수진', '참석', '✓', '케이크 담당'], ['민호', '참석', '✓', ''], ['은지', '참석', '', '풍선 가져옴'], ['태현', '미정', '', '회식 겹칠 수도'], ['지우', '참석', '✓', ''], ['하늘', '참석', '', '늦게 도착'], ['도윤', '참석', '✓', ''], ['나', '참석', '✓', '예약 · 잔금']] };
const TODO = { k: 'todo', title: '1/8 파티 TODO', items: [[1, '파티룸 예약금 입금'], [0, '참석 확정 인원 재확인 (태현)'], [0, '케이크 주문 — 2호 · 초 포함'], [0, '장보기 — 음료 · 과일 · 접시 · 풍선'], [0, '플레이리스트 · 스피커'], [0, '선물 1/N 정산 링크 올리기']] };
function CtxParts({ c, openSrc, pick, setPick }) {
  const [plus, setPlus] = useState(false);
  const [busy, setBusy] = useState(null); // 연동 중인 항목
  const [ren, setRen] = useState(null); // 이름 고치는 중 — 오른쪽 칸 이름도 같이 바뀜
  const [cm, setCm] = useState(null); // 카드 우클릭 { id, x, y }
  const steps = c.steps;
  const renameStep = (st, v) => { v = v.trim(); if (v && v !== st.a) setCtxSteps(steps.map(s => (s.id === st.id ? { ...s, a: v } : s))); };
  const onScr = st => c.comps.some(k => k.from === st.id);
  const toggleScr = st => setCtxComps(onScr(st) ? c.comps.filter(k => k.from !== st.id) : placeNew(c.comps, { id: 'c' + Date.now(), t: st.a, from: st.id }));
  const hasCal = steps.some(s => s.v?.k === 'cal'), hasGcal = steps.some(s => s.conn === 'gcal'), hasSheet = steps.some(s => s.conn === 'gsheet'), hasTodo = steps.some(s => s.gen === 'todo');
  const edit = st => v => setCtxSteps(steps.map(s => (s.id === st.id ? { ...s, v } : s)));
  const later = (k, fn) => { setBusy(k); setTimeout(() => { fn(); setBusy(null); setPlus(false); }, 900); };
  const connect = k => later(k, () => {
    if (k === 'gcal') { // 캘린더 걸음을 그 자리에서 Google 캘린더로 — 같은 칸에 들어감
      const cal = steps.find(s => s.v?.k === 'cal');
      if (cal) setCtxSteps(steps.map(s => (s.id === cal.id ? { ...s, s: 'gg', conn: 'gcal', a: 'Google 캘린더 — 1/8 일정', r: '연동됨 · 일정 관리', v: { ...s.v, k: 'gcal' } } : s)));
    } else { // Drive의 명단 시트를 가져다 놓음 — 참석자 칸이 시트를 보여줌
      const st = { id: 'gs:list', s: 'gg', d: '지금', a: 'Google 시트 — 참석자 명단', r: '연동됨 · 여기서 고치면 Drive에도 반영', conn: 'gsheet', v: SHEET };
      setCtxSteps([...steps, st]);
      const tgt = c.comps.find(x => /참석자/.test(x.t));
      setCtxComps(tgt ? c.comps.map(x => (x.id === tgt.id ? { ...x, from: st.id } : x)) : placeNew(c.comps, { id: 'c-sheet', t: '참석자명단', from: st.id, add: true }, 6, 4));
      setPick(st.id);
    }
  });
  const gen = () => later('todo', () => {
    const st = { id: 'gen:todo', s: 'bl', d: '지금', a: 'TODO 리스트', r: '재료 생성 — 노션처럼 불릿으로', gen: 'todo', v: TODO };
    setCtxSteps([...steps, st]);
    setCtxComps(placeNew(c.comps, { id: 'c-todo', t: 'TODO 리스트', from: st.id, add: true }, 6, 4));
    setPick(st.id);
  });
  const sub = st => (st.conn === 'gcal' ? 'Google 캘린더 · 연동됨' : st.conn === 'gsheet' ? 'Google Drive 시트 · 연동됨' : st.gen ? '재료 생성' : st.r);
  return (
    <div className="ap-ctxsplit">
      <div className="ap-parts">
        {steps.map(st => { const on = pick === st.id; return (
          <div key={st.id} className={'ap-part' + (on ? ' open' : '') + (st.conn ? ' conn' : '') + (st.gen ? ' gen' : '') + (onScr(st) ? ' scr' : '')}
            onContextMenu={e => { e.preventDefault(); setCm({ id: st.id, x: e.clientX, y: e.clientY }); }} title={onScr(st) ? '화면에 있어요 (초록 테두리) · 우클릭으로 빼기' : '화면에 없어요 · 우클릭으로 넣기'}>
            <div className="ap-parthw">
              <button className="ap-parth" onClick={() => setPick(on ? null : st.id)} onDoubleClick={() => setRen(st.id)} aria-expanded={on} title="누르면 펼치기 · 두 번 누르면 이름 고치기">
                <i className={'g5-s g5s-' + st.s}>{G5MARK[st.s] || ''}</i>
                <span><b>{st.a}</b>{sub(st) && <small>{sub(st)}</small>}</span>
                <em aria-hidden="true">{on ? '−' : '＋'}</em>
              </button>
            </div>
            {ren === st.id && <div className="ap-partren"><input className="ap-ren" autoFocus defaultValue={st.a} spellCheck="false" aria-label="이름 고치기" onBlur={e => { renameStep(st, e.currentTarget.value); setRen(null); }} onKeyDown={e => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === 'Escape') e.currentTarget.blur(); }} /></div>}
            {on && (st.v ? <div className="ap-partv"><StepView step={st} onEdit={edit(st)} /></div> : <p className="ap-bpnone">아직 비어 있어요 — ＋에서 찾거나 만들어요</p>)}
          </div>); })}
        <div className="ap-partadd">
          <button className={'ap-plusbtn' + (plus ? ' on' : '')} onClick={() => setPlus(p => !p)} aria-expanded={plus} title="연동 · 재료 생성 · 웹에서 찾기">{plus ? '−' : '＋'}</button>
          {plus && (
            <div className="ap-plusmenu" role="menu">
              <span className="ap-plusk">연동 <small>내 히스토리에 있음 · Google</small></span>
              {hasCal && !hasGcal && <button onClick={() => connect('gcal')} disabled={!!busy}><i className="ap-g">G</i><span><b>Google 캘린더</b><small>{busy === 'gcal' ? '연동 중…' : '일정 관리 — 캘린더 칸이 연동돼요'}</small></span></button>}
              {!hasSheet && <button onClick={() => connect('gsheet')} disabled={!!busy}><i className="ap-g">G</i><span><b>Google Drive 시트</b><small>{busy === 'gsheet' ? '가져오는 중…' : '참석자 명단 — 여기서 고치면 거기도 바뀌어요'}</small></span></button>}
              {hasGcal && hasSheet && <small className="ap-plusdone">둘 다 연동됐어요</small>}
              <span className="ap-plusk">재료 생성 <small>히스토리에 없어서 만들어요</small></span>
              {!hasTodo ? <button onClick={gen} disabled={!!busy}><i className="ap-g bl">≡</i><span><b>TODO 리스트</b><small>{busy === 'todo' ? '만드는 중…' : '노션처럼 불릿으로 — 실제 데이터를 입혀요'}</small></span></button> : <small className="ap-plusdone">만들었어요</small>}
              <span className="ap-plusk">찾기</span>
              <button onClick={() => { setPlus(false); openSrc('web', steps.length); }}><i className="ap-g web">🌐</i><span><b>웹에서 찾기</b><small>레거시 웹에서 가져와요</small></span></button>
            </div>
          )}
        </div>
      </div>
      {cm && (() => { const st = steps.find(x => x.id === cm.id); if (!st) return null; const close = () => setCm(null); return createPortal(<>
        <div className="ap-veil" style={{ position: 'fixed' }} onPointerDown={close} onContextMenu={e => { e.preventDefault(); close(); }} />
        <div className="ap-ctxm" style={{ position: 'fixed', left: cm.x, top: cm.y }} role="menu">
          <small>{st.a}</small>
          <button onClick={() => { toggleScr(st); close(); }}>{onScr(st) ? '화면에서 빼기 — 맥락엔 남아요' : '화면에 넣기'}</button>
          <button onClick={() => { setRen(st.id); close(); }}>이름 바꾸기</button>
        </div></>, document.body); })()}
      <aside className="mk-ctxview">
        <Blueprint mode="design" below={28} comps={c.comps} steps={steps} nav={purBullets().map(x => x.t)} title={c.guess} ctx={c} onChange={setCtxComps} picked={pick} onPick={(k, st) => st && setPick(st.id)} />
      </aside>
    </div>
  );
}

/* [00 맥락] 칸 — 맥락 확인에서 넘어온 걸음들. 여기서도 펼쳐 보고 · 빼고 · 사이 ＋에서 살릴 수 있음
   ＋ 소스 = 폴더 (12-14): 현실 폴더처럼 위에 카테고리 탭 · 몸통은 한편에 생략된 기록 + 크게 웹 · 앞뒤 걸음은 폴더 위아래에 보임 ·
   보드에 스크롤이 생기지 않게 몸통 높이를 맞춤 · 최소화하면 탭 줄만 남음 (웹은 보던 화면 그대로 유지) */
function CtxSlot({ M }) {
  const c = M.ctx;
  // 기록이 없는 맨손 선언(예: 크리스마스 케이크)이면 폴더가 '웹에서 찾기'로 열린 채 시작 — 디깅 화면이 곧 첫 화면
  // 검색(선언)으로 들어오면 관련 기록이 가장 먼저 — 폴더가 '관련 기록' 탭으로 열린 채 시작 (12-14)
  const [fo, setFo] = useState(() => (c.declared ? { g: c.steps.length, tab: 'omit', min: false } : c.steps.length ? null : { g: 0, tab: 'web', min: false })); // { g: 넣을 자리, tab: 'omit'|'web'|'make', min }
  const openSrc = (k, g) => setFo({ g, tab: c.declared ? 'omit' : k, min: false }); // ＋도 검색 진입이면 관련 기록부터
  const [pick, setPick] = useState(null); // 오른쪽에 크게 볼 걸음 (청사진이 있으면 = 왼쪽에서 펼친 컴포넌트)
  const [saved, setSaved] = useState(null); // 임시저장 시각
  const slot = useRef(null), bodyRef = useRef(null);
  useLayoutEffect(() => {
    const s = slot.current; if (!fo || !s) return;
    const board = s.closest('.mk-board'); if (!board) return;
    board.scrollTop = 0;
    const fit = () => {
      const hh = board.querySelector('.mk-board-h')?.offsetHeight || 0;
      const b = bodyRef.current, bh = b && !fo.min ? b.offsetHeight : 0;
      const others = s.offsetHeight - bh; // 폴더 몸통 빼고 칸이 차지하는 높이(헤더 · 앞뒤 걸음 · 탭 줄)
      let h = Math.max(260, board.clientHeight - hh - 50 - others);
      s.style.setProperty('--g5-fullh', h + 'px');
      const over = board.scrollHeight - board.clientHeight; // 그래도 넘치면 넘친 만큼 더 줄임 — 스크롤 0
      if (over > 0) s.style.setProperty('--g5-fullh', Math.max(260, h - over) + 'px');
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(board);
    return () => ro.disconnect();
  }, [fo]);
  if (!c.steps.length && !fo) return (
    <section className="mk-slot mk-ctxslot mk-ctxempty" style={{ '--c': '#2b2a27' }}>
      <header><b>맥락</b><span className="mk-sub">아직 이 목적과 닿는 기록이 없어요</span></header>
      <p className="mk-sub mk-ctxnote">“{c.guess}” — 만들면서 쌓이는 걸음이 여기에 남아요.</p>
      <Timeline steps={[]} extras={[]} flowLen={0} onChange={setCtxSteps} onSource={openSrc} />
    </section>
  );
  const g = fo?.g ?? 0;
  // 검색(선언)으로 들어왔으면 첫 탭 = '관련 기록' (선언 문장 기반) · 폴더에서 create면 '생략된 기록'
  const rel = !!c.declared;
  const relList = rel ? relatedOf(c.guess).filter(x => !c.steps.some(s => s.a === x.a)) : [];
  const cur = c.steps.find(x => x.id === pick) || c.steps.find(x => x.v) || c.steps[0];
  const left = (c.extras || []).filter(e => !c.steps.some(s => s.a === e.a)); // 블립이 생략한 기록
  const pool = [...(c.around?.before || []), ...(c.around?.after || [])].filter(x => !c.steps.some(s => s.a === x.a)); // 이 루트 앞뒤 기록
  const put = x => { setCtxSteps([...c.steps.slice(0, g), x, ...c.steps.slice(g)]); setFo(null); }; // 이 자리에 넣기
  const Om = ({ x, why, note, act, id }) => (
    <button className={'g5x-om' + (why ? '' : ' data')} onClick={() => put({ ...x, id })} title={act === '살리기' ? '누르면 이 걸음이 이 자리에 살아나요' : '이 기록을 이 자리에 넣어요'}>
      <i className={'g5-s g5s-' + x.s}>{G5MARK[x.s] || ''}</i>
      <span><b>{x.a}</b><em>{why || note || `${x.d} · 이 루트 밖 기록`}</em></span>
      <u>{act}</u>
    </button>
  );
  return (
    <section className={'mk-slot mk-ctxslot' + (fo ? ' mk-fo' : '') + (c.comps ? ' ap-ctx' : '')} style={{ '--c': '#2b2a27' }} ref={slot}>
      <header>
        {c.comps
          ? <><b>화면설계</b><span className="sp" /><button className={'mk-ch ap-save' + (saved ? ' ok' : '')} title="저장하고 맥락설계로 넘어가요" onClick={() => { setSaved(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })); setTimeout(() => { const i = coverList(getMake()).findIndex(x => x.id === 'check'); if (i >= 0) setFocus(i); }, 450); }}>{saved ? `✓ 임시저장 ${saved}` : '임시저장'}</button></>
          : <><b>맥락</b><span className="mk-sub">{c.t} — 걸음을 누르면 그때 본 콘텐츠가 펼쳐져요</span></>}
      </header>
      {fo ? (
        <div className="mk-webwrap">
          {/* 바로 앞 · 바로 뒤 걸음만 — 아낀 공간은 웹에 */}
          <NearRows steps={c.steps.slice(Math.max(0, g - 1), g)} cls="mk-webabove" />
          {/* 연 자리의 ＋가 −로 — 누르면 닫힘 (오른쪽 −·✕ 없음) */}
          <div className="g5x-gap on mk-fgap"><button className="g5x-plus" onClick={() => setFo(null)} aria-label="닫기" title="닫기"><span className="g5x-pc">−</span></button></div>
          <div className={'mk-folder' + (fo.tab === 'omit' ? ' first' : '') + (fo.min ? ' min' : '')}>
            <div className="mk-ftabs" role="tablist">
              {SRC_TABS.map(([k, t]) => (
                <button key={k} role="tab" aria-selected={fo.tab === k} className={'mk-ftab' + (fo.tab === k ? ' on' : '')} onClick={() => setFo(f => ({ ...f, tab: k, min: false }))}>
                  {k === 'omit' && rel ? '관련 기록' : t}{k === 'omit' && <em>{(rel ? relList : left).length}</em>}
                </button>
              ))}
            </div>
            <div className="mk-fbody" ref={bodyRef}>
              {fo.tab === 'omit' && (
                <div className="mk-fmain mk-fpool">
                  {rel
                    ? relList.map(x => <Om key={x.a} x={x} note={`${x.d} · ${x.src}`} act="넣기" id={'rl' + x.a} />)
                    : left.map(e => <Om key={e.a} x={e} why={e.why} act="살리기" id={'ex' + e.a} />)}
                  {!(rel ? relList : left).length && <small className="g5x-empty">{rel ? '관련 기록이 없어요' : '생략된 기록이 없어요'}</small>}
                </div>
              )}
              {/* 웹에서 찾기 = 레거시 웹 (12-14): 첫 화면 마인드맵(가운데 맥락 · 둘레 사이트) → 퍼지기 → 열면 그 사이트 페이지 그대로.
                  (이전 디깅 화면 DigPane은 파일로 남겨 둠) 탭을 오가거나 최소화해도 내려놓지 않음 */}
              <div className="mk-fmain" hidden={fo.tab !== 'web'}><LegacyWeb ctx={c} onPut={put} /></div>
              {fo.tab === 'hist' && (
                <div className="mk-fmain mk-fpool">
                  {pool.map(x => <Om key={x.a} x={x} act="넣기" id={'ar' + x.a} />)}
                  {!pool.length && <small className="g5x-empty">가져올 다른 기록이 없어요</small>}
                </div>
              )}
              {/* 재료 생성 = 창작 영역 (영상 · 이미지 · 음성) — 웹처럼 탭을 오가도 만든 것 유지 */}
              <div className="mk-fmain" hidden={fo.tab !== 'make'}><MatGen ctx={c} onPut={put} /></div>
            </div>
          </div>
          <NearRows steps={c.steps.slice(g, g + 1)} cls="mk-webbelow" />
        </div>
      ) : c.comps ? (
        <CtxParts c={c} openSrc={openSrc} pick={pick} setPick={setPick} />
      ) : (
        /* 콘텐츠를 누르면 오른쪽 빈 공간에 크게 (12-14) */
        <div className="mk-ctxsplit">
          <Timeline steps={c.steps} extras={c.extras || []} flowLen={c.flowLen} onChange={setCtxSteps} around={c.around}
            onSource={openSrc} onPick={f => setPick(f.id)} picked={cur?.id} />
          <aside className="mk-ctxview">
            {cur && (<>
              <header>
                <i className={'g5-s g5s-' + cur.s}>{G5MARK[cur.s] || ''}</i>
                <span><b>{cur.a}</b>{(cur.d || cur.r) && <small>{[cur.d, cur.r].filter(Boolean).join(' · ')}</small>}</span>
              </header>
              {cur.v ? <StepView step={cur} /> : <p className="mk-ctxview-none">아직 채워진 화면이 없어요 — 왼쪽 ＋로 웹에서 찾거나 재료를 생성해 채워요</p>}
            </>)}
          </aside>
        </div>
      )}
    </section>
  );
}

/* 생산화면 청사진 (12-15): 모든 웹 레이아웃의 공통점(상단바 로고·메뉴 · 본문 칸들 · 푸터)을 뼈대로 깔고, 칸만 내가 정하는 한 판.
   여러 플랫폼(카톡 · 문자 · 캘린더 · 메모 · 에이블리)이 웹처럼 한 화면이 되지만 구성은 내가 조작 — intention 줄은 상단바 메뉴로 계속 들어감.
   mode: sketch = intention '이것들을 넣으면 될까요?' 사각형(글자만)을 파워포인트처럼 끌어 옮기고 모서리로 크기(12칸 격자) ·
         data = 01 화면설계 · 02 맥락설계의 전체 화면 — 칸마다 실제 데이터 · live = Publish 뒤 나만의 웹 (칸을 누르면 그 컴포넌트 화면이 겹쳐 뜸) */
const LAY_COLS = 12, ROWS = 12, ART_W = 1200, ART_H = 800, BAR = 46, FOOT = 34, PAD = 12; // 화면은 고정 크기 (12-15) — 공간은 줌으로
const COLW = (ART_W - PAD * 2) / LAY_COLS, RH = (ART_H - BAR - FOOT - PAD * 2) / ROWS; // 98 × 58
const nameOf = (c, steps) => steps.find(s => s.id === c.from)?.a || c.t; // 왼쪽 맥락의 이름이 그대로 칸 이름
const kindOf = c => c.kind || 'comp';
const freeY = (cs, h) => Math.min(ROWS - h, cs.reduce((m, c) => Math.max(m, c.y + c.h), 0)); // 맨 아래 빈 줄 (화면 밖으로 못 나감)
// 새 칸 넣기 (12-15): 다른 컴포넌트 위에 절대 올리지 않음 — 남은 빈자리(위→아래, 왼→오)에 놓고, 원하는 크기가 없으면 더 작게라도 빈자리에.
// 빈자리가 하나도 없으면 가장 큰 컴포넌트를 반으로 나눠 그 반쪽에 넣음 (도형 · 타이틀은 배경이라 자리 계산에서 뺌)
const isComp = c => (c.kind || 'comp') === 'comp';
const spotFor = (cs, w, h) => {
  const comp = cs.filter(isComp);
  const free = (x, y, ww, hh) => !comp.some(c => x < c.x + c.w && c.x < x + ww && y < c.y + c.h && c.y < y + hh);
  const sizes = [[w, h], [w, 2], [Math.ceil(w / 2), h], [Math.ceil(w / 2), 2], [3, 2], [2, 2], [3, 1], [2, 1], [1, 1]];
  for (const [ww, hh] of sizes) for (let y = 0; y <= ROWS - hh; y++) for (let x = 0; x <= LAY_COLS - ww; x++) if (free(x, y, ww, hh)) return { x, y, w: ww, h: hh };
  return null;
};
const placeNew = (cs, el, w = 6, h = 3) => {
  const box = spotFor(cs, w, h);
  if (box) return [...cs, { ...el, ...box }];
  const big = cs.filter(isComp).filter(c => c.w > 1 || c.h > 1).sort((a, b) => b.w * b.h - a.w * a.h)[0];
  if (!big) return [...cs, { ...el, x: 0, y: 0, w: 1, h: 1 }];
  const wide = big.w * COLW >= big.h * RH; // 넓으면 좌우로, 높으면 위아래로 나눔
  const half = wide ? { w: Math.max(1, Math.floor(big.w / 2)) } : { h: Math.max(1, Math.floor(big.h / 2)) };
  const rest = wide ? { x: big.x + half.w, y: big.y, w: big.w - half.w, h: big.h } : { x: big.x, y: big.y + half.h, w: big.w, h: big.h - half.h };
  return [...cs.map(c => (c.id === big.id ? { ...c, ...half } : c)), { ...el, ...rest }];
};
const clampFit = cs => { const m = Math.max(1, ...cs.map(c => c.y + c.h)); if (m <= ROWS) return cs; const k = ROWS / m; return cs.map(c => ({ ...c, y: Math.floor(c.y * k), h: Math.max(1, Math.floor(c.h * k)) })); };
const FILLS = ['#f2f2f7', '#ffe8cc', '#dff3e4', '#e3ecff', '#fde2e7', '#1d1d1f'];
const SKELS = [
  ['two', '두 단', cs => { let y = 0; const rest = cs.slice(1).map(c => { const o = { ...c, x: 4, y, w: 8, h: 3 }; y += 3; return o; }); return [{ ...cs[0], x: 0, y: 0, w: 4, h: Math.max(3, y) }, ...rest]; }],
  ['cards', '카드', cs => cs.map((c, i) => ({ ...c, x: (i % 3) * 4, y: Math.floor(i / 3) * 3, w: 4, h: 3 }))],
  ['feat', '큰 것 하나', cs => { const rest = cs.slice(1); return [{ ...cs[0], x: 0, y: 0, w: 7, h: Math.max(4, rest.length * 2) }, ...rest.map((c, i) => ({ ...c, x: 7, y: i * 2, w: 5, h: 2 }))]; }],
  ['mag', '잡지', cs => cs.map((c, i) => (i === 0 ? { ...c, x: 0, y: 0, w: 12, h: 2 } : { ...c, x: ((i - 1) % 2) * 6, y: 2 + Math.floor((i - 1) / 2) * 3, w: 6, h: 3 }))],
];
// 블립추천 (12-15): 세 열 — 왼쪽 단톡방 위 · 메모 아래, 가운데 문자 위 · 더 넣은 맥락(음식 메뉴 …) 아래, 오른쪽 파티룩 위 · 캘린더 아래
const BLIP_REC = (cs, steps = []) => {
  const kd = c => { const v = steps.find(s => s.id === c.from)?.v; return !v ? 'etc' : v.k === 'chat' ? v.app : v.k; };
  const slots = { kakao: [0, 0, 4, 9], sms: [4, 0, 4, 9], look: [8, 0, 4, 8], memo: [0, 9, 4, 3], cal: [8, 8, 4, 4], gcal: [8, 8, 4, 4], etc: [4, 9, 4, 3] };
  const used = new Set();
  let out = cs.map(c => { const k = kd(c), sl = slots[k]; if (!sl || used.has(k)) return null; used.add(k); return { ...c, x: sl[0], y: sl[1], w: sl[2], h: sl[3] }; });
  const rest = cs.filter((c, i) => !out[i]);
  out = out.filter(Boolean);
  rest.forEach(c => { out = placeNew(out, c, 4, 3); });
  return cs.map(c => out.find(o => o.id === c.id));
};
const sameLay = (a, b) => a.length === b.length && a.every((c, i) => c.x === b[i].x && c.y === b[i].y && c.w === b[i].w && c.h === b[i].h);
// 공통 뼈대 고르기 — 작은 와이어프레임 넷 (intention 왼쪽 열). 도형 · 타이틀은 그대로 두고 컴포넌트만 재배치
function Skels({ comps, steps, onChange }) {
  const cs0 = comps.filter(c => kindOf(c) === 'comp'), rest = comps.filter(c => kindOf(c) !== 'comp');
  return (
    <div className="ap-skels" role="group" aria-label="뼈대">
      {[['blip', '블립추천', cs => BLIP_REC(cs, steps)], ...SKELS].map(([k, t, fn]) => { const cs = clampFit(fn(cs0)), R = Math.max(1, ...cs.map(c => c.y + c.h)); return (
        <button key={k} className={'ap-skel' + (sameLay(cs, cs0) ? ' on' : '') + (k === 'blip' ? ' rec' : '')} onClick={() => onChange([...cs, ...rest])} title={t}>
          <i className="ap-skelf"><u />{cs.map(c => <b key={c.id} style={{ left: `${(c.x / LAY_COLS) * 100}%`, top: `${(c.y / R) * 100}%`, width: `${(c.w / LAY_COLS) * 100}%`, height: `${(c.h / R) * 100}%` }} />)}</i>
          <small>{t}</small>
        </button>); })}
    </div>
  );
}
// 더 넣을 수 있는 것 — 누르면 화면의 빈자리에 칸이 생김 (다른 컴포넌트 위로는 안 올라감)
function MoreRow({ more, comps, onChange }) {
  const left = more.filter(t => !comps.some(c => c.t === t));
  const add = t => onChange(placeNew(comps, { id: 'c' + Date.now(), t, add: true }));
  if (!left.length) return null;
  return <div className="ap-laymore">{left.map(t => <button key={t} onClick={() => add(t)}>＋ {t}</button>)}</div>;
}
/* 말한 사람 필터 (12-15): 02 맥락설계 왼쪽 필터설계 맨 위에서 만들고 고침 — 예: '[이름]이 말한 것만 보기'.
   만든 필터를 단톡방 · 문자 칸에 적용하고 칸마다 [이름](파라미터)을 그 대화에 있는 사람 중에서 고름 → 그 칸 맨 위에 필터 칩이 뜨고, 켜면 그 사람 말만 보임.
   필터는 ctx.filters에 남아 화면설계 · 맥락설계 · 완성본 · 새창 모두 같은 상태 */
const SPK_ME = '나';
const speakersOf = v => (v?.k !== 'chat' ? [] : v.app === 'sms' ? [v.room, SPK_ME] : [...new Set(v.msgs.map(m => m[0]).filter(w => w !== 'me' && w !== 'them')), SPK_ME]);
const whoKey = (v, name) => (name === SPK_ME ? 'me' : v.app === 'sms' && name === v.room ? 'them' : name);
const batchim = w => { const ch = (w || '').trim().slice(-1).charCodeAt(0); return ch >= 0xac00 && ch <= 0xd7a3 ? (ch - 0xac00) % 28 > 0 : false; };
const fillName = (label, name) => label.replace(/\[이름\](이|가|은|는|을|를)?/g, (_, j) => name + (!j ? '' : (j === '이' || j === '가') ? (batchim(name) ? '이' : '가') : (j === '은' || j === '는') ? (batchim(name) ? '은' : '는') : (batchim(name) ? '을' : '를')));
// 칸 하나에 걸린 필터 → 칩 목록 + 걸러진 걸음
const chatFilter = (ctx, comp, step) => {
  const fs = (ctx?.filters || []).filter(f => f.apply?.[comp.id]?.p);
  if (!step?.v || step.v.k !== 'chat' || !fs.length) return { chips: [], step };
  const on = fs.filter(f => f.apply[comp.id].on).map(f => whoKey(step.v, f.apply[comp.id].p));
  const chips = fs.map(f => ({ id: f.id, label: fillName(f.label, f.apply[comp.id].p), on: !!f.apply[comp.id].on }));
  return { chips, step: on.length ? { ...step, v: { ...step.v, msgs: step.v.msgs.filter(m => on.includes(m[0])) } } : step };
};
const toggleChip = (ctx, compId, fid) => setCtxFilters((ctx.filters || []).map(f => (f.id === fid ? { ...f, apply: { ...f.apply, [compId]: { ...f.apply[compId], on: !f.apply[compId].on } } } : f)));
function FilterChips({ ctx, comp, chips }) {
  if (!chips.length) return null;
  return (
    <div className="ap-fchips" onPointerDown={e => e.stopPropagation()}>
      {chips.map(ch => <button key={ch.id} className={ch.on ? 'on' : ''} aria-pressed={ch.on} onClick={() => toggleChip(ctx, comp.id, ch.id)}><i>{ch.on ? '●' : '○'}</i>{ch.label}</button>)}
    </div>
  );
}
function SpeakerFilters({ c }) {
  const fs = c.filters || [];
  const chats = c.comps.filter(x => isComp(x) && c.steps.find(s => s.id === x.from)?.v?.k === 'chat');
  const [q, setQ] = useState('');
  const set = next => setCtxFilters(next);
  const patch = (id, p) => set(fs.map(f => (f.id === id ? { ...f, ...p } : f)));
  // 말로 쓴 기준 → 필터. '민호가 말한 것만 보기'처럼 이름이 있으면 [이름]으로 바꾸고 그 사람이 있는 대화 칸에 그 이름으로 걸어 둠
  const make = raw => {
    const t = raw.trim(); if (!t) return;
    const all = [...new Set(chats.flatMap(x => speakersOf(c.steps.find(s => s.id === x.from).v)))].sort((p, q2) => q2.length - p.length);
    const who = all.find(n => t.includes(n));
    const label = t.includes('[이름]') ? t : who ? t.replace(who, '[이름]').replace(/\[이름\](이|가)\s/, '[이름]이 ') : t;
    const apply = {};
    if (who) chats.forEach(x => { if (speakersOf(c.steps.find(s => s.id === x.from).v).includes(who)) apply[x.id] = { p: who, on: false }; });
    set([...fs, { id: 'f' + Date.now(), label, apply }]); setQ('');
  };
  return (
    <section className="ap-spk" aria-label="필터 만들기">
      {fs.map(f => (
        <div key={f.id} className="ap-fcard">
          <div className="ap-fname">
            <input key={f.label} defaultValue={f.label} spellCheck="false" aria-label="필터 이름" placeholder="[이름]이 말한 것만 보기"
              onBlur={e => { const v = e.currentTarget.value.trim(); if (v && v !== f.label) patch(f.id, { label: v }); }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} />
            <button className="x" onClick={() => set(fs.filter(x => x.id !== f.id))} aria-label="필터 지우기">×</button>
          </div>
          <small className="ap-fk">적용할 곳 · [이름]은 칸마다 그 대화에 있는 사람</small>
          {chats.map(x => { const st = c.steps.find(s => s.id === x.from), a = f.apply[x.id], names = speakersOf(st.v); return (
            <div key={x.id} className={'ap-frowf' + (a ? ' on' : '')}>
              <input type="checkbox" checked={!!a} aria-label={nameOf(x, c.steps) + '에 적용'} onChange={() => { const ap = { ...f.apply }; if (a) delete ap[x.id]; else ap[x.id] = { p: names[0], on: false }; patch(f.id, { apply: ap }); }} />
              <i className={'g5-s g5s-' + st.s}>{G5MARK[st.s] || ''}</i>
              <span className="nm">{nameOf(x, c.steps)}</span>
              {a && <select value={a.p} aria-label="[이름]" onChange={e => patch(f.id, { apply: { ...f.apply, [x.id]: { ...a, p: e.target.value } } })}>{names.map(n => <option key={n} value={n}>{n}</option>)}</select>}
              {a && <em>칸 위 칩: {fillName(f.label, a.p)}</em>}
            </div>); })}
          {!chats.length && <small className="ap-fnone">적용할 수 있는 대화 칸이 없어요</small>}
        </div>
      ))}
      <form className="ap-fmake" onSubmit={e => { e.preventDefault(); make(q); }}>
        <b>필터 만들기</b>
        <div className="ap-fmakein">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="기준을 말해주세요 — 예: 민호가 말한 것만 보기" spellCheck="false" aria-label="필터 기준" />
          <button type="submit" disabled={!q.trim()} aria-label="만들기">↑</button>
        </div>
      </form>
    </section>
  );
}

/* 대화 칸 (12-15): 단톡방 · 문자는 스크롤 없이 대화 전체를 길게 — 내가 설계한 칸 크기에 맞춰 통째로 줄여 넣음 (폭은 칸에 꽉) */
function FitView({ step }) {
  const box = useRef(null), inner = useRef(null);
  useLayoutEffect(() => {
    const b = box.current, el = inner.current; if (!b || !el) return;
    const fit = () => {
      const W = b.clientWidth, H = b.clientHeight; if (!W || !H) return;
      let k = 1;
      for (let n = 0; n < 5; n++) { el.style.width = W / k + 'px'; const nk = Math.min(1, H / el.scrollHeight); if (Math.abs(nk - k) < .004) { k = nk; break; } k = nk; }
      el.style.width = W / k + 'px'; el.style.transform = `scale(${k})`;
    };
    fit(); const ro = new ResizeObserver(fit); ro.observe(b);
    return () => ro.disconnect();
  }, [step]);
  return <div className="ap-fit" ref={box}><div className="ap-fiti" ref={inner}><StepView step={step} /></div></div>;
}
/* 청사진 — 고정 화면(1200×800)을 줌으로 맞춤. 칸은 12×12 격자에 스냅.
   mode: sketch = intention (글자만, 끌기 · 삼각형으로 크기) · design = 01 화면설계 (피그마처럼: 컴포넌트 추가 · 도형 · 타이틀 · 크기 조절, 안의 데이터는 그대로 조작) ·
         data = 02 전체 화면 · live = Publish 뒤 (칸을 누르면 그 컴포넌트 화면). 요소 종류: comp(걸음 데이터) · shape(사각형/원) · text(타이틀) */
function Blueprint({ mode, comps, steps = [], nav = [], title, ctx, onChange, picked, onPick, below }) { // below = 아래에 남길 px — 있으면 화면 높이를 남은 공간까지 늘림
  const sketch = mode === 'sketch', design = mode === 'design', editable = sketch || design, live = mode === 'live';
  const wrap = useRef(null), moved = useRef(false);
  const [fitK, setFitK] = useState(.6);
  const [artH, setArtH] = useState(ART_H); // 화면 높이 — fill이면 보드 아래 여백까지 (폭 1200은 그대로)
  const [zoom, setZoom] = useState(null); // null = 맞춤
  const [drag, setDrag] = useState(null); // { id, mode: 'move' | 'size', x0, y0, ox, oy, ow, oh }
  const [sel, setSel] = useState(null); // 고른 요소
  const [edit, setEdit] = useState(null); // 타이틀 글 고치는 중
  const [over, setOver] = useState(null); // live: 겹쳐 뜬 컴포넌트 id
  const [ctxm, setCtxm] = useState(null); // 우클릭 메뉴 { id, x, y }
  const [draw, setDraw] = useState(null); // design: 빈 곳 드래그로 그리는 칸 { x0, y0, x, y, w, h, done }
  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return;
    const board = el.closest('.mk-board');
    const f = () => {
      const fk = Math.min(1, (el.clientWidth - 2) / ART_W); setFitK(fk);
      if (below == null || !board) return;
      const br = board.getBoundingClientRect(), top = el.getBoundingClientRect().top - br.top + board.scrollTop;
      const avail = board.clientHeight - top - below;
      setArtH(Math.max(ART_H, Math.round(avail / (fk * .9))));
    };
    f(); const ro = new ResizeObserver(f); ro.observe(el); if (board) ro.observe(board);
    return () => ro.disconnect();
  }, [below]);
  const rh = (artH - BAR - FOOT - PAD * 2) / ROWS; // 한 줄 높이
  const k = zoom ?? fitK * .9; // 처음부터 100%가 아니라 90%로
  const stepOf = c => steps.find(s => s.id === c.from);
  const down = (e, c, m) => { if (!editable || e.button) return; e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); moved.current = false; setSel(c.id); setDrag({ id: c.id, mode: m, x0: e.clientX, y0: e.clientY, ox: c.x, oy: c.y, ow: c.w, oh: c.h }); };
  const move = e => {
    if (!drag) return;
    const dx = Math.round((e.clientX - drag.x0) / (COLW * k)), dy = Math.round((e.clientY - drag.y0) / (rh * k));
    if (dx || dy) moved.current = true;
    onChange(comps.map(c => {
      if (c.id !== drag.id) return c;
      if (drag.mode === 'move') return { ...c, x: Math.max(0, Math.min(LAY_COLS - c.w, drag.ox + dx)), y: Math.max(0, Math.min(ROWS - c.h, drag.oy + dy)) };
      return { ...c, w: Math.max(1, Math.min(LAY_COLS - c.x, drag.ow + dx)), h: Math.max(1, Math.min(ROWS - c.y, drag.oh + dy)) };
    }));
  };
  const up = () => setDrag(null);
  // 빈 화면을 끌어서 칸을 그림 → 놓으면 무엇을 채울지(컴포넌트 · 사각형 · 원 · 타이틀) 고르는 메뉴
  const gridPt = (e, el) => { const r = el.getBoundingClientRect(); return { cx: Math.max(0, Math.min(LAY_COLS, (e.clientX - r.left) / (COLW * k))), cy: Math.max(0, Math.min(ROWS, (e.clientY - r.top) / (rh * k))) }; };
  const drawBox = (a, b) => { const x = Math.floor(Math.min(a.cx, b.cx)), y = Math.floor(Math.min(a.cy, b.cy)); return { x, y, w: Math.max(1, Math.min(LAY_COLS - x, Math.ceil(Math.max(a.cx, b.cx)) - x)), h: Math.max(1, Math.min(ROWS - y, Math.ceil(Math.max(a.cy, b.cy)) - y)) }; };
  const drawDown = e => { if (!design || e.button || e.target !== e.currentTarget) return; e.preventDefault(); e.stopPropagation(); setSel(null); e.currentTarget.setPointerCapture?.(e.pointerId); const p = gridPt(e, e.currentTarget); setDraw({ a: p, ...drawBox(p, p) }); };
  const drawMove = e => { if (!draw || draw.done) return; const p = gridPt(e, e.currentTarget); setDraw(d => d && ({ ...d, ...drawBox(d.a, p) })); };
  const drawUp = () => { if (draw && !draw.done) setDraw(d => ({ ...d, done: true })); };
  const fill = el => { // 그린 칸이 다른 컴포넌트와 겹치면 그 크기로 빈자리를 찾아 넣음
    const { x, y, w, h } = draw, id = (el.kind || 'c') + Date.now(), it = { id, ...el };
    const over = isComp(it) && comps.filter(isComp).some(c => x < c.x + c.w && c.x < x + w && y < c.y + c.h && c.y < y + h);
    onChange(over ? placeNew(comps, it, w, h) : [...comps, { ...it, x, y, w, h }]); setSel(id); setDraw(null);
  };
  const remove = id => { onChange(comps.filter(c => c.id !== id)); setSel(null); };
  const patch = (id, p) => onChange(comps.map(c => (c.id === id ? { ...c, ...p } : c)));
  // 이름은 양쪽이 같이: 걸음이 있으면 걸음 이름(왼쪽 맥락도 바뀜), 없으면 칸 이름
  const rename = (c, name) => { const v = name.trim(); if (!v || v === nameOf(c, steps)) return; if (c.from && steps.some(x => x.id === c.from)) setCtxSteps(steps.map(x => (x.id === c.from ? { ...x, a: v } : x))); else patch(c.id, { t: v }); };
  const dup = c => { const { x: _x, y: _y, w, h, ...rest } = c; onChange(isComp(c) ? placeNew(comps, { ...rest, id: 'c' + Date.now() }, w, h) : [...comps, { ...c, id: 'c' + Date.now(), y: freeY(comps, h) }]); };
  const onCtx = (e, c) => { if (!editable) return; e.preventDefault(); e.stopPropagation(); const r = wrap.current.getBoundingClientRect(); setSel(c.id); setCtxm({ id: c.id, x: e.clientX - r.left, y: e.clientY - r.top }); };
  const unused = steps.filter(s => !comps.some(c => c.from === s.id));
  // 컴포넌트는 서로 겹칠 수 없음 (A 위에 B 불가) — 겹친 것은 빨갛게 표시 (도형 · 타이틀은 배경이라 제외)
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const cps = comps.filter(c => kindOf(c) === 'comp');
  const clash = new Set(cps.flatMap(a => cps.filter(b => b.id !== a.id && hits(a, b)).length ? [a.id] : []));
  const ov = over && comps.find(c => c.id === over);
  const navs = nav.filter(t => t !== title); // 로고(제목)와 같은 줄은 메뉴에 두 번 안 띄움
  const zoomTo = v => setZoom(Math.max(.3, Math.min(1.5, Math.round(v * 10) / 10)));
  return (
    <div className={'ap-lay ap-' + mode} ref={wrap}>
      <div className="ap-layscroll" onPointerDown={() => editable && setSel(null)}>
        {/* 줌은 내 화면 영역 안 오른쪽 위 */}
        <div className="ap-laysize" style={{ width: ART_W * k, height: artH * k }}>
          <div className="ap-zoom" onPointerDown={e => e.stopPropagation()}><button onClick={() => zoomTo(k - .1)} aria-label="축소">−</button><button onClick={() => setZoom(null)} title="90%로">{Math.round(k * 100)}%</button><button onClick={() => zoomTo(k + .1)} aria-label="확대">＋</button></div>
          <div className="ap-layframe" style={{ width: ART_W, height: artH, transform: `scale(${k})` }}>
            {/* 공통 뼈대 ① 상단바: 로고 = 제목 · 메뉴 = intention 줄들 */}
            <div className="ap-laybar"><b>{title}</b>{navs.map(t => <em key={t}>{t}</em>)}<i>{live ? 'blip.app' : '내 화면'}</i></div>
            {/* ② 본문 칸들 (12×12 격자) */}
            <div className={'ap-laygrid' + (editable ? ' grid' : '') + (design ? ' draw' : '')} style={{ height: ROWS * rh }} onPointerDown={drawDown}
              onPointerMove={editable ? e => { move(e); drawMove(e); } : undefined} onPointerUp={editable ? () => { up(); drawUp(); } : undefined} onPointerCancel={editable ? () => { up(); drawUp(); } : undefined}>
              {draw && <div className="ap-drawbox" style={{ left: draw.x * COLW, top: draw.y * rh, width: draw.w * COLW - 8, height: draw.h * rh - 8 }} />}
              {draw?.done && (
                <div className="ap-drawm" style={draw.y + draw.h > ROWS / 2 ? { left: Math.min(draw.x * COLW, ART_W - 300), top: draw.y * rh - 4, transform: 'translateY(-100%)' } : { left: Math.min(draw.x * COLW, ART_W - 300), top: (draw.y + draw.h) * rh + 4 }} onPointerDown={e => e.stopPropagation()} role="menu">
                  <small>여기에 채울 것</small>
                  {unused.map(st => <button key={st.id} onClick={() => fill({ t: st.a, from: st.id })}><i className={'g5-s g5s-' + st.s}>{G5MARK[st.s] || ''}</i>{st.a}</button>)}
                  <button onClick={() => fill({ t: '새 컴포넌트', add: true })}><span className="n">＋</span>빈 컴포넌트</button>
                  <div className="ap-drawk">
                    <button onClick={() => fill({ kind: 'shape', shape: 'rect', fill: FILLS[0] })}>▭ 사각형</button>
                    <button onClick={() => fill({ kind: 'shape', shape: 'circle', fill: FILLS[1] })}>○ 원</button>
                    <button onClick={() => fill({ kind: 'text', text: '타이틀', size: 'm' })}><b>T</b> 타이틀</button>
                    <button className="x" onClick={() => setDraw(null)} aria-label="취소">×</button>
                  </div>
                </div>
              )}
              {comps.map((c, i) => {
                const kind = kindOf(c), st = stepOf(c), hit = picked && st && st.id === picked, on = editable && sel === c.id;
                const style = { left: c.x * COLW, top: c.y * rh, width: c.w * COLW - 8, height: c.h * rh - 8 };
                const grip = editable && <span className="rs" onPointerDown={e => down(e, c, 'size')} aria-hidden="true" />; // 오른쪽 아래 직각삼각형 = 크기 조절
                const insp = on && design && (
                  <div className="ap-insp" onPointerDown={e => e.stopPropagation()}>
                    {kind === 'shape' && FILLS.map(f => <button key={f} className={'sw' + (c.fill === f ? ' on' : '')} style={{ background: f }} onClick={() => patch(c.id, { fill: f })} aria-label="색" />)}
                    {kind === 'shape' && <button onClick={() => patch(c.id, { shape: c.shape === 'rect' ? 'circle' : 'rect' })} title="모양 바꾸기">{c.shape === 'rect' ? '○' : '▭'}</button>}
                    {kind === 'text' && ['s', 'm', 'l'].map(z => <button key={z} className={(c.size || 'm') === z ? 'on' : ''} onClick={() => patch(c.id, { size: z })}>{z.toUpperCase()}</button>)}
                    <button className="x" onClick={() => remove(c.id)} aria-label="빼기">×</button>
                  </div>
                );
                if (kind === 'shape') return (
                  <div key={c.id} className={'ap-el ap-shape ' + c.shape + (on ? ' on' : '')} style={{ ...style, background: c.fill }} onPointerDown={e => down(e, c, 'move')} onContextMenu={e => onCtx(e, c)}>{insp}{grip}</div>
                );
                if (kind === 'text') return (
                  <div key={c.id} className={'ap-el ap-text ' + (c.size || 'm') + (on ? ' on' : '')} style={style} onPointerDown={e => { if (edit !== c.id) down(e, c, 'move'); }} onDoubleClick={() => editable && setEdit(c.id)} onContextMenu={e => onCtx(e, c)}>
                    {edit === c.id
                      ? <input autoFocus defaultValue={c.text} spellCheck="false" aria-label="타이틀" onPointerDown={e => e.stopPropagation()} onBlur={e => { patch(c.id, { text: e.currentTarget.value }); setEdit(null); }} onKeyDown={e => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === 'Escape') e.currentTarget.blur(); }} />
                      : <span>{c.text}</span>}
                    {insp}{grip}
                  </div>
                );
                const name = nameOf(c, steps);
                const cls = 'ap-comp' + (drag?.id === c.id ? ' drag' : '') + (c.add ? ' add' : '') + (hit ? ' hit' : '') + (on ? ' on' : '') + (clash.has(c.id) ? ' clash' : '');
                const nameEl = edit === c.id // 이름 고치기: 두 번 누르거나 우클릭 → 왼쪽 맥락 이름도 같이 바뀜
                  ? <input className="ap-ren" autoFocus defaultValue={name} spellCheck="false" aria-label="이름 고치기" onPointerDown={e => e.stopPropagation()} onBlur={e => { rename(c, e.currentTarget.value); setEdit(null); }} onKeyDown={e => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === 'Escape') e.currentTarget.blur(); }} />
                  : <span className="t" onDoubleClick={() => editable && setEdit(c.id)} title={editable ? '두 번 누르면 이름을 고쳐요' : undefined}>{name}</span>;
                if (sketch) return (
                  <div key={c.id} className={cls} style={style} onPointerDown={e => down(e, c, 'move')} onContextMenu={e => onCtx(e, c)} title={clash.has(c.id) ? '겹쳐 있어요 — 컴포넌트는 서로 위에 올 수 없어요' : '끌어서 옮기기 · 오른쪽 아래 삼각형으로 크기 · 우클릭으로 더'}>
                    {clash.has(c.id) && <b className="ap-clash">겹침</b>}
                    <span className="n">{i + 1}</span>{nameEl}
                    <button className="x" onPointerDown={e => e.stopPropagation()} onClick={() => remove(c.id)} aria-label="이 컴포넌트 빼기">×</button>
                    {grip}
                  </div>
                );
                return ( // design · data · live: 칸마다 실제 데이터. 머리를 끌면 옮김 · 머리를 누르면 고름 (안의 재구성은 그대로 조작)
                  <div key={c.id} className={cls} style={style} role={live ? 'button' : undefined} title={live ? '누르면 이 컴포넌트 화면' : undefined}
                    onClickCapture={live ? e => { if (e.target.closest('.ap-fchips')) return; e.stopPropagation(); setOver(c.id); } : undefined} onContextMenu={e => onCtx(e, c)}>
                    {clash.has(c.id) && <b className="ap-clash">겹침 — 위에 올 수 없어요</b>}
                    <header className="ap-ctab" onPointerDown={e => down(e, c, 'move')} onClick={() => { if (!moved.current) onPick?.(c, st); }}>
                      <span className="n">{i + 1}</span>{nameEl}{st && <i className={'g5-s g5s-' + st.s}>{G5MARK[st.s] || ''}</i>}
                    </header>
                    {st?.v ? (() => { const fv = chatFilter(ctx, c, st); return (
                      <div className={'ap-bpd' + (fv.chips.length ? ' hasf' : '')}>
                        <FilterChips ctx={ctx} comp={c} chips={fv.chips} />
                        {st.v.k === 'chat' ? <div className="ap-bpdb"><FitView step={fv.step} /></div> : <StepView step={st} />}
                      </div>); })() : <p className="ap-bpnone" role="button" onPointerDown={e => e.stopPropagation()} onClick={() => (design ? setOver(c.id) : onPick?.(c, st))}>아직 비어 있어요 › 누르면 웹에서 찾아요</p>}
                    {insp}{grip}
                  </div>
                );
              })}
            </div>
            {/* ③ 푸터 */}
            <div className="ap-layfoot">{live ? `blip.app/${title}` : '푸터'}</div>
          </div>
        </div>
      </div>
      {/* 컴포넌트 우클릭 (12-15): 조작할 수 있는 것들 — 빈칸선언 대신 얹어 보는 UX */}
      {ctxm && (() => {
        const c = comps.find(x => x.id === ctxm.id); if (!c) return null;
        const kind = kindOf(c), close = () => setCtxm(null);
        const it = (t, fn, cls) => <button key={t} className={cls} onClick={() => { fn(); close(); }}>{t}</button>;
        return (<>
          <div className="ap-veil" onPointerDown={close} onContextMenu={e => { e.preventDefault(); close(); }} />
          <div className="ap-ctxm" role="menu" style={{ left: ctxm.x, top: ctxm.y }} onPointerDown={e => e.stopPropagation()}>
            <small>{kind === 'comp' ? nameOf(c, steps) : kind === 'shape' ? (c.shape === 'rect' ? '사각형' : '원') : '타이틀'}</small>
            {kind === 'comp' && it('이름 바꾸기', () => setEdit(c.id))}
            {kind === 'text' && it('글 고치기', () => setEdit(c.id))}
            {kind === 'comp' && !sketch && it('이 컴포넌트 화면 열기', () => setOver(c.id))}
            {kind === 'comp' && it(c.w === LAY_COLS ? '폭 절반으로' : '가로 꽉 채우기', () => patch(c.id, c.w === LAY_COLS ? { w: 6 } : { x: 0, w: LAY_COLS }))}
            {kind === 'shape' && it('색 바꾸기', () => patch(c.id, { fill: FILLS[(FILLS.indexOf(c.fill) + 1) % FILLS.length] }))}
            {kind === 'shape' && it(c.shape === 'rect' ? '원으로' : '사각형으로', () => patch(c.id, { shape: c.shape === 'rect' ? 'circle' : 'rect' }))}
            {kind === 'text' && it('크기 바꾸기', () => patch(c.id, { size: { s: 'm', m: 'l', l: 's' }[c.size || 'm'] }))}
            {it('맨 앞으로', () => onChange([...comps.filter(x => x.id !== c.id), c]))}
            {it('복제', () => dup(c))}
            {it(kind === 'comp' && c.from ? '화면에서 빼기 — 맥락엔 남아요' : '빼기', () => remove(c.id), 'dg')}
          </div>
        </>);
      })()}
      {ov && createPortal( // 보드 안은 transform이 있어 fixed가 어긋남 — body에 띄움
        <div className="ap-over" onClick={() => setOver(null)}>
          <div className={'ap-overbox' + (stepOf(ov)?.v ? '' : ' ap-winbox')} onClick={e => e.stopPropagation()}>
            <WinHead name={nameOf(ov, steps)} onPrev={() => setOver(winStep(comps, ov.id, -1))} onNext={() => setOver(winStep(comps, ov.id, 1))} onClose={() => setOver(null)} />
            <CompScreen key={ov.id} comp={ov} step={stepOf(ov)} c={ctx} onDone={() => setOver(null)} />
          </div>
        </div>, document.body
      )}
    </div>
  );
}

/* 새창 머리 (12-15): 컴포넌트 이름을 가운데, 양옆 ‹ › 로 화면의 다른 컴포넌트로 넘어감 · 오른쪽 끝 닫기 */
const winList = cs => cs.filter(isComp);
const winStep = (cs, id, d) => { const l = winList(cs), i = l.findIndex(x => x.id === id); return l[(i + d + l.length) % l.length]?.id; };
function WinHead({ name, sub, onPrev, onNext, onClose }) {
  return (
    <header className="ap-winh">
      <span />
      <div className="ap-winnav">
        <button onClick={onPrev} aria-label="이전 컴포넌트">‹</button>
        <span className="ap-wint"><b>{name}</b>{sub && <small>{sub}</small>}</span>
        <button onClick={onNext} aria-label="다음 컴포넌트">›</button>
      </div>
      <button className="x" onClick={onClose} aria-label="닫기">×</button>
    </header>
  );
}

/* 컴포넌트 화면 (12-15): 그 컴포넌트가 보여줄 콘텐츠 — 파티룩이면 카테고리 + 상품 페이지 캐러셀 · 시트/todo면 고칠 수 있게 ·
   비었으면(화면설계에서 추가한 예산 · 음식 메뉴 정하기 …) 디깅 브라우저 — 찾은 화면을 넣으면 컴포넌트 이름은 그대로, 출처가 작게 */
function CompScreen({ comp, step, c, onDone, scene }) {
  if (step?.v) { const fv = chatFilter(c, comp, step); return <div className="ap-cs"><FilterChips ctx={c} comp={comp} chips={fv.chips} /><StepView step={fv.step} onEdit={fv.step === step ? v => setCtxSteps(c.steps.map(s => (s.id === step.id ? { ...s, v } : s))) : undefined} /></div>; }
  const name = nameOf(comp, c.steps);
  const put = x => { const st = { ...x, a: name, r: [x.a, x.r].filter(Boolean).join(' · ') }; setCtxSteps([...c.steps, st]); setCtxComps(c.comps.map(k => (k.id === comp.id ? { ...k, from: st.id } : k))); onDone?.(); };
  return <div className="ap-cs ap-csdig"><WebWin key={scene ?? 'web'} name={name} onPut={put} scene={scene} /></div>;
}

/* 02 맥락설계 (12-15): 화면설계에서 만든 전체 화면이 보이고, 오른쪽 위 드롭다운에 컴포넌트 이름들 —
   고르면 그 컴포넌트 화면과 거기서 보여줄 콘텐츠(파티룩 = DJ복장 · 파티복장, 상품 페이지를 옆으로 넘김) · Publish = 나만의 웹 */
function CtxDesignSlot({ M }) {
  const c = M.ctx, nav = purBullets().map(x => x.t);
  const [sel, setSel] = useState(null); // 고른 컴포넌트 id · null = 전체 화면
  const [dd, setDd] = useState(false);
  const [scene, setScene] = useState(0); // 예산 컴포넌트: ‹ › = 같은 타이틀 · 다른 웹 화면 (SCENES)
  useEffect(() => setScene(0), [sel]);
  const [win, setWin] = useState(false); // 새창으로 열었는지 (빈 컴포넌트를 눌러서) — 새창 안에서 ‹ › 로 넘겨도 새창 유지
  const comp = c.comps.find(x => x.id === sel);
  const step = comp && c.steps.find(s => s.id === comp.from);
  const dig = !!comp && (win || !step?.v); // 비어 있는 컴포넌트 → 새창(모달)으로 디깅 브라우저, 뒤에는 전체 화면 그대로
  const empty = x => !c.steps.find(s => s.id === x.from)?.v;
  return (
    <section className="mk-slot ap-slot ap-screen" style={{ '--c': '#2b2a27' }}>
      <header>
        <b>맥락설계</b>
        <span className="mk-sub">{comp ? `${nameOf(comp, c.steps)} — 이 화면에서 보여줄 것들` : `${c.guess} — 전체 화면 · 오른쪽 위에서 컴포넌트를 골라요`}</span>
        <span className="sp" />
        <div className="ap-dd">
          <button className={'ap-ddb' + (dd ? ' on' : '')} onClick={() => setDd(d => !d)} aria-expanded={dd} aria-haspopup="menu">{comp ? nameOf(comp, c.steps) : '전체 화면'}<i>▾</i></button>
          {dd && (<>
            <div className="ap-veil" onClick={() => setDd(false)} />
            <div className="ap-ddm" role="menu">
              <button className={!sel ? 'on' : ''} onClick={() => { setSel(null); setWin(false); setDd(false); }}>전체 화면</button>
              {c.comps.map((x, i) => kindOf(x) === 'comp' && <button key={x.id} className={sel === x.id ? 'on' : ''} onClick={() => { setSel(x.id); setWin(false); setDd(false); }}><span className="n">{i + 1}</span>{nameOf(x, c.steps)}{empty(x) && <em className="ap-ddnone">비어 있음 · 디깅</em>}</button>)}
            </div>
          </>)}
        </div>
      </header>
      <div className="ap-ctxsplit ap-filtsplit">
        {/* 필터설계 (12-15): 필터 컴포넌트 미리보기(일정 · 시간 · 금액 · 인원) + 말로 기준 만들기 */}
        <FilterDesign bottom={<SpeakerFilters c={c} />} />
        <div className="ap-filtr">
          {comp && !dig
            ? <CompScreen comp={comp} step={step} c={c} />
            : <Blueprint mode="data" below={120} comps={c.comps} steps={c.steps} nav={nav} title={c.guess} ctx={c} onChange={setCtxComps} onPick={(k, st) => { setSel(k.id); setWin(!st?.v); }} />}
        </div>
      </div>
      {!(comp && !dig) && <button className="g5-create ap-create ap-pub" onClick={() => publishWeb(true)}>{M.pub ? '> publish 다시' : '> publish'}</button>}
      {dig && createPortal( // 새창(모달) 브라우저 — 넣으면 닫히고 전체 화면의 그 칸이 채워짐
        <div className="ap-over" onClick={() => { setSel(null); setWin(false); }}>
          <div className="ap-overbox ap-winbox" onClick={e => e.stopPropagation()}>
            {(() => {
              const nm = nameOf(comp, c.steps), deck = BUDGET.test(nm), go = d => (deck ? setScene(s => (s + d + SCENES.length) % SCENES.length) : (setWin(true), setSel(winStep(c.comps, comp.id, d))));
              return (<>
                <WinHead name={nm} sub={deck ? SCENES[scene].t : null} onPrev={() => go(-1)} onNext={() => go(1)} onClose={() => { setSel(null); setWin(false); }} />
                <CompScreen key={comp.id} comp={comp} step={step} c={c} scene={deck ? scene : undefined} onDone={() => { setSel(null); setWin(false); }} />
              </>);
            })()}
          </div>
        </div>, document.body)}
    </section>
  );
}

/* 03 완성본 (12-15): 맥락설계에서 publish하면 생김 — 설계한 화면을 전체보기로 (칸을 누르면 그 컴포넌트 화면이 새창으로) */
function FinalSlot({ M }) {
  const c = M.ctx;
  return (
    <section className="mk-slot ap-slot ap-final" style={{ '--c': '#2b2a27' }}>
      <header><b>완성본</b><span className="mk-sub">{c.guess}</span><span className="sp" /><button className="mk-ch" onClick={() => publishWeb(false)}>다시 고치기</button></header>
      <Blueprint mode="live" below={24} comps={c.comps} steps={c.steps} nav={purBullets().map(x => x.t)} title={c.guess} ctx={c} onChange={setCtxComps} />
    </section>
  );
}

/* intention 상세정보 입력 (12-15): 불릿 글자가 아니라 고칠 수 있는 입력 칸을 가진 컴포넌트 — 보면 여기서 조작할 의지가 생기게.
   목적 · 의도 줄(purBullets) + 히스토리에서 미리 채운 항목(detail: 언제 · 어디서 · 누구랑 …) + ＋ 항목 · 직접 의도 */
function IntentForm({ c, lines, onLine, onDel, onAdd, onSave }) {
  const det = c.detail || [];
  // 저장 (12-15): 값이 달라진 채 저장하면 그 값으로 맥락 · 뒷단 화면 · 콘텐츠를 다시 불러옴
  const sig = JSON.stringify([lines.map(x => x.t), det]);
  const [base, setBase] = useState(sig); // 마지막으로 저장한 값
  const [st, setSt] = useState(null); // null | 'busy' | '저장 시각'
  const dirty = sig !== base;
  const [want, setWant] = useState(0); // 저장을 누름 → 입력 칸 블러가 반영된 다음 렌더에서 저장
  useEffect(() => { if (want) save(); }, [want]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    if (st === 'busy') return;
    if (!dirty) { setSt(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })); return; }
    setSt('busy'); onSave?.(true);
    setTimeout(() => { setBase(sig); setSt(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })); onSave?.(false); }, 1200);
  };
  const set = next => setCtxDetail(next);
  const commit = e => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === 'Escape') e.currentTarget.blur(); };
  return (
    <div className="ap-form">
      <header>
        <b>{c.guess} 상세정보 입력</b><small>이것을 기반으로 데이터를 더 불러올거에요</small>
        <button className={'ap-fsave' + (dirty ? ' dirty' : '') + (st === 'busy' ? ' busy' : '')} onMouseDown={e => e.preventDefault()} onClick={() => { document.activeElement?.blur?.(); setWant(w => w + 1); }}>
          {st === 'busy' ? '불러오는 중…' : dirty ? '저장' : st ? `✓ 저장됨 ${st}` : '저장'}
        </button>
      </header>
      {lines.map((x, i) => (
        <div key={x.id} className="ap-frow">
          <span className="k">{i === 0 ? '목적' : '의도'}</span>
          <input key={x.t} defaultValue={x.t} spellCheck="false" aria-label="의도" onKeyDown={commit}
            onBlur={e => { const v = e.currentTarget.value.trim(); if (v && v !== x.t) onLine(x, v); }} />
          <button className="x" onClick={() => onDel(x)} aria-label="이 줄 빼기">×</button>
        </div>
      ))}
      {det.map(([k, v], i) => (
        <div key={i} className="ap-frow">
          <input className="k" defaultValue={k} placeholder="항목" spellCheck="false" aria-label="항목" onKeyDown={commit}
            onBlur={e => { const nv = e.currentTarget.value; if (nv !== k) set(det.map((d, j) => (j === i ? [nv, d[1]] : d))); }} />
          <input defaultValue={v} placeholder="내용" spellCheck="false" aria-label="내용" onKeyDown={commit}
            onBlur={e => { const nv = e.currentTarget.value; if (nv !== v) set(det.map((d, j) => (j === i ? [d[0], nv] : d))); }} />
          <button className="x" onClick={() => set(det.filter((_, j) => j !== i))} aria-label="이 항목 빼기">×</button>
        </div>
      ))}
      <div className="ap-frow add">
        <button className="k" onClick={() => set([...det, ['', '']])} title="항목 추가">＋ 항목</button>
        <input placeholder="직접 의도를 더 넣어주세요 · Enter" spellCheck="false" aria-label="의도 더 넣기"
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.currentTarget.value.trim()) { onAdd(e.currentTarget.value); e.currentTarget.value = ''; } }} />
      </div>
    </div>
  );
}

/* intention 먼저 (12-14): create 직후 화면. ① 목적 한 문장 ② 블립이 히스토리를 어떻게 엮었는지(남긴 걸음 + 이유 · 뺀 기록)
   ③ '이 의도가 맞나요?' — 맞아요 = 01 히스토리로 · 고칠게요 = 같은 자리에서 목적 편집 */
/* intention 첫 화면 (12-14): 목적 줄들(블립 짐작 + 추가 디깅 + 직접 입력 — 한 목록) · persona 한 줄 ·
   엮은 히스토리(콘텐츠 바로 아래 이유, 생략은 그 자리 ＋) · 맨 아래 create 하나 → 01·02가 열림 */
function IntentCheck({ M }) {
  const c = M.ctx;
  const kept = c.steps, cut = c.extras || [];
  const lines = purBullets();
  const [ren, setRen] = useState(null); // 맥락 이름 고치는 중
  const [refetch, setRefetch] = useState(false); // 상세정보 저장 → 맥락 · 화면을 다시 불러오는 중
  const [gap, setGap] = useState([]);
  const renameStep = (st, v) => { v = v.trim(); if (v && v !== st.a) setCtxSteps(kept.map(s => (s.id === st.id ? { ...s, a: v } : s))); };
  // (12-15) 추가 디깅 · persona 영역은 뺌 — 직접 넣은 의도만 맥락 맨 끝에 걸음으로 (맥락 페이지에서 같이 보이게)
  const addOwn = t => {
    const v = t.trim(); if (!v) return;
    purPush(v);
    if (!kept.some(st => st.id === 'own:' + v)) setCtxSteps([...kept, { id: 'own:' + v, s: 'bl', a: v, r: '직접 넣은 의도 — 맥락에서 ＋로 채워요', own: true }]);
  };
  const delLine = x => { purDel(x.id); const ids = ['dg:' + x.t, 'own:' + x.t]; if (kept.some(st => ids.includes(st.id))) setCtxSteps(kept.filter(st => !ids.includes(st.id))); };
  // 생략 기록은 원래 자리(at) 앞 걸음 위에 — 그 걸음이 빠졌으면 다음 남은 걸음, 없으면 맨 끝
  const gapOf = e => { for (let i = e.at ?? c.flowLen; i < (c.flowLen ?? kept.length); i++) { const k = kept.findIndex(st => st.id === 'st' + i); if (k >= 0) return k; } return kept.length; };
  const Gap = ({ k }) => {
    const xs = cut.filter(e => gapOf(e) === k); if (!xs.length) return null;
    const on = gap.includes(k);
    return (<>
      <li className="ap-gap"><button onClick={() => setGap(v => (on ? v.filter(x => x !== k) : [...v, k]))} aria-expanded={on}
        title={on ? '접기' : `블립이 생략한 기록 ${xs.length}개 보기`}>{on ? '−' : '＋'}</button></li>
      {on && xs.map(e => (
        <li key={'x' + e.a} className="ap-skip">
          <span className="n" />
          <i className={'g5-s g5s-' + e.s}>{G5MARK[e.s] || ''}</i>
          <span className="tx"><b>{e.a}</b><small>블립이 생략 · {e.why}</small></span>
        </li>
      ))}
    </>);
  };
  return (
    <div className="ap-int">
      <h1 className="ap-ttl">intention</h1>
      {/* 12-15: 불릿 글자 대신 입력 칸 컴포넌트 */}
      <IntentForm c={c} lines={lines} onLine={(x, v) => purSet(x.id, v)} onDel={delLine} onAdd={addOwn} onSave={setRefetch} />

      {/* 12-15: persona · 추가 디깅은 뺌. 청사진이 있으면 두 열 — 왼쪽 = 맥락(이름 고치기 · 화면에서 빼기/넣기) · 더 넣을 수 있는 것, 오른쪽 = 레이아웃(뼈대 + 내 화면) */}
      <div className={'ap-intgrid' + (c.comps ? ' two' : '') + (refetch ? ' ap-refetch' : '')}>
        <div className="ap-intl">
          <section className="ap-sec">
            <h2>맥락 <small>{refetch ? '상세정보에 맞춰 다시 불러오는 중…' : '히스토리 기반으로 가져왔어요'}</small></h2>
            <ol className="ap-steps">
              {kept.map((st, i) => { const onScr = !c.comps || c.comps.some(k => k.from === st.id); return (
                <Fragment key={st.id}>
                  <Gap k={i} />
                  <li className={(st.dig || st.own ? 'ap-digst' : '') + (onScr ? '' : ' off')}>
                    <span className="n">{i + 1}</span>
                    <i className={'g5-s g5s-' + st.s}>{G5MARK[st.s] || ''}</i>
                    <span className="tx">
                      {ren === st.id
                        ? <input className="ap-ren" autoFocus defaultValue={st.a} spellCheck="false" aria-label="이름 고치기" onBlur={e => { renameStep(st, e.currentTarget.value); setRen(null); }} onKeyDown={e => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === 'Escape') e.currentTarget.blur(); }} />
                        : <b onClick={() => c.comps && setRen(st.id)} title={c.comps ? '누르면 이름을 고쳐요 — 화면의 칸 이름도 같이' : undefined}>{(st.dig || st.own) && <em className="g5x-digtag">{st.dig ? '추가 디깅' : '직접 추가'}</em>}{st.a}</b>}
                      {st.r && <small>{st.r}</small>}
                    </span>
                    {c.comps && (onScr
                      ? <button className="x" onClick={() => setCtxComps(c.comps.filter(k => k.from !== st.id))} title="화면에서 빼기 — 맥락엔 남아요" aria-label="화면에서 빼기">×</button>
                      : <button className="put" onClick={() => setCtxComps(placeNew(c.comps, { id: 'c' + Date.now(), t: st.a, from: st.id }))}>＋ 화면에</button>)}
                  </li>
                </Fragment>); })}
              <Gap k={kept.length} />
            </ol>
          </section>
          {c.comps && (c.more || []).some(t => !c.comps.some(k => k.t === t)) && (
            <section className="ap-sec">
              <h2>맥락 추가 <small>누르면 내 화면의 빈자리에</small></h2>
              <MoreRow more={c.more || []} comps={c.comps} onChange={setCtxComps} />
            </section>
          )}
        </div>
        {c.comps && (
          <section className="ap-sec ap-intr">
            <h2>레이아웃 <small>뼈대로 한 번에 — 끌어서 옮기고, 삼각형으로 크기 · 우클릭으로 더</small></h2>
            <Skels comps={c.comps} steps={c.steps} onChange={setCtxComps} />
            <Blueprint mode="sketch" comps={c.comps} steps={kept} nav={lines.map(x => x.t)} title={c.guess} onChange={setCtxComps} />
          </section>
        )}
      </div>

      {/* > sketch (12-15): 누르면 01 화면설계 · 02 맥락설계가 열림 */}
      <CreateBtn key={M.intentOk ? 'again' : 'first'} className="ap-create" label="> sketch" phases={['의도 읽는 중', '공통 뼈대 찾는 중', '청사진 그리는 중']} done="✓ 화면설계와 맥락설계를 열어요" onDone={() => confirmIntent(true)} />
    </div>
  );
}

function Brief() {
  return <span className="mk-brief">{brief().map(([k, n, t]) => (k === 'topic' ? <b key={k}> {t}. </b> : <mark key={k}>{n && <i>{n}</i>}{t}</mark>))}</span>;
}

/* 누구를 위해 · 메시지 연락처처럼: 위는 고정된 얼굴, 아래는 최근 대화. 여러 명 고르기 */
function Face({ p, big }) {
  return (
    <span className={'mk-face' + (big ? ' big' : '') + (p.e.length > 1 ? ' grp' : '')} style={{ background: p.bg }}>
      {p.e.map((e, i) => <i key={i}>{e}</i>)}
    </span>
  );
}
/* 고른 사람의 특성: 얼굴 탭으로 고르고, 특성은 태그. ×로 빼고 적어서 더함 */
function Traits({ M }) {
  const [all, setAll] = useState(false);
  const sel = people().filter(p => M.aud.includes(p.id));
  const p = sel.find(x => x.id === M.whoFocus) || sel[0];
  if (!p) return null;
  return (
    <div className="mk-tr">
      <div className="mk-tr-tabs">{sel.map(x => (
        <button key={x.id} className={x.id === p.id ? 'on' : ''} onClick={() => focusWho(x.id)}><Face p={x} />{x.n}</button>))}
        <button className="mk-tr-all" onClick={() => setAll(true)}>특성 전체 보기</button></div>
      {all && <AllTraits M={M} close={() => setAll(false)} />}
      <div className="mk-tr-tags">
        {(p.traits || []).map((t, i) => (
          <span key={i} className={'mk-tr-t ' + (t.src === '나' ? 'mine' : t.src === '조건' ? 'cond' : '')} title={`출처 · ${t.src}`}>
            {t.t}<small>{t.src}</small><button onClick={() => removeTrait(p.id, i)} aria-label={`${t.t} 빼기`}>×</button>
          </span>))}
        <input className="mk-tr-add" placeholder="＋ 특성 더하기" spellCheck="false" aria-label="특성 더하기" onKeyDown={commit(v => addTrait(p.id, v))} />
      </div>
    </div>
  );
}
/* 단계 카드: 왼쪽 슬라이더와 같은 카드 + 아래에 더해지는 것. 확정해도 남아서 무엇이 바뀌었는지 계속 보이고 취소할 수 있음 */
function Pending() {
  const cs = cards();
  if (!cs.length) return null;
  const open = cs.filter(g => g.open).length;
  return (
    <div className="mk-pend">
      <div className="hd"><span className="k">{open ? '확정하면 이 단계들이 바뀌어요' : '이 사람들 때문에 바뀐 단계'}</span>{open > 1 && <button className="all" onClick={confirmAud}>모두 확정</button>}</div>
      <div className="mk-pc-grid">{cs.map(g => (
        <div key={g.sid} className={'mk-pc' + (g.open ? '' : ' done')}>
          <div className={'mk-pc-cv' + (g.isNew ? ' new' : '')} style={{ '--c': g.c }}><b>{g.t}</b><span>{g.ag}</span>{g.isNew ? <em>새 단계</em> : !g.open && <em className="ok">✓ 확정됨</em>}</div>
          <ul>{g.items.map((it, i) => (
            <li key={i} className={it.mode}><i>{it.mode === 'apply' ? '＋' : it.mode === 'revert' ? '−' : '✓'}</i><span>{it.was && <s>{it.was}</s>}{it.text}</span><em title={it.p.n}>{it.p.e.join('')}</em></li>))}</ul>
          {g.open ? <button className="mk-pc-ok" onClick={() => confirmStage(g.sid)}>이 단계 확정</button>
            : <button className="mk-pc-ok undo" onClick={() => cancelStage(g.sid)}>확정 취소</button>}
        </div>))}</div>
    </div>
  );
}
/* 고른 사람들의 특성을 한 번에 */
function AllTraits({ M, close }) {
  const sel = people().filter(p => M.aud.includes(p.id));
  return createPortal(
    <div className="mk-modal-bg" onPointerDown={e => { if (e.target === e.currentTarget) close(); }} onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <div className="mk-sheet" role="dialog" aria-modal="true" aria-label="고른 사람들의 특성">
        <div className="hd"><b>누구를 위해 · 특성 전체</b><button onClick={close} autoFocus aria-label="닫기">완료</button></div>
        <div className="bd">{sel.map(p => (
          <section key={p.id}>
            <div className="who"><Face p={p} big /><b>{p.n}</b><span>{(p.traits || []).length}개</span></div>
            <div className="mk-tr-tags">
              {(p.traits || []).map((t, i) => (
                <span key={i} className={'mk-tr-t ' + (t.src === '나' ? 'mine' : t.src === '조건' ? 'cond' : '')}>{t.t}<small>{t.src}</small><button onClick={() => removeTrait(p.id, i)} aria-label={`${t.t} 빼기`}>×</button></span>))}
              <input className="mk-tr-add" placeholder="＋ 특성 더하기" spellCheck="false" aria-label={`${p.n} 특성 더하기`} onKeyDown={commit(v => addTrait(p.id, v))} />
            </div>
          </section>))}</div>
      </div>
    </div>, document.body);
}
function WhoPicker({ M, open, toggle }) {
  const [add, setAdd] = useState(null); // null · { q, face }
  const pin = people().filter(p => p.pin), sel = people().filter(p => M.aud.includes(p.id));
  const q = add ? add.q.trim() : '';
  const found = add ? people().filter(p => !p.pin && (!q || p.n.includes(q))) : [];
  const done = () => setAdd(null);
  const pd = pending().length;
  return (
    <div className={'mk-who mk-pn' + (open ? ' open' : '')}>
      <button className="mk-who-h" onClick={toggle} aria-expanded={open}>
        <b>누구를 위해</b>
        {!open && <span className="mini">{sel.map(p => <Face key={p.id} p={p} />)}</span>}
        <span className="cnt">{pd ? <em className="dot">확정 전</em> : sel.length ? `${sel.length}명` : '고르기'}</span>
        <i className="chev">⌃</i>
      </button>
      {open && <div className="mk-who-pin">
        {pin.map(p => (
          <button key={p.id} className={'mk-who-p' + (M.aud.includes(p.id) ? ' on' : '') + (M.whoFocus === p.id && M.aud.includes(p.id) ? ' focus' : '')} onClick={() => toggleAud(p.id)} aria-pressed={M.aud.includes(p.id)}>
            <Face p={p} big /><span>{p.n}</span>
          </button>))}
        <button className={'mk-who-p plus tgt' + (M.tgt ? ' on' : '')} onClick={openTarget} aria-label="조건에 맞는 타겟" title="조건으로 사람들을 찾아요 · 왼쪽에서 같이 디깅">
          <span className="mk-face big"><i>🎯</i></span><span>조건 타겟</span>
        </button>
        <button className={'mk-who-p plus' + (add ? ' on' : '')} onClick={() => setAdd(a => (a ? null : { q: '', face: FACES[0] }))} aria-label="사람 추가">
          <span className="mk-face big"><i>＋</i></span><span>추가</span>
        </button>
      </div>}
      {open && add && (
        <div className="mk-who-add">
          <input autoFocus value={add.q} placeholder="이름" spellCheck="false" aria-label="추가할 사람 이름"
            onChange={e => setAdd({ ...add, q: e.target.value })}
            onKeyDown={e => { if (e.key === 'Escape') done(); if (e.key === 'Enter' && !e.nativeEvent.isComposing && q) { if (found[0]) pinPerson(found[0].id); else newPerson(q, add.face); done(); } }} />
          {found.length > 0 && <div className="mk-who-found">
            <span className="k">내 연락처</span>
            {found.map(p => <button key={p.id} onClick={() => { pinPerson(p.id); done(); }}><Face p={p} /><b>{p.n}</b></button>)}
          </div>}
          {q && !found.length && <div className="mk-who-new">
            <span className="k">연락처에 없어요 · 얼굴을 골라 새로 만들기</span>
            <div className="faces">{FACES.map(f => <button key={f} className={add.face === f ? 'on' : ''} onClick={() => setAdd({ ...add, face: f })}>{f}</button>)}</div>
            <button className="mk-btn" onClick={() => { newPerson(q, add.face); done(); }}>{add.face} {q} 만들기</button>
          </div>}
        </div>
      )}
      {open && <Traits M={M} />}
      {open && <Pending />}
    </div>
  );
}

/* ---------- 목적 칸: 가로로 길게, 펼쳐서 각자 맞는 방식으로 ---------- */
const ICON = { map: '🗺️', cards: '🃏', list: '📋', v916: '📱', v11: '⬛', gif: '🎞️', morning: '🌅', queue: '⏳', source: '🔗', photo: '📷', real: '🖥️', src: '📚', first: '⚡', every: '🎞️', ai: '🤖', mine: '🎙️', sub: '💬' };
const widgetOf = k => (k === 'why' ? 'chat' : k === 'count' ? 'count' : k === 'care' ? 'qs' : ['scope', 'len'].includes(k) ? 'range' : 'tiles');

function Chat({ k }) {
  const [files, setFiles] = useState([]);
  const [t, setT] = useState('');
  const box = useRef(null), fin = useRef(null);
  const msgs = chatOf(k), q = QX[k];
  useEffect(() => { box.current?.scrollTo(0, 1e6); }, [msgs.length]);
  const addFiles = fl => setFiles(f => [...f, ...[...fl].map(x => ({ n: x.name, img: x.type.startsWith('image/') ? URL.createObjectURL(x) : null }))]);
  const send = () => { sayChat(k, t, files); setT(''); setFiles([]); };
  return (
    <div className="mk-chat" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files); }}>
      {msgs.length > 0 && <div className="mk-chat-log" ref={box}>
        {msgs.map((m, i) => (
          <div key={i} className={'b ' + (m.me ? 'me' : 'bl')}>
            {m.files?.length > 0 && <div className="mk-fs">{m.files.map((f, j) => (f.img ? <img key={j} src={f.img} alt={f.n} /> : <span key={j}>📎 {f.n}</span>))}</div>}
            {m.t && <p>{m.t}</p>}
          </div>))}
      </div>}
      <div className="mk-chat-in">
        {files.length > 0 && <div className="mk-fs">{files.map((f, j) => <span key={j}>{f.img ? <img src={f.img} alt="" /> : '📎'} {f.n}<button onClick={() => setFiles(fs => fs.filter((_, x) => x !== j))} aria-label="빼기">×</button></span>)}</div>}
        <div className="row">
          <button className="clip" onClick={() => fin.current.click()} aria-label="파일 올리기">＋</button>
          <input ref={fin} type="file" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
          <textarea value={t} rows={Math.min(8, Math.max(2, t.split('\n').length))} placeholder="무엇을 위한 건가요?" spellCheck="false" aria-label={q.t}
            onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
          <button className="send" disabled={!t.trim() && !files.length} onClick={send} aria-label="보내기">↑</button>
        </div>
      </div>
    </div>
  );
}
function Range({ k, M }) {
  const q = QX[k], ks = Object.keys(q.o), i = Math.max(0, ks.indexOf(M.pur[k]));
  return (
    <div className="mk-rg">
      <input type="range" min={0} max={ks.length - 1} step={1} value={i} onChange={e => setPur(k, ks[+e.target.value])} aria-label={q.t} style={{ '--p': (i / (ks.length - 1)) * 100 + '%' }} />
      <div className="lb">{ks.map((v, j) => <button key={v} className={j === i ? 'on' : j < i ? 'in' : ''} onClick={() => setPur(k, v)}>{q.o[v]}</button>)}</div>
      <span className="mk-ev">✦ {q.why}</span>
    </div>
  );
}
function Count({ k, M }) {
  const q = QX[k], n = +(M.own[k] || M.pur[k]);
  const set = v => (q.o[v] ? setPur(k, String(v)) : setOwnPur(k, String(v)));
  return (
    <div className="mk-cnt">
      <div className="dots">{Array.from({ length: 15 }, (_, i) => <button key={i} className={i < n ? 'on' : ''} onClick={() => set(i + 1)} aria-label={`${i + 1}곳`} />)}<b>{n}곳</b></div>
      <span className="mk-ev">✦ {q.why}</span>
    </div>
  );
}
function Tiles({ k, M }) {
  const q = QX[k];
  const on = v => !M.own[k] && (q.multi ? M.pur[k].includes(v) : M.pur[k] === v);
  return (
    <div className="mk-tiles">
      <div className="ts">{Object.entries(q.o).map(([v, l]) => (
        <button key={v} className={'tl' + (on(v) ? ' on' : '')} onClick={() => setPur(k, v)} aria-pressed={on(v)}><i>{ICON[v] || '•'}</i><span>{l}</span></button>))}
        <label className={'tl own' + (M.own[k] ? ' on' : '')}><i>✎</i><input placeholder="직접" defaultValue={M.own[k]} key={k + M.own[k]} spellCheck="false" aria-label={q.t + ' 직접 적기'}
          onKeyDown={commit(v => setOwnPur(k, v))} onBlur={e => { if (e.currentTarget.value.trim() !== M.own[k]) setOwnPur(k, e.currentTarget.value); }} /></label>
      </div>
      <span className="mk-ev">✦ {q.why}</span>
    </div>
  );
}
/* 무엇을 기준으로: 구체적인 질문마다 예/아니요. 마음에 안 드는 질문은 빼고, 내 질문을 더함 */
function CareQs({ k, M, ask }) {
  const q = QX[k];
  const [mk, setMk] = useState(false); // 기준 만들기 입력 중
  return (
    <div className="mk-cq">
      {Object.entries(q.qs).filter(([v]) => !M.careOff.includes(v)).map(([v, t]) => {
        const on = M.pur[k].includes(v);
        return (
          <div key={v} className="r">
            <i>{ICON[v] || '•'}</i><span>{t}</span>
            <button className={'sw' + (on ? ' on' : '')} role="switch" aria-checked={on} onClick={() => setPur(k, v)} aria-label={t} />
            <button className="x" onClick={() => ask(t, () => removeCareQ(v))} title="이 질문 빼기" aria-label="이 질문 빼기">−</button>
          </div>);
      })}
      {M.careOwn.map((c, i) => (
        <div key={'o' + i} className="r mine">
          <i>✎</i><span>{c.t}</span>
          <button className={'sw' + (c.on ? ' on' : '')} role="switch" aria-checked={c.on} onClick={() => toggleCareOwn(i)} aria-label={c.t} />
          <button className="x" onClick={() => ask(c.t, () => removeCareOwn(i))} title="이 질문 빼기" aria-label="이 질문 빼기">−</button>
        </div>))}
      {mk ? <input className="add" autoFocus placeholder="기준을 질문으로 적어 주세요 (예: 비건 빵이 있는 곳도 넣을까요?)" spellCheck="false" aria-label="기준 만들기"
          onKeyDown={e => { if (e.key === 'Escape') setMk(false); commit(v => { addCareQ(v); setMk(false); })(e); }} onBlur={e => { if (!e.currentTarget.value.trim()) setMk(false); }} />
        : <button className="mk-cq-new" onClick={() => setMk(true)}><i>＋</i>기준 만들기</button>}
      <span className="mk-ev">✦ {q.why}</span>
    </div>
  );
}
/* 결과 · 디자인 머리: 형태 변경(앱 / PDF) + 디자인 켜고 끄기 */
const SHAPES = [['app', '📱', '앱', '화면 3개를 눌러 넘기는 모바일 앱'], ['pdf', '📄', 'PDF', '인쇄하거나 파일로 건네는 A4 문서']];
function DesignHead({ M }) {
  const [open, setOpen] = useState(false);
  const [pv, setPv] = useState(false); // 미리보기 창
  const cur = SHAPES.find(x => x[0] === M.shape);
  useEffect(() => { if (!open) return; const c = e => { if (!e.target.closest('.mk-shape')) setOpen(false); }; addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, [open]);
  return (
    <div className="mk-design-h">
      <span className="mk-k">디자인 · {cur[2]}</span>
      <span className="mk-sub">{M.design ? `결과를 ${cur[2] === '앱' ? '앱 화면' : 'PDF 문서'}으로 보여줘요` : '디자인 없이 결과만 만들어요'}</span>
      <div className="mk-shape">
        <button className={'mk-shape-b' + (open ? ' on' : '')} onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open}>{cur[1]} 형태 변경 ▾</button>
        {open && <div className="mk-shape-m" role="menu">{SHAPES.map(([v, e, t, d]) => (
          <button key={v} role="menuitemradio" aria-checked={M.shape === v} className={M.shape === v ? 'on' : ''} onClick={() => { setShape(v); setOpen(false); }}><i>{e}</i><span><b>{t}</b><small>{d}</small></span>{M.shape === v && <em>✓</em>}</button>))}</div>}
      </div>
      <button className="mk-shape-b mk-pv-b" onClick={() => setPv(true)}>▶ 미리보기</button>
      <button className={'mk-design-sw' + (M.design ? ' on' : '')} role="switch" aria-checked={M.design} onClick={toggleDesign} aria-label="디자인 보여주기" />
      {pv && createPortal(<Preview M={M} onClose={() => setPv(false)} />, document.body)}
    </div>
  );
}

/* 미리보기 창 (12-07): 보는 사람이 볼 완성 화면. 빵 지도는 누구 데이터로 볼지 고름 · 영어 공부는 영상 · 대본 · 핵심 표현 */
function Preview({ M, onClose }) {
  const WHO = [[null, '다인 (원본)', DAIN], ['나', '나', ME], ...OTHERS.map(o => [o.who, o.who, o])];
  const [who, setWho] = useState(M.swap.who);
  const cur = WHO.find(w => w[0] === who) || WHO[0];
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="mk-pv-bg" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mk-pv">
        <header><b>미리보기</b><small>{M.study ? '보는 사람이 볼 화면' : `${cur[1]}의 데이터로 보는 화면`}</small><button onClick={onClose} aria-label="닫기">×</button></header>
        {!M.study && M.swap.on && <div className="chips">{WHO.map(([id, t]) => <button key={t} className={who === id ? 'on' : ''} onClick={() => setWho(id)}>{t}</button>)}</div>}
        <div className="mk-pv-ph">
          {M.study
            ? <div className="mk-pv-study">
                <b className="tt">{M.title || M.topic}</b>
                <LayEl el={{ kind: 'video' }} d={{}} M={M} /><LayEl el={{ kind: 'script' }} d={{}} M={M} /><LayEl el={{ kind: 'expr' }} d={{}} M={M} />
              </div>
            : <div className="in"><AppPage data={cur[2]} i={0} sel={null} /></div>}
        </div>
      </div>
    </div>
  );
}
/* 결과 · PDF 목업: A4 세 쪽 (표지 지도 · 빵 평가표 · 빵 여권). 앱 목업과 같은 데이터 자리 */
function ResultPdf({ M }) {
  const k = kept(), sel = people().filter(p => M.aud.includes(p.id)), want = k.filter(p => p.want).length;
  const care = [...M.pur.care.map(c => QX.care.o[c]), ...M.careOwn.filter(c => c.on).map(c => c.t)];
  const rows = k.length ? k.slice(0, 7) : [null, null, null, null];
  return (
    <div className="mk-proto pdf">
      <div className="mk-proto-h"><span className="mk-k">결과 · PDF 미리보기</span><span className="mk-sub">A4 · 값이 채워지면 ‹ › 자리에 들어가요</span></div>
      <div className="mk-proto-row">
        <div className="mk-pg"><span className="mk-ph-n">1 · 표지</span><div className="mk-pg-p">
          <span className="eb">BREAD ATLAS</span><h4><V v={M.title || M.topic} n="지도 제목" /></h4>
          <div className="mp"><svg viewBox={`0 0 ${MW} ${MH}`} aria-hidden="true"><g fill="#d9d6ce">{DOTS.map(([x, y], i) => i % 2 ? null : <circle key={i} cx={x} cy={y} r="2.4" />)}</g>{k.map(p => <circle key={p.id} cx={px(p.lon)} cy={py(p.lat)} r="9" fill="#e4572e" stroke="#fff" strokeWidth="3" />)}</svg></div>
          <div className="mt"><V v={k.length ? `다녀온 곳 ${k.length - want}` : ''} n="다녀온 곳" /> · <V v={k.length ? `가고 싶은 곳 ${want}` : ''} n="가고 싶은 곳" /></div>
          <div className="by">다인 · <V v={M.own.why || ''} n="무엇을 위해" /></div>
        </div></div>
        <div className="mk-pg"><span className="mk-ph-n">2 · 빵 평가표</span><div className="mk-pg-p">
          <h5>빵 평가</h5>
          <table><thead><tr><th>도시</th><th>빵</th><th>별점</th><th>한 줄</th></tr></thead>
            <tbody>{rows.map((p, i) => <tr key={i}><td><V v={p?.n} n="도시" /></td><td><V v={p?.b} n="빵" /></td><td className="st">★★★★☆</td><td className="ln"><V v={p?.line} n="메모" /></td></tr>)}</tbody></table>
          <div className="cr">기준 · {care.length ? care.join(' · ') : <V n="규칙" />}</div>
        </div></div>
        <div className="mk-pg"><span className="mk-ph-n">3 · 빵 여권</span><div className="mk-pg-p">
          <h5>나의 빵 여권</h5>
          <div className="mk-ph-stamps">{k.length ? k.slice(0, 12).map(p => <div key={p.id} className="st on"><b>{p.b.slice(0, 4)}</b><span>{p.n}</span></div>) : [0, 1, 2, 3].map(i => <div key={i} className="st" />)}</div>
          <div className="to">For <V v={sel.map(x => x.n).join(' · ')} n="누구를 위해" /></div>
        </div></div>
      </div>
    </div>
  );
}

/* 결과 · 레이아웃 미리보기 (피그마처럼): 캔버스 위에 화면(frame)들이 놓이고, 요소를 눌러 고르고, 우클릭으로 애셋을 넣고 뺌.
   고른 요소 오른쪽의 파란 점을 끌어 다른 화면에 놓으면 '누르면 그 화면으로' 연결선이 생김 (글로 적지 않음).
   값이 채워질 때마다 ‹데이터 이름› 자리에 실제 값이 들어감 */
function V({ v, n }) { return v ? <span className="mk-mv on">{v}</span> : <span className="mk-mv">‹{n}›</span>; }
function LayEl({ el, d, M, editing, onEdited }) {
  const { k, p0, care, sel, countries } = d;
  const txt = (cls, t) => (editing
    ? <span className={cls} contentEditable suppressContentEditableWarning spellCheck="false" ref={n => n && n !== document.activeElement && (n.focus(), getSelection().selectAllChildren(n))}
        onBlur={e => onEdited(e.currentTarget.textContent)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } if (e.key === 'Escape') e.currentTarget.blur(); }}>{t}</span>
    : <span className={cls}>{t}</span>);
  switch (el.kind) {
    case 'video': return ( // 영어 공부: 영상 영역
      <div className="mk-st-vid"><span className="pl">▶</span><b>{STUDY.video.t}</b><small>{STUDY.video.s} · {STUDY.video.at}</small><i className="bar"><i /></i></div>);
    case 'script': return ( // 영어 공부: 대본 (영상 아래 · 시간 · 영어 · 한국어)
      <div className="mk-st-scr"><span className="hd">대본</span>{STUDY.lines.map((l, i) => <div key={i} className={'ln' + (i === 0 ? ' on' : '')}><em>{l.t}</em><span><b>{l.en}</b><small>{l.ko}</small></span></div>)}</div>);
    case 'expr': return ( // 영어 공부: 핵심 표현
      <div className="mk-st-ex"><span className="hd">핵심 표현 · {STUDY.expr.length}</span>{STUDY.expr.map(x => <div key={x.e} className="x"><b>{x.e}</b><small>{x.m}</small><i>{x.ex}</i></div>)}</div>);
    case 'bar': { // 직접 고친 이름(el.t)이 있으면 그걸, 없으면 데이터 자리
      const cur = el.t || (el.v === 'title' ? M.title || M.topic : el.v === 'bread' ? p0?.b : '') || '';
      return <div className="mk-ph-bar">{el.back ? <i>‹</i> : <i />}<b>{editing || el.t ? txt('', cur) : el.v === 'title' ? <V v={cur} n="지도 제목" /> : <V v={cur} n="빵 이름" />}</b><i>{el.v === 'title' ? '⋯' : ''}</i></div>; }
    case 'map': return (
      <div className="mk-ph-map">
        <svg viewBox={`0 0 ${MW} ${MH}`} aria-hidden="true"><g fill="#d9d6ce">{DOTS.map(([x, y], i) => i % 2 ? null : <circle key={i} cx={x} cy={y} r="2.4" />)}</g>
          {k.map(p => <circle key={p.id} cx={px(p.lon)} cy={py(p.lat)} r="9" fill="#e4572e" stroke="#fff" strokeWidth="3" />)}</svg>
        <span className="cap"><V v={k.length ? `핀 ${k.length}개` : ''} n="핀" /></span>
      </div>);
    case 'btn': return <span className={'b' + (el.pri ? ' pri' : '') + (el.wide ? ' wide' : '')}>{txt('', el.t)}{el.conn && M.conns.length > 0 && <em>{M.conns.length}개 연결</em>}</span>;
    case 'text': return <p className="mk-fg-tx">{txt('', el.t)}</p>;
    case 'cell': return (
      <div className="mk-fg-cell"><i className="th">🥐</i><span><b><V v={p0?.b} n="빵집 이름" /></b><small><V v={p0?.n} n="도시" /> · <V v={p0 && (p0.want ? '가 보고 싶음' : '먹어 봄')} n="방문 여부" /></small>
        <small className="ad">📍 <V v={p0?.addr} n="주소" /> · 여기 길찾기</small></span><em>›</em></div>);
    case 'route': return ( // 지금 내 위치 → 빵집 (버전3 길찾기 화면처럼)
      <div className="mk-fg-route">
        <div className="hd"><i>‹</i><span><small>지금 내 위치</small><b>→ <V v={p0?.b} n="빵집 이름" /></b></span></div>
        <div className="mp">
          <svg viewBox="0 0 200 160" aria-hidden="true">
            <path d="M0 40 H200 M0 100 H200 M60 0 V160 M140 0 V160 M0 150 L200 20" stroke="#fff" strokeWidth="7" fill="none" />
            <path d="M44 128 C70 120 80 96 100 92 S140 60 152 44" stroke="#1a73e8" strokeWidth="5" fill="none" strokeLinecap="round" />
            <circle cx="44" cy="128" r="7" fill="#1a73e8" stroke="#fff" strokeWidth="3" />
            <circle cx="152" cy="40" r="8" fill="#e4572e" stroke="#fff" strokeWidth="3" />
          </svg>
          <span className="tm"><V v={p0 ? '대중교통 24분' : ''} n="걸리는 시간" /></span>
        </div>
      </div>);
    case 'place': return ( // 구글 지도 문법: 아래에서 올라오는 장소 시트
      <div className="mk-fg-place">
        <i className="hdl" />
        <b className="nm"><V v={p0?.b} n="빵집 이름" /></b>
        <span className="rt"><b>4.6</b> ★★★★★ <small>(<V v="" n="리뷰 수" />)</small></span>
        <span className="sb">베이커리 · <em>영업 중</em></span>
        <div className="ac">{[['↱', '경로', 1], ['▲', '시작'], ['🔖', '저장'], ['⇪', '공유']].map(([ic, t, pri]) => <span key={t} className={pri ? 'pri' : ''}><i>{ic}</i>{t}</span>)}</div>
        <div className="tb"><span>개요</span><span className="on">리뷰</span><span>정보</span></div>
      </div>);
    case 'top3': return (
      <div className="mk-fg-top3"><b className="h">제일 많이 간 탑3</b>{[0, 1, 2].map(i => { const p = k[i]; return (
        <div key={i} className="r"><span className="n">{i + 1}</span><span className="t"><V v={p?.b} n="빵집 이름" /><small><V v={p?.n} n="도시" /></small></span><em><V v="" n="횟수" /></em></div>); })}</div>);
    case 'img': return <div className="mk-ph-img">{p0 ? <span>🥖</span> : <span>사진</span>}</div>;
    case 'meta': return <div className="mk-ph-meta"><V v={p0?.n} n="도시" /> · <V v={p0 && (p0.want ? '가 보고 싶음' : '먹어 봄')} n="방문 여부" /></div>;
    case 'stars': return <div className="mk-ph-stars">★★★★☆</div>;
    case 'crit': return <div className="mk-ph-crit">{(care.length ? care : ['기준 1', '기준 2']).slice(0, 3).map((c, i) => <div key={i}><V v={care.length ? c : ''} n={c} /><span className="mk-crit-bar"><i style={{ width: 40 + i * 18 + '%' }} /></span></div>)}</div>;
    case 'memo': return <div className="mk-ph-memo"><V v={toneOf(p0, d.fid)} n="한 줄 메모" /></div>;
    case 'stat': { const w = k.filter(p => p.want).length; return <div className="mk-ph-stat"><div><b><V v={countries.length ? String(countries.length) : ''} n="도시 수" /></b><span>도시</span></div><div><b><V v={k.length ? String(k.length) : ''} n="빵 수" /></b><span>빵</span></div><div><b><V v={w ? String(w) : ''} n="갈 곳" /></b><span>다음에</span></div></div>; }
    case 'stamps': return k.length
      ? <div className="mk-ph-stamps">{k.slice(0, 8).map(p => <div key={p.id} className="st on"><b>{p.b.slice(0, 4)}</b><span>{p.n}</span></div>)}</div>
      : <div className="mk-ph-stamps empty"><div className="st" /><div className="st" /><div className="st" /><div className="st" /><span className="lb"><V n="빵 도장" /> 재료가 모이면 찍혀요</span></div>;
    case 'share': return (
      <div className="mk-ph-share">
        <span className="faces">{sel.slice(0, 3).map(x => <i key={x.id} style={{ background: x.bg }}>{x.e[0]}</i>)}</span>
        <span className="b pri">{editing || el.t ? txt('', el.t || `${sel.map(x => x.n).join(' · ') || '친구'}에게 공유`) : <><V v={sel.length ? sel.map(x => x.n).join(' · ') : ''} n="누구를 위해" />에게 공유</>}</span>
      </div>);
    default: return null;
  }
}
const FW = 220, FH = 440;
// 레이어는 늘 모바일 폭 · 세로는 최소 FH (아래 면을 당겨 늘림) · 컴포넌트만 그린 크기
const fw = f => (f.comp != null ? f.w || FW : FW), fh = f => (f.comp != null ? f.h || FH : Math.max(FH, f.h || FH));
// 빈 곳을 끌어 그린 칸에 같이 뜨는 '쓸 만한 아이템' (나 데이터 · 버전3에서 쓴 것 순)
const SUGGEST = [['route', '버전3에서 씀'], ['top3', '내 기록 · 간 횟수'], ['cell', '재료에서 모은 곳'], ['map', '핀 데이터'], ['stars', '규칙 · 별점'], ['img', '사진첩'], ['share', '누구를 위해'], ['place', '구글 지도 연결']];
const TEXTY = ['bar', 'btn', 'text', 'share']; // 더블클릭으로 이름을 고칠 수 있는 요소
function LayoutCanvas({ M, sel, setSel }) {
  const box = useRef(null), world = useRef(null);
  const [view, setView] = useState({ x: 24, y: 40, z: 0.82 });
  const vr = useRef(view); vr.current = view;
  const [menu, setMenu] = useState(null); // { x, y, fid, el, wx, wy, sub }
  const [pend, setPend] = useState(null); // 연결선 끄는 중 { from, x, y }
  const [edit, setEdit] = useState(null);
  const [geo, setGeo] = useState({});
  const L = M.lay;
  // 맥락의 걸음이 기존 피그마 화면을 대체 (12-11): 같은 자리의 화면 이름·내용이 걸음으로 바뀌고, 남는 걸음은 새 화면으로
  const ctxSteps = M.ctx?.steps || [];
  const dispFrames = ctxSteps.length
    ? [
        ...L.frames.map((f, i) => (ctxSteps[i] ? { ...f, t: `${i + 1} · ${ctxSteps[i].a}`, step: ctxSteps[i] } : f)),
        ...ctxSteps.slice(L.frames.length).map((st, j) => {
          const i = L.frames.length + j;
          return { id: 'cx' + st.id, t: `${i + 1} · ${st.a}`, x: 990 + 330 * Math.floor(j / 2), y: (j % 2) * 540, els: [], step: st, synth: true };
        }),
      ]
    : L.frames;
  const d = { k: kept(), p0: kept()[0], care: [...M.pur.care.map(c => QX.care.o[c]), ...M.careOwn.filter(c => c.on).map(c => c.t)], sel: people().filter(p => M.aud.includes(p.id)), countries: [...new Set(kept().map(p => p.n))] };
  // 요소 위치를 재서 연결선을 그림 (화면 좌표 → 캔버스 좌표)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const w = world.current; if (!w) return;
    const r0 = w.getBoundingClientRect(), z = vr.current.z, g = {};
    w.querySelectorAll('[data-el]').forEach(n => { const r = n.getBoundingClientRect(); g[n.dataset.el] = { x: (r.left - r0.left) / z, y: (r.top - r0.top) / z, w: r.width / z, h: r.height / z }; });
    if (JSON.stringify(g) !== JSON.stringify(geo)) setGeo(g); // 달라졌을 때만 → 무한 반복 없음
  });
  // 휠 = 이리저리 옮기기 · Ctrl(⌘)+휠 = 커서 기준 확대·축소 (피그마처럼)
  useEffect(() => {
    const el = box.current; if (!el) return;
    const wh = e => {
      e.preventDefault();
      const v = vr.current;
      if (e.ctrlKey || e.metaKey) {
        const r = el.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
        const z1 = Math.min(2, Math.max(0.3, v.z * Math.exp(-e.deltaY * 0.01)));
        setView({ z: z1, x: mx - (mx - v.x) * z1 / v.z, y: my - (my - v.y) * z1 / v.z });
      } else setView({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
    };
    el.addEventListener('wheel', wh, { passive: false });
    return () => el.removeEventListener('wheel', wh);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const c = e => { if (!e.target.closest('.mk-fg-menu')) setMenu(null); };
    const k = e => { if (e.key === 'Escape') setMenu(null); };
    addEventListener('pointerdown', c); addEventListener('keydown', k);
    return () => { removeEventListener('pointerdown', c); removeEventListener('keydown', k); };
  }, [menu]);
  // Delete / Backspace = 고른 것 지우기
  useEffect(() => {
    if (!sel) return;
    const k = e => {
      if (e.target.closest?.('input, textarea, [contenteditable="true"]') || !['Delete', 'Backspace'].includes(e.key)) return;
      e.preventDefault();
      if (sel.t === 'el') layRemove(sel.id); else if (sel.t === 'link') layUnlink(sel.id); else if (sel.t === 'frame') layRemoveFrame(sel.id);
      setSel(null);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [sel, setSel]);
  const toWorld = (cx, cy) => { const r = box.current.getBoundingClientRect(), v = vr.current; return { x: (cx - r.left - v.x) / v.z, y: (cy - r.top - v.y) / v.z }; };
  const track = (mv, up) => { const u = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', u); up?.(ev); }; addEventListener('pointermove', mv); addEventListener('pointerup', u); };
  // 빈 캔버스: 끌면 칸 그리기 → 새 레이어 · 새 컴포넌트 · 아이템 검색 / Space를 누른 채 끌거나 가운데 버튼 = 옮기기
  const space = useRef(false);
  const [mq, setMq] = useState(null); // 그린 칸 { x, y, w, h, open, mode: null|'comp'|'search', q }
  useEffect(() => {
    const d = e => { if (e.code === 'Space' && !e.target.closest?.('input, textarea, [contenteditable="true"]') && box.current?.matches(':hover')) { e.preventDefault(); space.current = true; box.current.classList.add('pan'); } };
    const u = e => { if (e.code === 'Space') { space.current = false; box.current?.classList.remove('pan'); } };
    addEventListener('keydown', d); addEventListener('keyup', u);
    return () => { removeEventListener('keydown', d); removeEventListener('keyup', u); };
  }, []);
  useEffect(() => {
    if (!mq?.open) return;
    const c = e => { if (!e.target.closest('.mk-fg-pop')) setMq(null); };
    const k = e => { if (e.key === 'Escape') setMq(null); };
    addEventListener('pointerdown', c); addEventListener('keydown', k);
    return () => { removeEventListener('pointerdown', c); removeEventListener('keydown', k); };
  }, [mq?.open]);
  const panDown = e => {
    e.stopPropagation();
    if (e.target !== box.current && e.target !== world.current) return;
    if (e.button === 1 || (e.button === 0 && space.current)) {
      e.preventDefault();
      const x0 = e.clientX, y0 = e.clientY, v0 = vr.current;
      track(ev => setView({ ...v0, x: v0.x + ev.clientX - x0, y: v0.y + ev.clientY - y0 }));
      return;
    }
    if (e.button !== 0) return;
    setSel(null); setMq(null);
    const o = toWorld(e.clientX, e.clientY);
    track(ev => { const p = toWorld(ev.clientX, ev.clientY); setMq({ x: Math.min(o.x, p.x), y: Math.min(o.y, p.y), w: Math.abs(p.x - o.x), h: Math.abs(p.y - o.y) }); },
      () => setMq(m => (m && m.w * vr.current.z > 20 && m.h * vr.current.z > 16 ? { ...m, open: true, mode: null, q: '' } : null)));
  };
  const make = o => { const id = layAddFrame(mq.x, mq.y, { w: mq.w, h: mq.h, ...o }); setSel({ t: 'frame', id }); setMq(null); };
  // 화면 옮기기: 화면 이름 · 화면 안 어디든(요소 위 포함) 눌러 끌면 화면째 옮김. 움직이지 않고 떼면 = 고르기
  const frameDrag = (e, f, pick = { t: 'frame', id: f.id }) => {
    if (e.button !== 0 || e.target.closest('[contenteditable="true"], input, .hd')) return;
    e.stopPropagation(); setSel(pick);
    const x0 = e.clientX, y0 = e.clientY, z = vr.current.z, fx = f.x, fy = f.y; // 시작 위치를 고정 (f는 옮길 때마다 바뀜)
    let moved = false;
    track(ev => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      if (!moved) { moved = true; setSel({ t: 'frame', id: f.id }); box.current.classList.add('moving'); }
      layMoveFrame(f.id, Math.round(fx + (ev.clientX - x0) / z), Math.round(fy + (ev.clientY - y0) / z));
    }, () => box.current?.classList.remove('moving'));
  };
  // 고른 요소를 끌면 그 요소만 옮김: 위아래 = 순서(다른 화면으로도) · 좌우 = 폭을 줄인 요소의 가로 위치
  const [mv, setMv] = useState(null); // { id, dx, dy, fid, idx }
  const elDrag = (e, f, el) => {
    if (e.button !== 0 || e.target.closest('[contenteditable="true"], input, .hd, .rz')) return;
    e.stopPropagation(); e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, z = vr.current.z;
    let st = null, moved = false;
    track(ev => {
      const dx = (ev.clientX - x0) / z, dy = (ev.clientY - y0) / z;
      if (!moved && Math.hypot(dx * z, dy * z) < 4) return;
      moved = true;
      const p = toWorld(ev.clientX, ev.clientY);
      const tf = L.frames.find(q => p.x >= q.x && p.x <= q.x + fw(q) && p.y >= q.y - 20 && p.y <= q.y + fh(q) + 20) || f;
      const sib = tf.els.filter(q => q.id !== el.id);
      let idx = sib.findIndex(q => geo[q.id] && p.y < geo[q.id].y + geo[q.id].h / 2); if (idx < 0) idx = sib.length;
      st = { id: el.id, dx, dy, fid: tf.id, idx };
      setMv(st); box.current.classList.add('moving');
    }, () => {
      box.current?.classList.remove('moving'); setMv(null);
      if (!st) return;
      if (st.fid !== f.id || st.idx !== f.els.indexOf(el)) layPlace(el.id, st.fid, st.idx);
      if (el.w) { const inner = fw(L.frames.find(q => q.id === st.fid)) - 24; laySize(el.id, { x: Math.min(Math.max(0, (el.x || 0) + st.dx), Math.max(0, inner - el.w)) }); }
      layRecEl('요소 옮김', el.id);
    });
  };
  // 크기 조절 핸들: r = 오른쪽(폭) · b = 아래(높이) · rb = 모서리(둘 다)
  const rzDrag = (e, f, el, side) => {
    if (e.button !== 0) return;
    e.stopPropagation(); e.preventDefault();
    const g = geo[el.id]; if (!g) return;
    const x0 = e.clientX, y0 = e.clientY, z = vr.current.z, w0 = g.w, h0 = g.h, inner = fw(f) - 24 - (el.x || 0);
    box.current.classList.add(side === 'b' ? 'rz-ns' : side === 'r' ? 'rz-ew' : 'rz-nwse');
    track(ev => {
      const o = {};
      if (side !== 'b') o.w = Math.min(inner, w0 + (ev.clientX - x0) / z);
      if (side !== 'r') o.h = h0 + (ev.clientY - y0) / z;
      laySize(el.id, o);
    }, () => { box.current?.classList.remove('rz-ns', 'rz-ew', 'rz-nwse'); layRecEl('크기 조절', el.id); });
  };
  // 화살표 직접 조작 · mode: 'new' 요소의 ＋에서 새로 · 'end' 머리를 끌어 다른 화면으로 · 'start' 꼬리를 끌어 다른 요소로
  // 머리를 빈 캔버스에 놓으면 그 화살표는 지워짐 (피그마처럼)
  const linkDrag = (e, id, mode = 'new') => {
    if (e.button !== 0) return;
    e.stopPropagation(); e.preventDefault();
    const to = L.links.find(q => q.from === id)?.to;
    if (mode !== 'new') setSel({ t: 'link', id });
    track(ev => setPend({ from: id, mode, to, ...toWorld(ev.clientX, ev.clientY) }), ev => {
      setPend(null);
      const hit = document.elementFromPoint(ev.clientX, ev.clientY);
      if (mode === 'start') { const nid = hit?.closest('[data-el]')?.dataset.el; if (nid && nid !== id && layMoveLink(id, nid)) setSel({ t: 'link', id: nid }); return; }
      const fid = hit?.closest('[data-frame]')?.dataset.frame;
      if (fid) { layLink(id, fid); if (L.links.some(q => q.from === id)) setSel({ t: 'link', id }); }
      else if (mode === 'end') { layUnlink(id); setSel(null); }
    });
  };
  const ctx = (e, fid, el) => {
    e.preventDefault(); e.stopPropagation();
    const r = box.current.getBoundingClientRect(), w = toWorld(e.clientX, e.clientY);
    if (el) setSel({ t: 'el', id: el.id }); else if (fid) setSel({ t: 'frame', id: fid });
    setMenu({ x: Math.min(e.clientX - r.left, r.width - 210), y: Math.min(e.clientY - r.top, r.height - 40), fid, el, wx: w.x, wy: w.y });
  };
  const fit = () => {
    const r = box.current.getBoundingClientRect(), xs = dispFrames.map(f => f.x), ys = dispFrames.map(f => f.y);
    if (!xs.length) return setView({ x: 24, y: 40, z: 0.82 });
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...dispFrames.map(f => f.x + fw(f))) - x0, h = Math.max(...dispFrames.map(f => f.y + fh(f))) + 30 - y0;
    const z = Math.min(1.2, (r.width - 60) / w, (r.height - 70) / h);
    setView({ z, x: (r.width - w * z) / 2 - x0 * z, y: 46 - (y0 - 24) * z });
  };
  useEffect(() => { fit(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const linkOf = id => L.links.find(l => l.from === id);
  // 연결선: 요소 오른쪽 가운데 → 대상 화면 왼쪽 (오른쪽 화면이면) · 아니면 대상 화면 위쪽으로 둘러감
  const noodle = (a, f) => {
    const x1 = a.x + a.w, y1 = a.y + a.h / 2;
    return curveTo(x1, y1, f);
  };
  const curveTo = (x1, y1, f) => {
    let x2, y2, c1, c2;
    if (f.x > x1 - 4) { x2 = f.x; y2 = Math.min(Math.max(y1, f.y + Math.min(40, fh(f) / 2)), f.y + fh(f) - Math.min(40, fh(f) / 2)); const k = Math.max(30, (x2 - x1) / 2); c1 = [x1 + k, y1]; c2 = [x2 - k, y2]; }
    else { x2 = f.x + fw(f) / 2; y2 = f.y - 2; c1 = [x1 + 60, y1]; c2 = [x2, y2 - 90]; }
    return { d: `M${x1},${y1} C${c1} ${c2} ${x2},${y2}`, x1, y1, x2, y2, mx: (x1 + 3 * c1[0] + 3 * c2[0] + x2) / 8, my: (y1 + 3 * c1[1] + 3 * c2[1] + y2) / 8 };
  };
  const z = view.z;
  return (
    <div className="mk-fg" ref={box} onPointerDown={panDown} onContextMenu={e => ctx(e, null, null)}
      onDragOver={e => { if (e.dataTransfer.types.includes('text/blip-mat')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }}
      onDrop={e => {
        const raw = e.dataTransfer.getData('text/blip-mat'); if (!raw) return; e.preventDefault();
        const v = JSON.parse(raw), fid = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-frame]')?.dataset.frame, w = toWorld(e.clientX, e.clientY);
        if (v.t === 'screen' || !fid) { const id = layAddFrame(w.x, w.y, { kind: v.kind || (v.t === 'place' ? 'cell' : v.t === 'col' ? 'img' : 'text') }); setSel({ t: 'frame', id }); return; }
        const col = v.t === 'col' && M.collect.find(c => c.id === v.id);
        const kind = v.t === 'kind' ? v.kind : v.t === 'place' ? 'cell' : col?.imgs?.length ? 'img' : 'text';
        const id = layAdd(fid, kind);
        if (kind === 'text' && col) layLabel(id, col.title);
        setSel({ t: 'el', id });
      }}>
      <div className="mk-fg-w" ref={world} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${z})` }}>
        <svg className="mk-fg-ln" width="1" height="1">
          <defs><marker id="mkfgar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#0d99ff" /></marker></defs>
          {L.links.map(l => {
            const a = geo[l.from], f = L.frames.find(q => q.id === l.to); if (!a || !f) return null;
            const n = noodle(a, f), on = sel?.t === 'link' && sel.id === l.from, r = 1 / z;
            return (
              <g key={l.from} className={'nd' + (on ? ' on' : '') + (pend?.from === l.from && pend.mode !== 'new' ? ' ghost' : '')} onPointerDown={e => { if (e.button !== 0) return; e.stopPropagation(); setSel({ t: 'link', id: l.from }); }}
                onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setSel({ t: 'link', id: l.from }); const r = box.current.getBoundingClientRect(); setMenu({ x: e.clientX - r.left, y: e.clientY - r.top, link: l.from }); }}>
                <path d={n.d} className="hit" /><path d={n.d} className="ln" markerEnd="url(#mkfgar)" />
                <circle cx={n.x1} cy={n.y1} r="3.5" className="dot" />
                {on && !pend && <>
                  <circle cx={n.x1} cy={n.y1} r={6 * r} className="eh" onPointerDown={e => linkDrag(e, l.from, 'start')}><title>끌어서 다른 요소로 옮기기</title></circle>
                  <circle cx={n.x2} cy={n.y2} r={6 * r} className="eh" onPointerDown={e => linkDrag(e, l.from, 'end')}><title>끌어서 다른 화면으로 · 빈 곳에 놓으면 지워져요</title></circle>
                  <g className="del" transform={`translate(${n.mx},${n.my}) scale(${r})`} onPointerDown={e => { e.stopPropagation(); e.preventDefault(); layUnlink(l.from); setSel(null); }}>
                    <circle r="10" /><path d="M-3.5,-3.5 L3.5,3.5 M3.5,-3.5 L-3.5,3.5" /><title>화살표 지우기</title>
                  </g>
                </>}
              </g>);
          })}
          {pend && geo[pend.from] && (() => {
            const a = geo[pend.from], f = L.frames.find(q => q.id === pend.to);
            if (pend.mode === 'start' && f) return <path d={curveTo(pend.x, pend.y, f).d} className="tmp" markerEnd="url(#mkfgar)" />;
            const x1 = a.x + a.w, y1 = a.y + a.h / 2, k = Math.max(30, Math.abs(pend.x - x1) / 2);
            return <path d={`M${x1},${y1} C${x1 + k},${y1} ${pend.x - k},${pend.y} ${pend.x},${pend.y}`} className="tmp" markerEnd="url(#mkfgar)" />;
          })()}
          {/* 맥락 걸음 화면: 연결된 순서대로 화살표 체인 */}
          {dispFrames.slice(0, -1).map((f, i) => {
            const g = dispFrames[i + 1];
            if (!f.step || !g?.step) return null;
            const n = curveTo(f.x + fw(f), f.y + Math.min(90, fh(f) / 2), g);
            return <g key={'cx' + i} className="nd" style={{ pointerEvents: 'none' }}><path d={n.d} className="ln" markerEnd="url(#mkfgar)" /></g>;
          })}
        </svg>
        {dispFrames.map(f => (
          <div key={f.id} className={'mk-fg-f' + (sel?.t === 'frame' && sel.id === f.id ? ' sel' : '') + (pend && pend.mode !== 'start' && !f.step ? ' drop' : '')} data-frame={f.id} style={{ left: f.x, top: f.y }} data-comp={f.comp ? 1 : undefined}>
            <span className="mk-fg-fn" onPointerDown={e => frameDrag(e, f)} onDoubleClick={() => !f.step && setEdit(f.id)} onContextMenu={e => (f.step ? e.preventDefault() : ctx(e, f.id, null))}>
              {edit === f.id ? <input autoFocus defaultValue={f.t} spellCheck="false" aria-label="화면 이름" onPointerDown={e => e.stopPropagation()}
                onBlur={e => { layRenameFrame(f.id, e.currentTarget.value); setEdit(null); }} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); if (e.key === 'Escape') setEdit(null); }} /> : f.t}
            </span>
            <div className={'mk-ph-scr' + (f.comp ? ' comp' : '') + (f.step ? ' ctxf' : '')} style={{ width: fw(f), height: fh(f) }} onPointerDown={e => frameDrag(e, f)} onContextMenu={e => (f.step ? e.preventDefault() : ctx(e, f.id, null))}>
              {f.step && (
                <div className="mk-fg-ctx">
                  {f.step.v ? <StepView step={f.step} /> : <span className="ph"><i className={'g5-s g5s-' + f.step.s} />{f.step.a}</span>}
                </div>
              )}
              {!f.step && f.els.map(el => {
                const on = sel?.t === 'el' && sel.id === el.id, lk = linkOf(el.id);
                return (
                  <Fragment key={el.id}>
                  {mv && mv.fid === f.id && mv.idx === f.els.filter(q => q.id !== mv.id).indexOf(el) && el.id !== mv.id && <i className="mk-fg-ins" />}
                  <div data-el={el.id} className={'mk-fg-el k-' + el.kind + (on ? ' sel' : '') + (lk ? ' lk' : '') + (el.h ? ' sz' : '') + (mv?.id === el.id ? ' drag' : '')}
                    style={{ width: el.w, marginLeft: el.x, height: el.h, transform: mv?.id === el.id ? `translate(${mv.dx}px, ${mv.dy}px)` : undefined }}
                    onPointerDown={e => (on ? elDrag(e, f, el) : frameDrag(e, f, { t: 'el', id: el.id }))}
                    onDoubleClick={e => { if (TEXTY.includes(el.kind)) { e.stopPropagation(); setEdit(el.id); } }} onContextMenu={e => ctx(e, f.id, el)}>
                    <LayEl el={el} d={{ ...d, fid: f.id }} M={M} editing={edit === el.id} onEdited={t => { layLabel(el.id, t); setEdit(null); }} />
                    {on && <span className="tag" style={{ fontSize: 11 / z }}>{elName(el)}</span>}
                    {!edit && <span className="hd" onPointerDown={e => linkDrag(e, el.id)} title="끌어서 다른 화면에 놓으면 화살표가 생겨요" style={{ transform: `translateY(-50%) scale(${1 / z})` }}>＋</span>}
                    {on && !edit && !mv && ['r', 'b', 'rb'].map(s => <span key={s} className={'rz ' + s} style={{ '--k': 1 / z }} onPointerDown={e => rzDrag(e, f, el, s)} title={s === 'r' ? '폭' : s === 'b' ? '높이' : '크기'} />)}
                    {on && !mv && (el.w || el.h) ? <span className="sz-t" style={{ fontSize: 10 / z }}>{Math.round(geo[el.id]?.w || 0)} × {Math.round(geo[el.id]?.h || 0)}</span> : null}
                  </div>
                  </Fragment>);
              })}
              {!f.step && mv && mv.fid === f.id && mv.idx === f.els.filter(q => q.id !== mv.id).length && <i className="mk-fg-ins" />}
              {!f.step && !f.els.length && <span className="mk-fg-empty">우클릭 · 애셋 넣기</span>}
            </div>
            {/* 아래 면을 당기면 길어짐 (최소값 아래로는 안 줄어듦) */}
            <span className="mk-fg-rs" title={`아래로 당겨 길이 늘리기 · 최소 ${f.comp != null ? 48 : FH}`} onPointerDown={e => {
              e.stopPropagation(); e.preventDefault();
              const y0 = e.clientY, h0 = fh(f), z = vr.current.z;
              const mv = ev => layResizeFrame(f.id, h0 + (ev.clientY - y0) / z);
              const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
              addEventListener('pointermove', mv); addEventListener('pointerup', up);
            }} />
          </div>
        ))}
      </div>
      {mq && (() => {
        const sx = mq.x * z + view.x, sy = mq.y * z + view.y, W = box.current?.clientWidth || 800, H = box.current?.clientHeight || 600;
        const q = (mq.q || '').trim(), items = q ? ASSETS.filter(a => a[2].includes(q)).map(a => [a[0], '']) : SUGGEST;
        const left = Math.min(Math.max(8, sx), W - 300), top = sy + mq.h * z + 8 > H - 240 ? Math.max(8, sy - 246) : sy + mq.h * z + 8;
        return <>
          <div className="mk-fg-mq" style={{ left: sx, top: sy, width: mq.w * z, height: mq.h * z }} />
          {mq.open && <div className="mk-fg-pop" style={{ left, top }} onPointerDown={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}>
            <div className="acts">
              <button onClick={() => make({})}><i>▢</i>새 레이어</button>
              <button className={mq.mode === 'comp' ? 'on' : ''} onClick={() => setMq({ ...mq, mode: 'comp', q: '' })}><i>◇</i>새 컴포넌트</button>
              <button className={mq.mode === 'search' ? 'on' : ''} onClick={() => setMq({ ...mq, mode: 'search', q: '' })}><i>⌕</i>아이템 검색</button>
            </div>
            {mq.mode && <input autoFocus className="in" value={mq.q} spellCheck="false" placeholder={mq.mode === 'comp' ? '컴포넌트 이름 (예: 빵집 카드) · Enter' : '아이템 검색 (예: 지도, 별점)'} aria-label={mq.mode === 'comp' ? '컴포넌트 이름' : '아이템 검색'}
              onChange={e => setMq({ ...mq, q: e.target.value })}
              onKeyDown={e => { if (e.key !== 'Enter' || e.nativeEvent.isComposing) return; if (mq.mode === 'comp') make({ comp: mq.q.trim() }); else if (items[0]) make({ kind: items[0][0] }); }} />}
            {mq.mode !== 'comp' && <>
              <span className="hd">{q ? `검색 결과 ${items.length}` : '쓸 만한 아이템'}</span>
              <div className="items">{items.map(([k, why]) => { const a = ASSETS.find(x => x[0] === k); return (
                <button key={k} onClick={() => make({ kind: k })}><i>{a[1]}</i><span><b>{a[2]}</b>{why && <small>{why}</small>}</span></button>); })}
                {!items.length && <span className="none">없어요 · ‘새 컴포넌트’로 직접 만들어요</span>}</div>
            </>}
          </div>}
        </>;
      })()}
      <div className="mk-fg-hint">화면 끌기 · 옮기기 &nbsp;·&nbsp; 고른 요소 끌기 · 순서 &nbsp;·&nbsp; 모서리 · 크기 &nbsp;·&nbsp; 빈 곳 끌기 · 새 화면 &nbsp;·&nbsp; 우클릭 · 애셋 &nbsp;·&nbsp; <b>＋</b> 끌기 · 화살표</div>
      <div className="mk-fg-zoom" onPointerDown={e => e.stopPropagation()}>
        <button onClick={() => setView(v => ({ ...v, z: Math.max(0.3, v.z / 1.2) }))} aria-label="축소">−</button>
        <button className="v" onClick={fit} title="화면에 맞추기">{Math.round(z * 100)}%</button>
        <button onClick={() => setView(v => ({ ...v, z: Math.min(2, v.z * 1.2) }))} aria-label="확대">＋</button>
      </div>
      {menu && (
        <div className="mk-fg-menu" style={{ left: menu.x, top: menu.y }} role="menu" onPointerDown={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}>
          {menu.link ? <button className="dg" onClick={() => { layUnlink(menu.link); setSel(null); setMenu(null); }}>연결 끊기</button> : <>
            {menu.el && <>
              <span className="hd">{elName(menu.el)}</span>
              <button className="dg" onClick={() => { layRemove(menu.el.id); setSel(null); setMenu(null); }}>제거<kbd>⌫</kbd></button>
              {TEXTY.includes(menu.el.kind) && <button onClick={() => { setEdit(menu.el.id); setMenu(null); }}>글자 고치기</button>}
              {(menu.el.w || menu.el.h) && <button onClick={() => { laySize(menu.el.id, { full: 1 }); layRecEl('크기 원래대로', menu.el.id); setMenu(null); }}>크기 원래대로</button>}
              {menu.el.w && <button onClick={() => { const f = L.frames.find(q => q.id === menu.fid); laySize(menu.el.id, { x: (fw(f) - 24 - menu.el.w) / 2 }); setMenu(null); }}>가운데 맞추기</button>}
              <button className={menu.sub === 'link' ? 'on' : ''} onClick={() => setMenu({ ...menu, sub: menu.sub === 'link' ? null : 'link' })}>누르면 이동할 화면<i>›</i></button>
              {menu.sub === 'link' && <div className="sub">{L.frames.filter(f => f.id !== menu.fid).map(f => (
                <button key={f.id} className={linkOf(menu.el.id)?.to === f.id ? 'on' : ''} onClick={() => { layLink(menu.el.id, f.id); setMenu(null); }}>{f.t}{linkOf(menu.el.id)?.to === f.id && <em>✓</em>}</button>))}</div>}
              {linkOf(menu.el.id) && <button onClick={() => { layUnlink(menu.el.id); setMenu(null); }}>연결 끊기</button>}
              <hr />
            </>}
            {menu.fid && <>
              <span className="hd">애셋 넣기{menu.el ? ' · 이 요소 아래에' : ''}</span>
              <div className="as">{ASSETS.map(([k, e, t]) => (
                <button key={k} onClick={() => { const id = layAdd(menu.fid, k, menu.el?.id); setSel({ t: 'el', id }); setMenu(null); }}><i>{e}</i>{t}</button>))}</div>
              {!menu.el && <><hr /><button className="dg" onClick={() => { layRemoveFrame(menu.fid); setSel(null); setMenu(null); }}>이 화면 제거</button></>}
            </>}
            {!menu.fid && <button onClick={() => { const id = layAddFrame(menu.wx, menu.wy); setSel({ t: 'frame', id }); setMenu(null); }}>＋ 여기에 새 화면</button>}
          </>}
        </div>
      )}
    </div>
  );
}

/* 결과 · 커뮤니티: 공유 · 댓글 · 리믹스는 켜고 끄고 허용 대상을 고름 · 랭킹은 켜고 끄기만 */
function Community({ M }) {
  const ROWS = [['share', '공유', '링크로 건넬 수 있어요'], ['comment', '댓글', '보는 사람이 글을 남겨요'], ['remix', '리믹스', '이 지도를 가져가 자기 것으로 다시 만들어요'], ['rank', '랭킹', '빵서관 랭킹에 이 지도가 오를 수 있어요']];
  const aud = audName(), pool = people().filter(p => !p.all);
  const TO = [['all', '모든 사람'], ['aud', aud], ['pick', '고른 사람']];
  return (
    <div className="mk-comm">
      <span className="mk-k">커뮤니티</span>
      <div className="mk-comm-rows">
        {ROWS.map(([k, t, d]) => { const c = M.comm[k]; return (
          <div key={k} className={'mk-comm-r' + (c.on ? ' on' : '')}>
            <div className="top">
              <span className="tt"><b>{k === 'remix' ? '리믹스 허용' : k === 'rank' ? '랭킹 허용' : `${t} 허용`}</b><small>{d}</small></span>
              <button className={'mk-design-sw' + (c.on ? ' on' : '')} role="switch" aria-checked={c.on} aria-label={t + ' 허용'} onClick={() => setComm(k, { on: !c.on })} />
            </div>
            {c.on && k !== 'rank' && <>
              <div className="to"><span className="lb">허용 대상</span>
                <div className="seg">{TO.map(([v, l]) => <button key={v} className={c.to === v ? 'on' : ''} onClick={() => setComm(k, { to: v })}>{l}</button>)}</div>
              </div>
              {c.to === 'pick' && <div className="faces">{pool.map(p => (
                <button key={p.id} className={c.ids.includes(p.id) ? 'on' : ''} onClick={() => commPick(k, p.id)} aria-pressed={c.ids.includes(p.id)}><Face p={p} /><span>{p.n}</span></button>))}</div>}
              {k === 'remix' && <label className="ck"><input type="checkbox" checked={c.credit} onChange={() => setComm(k, { credit: !c.credit })} /> 리믹스에 원본(다인) 표시 남기기</label>}
            </>}
          </div>); })}
      </div>
    </div>
  );
}

/* 규칙 = 기능 (12-07): 고른 것 + 한 줄. 재료에선 후보를 거르고(빠진 곳은 흐리게), 결과에선 고른 화면의 글을 바꿈.
   아래 '규칙 목록'엔 재료 · 결과 규칙이 다 모여 켜고 끄고 지울 수 있음 */
/* 규칙 한 줄 넣기 — 따로 드러나지 않고, '＋ 규칙 추가' · 우클릭 · 빈칸선언에서 열림 */
function RuleAsk({ where, M, scope, onDone }) {
  const [t, setT] = useState('');
  const sc = scope || (where === 'gather' ? M.rsel : []);
  const go = v => { if (!v.trim()) return; addRule(where, v, sc); setT(''); onDone?.(); };
  return (
    <div className="mk-rask" onPointerDown={e => e.stopPropagation()}>
      <span className="hd">규칙 · {where === 'gather' ? (sc.length ? `고른 ${sc.length}곳에` : '모은 것 전체에') : sc.length ? '이 화면에' : '모든 화면에'}</span>
      <input autoFocus value={t} onChange={e => setT(e.target.value)} placeholder={where === 'gather' ? '예: 먹어 본 곳만 · Enter' : '예: 존댓말 적용 · Enter'} spellCheck="false" aria-label="규칙 한 줄"
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) go(t); if (e.key === 'Escape') onDone?.(); }} />
      <div className="hints">{RULE_HINTS[where].map(h => <button key={h} onClick={() => go(h)}>{h}</button>)}</div>
    </div>
  );
}

function RuleBar({ where, M }) {
  const [t, setT] = useState('');
  const [fs, setFs] = useState([]); // 결과: 고른 화면
  const frames = M.lay.frames;
  const scope = where === 'gather' ? M.rsel : fs;
  const go = v => { addRule(where, v, scope); setT(''); };
  const count = where === 'gather' ? M.places.filter(p => p.pick !== false && ruledOut(p)).length : null;
  const nameOf = r => (r.where === 'gather' ? `재료 · ${r.scope.length ? `고른 ${r.scope.length}곳` : '모은 것 전체'}` : `결과 · ${r.scope.length ? r.scope.map(id => frames.find(f => f.id === id)?.t?.replace(/^\d+ · /, '') || '?').join(', ') : '모든 화면'}`);
  return (
    <div className="mk-rbar" onPointerDown={e => e.stopPropagation()}>
      <div className="mk-rbar-h"><b>규칙</b><small>{where === 'gather' ? (M.rsel.length ? `고른 ${M.rsel.length}곳에` : '모은 것 전체에') : (fs.length ? `고른 ${fs.length}개 화면에` : '모든 화면에')} 한 줄로 붙여요</small>
        {count > 0 && <em>규칙으로 {count}곳 빠짐</em>}</div>
      {where === 'check' && <div className="mk-rbar-scope">{frames.map(f => { const on = fs.includes(f.id); return <button key={f.id} className={on ? 'on' : ''} onClick={() => setFs(x => on ? x.filter(y => y !== f.id) : [...x, f.id])}>{f.t}</button>; })}</div>}
      <div className="mk-rbar-in">
        <input value={t} onChange={e => setT(e.target.value)} placeholder={where === 'gather' ? '예: 먹어 본 곳만 · 줄 서는 곳 빼기' : '예: 존댓말 적용'} spellCheck="false" aria-label="규칙 한 줄"
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) go(t); }} />
        <button disabled={!t.trim()} onClick={() => go(t)}>붙이기</button>
      </div>
      <div className="mk-rbar-hints">{RULE_HINTS[where].map(h => <button key={h} onClick={() => go(h)}>{h}</button>)}</div>
      {M.rules.length > 0 && (
        <div className="mk-rlist">
          <span className="mk-k">규칙 목록 · {M.rules.length}</span>
          {M.rules.map(r => (
            <div key={r.id} className={'mk-rl' + (r.on ? '' : ' off') + (r.where === where ? ' here' : '')}>
              <button className={'mk-design-sw sm' + (r.on ? ' on' : '')} role="switch" aria-checked={r.on} aria-label={r.text + ' 켜기'} onClick={() => toggleRule(r.id)} />
              <span className="tx"><b>{r.text}</b><small>{nameOf(r)}{ruleUnknown(r) && ' · 블립이 아직 못 알아들어요'}</small></span>
              {r.scope.length > 0 && <button className="wide" onClick={() => widenRule(r.id)}>전체에 적용</button>}
              <button className="x" onClick={() => removeRule(r.id)} aria-label={r.text + ' 지우기'}>×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* 결과 · 다른 사람이 자기 데이터로 보기 (12-04): 허용 · 바뀌는 칸 · 누구 데이터로 미리보기 (블립 3 피드의 👁 · '내 데이터로 보기') */
function SwapPreview({ M }) {
  const sw = M.swap;
  return (
    <div className="mk-swap">
      <div className="top">
        <span className="tt"><b>다른 사람이 자기 데이터로 보기</b><small>틀은 그대로, 칸만 보는 사람의 데이터로 바뀌어요</small></span>
        <button className={'mk-design-sw' + (sw.on ? ' on' : '')} role="switch" aria-checked={sw.on} aria-label="다른 사람 데이터로 보기 허용" onClick={() => setSwap({ on: !sw.on })} />
      </div>
      {sw.on && <>
        <div className="row"><span className="lb">바뀌는 칸</span>
          <div className="chips">{SLOTS.map(([id, t]) => <button key={id} className={sw.slots.includes(id) ? 'on' : ''} onClick={() => toggleSlot(id)}>{t}</button>)}</div>
        </div>
        <small className="mk-swap-tip">누구 데이터로 보이는지는 위 ‘▶ 미리보기’에서 봐요</small>
      </>}
    </div>
  );
}

/* 결과 · 피드에 올리기 (12-04): 캐러셀 장 순서 · 표지 · 레이어 슬라이더 · 글 머리 버튼 (👁 · 저장 · 리믹스) */
function FeedPost({ M }) {
  const f = M.feed, frames = M.lay.frames;
  const BTN = [['eye', '👁 다른 사람 데이터'], ['save', '저장'], ['remix', '리믹스']];
  return (
    <div className="mk-feed">
      <div className="top">
        <span className="tt"><b>피드에 올리기</b><small>완성본을 한 장씩 넘기는 글로 올려요 · 끝은 레이어 슬라이더</small></span>
        <button className={'mk-design-sw' + (f.on ? ' on' : '')} role="switch" aria-checked={f.on} aria-label="피드에 올리기" onClick={() => setFeed({ on: !f.on })} />
      </div>
      {f.on && <>
        <div className="row"><span className="lb">표지 (첫 장)</span>
          <div className="chips">{frames.map((fr, k) => <button key={fr.id} className={f.cover === k ? 'on' : ''} onClick={() => setFeed({ cover: k })}>{fr.t || `화면 ${k + 1}`}</button>)}</div>
        </div>
        <div className="row"><span className="lb">넘기기</span>
          <div className="chips"><button className={f.layers ? 'on' : ''} onClick={() => setFeed({ layers: !f.layers })}>레이어 슬라이더</button></div>
        </div>
        <div className="row"><span className="lb">글 머리 버튼</span>
          <div className="chips">{BTN.map(([k, t]) => <button key={k} className={f[k] ? 'on' : ''} onClick={() => setFeed({ [k]: !f[k] })}>{t}</button>)}</div>
        </div>
        <p className="mk-feed-sum">@dain_bread · {M.title || M.topic} · {frames.length}장{M.swap.on ? " · 아래 버튼 '내 데이터로 보기'" : ''}</p>
      </>}
    </div>
  );
}

/* 결과 칸 전체: 디자인(맨 위) → 다른 데이터로 보기 → 피드 ('블립에게 고쳐 달라고 하기'는 뺌, 12-07) (흐름 요약 · '…은 이런 걸 보게 돼요' 설명은 뺌, 12-04) */
function ResultBody({ M }) {
  const [sel, setSel] = useState(null);
  return (
    <div className="mk-res">
      <DesignHead M={M} />
      {M.design && (M.shape === 'pdf' ? <ResultPdf M={M} /> : <LayoutCanvas M={M} sel={sel} setSel={setSel} />)}
      {/* 규칙은 따로 드러내지 않음 — 캔버스 우클릭 · 빈칸선언으로 (12-07) */}
      {/* <Community M={M} /> — 커뮤니티는 잠시 주석 (12-07) */}
      {!M.study && <SwapPreview M={M} />}{/* 영어 공부 주제엔 빵 앱 미리보기가 맞지 않아 뺌 */}
      <FeedPost M={M} />
    </div>
  );
}

/* 시뮬레이션 단계: 친구들 페르소나로 앱을 써 보게 함 · 일치율 기록 · 하네스(꼭 통과해야 할 조건) */
function SimBody({ s, M }) {
  const m = M.sim[s.id];
  const [mk, setMk] = useState(null); // 새 페르소나: { n, e, tr }
  const pool = people().filter(p => !p.all);
  const res = id => m.res?.find(r => r.pid === id);
  return (
    <div className="mk-sim">
      <section>
        <span className="mk-k">시뮬레이션 돌릴 페르소나를 골라주세요</span>
        <div className="mk-sim-ps">
          {pool.map(p => { const on = m.ids.includes(p.id), r = res(p.id); return (
            <button key={p.id} className={'mk-sim-p' + (on ? ' on' : '')} onClick={() => simToggle(s.id, p.id)} aria-pressed={on}>
              <Face p={p} /><span><b>{p.n}</b><small>{(p.traits || []).slice(0, 2).map(t => t.t).join(' · ') || '특성 없음'}</small></span>
              {r && m.rate && <em>{r.rate}%</em>}
            </button>); })}
          <button className={'mk-sim-p new' + (mk ? ' on' : '')} onClick={() => setMk(v => (v ? null : { n: '', e: FACES[0], tr: '' }))}><span className="mk-face"><i>＋</i></span><span><b>새로운 페르소나 만들기</b><small>이름 · 얼굴 · 특성</small></span></button>
        </div>
        {mk && (
          <div className="mk-sim-new">
            <input autoFocus placeholder="이름 (예: 회사 동료 지훈)" value={mk.n} onChange={e => setMk({ ...mk, n: e.target.value })} spellCheck="false" aria-label="페르소나 이름" />
            <div className="faces">{FACES.map(f => <button key={f} className={mk.e === f ? 'on' : ''} onClick={() => setMk({ ...mk, e: f })}>{f}</button>)}</div>
            <textarea rows={2} placeholder="특성을 쉼표로 (예: 빵보다 커피, 지도 앱 잘 못 씀, 사진 많이 찍음)" value={mk.tr} onChange={e => setMk({ ...mk, tr: e.target.value })} spellCheck="false" aria-label="페르소나 특성" />
            <button className="mk-btn" disabled={!mk.n.trim()} onClick={() => { simNew(s.id, mk.n, mk.e, mk.tr); setMk(null); }}>{mk.e} 페르소나 만들기</button>
          </div>
        )}
      </section>
      <section>
        <span className="mk-k">하네스 걸기 · 모든 페르소나가 통과해야 할 조건</span>
        <div className="mk-cq">
          {m.harness.map((h, i) => (
            <div key={i} className="r"><i>🪢</i><span>{h.t}</span>
              <button className={'sw' + (h.on ? ' on' : '')} role="switch" aria-checked={h.on} onClick={() => simHarnessToggle(s.id, i)} aria-label={h.t} />
              <button className="x" onClick={() => simHarnessRemove(s.id, i)} title="빼기" aria-label="빼기">−</button></div>))}
          <input className="add" placeholder="＋ 조건 더하기 (예: 새로운 곳 추가를 헤매지 않아요)" spellCheck="false" aria-label="하네스 조건 더하기" onKeyDown={commit(v => simHarnessAdd(s.id, v))} />
        </div>
      </section>
      <section className="mk-sim-run">
        <div className="mk-cq"><div className="r"><i>📈</i><span>일치율 기록하기 <small>예상한 반응과 실제 반응이 얼마나 맞는지</small></span>
          <button className={'sw' + (m.rate ? ' on' : '')} role="switch" aria-checked={m.rate} onClick={() => simRate(s.id)} aria-label="일치율 기록하기" /></div></div>
        <button className="mk-btn" disabled={!m.ids.length} onClick={() => simRun(s.id)}>▶ 시뮬레이션 돌리기{m.runs ? ` (${m.runs + 1}번째)` : ''}</button>
      </section>
      {m.res && (
        <section className="mk-sim-res">
          <span className="mk-k">결과{m.rate && ` · 평균 일치율 ${Math.round(m.res.reduce((a, r) => a + r.rate, 0) / m.res.length)}%`}</span>
          {m.res.map(r => { const p = M.people.find(x => x.id === r.pid); return (
            <div key={r.pid} className="row">
              <Face p={p} />
              <div className="b"><b>{p.n}</b><p>“{r.say}”</p>
                {r.pass.length > 0 && <div className="hs">{r.pass.map((x, i) => <span key={i} className={x.ok ? 'ok' : 'no'}>{x.ok ? '✓' : '✕'} {x.t}</span>)}</div>}</div>
              {m.rate && <div className="rt"><b>{r.rate}%</b><span className="bar"><i style={{ width: r.rate + '%' }} /></span></div>}
            </div>); })}
        </section>
      )}
    </div>
  );
}

function Panel({ n, title, sum, open, toggle, onDel, children, titleEdit }) {
  return (
    <div className={'mk-pn' + (open ? ' open' : '')}>
      <div className="mk-pn-h" onClick={toggle} role="button" tabIndex={0} aria-expanded={open} onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) toggle(); }}>
        <i className="n">{n}</i>
        {titleEdit ? <span className="mk-pn-te" onClick={e => e.stopPropagation()}>{titleEdit}</span> : <b>{title}</b>}
        {!open && <span className="sum">{sum}</span>}
        <span className="sp" />
        {onDel && <button className="mk-q-x" onClick={e => { e.stopPropagation(); onDel(); }} title="이 기준 삭제" aria-label="이 기준 삭제">−</button>}
        <i className="chev">⌃</i>
      </div>
      {open && <div className="mk-pn-b">{children}</div>}
    </div>
  );
}

/* 목적 맨 위: 콘텐츠 제목과 의도. 의도 칸은 보통 LLM 입력창처럼 파일 · 웹 · 스킬을 같이 붙임
   둘 다 적기 전엔 다른 카드(재료 · 결과 …)가 회색으로 잠겨 있음 */
const SKILLS = [['sk-blog', '내 블로그 말투', '지난 글 48편에서'], ['sk-map', '지도 앱 만들기', '핀 · 길찾기'], ['sk-spell', '맞춤법 · 표기 확인', '빵 이름 표기'], ['sk-trans', '번역', '영어 · 일본어']];
const ATT_IC = { file: '📄', web: '🔗', skill: '✦', post: '🔖' };
function PurposeBrief({ M }) {
  const b = M.brief;
  const [menu, setMenu] = useState(null); // null | 'root' | 'web' | 'skill'
  const [url, setUrl] = useState('');
  const file = useRef(null);
  useEffect(() => { if (!menu) return; const c = e => { if (!e.target.closest('.mk-pb-menu, .mk-pb-plus')) setMenu(null); }; addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, [menu]);
  const addFiles = fs => [...fs].forEach(f => briefAtt({ id: 'f-' + f.name + f.size, k: 'file', n: f.name }));
  if (b.busy === 'run') return (
    <div className="mk-pb-load" role="status">
      <span className="mk-pb-spin" />
      <b>의도에 맞춰 아이템을 가져오고 화면을 설계합니다</b>
      <small>{b.dt} · {b.di}</small>
      <span className="mk-pb-prog"><i /></span>
    </div>
  );
  return (
    <div className="mk-pb2">
      {/* 콘텐츠 제목 — 밑줄 한 줄 */}
      <label className="mk-pb-title"><span>콘텐츠 제목</span>
        <input value={b.dt} onChange={e => setBriefDraft('dt', e.target.value)} placeholder="예: 전세계 빵지도" spellCheck="false" aria-label="콘텐츠 제목" /></label>
      {/* 의도 — 넓은 입력칸 (LLM 입력창처럼 파일 · 웹 · 스킬 붙이기) */}
      <div className="mk-pb-intent"><span>의도</span>
        <div className="mk-pb-box" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files); }}>
          {b.att.length > 0 && <div className="mk-pb-atts">{b.att.map(x => <span key={x.id} className={'at ' + x.k}><i>{ATT_IC[x.k]}</i>{x.n}<button onClick={() => briefAtt(x)} aria-label={`${x.n} 빼기`}>×</button></span>)}</div>}
          <textarea value={b.di} onChange={e => setBriefDraft('di', e.target.value)} rows={5} spellCheck="false" aria-label="의도"
            placeholder="무엇을 위한 콘텐츠인가요? 예: 다음 유럽 여행 때 친구들이 내 빵 기록을 보고 동선을 짤 수 있게" />
          <div className="bar">
            <button className="mk-pb-plus" onClick={() => setMenu(m => (m === 'root' ? null : 'root'))} aria-label="파일 · 웹 · 스킬 붙이기" title="파일 · 웹 · 스킬 붙이기">＋</button>
            <span className="hint">파일 · 웹 · 스킬을 같이 붙일 수 있어요 · 파일은 끌어 놓아도 돼요</span>
          </div>
          {menu && (
            <div className="mk-pb-menu">
              {menu === 'root' && <>
                <button onClick={() => { setMenu(null); file.current?.click(); }}><i>📄</i>파일 올리기<small>사진 · PDF · 문서</small></button>
                <button onClick={() => setMenu('web')}><i>🔗</i>웹 링크 붙이기<small>참고할 페이지</small></button>
                <button onClick={() => setMenu('skill')}><i>✦</i>스킬 쓰기<small>{SKILLS.length}개</small></button>
              </>}
              {menu === 'web' && <div className="web">
                <input autoFocus value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" spellCheck="false" aria-label="웹 링크"
                  onKeyDown={e => { if (e.key === 'Enter' && url.trim()) { const u = url.trim(); briefAtt({ id: 'w-' + u, k: 'web', n: u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40) }); setUrl(''); setMenu(null); } if (e.key === 'Escape') setMenu(null); }} />
                <small>Enter로 붙여요</small></div>}
              {menu === 'skill' && SKILLS.map(([id, n, d]) => { const on = b.att.some(x => x.id === id); return (
                <button key={id} className={on ? 'on' : ''} onClick={() => briefAtt({ id, k: 'skill', n })}><i>✦</i>{n}<small>{on ? '✓ 붙임' : d}</small></button>); })}
            </div>
          )}
          <input ref={file} type="file" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
        </div>
      </div>
    </div>
  );
}

function PurposeEdit({ M }) {
  // 카드만: 질문 제목도 고치고, 빼고(−), 빈칸을 그려 '목적 추가'로 더함
  const [mq, setMq] = useState(null); // 빈칸 선언 사각형
  const [del, setDel] = useState(null); // 지우기 전에 묻기: { t, go }
  const [opn, setOpn] = useState(['who']); // 펼친 칸 · '무엇을 위한'은 누구를 정한 뒤 사용자가 엶
  const op = k => opn.includes(k), tg = k => setOpn(o => (o.includes(k) ? o.filter(x => x !== k) : [...o, k]));
  const wrap = useRef(null);
  const _down = e => {
    // 칸 사이 빈 곳에서만 빈칸을 그림. 칸(제목줄 등) 위에서 시작하면 클릭이 칸에 그대로 가야 열고 닫힘
    if (e.button !== 0 || (e.target !== e.currentTarget && !e.target.classList.contains('mk-qs-hint'))) return;
    e.stopPropagation(); // 화면 전체 빈칸선언 대신 이 칸의 빈칸선언
    const r = wrap.current.getBoundingClientRect(), o = { x: e.clientX - r.left, y: e.clientY - r.top };
    setMq({ x: o.x, y: o.y, w: 0, h: 0, open: false });
    const mv = ev => setMq({ x: Math.min(o.x, ev.clientX - r.left), y: Math.min(o.y, ev.clientY - r.top), w: Math.abs(ev.clientX - r.left - o.x), h: Math.abs(ev.clientY - r.top - o.y), open: false });
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setMq(m => (m && m.w > 20 && m.h > 20 ? { ...m, open: true } : null)); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  return (
    <div className="mk-qs rows" ref={wrap} /* 빈칸선언 잠시 꺼 둠 (12-15): onPointerDown={down} */>
      <PurposeBrief M={M} />
      {/* 12-07 타겟 오디언스(누구를 위해)는 잠시 꺼 둠
      <WhoPicker M={M} open={op('who')} toggle={() => tg('who')} /> */}
      {/* '무엇을 위한'(why)은 위 의도 칸이 대신함 */}
      {M.brief?.done && Object.entries(QX).filter(([k]) => k !== 'who' && k !== 'why' && !M.qOff.includes(k)).map(([k, q]) => {
        const w = widgetOf(k);
        return (
          <Panel key={k} n={q.n} title={qTitle(k)} sum={k === 'why' ? M.own.why : purText(k)} open={op(k)} toggle={() => tg(k)} onDel={() => setDel({ t: qTitle(k), go: () => removeQ(k) })}
            titleEdit={op(k) && <input className="mk-qt" defaultValue={qTitle(k)} key={k + qTitle(k)} spellCheck="false" aria-label="질문 고치기"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} onBlur={e => setQTitle(k, e.currentTarget.value)} />}>
            {w === 'chat' ? <Chat k={k} /> : w === 'qs' ? <CareQs k={k} M={M} ask={(t, go) => setDel({ t, go, q: 1 })} /> : w === 'range' ? <Range k={k} M={M} /> : w === 'count' ? <Count k={k} M={M} /> : <Tiles k={k} M={M} />}
          </Panel>
        );
      })}
      {M.extraQ.map(q => (
        <Panel key={q.id} n="✎" title={q.t || '이름 없는 기준'} sum={q.v} open={op(q.id) || M.newQ === q.id} toggle={() => tg(q.id)} onDel={() => setDel({ t: q.t || '이름 없는 기준', go: () => removeExtra(q.id) })}
          titleEdit={<input className="mk-qt" defaultValue={q.t} placeholder="무엇이 중요한가요?" autoFocus={M.newQ === q.id} spellCheck="false" aria-label="목적 제목"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} onBlur={e => setExtra(q.id, 't', e.currentTarget.value)} />}>
          <div className="mk-tiles"><div className="ts">
            {qOpts(q.t).map(o => <button key={o} className={'tl' + (q.v === o ? ' on' : '')} onClick={() => setExtra(q.id, 'v', o)}><span>{o}</span></button>)}
            <label className={'tl own' + (q.v && !qOpts(q.t).includes(q.v) ? ' on' : '')}><i>✎</i><input placeholder="내 답" defaultValue={qOpts(q.t).includes(q.v) ? '' : q.v} key={q.id + q.v} spellCheck="false" aria-label="내 답"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} onBlur={e => setExtra(q.id, 'v', e.currentTarget.value)} /></label>
          </div></div>
        </Panel>
      ))}
      {mq && (
        <div className="mk-mq" style={{ left: mq.x, top: mq.y, width: mq.w, height: mq.h }} onPointerDown={e => e.stopPropagation()}>
          {mq.open && <div className="mk-mq-chips"><button className="on" onClick={() => { setMq(null); addQ(); }}>목적 추가</button><button disabled>메모</button></div>}
        </div>
      )}
      {del && createPortal(
        <div className="mk-modal-bg" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setDel(null); }}
          onKeyDown={e => { if (e.key === 'Escape') setDel(null); }}>
          <div className="mk-modal" role="alertdialog" aria-modal="true" aria-labelledby="mk-del-t">
            <b id="mk-del-t">{del.q ? '이 질문을 삭제하시겠습니까?' : '해당 기준을 삭제하시겠습니까?'}</b>
            <p>‘{del.t}’{del.q ? ' 질문이 빠지고' : ' 기준이 목적에서 빠지고'}, 되돌릴 수 없어요.</p>
            <div className="bt">
              <button autoFocus onClick={() => setDel(null)}>취소</button>
              <button className="danger" onClick={() => { del.go(); setDel(null); }}>삭제</button>
            </div>
          </div>
        </div>, document.body
      )}
      {!mq && <span className="mk-qs-hint">빈 곳을 끌어 빈칸을 그리면 목적을 더할 수 있어요</span>}
    </div>
  );
}

/* 회색 미리보기: 이 칸이 어떤 결과로 채워질지 */
function Ghost({ id }) {
  if (id === 'gather') return <div className="mk-ghost chips">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ width: 54 + (i % 3) * 18 }} />)}</div>;
  if (id === 'form') return <div className="mk-ghost form"><i /><i /><i /></div>;
  if (id === 'script') return <div className="mk-ghost lines">{[90, 70, 84, 60].map((w, i) => <i key={i} style={{ width: w + '%' }} />)}</div>;
  if (id === 'check') return <div className="mk-ghost lines check">{[60, 46].map((w, i) => <i key={i} style={{ width: w + '%' }} />)}</div>;
  return <div className="mk-ghost lines">{[50].map((w, i) => <i key={i} style={{ width: w + '%' }} />)}</div>;
}

function Logs({ s }) {
  return <div className="mk-run">{s.logs.slice(0, s.shown + 1).map((l, k) => <div key={k} className={k < s.shown ? (k === s.logs.length - 1 ? 'fin' : '') : 'now'}>{k < s.shown ? '✓' : <span className="mk-spin" />} {l}</div>)}</div>;
}

function reviewText(s, M) {
  const r = recs(), n = parseInt(M.own.count, 10) || +M.pur.count;
  return {
    gather: `후보 ${M.places.length}곳을 찾았어요. 기준 ③⑤에 모두 맞는 곳은 ${r.rec.length + r.over.length}곳이에요.${r.rec.length < n ? ` ④ ${n}곳에 ${n - r.rec.length}곳 모자라요 — 기준 밖에서 더 넣거나, 직접 추가하거나, 기준을 넓혀 주세요.` : r.over.length ? ` ④ ${n}곳을 넘는 ${r.over.length}곳은 뒤로 뺐어요.` : ''}`,
    form: '② 목적에 맞춰 형태를 추천했어요. 이유를 보고 고르거나 직접 정해 주세요.',
    script: `① 말 걸듯 ${kept().length}곳의 한 줄을 썼어요. 문장을 눌러 바로 고칠 수 있어요.`,
    check: M.flags.length ? `완성본을 미리 봤어요. 규칙과 다른 곳 ${M.flags.length}개를 찾았어요.` : '완성본을 미리 봤어요. 규칙에 어긋나는 게 없어요.',
    research: `블립 공식 소개에서 사실 ${M.facts.length}개를 찾았어요. 출처가 없는 건 빨갛게 표시했어요.`,
    source: '실제 블립 화면 8개를 장면 후보로 준비했어요. 위 노드를 눌러 왼쪽에서 끌어다 모아 주세요.',
    rscript: `③ ${M.own.len || M.pur.len}초 대본 ${kept().length}줄이에요. 문장을 눌러 바로 고칠 수 있어요.`,
    scenes: '대본 한 줄마다 장면 하나예요. 길이를 바꾸거나 순서를 확인해 주세요.',
    rcheck: '2초마다 프레임을 펼쳐 봤어요. 확인할 곳 2개를 표시했어요.',
    render: '렌더를 마쳤어요. 제목을 고르거나 직접 써 주세요.',
  }[s.id] || `${s.choose?.t} 후보를 준비했어요.`;
}

/* ---------- 단계 안의 직접 조작 ---------- */
function Work({ s, M }) {
  if (s.kind === 'sim') return null; // 시뮬레이션은 전용 화면이 늘 보여줌
  if (s.id === 'research') return (
    <div className="mk-items">
      {M.facts.map(f => (
        <div key={f.id} className={'mk-row' + (f.pick === true ? ' on' : f.pick === false ? ' off' : '')}>
          <span className="t">{f.t} {f.rec && <span className="mk-tag rec">추천</span>}</span>
          <span className="acts"><button className={'mk-ch' + (f.pick === true ? ' on' : '')} onClick={() => pickFact(f.id, true)}>쓰기</button><button className={'mk-ch no' + (f.pick === false ? ' on' : '')} onClick={() => pickFact(f.id, false)}>안 쓰기</button></span>
          <span className="mk-chk">{f.src ? <span>🔗 {f.src}</span> : <span className="bad">✗ 출처 없음 · ⑤ 공식 출처만</span>}</span>
        </div>
      ))}
      <input className="mk-own wide" placeholder="사실 직접 추가 · Enter" onKeyDown={commit(addFact)} spellCheck="false" aria-label="사실 직접 추가" />
    </div>
  );
  if (s.id === 'scenes') return <Scenes M={M} />;
  if (s.id === 'gather') {
    const r = recs();
    const list = M.places.filter(visible).sort((a, b) => (r.rec.includes(b.id) - r.rec.includes(a.id)) || (r.over.includes(b.id) - r.over.includes(a.id)));
    return (
      <div className="mk-items">
        <input className="mk-own wide" placeholder="직접 넣기 · 도시 · 빵 (예: 교토 · 앙팡) 하고 Enter" onKeyDown={commit(v => addPlace(v))} spellCheck="false" aria-label="직접 넣기" />
        {list.map(p => {
          const m = match(p), isRec = r.rec.includes(p.id), over = r.over.includes(p.id), out = ruledOut(p), picked = M.rsel.includes(p.id);
          return (
            <div key={p.id} className={'mk-row' + (p.pick === true ? ' on' : p.pick === false ? ' off' : '') + (out ? ' ruled' : '') + (picked ? ' rsel' : '')}>
              <span className="t"><button className={'mk-rsel' + (picked ? ' on' : '')} onClick={() => toggleRsel(p.id)} aria-pressed={picked} title="골라서 규칙 붙이기">{picked ? '✓' : ''}</button>{p.n} · {p.b} {isRec && <span className="mk-tag rec">추천</span>}{p.own && <span className="mk-tag me">직접</span>}{out && <span className="mk-rchip" title="이 규칙 때문에 빠졌어요">규칙 · {out.text}</span>}</span>
              <span className="acts">
                <button className={'mk-ch' + (p.pick === true ? ' on' : '')} onClick={() => keep(p.id, true)}>넣기</button>
                <button className={'mk-ch no' + (p.pick === false ? ' on' : '')} onClick={() => keep(p.id, false)}>안 넣기</button>
              </span>
              <span className="mk-chk">{m.ok.map(x => <span key={x}>✓ {x}</span>)}{m.bad.map(x => <span key={x} className="bad">✗ {x}</span>)}{over && <span className="over">④ {M.own.count || M.pur.count}곳을 넘어 뒤로</span>}</span>
              {p.pick === true && <input className="mk-own" placeholder="이 곳에 붙일 내 메모 (선택) · Enter" defaultValue={p.memo} key={p.id + p.memo} spellCheck="false"
                onKeyDown={commit(v => setMemo(p.id, v))} onBlur={e => setMemo(p.id, e.currentTarget.value)} aria-label={p.n + ' 메모'} />}
            </div>
          );
        })}
      </div>
    );
  }
  if (s.id === 'form') {
    return (
      <div className="mk-items">
        {Object.entries(FORM).map(([k, f]) => {
          const [rv, rw] = formRec(k);
          return (
            <div key={k} className={'mk-row col' + (M.form[k] ? ' on' : '')}>
              <span className="t">{f.t}</span><span className="mk-sub">추천 이유 · {rw}</span>
              <div className="mk-opts">{f.o.map(([v, l, d]) => (
                <button key={v} className={'mk-opt' + (M.form[k] === v && !(k === 'type' && M.form.own) ? ' on' : '')} onClick={() => setForm(k, v)}>
                  {k === 'type' && <FormIcon v={v} />}<b>{l}</b><small>{d}</small>{v === rv && <span className="mk-tag rec r">추천</span>}
                </button>))}</div>
              {k === 'type' && <input className={'mk-own' + (M.form.own ? ' on' : '')} placeholder="다른 모양 직접 적기 (예: 엽서 한 장씩) · Enter" defaultValue={M.form.own} key={'fo' + M.form.own}
                spellCheck="false" onKeyDown={commit(setFormOwn)} aria-label="형태 직접 적기" />}
            </div>
          );
        })}
      </div>
    );
  }
  if (s.id === 'script' || s.id === 'rscript') {
    return (
      <div className="mk-items">
        {kept().map(p => {
          const ask = M.ask && M.log.find(l => l.id === M.ask && l.pid === p.id);
          return (
            <div key={p.id} className={'mk-row col' + (p.lineSt ? ' on' : '')}>
              <span className="t">{p.n} {p.lineSt === 'mine' ? <span className="mk-tag me">고침</span> : p.lineSt === 'ok' ? <span className="mk-tag src">좋아요</span> : <span className="mk-tag src">블립 초안</span>}</span>
              <textarea className={'mk-line' + (p.lineSt === 'mine' ? ' mine' : '')} rows={1} defaultValue={p.line} key={p.id + p.line} spellCheck="false" aria-label={p.n + ' 한 줄'}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }}
                onBlur={e => editLine(p.id, e.currentTarget.value)} />
              <div className="mk-line-acts">
                <button className={'mk-ch' + (p.lineSt === 'ok' ? ' on' : '')} onClick={() => accept(p.id)}>좋아요</button>
                <button className={'mk-ch' + (M.alts === p.id ? ' on' : '')} onClick={() => setAlts(p.id)}>다른 안</button>
                <input className="mk-own" placeholder="바라는 걸 적기 (예: 더 짧게 · 줄 서는 시간 넣어줘) · Enter" onKeyDown={commit(v => request(p.id, v))} spellCheck="false" aria-label={p.n + ' 요청'} />
              </div>
              {M.form.stars === 'yes' && <span className="mk-stars">별점 {[1, 2, 3, 4, 5].map(n => <button key={n} className={p.stars >= n ? 'on' : ''} onClick={() => setStar(p.id, n)} aria-label={n + '점'}>★</button>)}</span>}
              {M.alts === p.id && <div className="mk-alts">{p.alts.map((a, i) => <button key={i} onClick={() => pickAlt(p.id, i)}>{a}</button>)}</div>}
              {ask && <div className="mk-ask"><p>무엇이 별로였나요? 블립은 <b>{ask.why}</b>(→ {ask.dir})로 읽었어요.</p>
                <div>{Object.keys(REASONS).map(r => <button key={r} className={'mk-ch' + (r === ask.why ? ' on' : '')} onClick={() => setReason(ask.id, r)}>{r}</button>)}</div></div>}
            </div>
          );
        })}
      </div>
    );
  }
  if (s.id === 'check' || s.id === 'rcheck') {
    return (
      <div className="mk-items">
        {s.id === 'rcheck' && <Sheet M={M} />}
        {M.flags.map(f => (
          <div key={f.id} className={'mk-row col' + (f.res ? ' on' : '')}>
            <span className="t">{f.pid === '_all' ? '전체' : P(f.pid).n}</span>
            <span className="mk-sub">{flagQ(f)}</span>
            <div className="mk-line-acts">
              {f.o.map(o => <button key={o} className={'mk-ch' + (f.res === flagL(f, o) ? ' on' : '')} onClick={() => fix(f.id, o)}>{flagL(f, o)}</button>)}
              <input className={'mk-own' + (f.own ? ' on' : '')} placeholder="직접 고치기 (예: 출처 대신 내 사진 넣기) · Enter" defaultValue={f.own} key={f.id + f.own} onKeyDown={commit(v => fixOwn(f.id, v))} spellCheck="false" aria-label="직접 고치기" />
            </div>
          </div>
        ))}
        {!M.flags.length && <span className="mk-sub">기준에 어긋나는 게 없어요. 그대로 승인하면 돼요.</span>}
      </div>
    );
  }
  if (s.choose) {
    return (
      <div className="mk-items">
        <div className={'mk-row col' + (s.pick ? ' on' : '')}>
          <span className="t">{s.choose.t}</span>
          <div className="mk-line-acts">{s.choose.o.map(o => <button key={o} className={'mk-ch' + (s.pick === o && !s.own ? ' on' : '')} onClick={() => choose(s.id, o)}>{o}</button>)}</div>
          <input className={'mk-own' + (s.own ? ' on' : '')} placeholder={`직접 적기 · ${s.choose.hint} · Enter`} defaultValue={s.own} key={s.id + s.own} onKeyDown={commit(v => v.trim() && choose(s.id, v.trim(), true))} spellCheck="false" aria-label="직접 적기" />
        </div>
        {s.id === 'voice' && <Timing M={M} />}
      </div>
    );
  }
  if (s.id === 'render') {
    return (
      <div className="mk-items">
        <div className="mk-row col on">
          <span className="t">제목</span>
          <input className="mk-title-in" value={M.titleDraft || ''} onChange={e => setTitleDraft(e.target.value)} spellCheck="false" aria-label="제목"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) pickTitle(e.currentTarget.value, true); }} />
          <div className="mk-line-acts">{M.titles.map(t => <button key={t} className={'mk-ch' + (M.title === t ? ' on' : '')} onClick={() => pickTitle(t, false)}>{t}</button>)}</div>
        </div>
      </div>
    );
  }
  return null;
}

function Done({ s, M }) {
  const k = kept();
  const chips = {
    gather: k.map(p => p.n + (p.memo ? ' ✎' : '')),
    form: [M.form.own ? `직접: ${M.form.own}` : FORM.type.o.find(o => o[0] === M.form.type)?.[1], `별점 ${M.form.stars === 'yes' ? '넣기' : '빼기'}`, M.form.len === '3' ? '세 줄' : '한 줄'],
    script: [`고침 ${k.filter(p => p.lineSt === 'mine').length}`, `좋아요 ${k.filter(p => p.lineSt === 'ok').length}`, `초안 그대로 ${k.filter(p => p.lineSt === 'auto').length}`],
    check: M.flags.length ? M.flags.map(f => `${f.pid === '_all' ? '곳 수' : P(f.pid)?.n} · ${f.res}`) : ['어긋남 없음'],
    render: [M.title],
    research: [`쓸 사실 ${M.facts.filter(f => f.pick).length}`], source: M.collect.map(c => c.title),
    rscript: [`고침 ${k.filter(p => p.lineSt === 'mine').length}`, `좋아요 ${k.filter(p => p.lineSt === 'ok').length}`, `초안 그대로 ${k.filter(p => p.lineSt === 'auto').length}`],
    scenes: [`장면 ${k.length}`, `총 ${k.reduce((a, p) => a + (M.dur[p.id] || 4), 0)}초`],
    rcheck: M.flags.map(f => `${f.q.split(' · ')[0]} ${f.res}`),
  }[s.id] || [s.pick];
  return <div className="mk-done">{chips.filter(Boolean).map((c, i) => <span key={i}>{c}</span>)}</div>;
}

/* ---------- 릴스 전용: 단어별 타이밍 · 장면 · 콘택트 시트 · 9:16 완성본 ---------- */
const clipOf = (M, i) => { const imgs = M.collect.flatMap(c => c.imgs || []); return (imgs.length ? imgs : CLIPS)[i % (imgs.length || CLIPS.length)]; };
const Media = ({ m }) => (m.video ? <video src={m.video} autoPlay muted loop playsInline /> : <img src={m.img} alt="" />);
function Timing({ M }) {
  const words = kept().flatMap(p => p.line.split(/\s+/).map((w, i) => ({ w, id: p.id + i })));
  const [at, setAt] = useState(-1);
  const play = () => { let i = 0; setAt(0); const t = setInterval(() => { i++; if (i >= words.length) { clearInterval(t); setAt(-1); } else setAt(i); }, 260 / M.speed); };
  let tsec = 0;
  return (
    <div className="mk-timing">
      <div className="mk-timing-h"><b>단어별 타이밍</b><button className="mk-ch" onClick={play}>▶ 미리 듣기</button>
        <label className="mk-speed">읽는 속도 <input type="range" min="0.8" max="1.3" step="0.05" value={M.speed} onChange={e => setSpeed(+e.target.value)} onPointerUp={speedDone} /> <b>{M.speed.toFixed(2)}×</b></label></div>
      <div className="mk-words">{words.map((x, i) => { const t = tsec; tsec += 0.36 / M.speed; return <span key={x.id} className={i === at ? 'now' : i < at ? 'past' : ''} title={`${t.toFixed(2)}초`}>{x.w}</span>; })}</div>
      <span className="mk-sub">자막 · 컷 · 확대가 전부 이 타이밍에 맞춰져요</span>
    </div>
  );
}
function Scenes({ M }) {
  return (
    <div className="mk-scenes">
      {kept().map((p, i) => (
        <div key={p.id} className="mk-scene">
          <Media m={clipOf(M, i)} />
          <span className="n">{p.n} · {p.b}</span><span className="tx">{p.line}</span>
          <span className="mk-dur"><button onClick={() => setDur(p.id, (M.dur[p.id] || 4) - 1)} aria-label="짧게">−</button><b>{M.dur[p.id] || 4}초</b><button onClick={() => setDur(p.id, (M.dur[p.id] || 4) + 1)} aria-label="길게">＋</button></span>
        </div>
      ))}
    </div>
  );
}
function Sheet({ M }) {
  const n = Math.round((+(M.own.len || M.pur.len) || 30) / 2);
  const flagAt = { 2: 'rf1', 8: 'rf2' };
  return (
    <div className="mk-sheet">{Array.from({ length: n }, (_, i) => { const f = M.flags.find(x => x.id === flagAt[i]); return (
      <div key={i} className={'mk-frame' + (f && !f.res ? ' flag' : f ? ' fixed' : '')}><Media m={clipOf(M, Math.floor(i / 2.5))} /><span>0:{String(i * 2).padStart(2, '0')}</span></div>); })}</div>
  );
}
function ReelOut({ M, onCtx }) {
  const k = kept(), [i, setI] = useState(0);
  const ready = !['wait', 'run'].includes(M.stages.find(s => s.id === 'rscript')?.status);
  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % Math.max(1, k.length)), 1800); return () => clearInterval(t); }, [k.length]);
  const total = k.reduce((a, p) => a + (M.dur[p.id] || 4), 0);
  const music = M.stages.find(s => s.id === 'music')?.pick, voice = M.stages.find(s => s.id === 'voice')?.pick;
  return (
    <div className="mk-out" onContextMenu={onCtx}>
      <div className="mk-out-h" data-item="_all"><span className="mk-k">완성본 · 9:16 릴스</span><h3>{M.title || M.topic}</h3><span className="mk-by"><i>다</i>다인</span></div>
      <div className="mk-reel">
        <div className="mk-phone" data-item={k[i]?.id}>
          <Media m={M.media?.video && !M.collect.length ? { video: M.media.video } : clipOf(M, i)} />
          <span className="cap">{ready ? k[i]?.line : '대본 기다리는 중…'}</span>
          <span className="tag">{k[i]?.n}</span>
        </div>
        <div className="mk-tl">
          <div className="mk-tl-row"><b>장면</b><div className="trk">{k.map((p, j) => <span key={p.id} data-item={p.id} className={j === i ? 'on' : ''} style={{ flex: M.dur[p.id] || 4 }}>{p.b}</span>)}</div></div>
          <div className="mk-tl-row"><b>목소리</b><div className="trk"><span className="v" style={{ flex: 1 }}>{voice || '—'}</span></div></div>
          <div className="mk-tl-row"><b>음악</b><div className="trk"><span className="m" style={{ flex: 1 }}>{music || '—'}</span><span style={{ flex: 1, background: 'none' }} /></div></div>
          <span className="mk-sub">총 {total}초 · 우클릭 → .blip 보기</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- 완성본 ---------- */
function Out({ M, onCtx }) {
  if (M.kind === 'reel') return <ReelOut M={M} onCtx={onCtx} />;
  const k = kept();
  const sc = M.stages.find(s => s.id === 'script'); // 빵 지도엔 대본 단계가 없음 → 블립 첫 줄 그대로
  const scriptOk = !sc || !sc.on || !['wait', 'run'].includes(sc.status);
  const flagOn = p => M.flags.some(f => f.pid === p.id && !f.res);
  const line = p => (scriptOk ? p.line : <span className="mk-wait">한 줄 기다리는 중…</span>);
  const more = p => (M.form.len === '3' && scriptOk ? <span className="mk-more"> {p.memo || `${p.b}로 여는 ${p.n}의 아침.`}</span> : p.memo ? <span className="mk-more"> · {p.memo}</span> : null);
  const star = p => (M.form.stars === 'yes' ? <span className="mk-sr">{'★'.repeat(p.stars) + '☆'.repeat(5 - p.stars)}</span> : null);
  let body;
  if (!k.length) body = <div className="mk-empty">재료에서 넣은 곳이 여기 모여요.</div>;
  else if (!M.form.type) body = <div className="mk-skel">{k.map(p => <span key={p.id} data-item={p.id}>{p.n} · {p.b}</span>)}</div>;
  else if (M.form.type === 'map') body = (<>
    <svg className="mk-map" viewBox={`0 0 ${MW} ${MH}`} role="img" aria-label="지도">
      <g fill="var(--mk-land)">{DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.9" />)}</g>
      {k.filter(p => !p.nomap).map(p => <g key={p.id} data-item={p.id} transform={`translate(${px(p.lon)},${py(p.lat)})`}>{flagOn(p) && <circle r="13" fill="none" stroke="#e4572e" strokeWidth="2" />}<circle r="7" fill="#111" stroke="#fff" strokeWidth="2" /><text x="10" y="4">{p.n}</text></g>)}
    </svg>
    <div className="mk-maplist">{k.map(p => <div key={p.id} data-item={p.id} className={flagOn(p) ? 'flag' : ''}><b>{p.n}</b><span>{line(p)}{more(p)}</span>{star(p)}</div>)}</div>
  </>);
  else if (M.form.type === 'cards') body = <div className="mk-cards">{k.map(p => <div key={p.id} data-item={p.id} className={'mk-pcard' + (flagOn(p) ? ' flag' : '')} style={{ background: p.bg }}>{p.img && <img src={BREAD[p.img]} alt="" />}<span className="mk-nm">{p.n}</span><span className="mk-tx">{line(p)}</span>{more(p)}{star(p)}</div>)}</div>;
  else body = <div className="mk-maplist">{k.map((p, n) => <div key={p.id} data-item={p.id} className={flagOn(p) ? 'flag' : ''}><b>{n + 1}. {p.n}</b><span>{line(p)}{more(p)}</span>{star(p)}</div>)}</div>;
  return (
    <div className="mk-out" onContextMenu={onCtx}>
      <div className="mk-out-h" data-item="_all"><span className="mk-k">완성본{M.form.own ? ` · ${M.form.own}` : ''}</span><h3>{M.title || M.topic}</h3><span className="mk-by"><i>다</i>다인</span></div>
      {body}
      <span className="mk-sub">완성본에서 <kbd>우클릭</kbd> → <b>.blip 보기</b>로 다인이 손댄 흔적을 따로 볼 수 있어요.</span>
    </div>
  );
}

function LogRow({ l }) {
  const kind = { edit: '직접 고침', ask: '요청해서 고침', alt: '다른 안 고름', decide: '결정', own: '직접 적음', skip: '블립 기본값', mode: '진행 방식' }[l.kind];
  return (
    <div className="mk-log">
      <span className="w">{l.at} · {l.where} · {kind}</span>
      {l.before ? <span className="ba"><s>{l.before}</s><br />→ <b>{l.after}</b></span> : <span className="ba">{l.q} → <b>{l.a}</b></span>}
      {l.req && <span className="rej">요청 · “{l.req}”</span>}
      {l.why && <span className="rs"><span className="why">불만 · {l.why}{l.guessed ? ' (추정)' : ''}</span><span className="dir">방향 · {l.dir}</span></span>}
      {l.rej && <span className="rej">안 고른 안 · {l.rej.join(' / ')}</span>}
    </div>
  );
}

const FormIcon = ({ v }) => (v === 'map'
  ? <svg viewBox="0 0 100 54"><rect width="100" height="54" rx="6" fill="#f3f2ee" /><path d="M8 40q20-14 40-6t44-6" stroke="#bdbab1" fill="none" /><circle cx="30" cy="22" r="4" fill="#111" /><circle cx="62" cy="30" r="4" fill="#111" /><circle cx="80" cy="18" r="4" fill="#111" /></svg>
  : v === 'cards'
    ? <svg viewBox="0 0 100 54"><rect x="6" y="4" width="26" height="46" rx="4" fill="#bdbab1" /><rect x="37" y="4" width="26" height="46" rx="4" fill="#111" /><rect x="68" y="4" width="26" height="46" rx="4" fill="#bdbab1" /></svg>
    : <svg viewBox="0 0 100 54"><g fill="#111"><rect x="8" y="8" width="8" height="6" rx="2" /><rect x="8" y="24" width="8" height="6" rx="2" /><rect x="8" y="40" width="8" height="6" rx="2" /></g><g fill="#bdbab1"><rect x="22" y="8" width="66" height="6" rx="3" /><rect x="22" y="24" width="52" height="6" rx="3" /><rect x="22" y="40" width="60" height="6" rx="3" /></g></svg>);

/* ---------- 세로판 ---------- */

const toast = text => dispatchEvent(new CustomEvent('blip:toast', { detail: { text } }));
const WIRE_MSG = { cycle: '되돌아가는 연결은 만들 수 없어요', dup: '이미 이어져 있어요', bad: '그 방향으로는 이을 수 없어요' };

/* 수집 칸 · 모은 것: 처음엔 비어 있고, 왼쪽에서 직접 디깅해 고른 것만 쌓임 */
const SRC_NAME = { photo: '내 사진첩', saved: '저장 기록', web: '웹', own: '직접 만듦' };
/* 수집 흐름: 입구·출구 없이 네 묶음이 이어지고(내 데이터 → 브라우징 → MCP 연결 → 비교분석), 누르면 그 아래로 일이 뻗어 나옴.
   실제 실행 순서·연결은 그대로(store의 micro 그래프) · 여기선 보여주는 방식만 다름. Ctrl(⌘)+휠로 확대·축소 */
const groupOf = n => (n.mine ? 'mine' : n.conn ? 'mcp' : n.by ? 'browse' : GATHER_GROUPS.find(gr => gr.of?.includes(n.id) || gr.one === n.id)?.id || 'analyze');
function GatherTree({ M, g, st, editable }) {
  const [open, setOpen] = useState([]);
  const [z, setZ] = useState(1);
  const wrap = useRef(null);
  useEffect(() => {
    const el = wrap.current;
    const wh = e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZ(v => Math.min(2.5, Math.max(.5, v * Math.exp(-e.deltaY * .01)))); };
    el.addEventListener('wheel', wh, { passive: false });
    return () => el.removeEventListener('wheel', wh);
  }, []);
  const tg = id => setOpen(o => (o.includes(id) ? o.filter(x => x !== id) : [...o, id]));
  const [pop, setPop] = useState(null); // 'mcp' | 'rule'
  useEffect(() => { if (!pop) return; const c = e => { if (!e.target.closest('.mk-gt-addw')) setPop(null); }; addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, [pop]);
  const [askCard, setAskCard] = useState(false); // 카드 결제: 연결 전이면 먼저 연결을 물음
  const [dmenu, setDmenu] = useState(null); // '내 데이터' 우클릭 메뉴 { x, y, adding }
  useEffect(() => { if (!dmenu) return; const c = e => { if (!e.target.closest('.mk-dmenu')) setDmenu(null); }; addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, [dmenu]);
  const pick = id => { if (id === 'pay' && !M.cardLinked) { setAskCard(true); return; } if (['photos', 'saved', 'resv', 'web'].includes(id)) setSrc(id); };
  const stOf = ids => (ids.some(i => st[i] === 'run') ? 'run' : ids.length && ids.every(i => st[i] === 'done') ? 'done' : 'idle');
  return (
    <div className="mk-gt-frame" onPointerDown={e => e.stopPropagation()}>
    <div className="mk-gt-wrap" ref={wrap}>
      {dmenu && (
        <div className="mk-dmenu" style={{ left: dmenu.x, top: dmenu.y }} onContextMenu={e => { e.preventDefault(); e.stopPropagation(); }}>
          {dmenu.adding
            ? <input autoFocus placeholder="데이터 이름 · 예: 캐치테이블 방문 기록 · Enter" spellCheck="false" aria-label="데이터 추가"
                onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.currentTarget.value.trim()) { addMineData(e.currentTarget.value); setOpen(o => (o.includes('mine') ? o : [...o, 'mine'])); setDmenu(null); } if (e.key === 'Escape') setDmenu(null); }} />
            : <button onClick={() => setDmenu(d => ({ ...d, adding: true }))}>＋ 데이터 추가<small>내 데이터에 새 출처를 더해요</small></button>}
        </div>
      )}
      <div className="mk-gt" style={{ zoom: z }}>
        {M.gcols.map(id => (id.startsWith('c:') ? { id, t: CONNS.find(c => 'c:' + c.id === id)?.n, e: CONNS.find(c => 'c:' + c.id === id)?.e, conn: id.slice(2) } : GATHER_GROUPS.find(g => g.id === id))).filter(Boolean).map((gr, i, cols) => {
          const kids = g.nodes.filter(n => groupOf(n) === gr.id), on = open.includes(gr.id), gs = stOf(kids.map(n => n.id));
          const conns = null;
          return (
            <div key={gr.id} className="mk-gt-col">
              <div className="mk-gt-top">
                <button className={'mk-gt-g ' + gs + (on && !gr.one ? ' on' : '') + (gr.one ? ' one' : '') + (gr.one && !kids.length ? ' gone' : '')} onClick={() => { if (gr.ask) { dispatchEvent(new CustomEvent('blip:websurf')); return; } /* 웹 서핑 = 브라우저(글래스)가 위에 뜸 — Root가 받음 */ const L = gr.maps ? 'maps' : null; if (L) setSrc(M.src === L ? null : L); else if (!gr.one && !gr.conn) tg(gr.id); }}
                  onContextMenu={gr.id === 'mine' ? e => { e.preventDefault(); e.stopPropagation(); const r = wrap.current.getBoundingClientRect(); setDmenu({ x: e.clientX - r.left, y: e.clientY - r.top + 8, adding: false }); } : undefined} aria-expanded={gr.one || gr.maps || gr.ask || gr.conn ? undefined : on}>
                  <i>{gr.e}</i><b>{gr.t}</b>{!gr.one && <em>{gr.conn ? '연결됨' : gr.maps ? MAP_APPS.find(m => m.id === M.mapApp)?.n : gr.ask ? '브라우저' : gr.make ? M.collect.filter(c => ['gen', 'vid', 'fn'].includes(c.kind)).length : kids.length}</em>}
                  {editable && !gr.one && <span className="cx" role="button" tabIndex={0} onClick={e => { e.stopPropagation(); gcolRemove(gr.id); }} aria-label={gr.t + ' 묶음 빼기'} title="이 묶음 빼기">×</span>}
                  {gr.one && kids.length > 0 && editable && <span className="x" role="button" tabIndex={0} onClick={e => { e.stopPropagation(); removeNode('gather', gr.one); }} aria-label={gr.t + ' 빼기'} title="빼기">−</span>}
                  {gs === 'run' && <span className="mk-spin" />}{gs === 'done' && <span className="ok">✓</span>}
                </button>
                {i < cols.length - 1 && <span className="mk-gt-arrow" aria-hidden="true" />}
              </div>
              {on && !gr.one && !gr.maps && !gr.ask && !gr.conn && <div className="mk-gt-kids">
                {gr.make ? MAKE_MODES.map(([k, e, t]) => (
                  <div key={k} className={'mk-gt-k mk' + (M.src === 'make' && M.makeMode === k ? ' sel' : '')} onClick={() => (M.src === 'make' && M.makeMode === k ? setSrc(null) : setMake(k))} role="button" tabIndex={0}>
                    <i>{e}</i><span><b>{t}</b></span><em>{M.collect.filter(c => c.kind === { img: 'gen', vid: 'vid', fn: 'fn' }[k]).length || '＋'}</em>
                  </div>))
                : gr.maps ? MAP_APPS.map(m => (
                  <div key={m.id} className={'mk-gt-k conn' + (M.mapApp === m.id ? ' on done' : ' off')} onClick={() => setMapApp(m.id)} role="radio" aria-checked={M.mapApp === m.id} tabIndex={0}>
                    <i>{m.e}</i><span><b>{m.n}</b><small>{m.what}</small></span><em>{M.mapApp === m.id ? '선택됨' : '고르기'}</em>
                  </div>))
                : conns ? conns.map(c => { const c_on = M.conns.includes(c.id), nid = 'c_' + c.id; return (
                  <div key={c.id} className={'mk-gt-k conn' + (c_on ? ' on ' + (st[nid] || '') : ' off')} onClick={() => toggleConn(c.id)} role="button" tabIndex={0} title={`MCP · ${c.mcp}`}>
                    <i>{c.e}</i><span><b>{c.n}</b><small>{c.what}</small></span><em>{c_on ? '연결됨' : '연결'}</em>
                  </div>); })
                  : kids.map(n => (
                  <div key={n.id} className={'mk-gt-k ' + (st[n.id] || '') + (M.src === n.id ? ' sel' : '') + (n.own ? ' own' : '') + (n.by ? ' by' : '')} onClick={() => pick(n.id)} role="button" tabIndex={0}>
                    <span><b>{n.t}</b></span>
                    {n.id === 'pay' && <em className={M.cardLinked ? 'lk' : 'nl'}>{M.cardLinked ? '연결됨' : '연결 필요'}</em>}
                    {st[n.id] === 'done' && <span className="ok">✓</span>}{st[n.id] === 'run' && <span className="mk-spin" />}
                    {editable && <button className="x" onClick={e => { e.stopPropagation(); removeNode('gather', n.id); }} aria-label={n.t + ' 빼기'} title="빼기">−</button>}
                  </div>))}
                {!conns && !gr.maps && !gr.make && !kids.length && <span className="mk-gt-none">비어 있어요</span>}
              </div>}
            </div>
          );
        })}
        {/* 사용자가 눌러서 더하는 것: MCP 추가 (지도 등) · 규칙 추가 */}
        <div className="mk-gt-col adds">
          <div className="mk-gt-addw">
            <button className={'mk-gt-add' + (pop === 'mcp' ? ' on' : '')} onClick={() => setPop(p => (p === 'mcp' ? null : 'mcp'))}><i>🔌</i>＋ MCP 추가</button>
            {pop === 'mcp' && <div className="mk-gt-pop">
              <span className="hd">재료로 연결할 서비스</span>
              {[['map', '🗺️', '지도 서비스', '주소 · 길찾기 · 리뷰'], ...CONNS.map(c => ['c:' + c.id, c.e, c.n, c.what])].map(([id, e, n, w]) => { const has = M.gcols.includes(id); return (
                <button key={id} className={has ? 'on' : ''} onClick={() => { if (has) gcolRemove(id); else gcolAdd(id); setPop(null); }}><i>{e}</i><span><b>{n}</b><small>{w}</small></span><em>{has ? '연결됨' : '추가'}</em></button>); })}
            </div>}
          </div>
          <div className="mk-gt-addw">
            <button className={'mk-gt-add rule' + (pop === 'rule' ? ' on' : '')} onClick={() => setPop(p => (p === 'rule' ? null : 'rule'))}><i>📏</i>＋ 규칙 추가</button>
            {pop === 'rule' && <div className="mk-gt-pop"><RuleAsk where="gather" M={M} onDone={() => setPop(null)} /></div>}
          </div>
          {M.rules.filter(r => r.where === 'gather').map(r => (
            <div key={r.id} className={'mk-gt-rule' + (r.on ? '' : ' off')}>
              <button className={'mk-design-sw sm' + (r.on ? ' on' : '')} role="switch" aria-checked={r.on} aria-label={r.text + ' 켜기'} onClick={() => toggleRule(r.id)} />
              <span><b>{r.text}</b><small>{r.scope.length ? `고른 ${r.scope.length}곳` : '모은 것 전체'}{ruleUnknown(r) ? ' · 아직 못 알아들어요' : ''}</small></span>
              <button className="x" onClick={() => removeRule(r.id)} aria-label={r.text + ' 지우기'}>×</button>
            </div>))}
        </div>
      </div>
    </div>
      <div className="gp-zoom" onPointerDown={e => e.stopPropagation()}>
        <button onClick={() => setZ(v => Math.max(.5, v / 1.2))} aria-label="축소">−</button>
        <button className="v" onClick={() => setZ(1)} title="100%로">{Math.round(z * 100)}%</button>
        <button onClick={() => setZ(v => Math.min(2.5, v * 1.2))} aria-label="확대">＋</button>
      </div>
      {askCard && createPortal(
        <div className="mk-modal-bg" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setAskCard(false); }} onKeyDown={e => { if (e.key === 'Escape') setAskCard(false); }}>
          <div className="mk-modal" role="alertdialog" aria-modal="true" aria-labelledby="mk-card-t">
            <b id="mk-card-t">카드를 연결해주세요</b>
            <p>베이커리에서 결제한 내역으로 다녀온 빵집을 찾아요. 읽기만 하고, 결제나 수정은 하지 않아요.</p>
            <div className="bt">
              <button autoFocus onClick={() => setAskCard(false)}>취소</button>
              <button className="go" onClick={() => { linkCard(); setAskCard(false); }}>연결하기</button>
            </div>
          </div>
        </div>, document.body)}
    </div>
  );
}

// 재료 슬롯 전체가 받는 곳: 왼쪽에서 끌어 놓기 · ⌘V 붙여넣기 ('모은 것' 칸은 없앰, 12-07)
// 재료 아래 1/3 · 콘텐츠 애셋: 고른 것 · 만든 것이 모이는 곳 (12-07)
const CA_KIND = { photo: ['🖼️', '내 사진첩'], saved: ['🔖', '저장 기록'], web: ['🔗', '웹'], ask: ['✦', '웹 서핑'], resv: ['🗓️', '예약 · 방문'], own: ['✎', '직접 만듦'], clip: ['🎬', '영상'], gen: ['🎨', '만든 이미지'], vid: ['🎞️', '만든 영상'], fn: ['⚙️', '만든 기능'] };
// 애셋이 품은 곳들 중 규칙에 걸리는 곳 (규칙 = 필터 칩: 눌러야 걸림)
const caPids = c => (c.places || []).map(x => (typeof x === 'object' ? x.id : x));
const caOut = (c, rs) => caPids(c).filter(id => { const p = P(id); return p && rs.some(r => (!r.scope.length || r.scope.includes(id)) && ruleTest(r, p) === false); });
function ContentAssets({ M, contents }) {
  const [on, setOn] = useState([]); // 걸어 둔 필터(규칙 id)
  const rules = M.rules.filter(r => r.where === 'gather'), act = rules.filter(r => on.includes(r.id));
  const tg = id => setOn(o => (o.includes(id) ? o.filter(x => x !== id) : [...o, id]));
  const rows = M.collect.map(c => { const all = caPids(c), out = act.length ? caOut(c, act) : []; return { c, gone: all.length > 0 && out.length === all.length, cut: out.length }; });
  const shown = rows.filter(x => !x.gone), gone = rows.length - shown.length;
  return (
    <div className="mk-ca">
      <div className="mk-ca-h"><b>콘텐츠 애셋</b><small>{act.length ? `${shown.length} / ${M.collect.length}개` : `${M.collect.length}개`} · 위에서 고르거나 끌어 놓으면 여기 모여요</small></div>
      {rules.length > 0 && <div className="mk-ca-flt">
        <span>필터</span>
        {rules.map(r => { const n = M.collect.filter(c => { const a = caPids(c); return a.length && caOut(c, [r]).length === a.length; }).length; return (
          <button key={r.id} className={on.includes(r.id) ? 'on' : ''} onClick={() => tg(r.id)} aria-pressed={on.includes(r.id)}>{on.includes(r.id) ? '✓ ' : ''}{r.text}{n > 0 && <em>−{n}</em>}</button>); })}
        {act.length > 0 && gone > 0 && <small>{gone}개 빠짐</small>}
      </div>}
      {!M.collect.length ? <div className="mk-ca-none">아직 고른 게 없어요</div>
        : !shown.length ? <div className="mk-ca-none">필터에 모두 걸렸어요 · 필터를 눌러 풀 수 있어요</div>
        : <div className="mk-ca-row">{shown.map(({ c, cut }) => {
          const tile = c.key && contents?.find(t => t.key === c.key), [e, k] = CA_KIND[c.kind] || ['◻︎', c.kind];
          return (
            <div key={c.id} className="mk-ca-card">
              <div className="th" style={c.gen ? { background: c.gen.bg } : undefined}>
                {c.gen ? (c.gen.img ? <img className="gi" src={c.gen.img} alt="" style={{ filter: c.gen.f }} /> : <span className="emo">{c.gen.emo}</span>)
                  : c.imgs?.length ? <span className="imgs">{c.imgs.slice(0, 4).map((x, i) => <i key={i} style={{ background: x.bg }}>{x.video ? <video src={x.video} autoPlay muted loop playsInline /> : <img src={x.img} alt="" />}</i>)}</span>
                  : tile ? <span className="sc"><Slide layer={tile.cover} /></span>
                  : <span className="emo">{e}</span>}
                {c.kind === 'vid' && <em>▶</em>}
              </div>
              <button className="x" onClick={() => uncollect(c.id)} aria-label={c.title + ' 빼기'} title="빼기">×</button>
              <small>{k}{cut > 0 && <i className="cut"> · {cut}곳 빠짐</i>}</small><b>{c.title}</b>
            </div>);
        })}</div>}
    </div>
  );
}
function PasteKeys() {
  useEffect(() => {
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && !e.target.closest?.('input, textarea') && pasteGather()) e.preventDefault(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return null;
}
const gdrop = {
  onDragOver: e => { if (!e.dataTransfer.types.includes(DRAG_T)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; e.currentTarget.classList.add('over'); },
  onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('over'); },
  onDrop: e => { const d = e.dataTransfer.getData(DRAG_T); e.currentTarget.classList.remove('over'); if (d) { e.preventDefault(); dropGather(d); } },
};

/* 2-2 · 왼쪽 '재료' 패널: 재료(모은 애셋) · 도구(재료에선 모으는 도구 / 결과에선 화면 템플릿 · 컴포넌트)
   애셋 · 컴포넌트는 결과 캔버스로 끌어다 놓으면 그 화면에 들어감 */
const MAT_DT = 'text/blip-mat';

export default function MakeBoard({ contents, nav }) {
  const [hist, setHist] = useState(false); // 2-2 · HISTORY
  const M = useMake();
  const ref = useRef(null);
  const [ctx, setCtx] = useState(null);
  const [bv, setBv] = useState(null);
  // 빈칸선언: 재료 · 결과 칸의 빈 곳을 끌어 사각형을 그리면 → 그 자리에서 규칙 한 줄
  const [blank, setBlank] = useState(null); // { x, y, w, h, open, where }
  useEffect(() => { if (!blank?.open) return; const c = e => { if (!e.target.closest('.mk-blank-pop')) setBlank(null); }; addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, [blank?.open]);
  const _blankDown = (e, where) => { // (12-15) 지금은 호출하는 곳이 주석 — 코드는 남겨 둠 (다시 켤 때 이름을 blankDown으로)
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    const r = ref.current.getBoundingClientRect(), st = ref.current.scrollTop, o = { x: e.clientX - r.left, y: e.clientY - r.top + st };
    const mv = ev => { const x = ev.clientX - r.left, y = ev.clientY - r.top + st; setBlank({ x: Math.min(o.x, x), y: Math.min(o.y, y), w: Math.abs(x - o.x), h: Math.abs(y - o.y), where }); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setBlank(b => (b && b.w > 24 && b.h > 18 ? { ...b, open: true } : null)); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  const [sctx, setSctx] = useState(null); // 단계 우클릭 메뉴 (블립에게 실행 맡기기)
  const [askRun, setAskRun] = useState(false); // 무엇을 위한 건지 아무것도 안 적고 실행하면 먼저 물음
  // 예전 단계별 실행(작업 흐름) — 지금은 머리의 '실행 · 반영'으로 대신함 (12-07)
  const _startRun = () => { const u = untouched(); if (u.length) setAskRun(u); else startWork(); };
  const plan = M && (M.phase === 'plan' || M.phase === 'planrun');
  const covers = M ? coverList(M) : [];
  const selId = !M ? null : plan ? (M.finalOn && M.pub ? 'final' : M.purFocus ? 'purpose' : covers[Math.min(M.focus, covers.length - 1)].id) : (M.cell || 'out');
  useEffect(() => { ref.current?.querySelector('.mk-slot')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [selId]);
  useEffect(() => {
    const close = e => { if (!e.target.closest?.('.mk-ctx, .mk-bv')) { setCtx(null); setSctx(null); if (!e.target.closest?.('[data-item]')) setBv(null); } };
    const esc = e => { if (e.key === 'Escape') { setCtx(null); setBv(null); setSctx(null); } };
    addEventListener('pointerdown', close); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', close); removeEventListener('keydown', esc); };
  }, []);
  if (!M) return null;

  const onCtx = e => {
    const it = e.target.closest('[data-item]'); if (!it) return;
    e.preventDefault();
    const id = it.dataset.item, tr = id === '_all' ? M.log.filter(l => (l.pid === '_all' || l.kind === 'mode') && !l.auto) : touched(id);
    const r = ref.current.getBoundingClientRect();
    setCtx({ id, n: tr.length, x: e.clientX - r.left, y: e.clientY - r.top + ref.current.scrollTop });
  };
  const trace = id => (id === '_all' ? M.log.filter(l => (l.pid === '_all' || l.kind === 'mode') && !l.auto) : touched(id)).slice().reverse();
  const td = tendencies();
  const wire = (scope, a, b) => { const r = connect(scope, a, b); if (r !== 'ok') toast(WIRE_MSG[r]); };

  /* 위: 큰 단계 연결 */
  const onIds = M.stages.filter(s => s.on).map(s => s.id);
  const macroIds = ['purpose', ...onIds, 'out'];
  const macroState = Object.fromEntries(macroIds.map(id => {
    if (id === 'purpose') return [id, plan ? 'idle' : 'done'];
    if (id === 'out') return [id, M.phase === 'done' ? 'done' : 'idle'];
    const s = M.stages.find(x => x.id === id);
    if (!linked(id)) return [id, 'skip'];
    return [id, plan ? 'idle' : s.status === 'done' ? 'done' : s.status === 'wait' ? 'idle' : 'run'];
  }));
  const macroLabel = id => (id === 'purpose' ? '목적' : id === 'out' ? '완성본' : M.stages.find(s => s.id === id).t);
  const pickMacro = id => { if (plan) { if (id === 'purpose') return openPurpose(true); const i = covers.findIndex(c => c.id === id); if (i >= 0) setFocus(i); } else view(id); };

  /* 아래: 고른 칸 (길게 열림) */
  const slot = () => {
    if (selId === 'ctx') return <CtxSlot M={M} />;
    if (selId === 'final') return <FinalSlot M={M} />; // 03 완성본 (12-15)
    if (selId === 'check' && M.ctx?.comps) return <CtxDesignSlot M={M} />; // 청사진이 있으면 02 = 맥락설계 (전체 화면 + 컴포넌트 드롭다운) → Publish (12-15)
    if (selId === 'purpose' && M.ctx?.steps?.length) return ( // create 뒤에 돌아와도 같은 intention 첫 화면 (12-14)
      <section className="mk-slot ap-slot" style={{ '--c': '#2b2a27' }}><IntentCheck M={M} /></section>
    );
    if (selId === 'purpose') return (
      <section className="mk-slot" style={{ '--c': '#2b2a27' }}>
        {M.phase === 'planrun' ? <div className="mk-ghost lines">{[80, 64].map((w, i) => <i key={i} style={{ width: w + '%' }} />)}</div> : <PurposeEdit M={M} />}
        {/* 목적 상세 불릿 (12-11) — 커버 슬라이더가 빠지며 intention 칸 아래로 옮김 (12-14) */}
        {M.phase !== 'planrun' && <div className="mk-purwrap"><span className="mk-k">목적 상세</span><PurBullets /></div>}
      </section>
    );
    if (selId === 'out') return null;
    if (selId === '__add') return (
      <section className="mk-slot off" style={{ '--c': '#d8c3a0' }}>
        <header><b>과정 직접 추가</b><span className="mk-sub">왼쪽에서 이름을 적으면 여기 칸이 생겨요</span></header>
        <input className="mk-own" placeholder="과정 이름 · Enter" onKeyDown={commit(v => addStage(v))} spellCheck="false" aria-label="과정 직접 추가" />
      </section>
    );
    const s = M.stages.find(x => x.id === selId);
    if (!s.on) return (
      <section className="mk-slot off" style={{ '--c': s.c }}>
        <header><b>{s.t}</b><span className="mk-sub">빠진 단계</span></header>
        <button className="mk-ch" onClick={() => toggleStage(s.id)}>＋ 이 단계 넣기</button>
      </section>
    );
    const g = M.micro[s.id];
    const ids = ['in', ...g.nodes.map(n => n.id), 'out'];
    const order = s.order || [];
    const st = Object.fromEntries(ids.map(id => {
      if (id === 'in' || id === 'out') return [id, 'end'];
      if (!microOn(s.id, id)) return [id, 'skip'];
      if (s.status === 'run') { const k = order.indexOf(id); return [id, k < s.shown ? 'done' : k === s.shown ? 'run' : 'idle']; }
      return [id, ['review', 'open', 'done'].includes(s.status) ? 'done' : 'idle'];
    }));
    const lab = id => (id === 'in' ? '입구' : id === 'out' ? '다음으로' : g.nodes.find(n => n.id === id).t);
    const sub = Object.fromEntries(g.nodes.map(n => [n.id, { own: n.own, conn: n.conn }]));
    const editable = s.status === 'wait' || s.status === 'open' || plan;
    const own = g.nodes.filter(n => n.own);
    const r = !plan && s.status === 'open' ? ready(s) : null;
    return (
      <section className={'mk-slot ' + (plan ? 'plan' : s.status) + (s.id === 'gather' || s.id === 'source' ? ' fill mk-gdrop' : '')} style={{ '--c': s.c }} {...((s.id === 'gather' || s.id === 'source') ? gdrop : {})} /* 빈칸선언은 잠시 꺼 둠 (12-15): 컴포넌트 우클릭 UX를 얹어서 같이 봄 — onPointerDown={e => (s.id === 'gather' || s.id === 'check') && blankDown(e, s.id)} */ onContextMenu={e => { if (e.target.closest('input, textarea, [data-item]') || s.status === 'done') return; e.preventDefault(); const r = ref.current.getBoundingClientRect(); setSctx({ id: s.id, x: e.clientX - r.left, y: e.clientY - r.top + ref.current.scrollTop }); }}>
        <header>
          <b>{s.t}</b>{s.id !== 'check' && <span className="mk-sub" title={why(s.id)[0]}>{s.ag} ⓘ</span>}
          <span className="sp" />
          {s.skip && s.status !== 'done' && <span className="mk-tag src" title="우클릭으로 바꿀 수 있어요">블립에게 맡김</span>}
        </header>
        {s.id === 'check' ? null : s.id === 'gather' ? <GatherTree M={M} g={g} st={st} editable={editable} /> : <Graph ids={ids} label={lab} edges={g.edges} state={st} fixed={['in', 'out']} sub={sub} W={136} H={46} G={54} RG={14} size={M.nodeSize} onResize={setNodeSize} zoomable sel={s.id === 'gather' ? { photos: 'photos', saved: 'saved', web: 'web' }[M.src] : undefined}
          onPick={id => { if (s.id === 'gather' && ['photos', 'saved', 'resv', 'web'].includes(id)) setSrc(id); if (s.id === 'source' && ['record', 'shots', 'democlip'].includes(id)) setSrc('clips'); }}
          onConnect={editable ? (a, b) => wire(s.id, a, b) : undefined} onCut={editable ? (a, b) => cut(s.id, a, b) : undefined}
          onRemove={editable ? id => removeNode(s.id, id) : undefined} />}
        {s.id === 'check' && <ResultBody M={M} />}
        {s.kind === 'sim' && s.status !== 'done' && <SimBody s={s} M={M} />}
        {/* '일 끼워 넣기' 입력창은 뺌 (12-07)
        {editable && s.id !== 'check' && <input className="mk-own add" placeholder="＋ 일 끼워 넣기 (예: 친구 추천 받기) · Enter" onKeyDown={commit(v => addNode(s.id, v))} spellCheck="false" aria-label="일 끼워 넣기" />} */}
        {own.length > 0 && !plan && (
          <div className="mk-ownvals">{own.map(n => (
            <label key={n.id}><span>✎ {n.t}</span><input className={'mk-own' + (M.ownVals[n.id] ? ' on' : '')} defaultValue={M.ownVals[n.id] || ''} key={n.id + (M.ownVals[n.id] || '')}
              placeholder={s.id === 'gather' ? '결과를 직접 적기 (예: 교토 · 앙팡)' : '결과를 직접 적기'} onKeyDown={commit(v => setOwnVal(s.id, n.id, v))} spellCheck="false" /></label>))}</div>
        )}
        {(s.id === 'gather' || s.id === 'source') && <><PasteKeys /><ContentAssets M={M} contents={contents} /></>}
        {!plan && s.status === 'review' && <div className="mk-foot"><span>{reviewText(s, M)}</span><button className="mk-btn" onClick={() => see(s.id)}>결과 확인</button></div>}
        {!plan && s.status === 'open' && (<>
          <Work s={s} M={M} />
          <div className="mk-foot"><span>{r.need}</span><button className="mk-btn" disabled={!r.ok} onClick={() => approve(s.id)}>✓ 승인</button></div>
        </>)}
        {!plan && s.status === 'done' && <><Done s={s} M={M} /><button className="mk-ch" style={{ justifySelf: 'start' }} onClick={() => reopen(s.id)}>다시 열기</button></>}
      </section>
    );
  };

  return (
    <div className={'mk-board' + (plan && !nav ? ' rail' : '') + (nav && !hist && selId === 'check' ? ' full' : '')} ref={ref}>
      {/* 생성화면 세로 레일 (12-14): I intention · 01 히스토리 · 02 화면 — 접혀 있다가 hover 시 가로로 늘어남 (IG 웹 UI식).
          커버 슬라이더 대신 — 오른쪽 화면을 넓게 씀 */}
      {plan && !nav && (() => {
        const items = [
          // 청사진이 있으면 (12-15) 01 = 화면설계 (컴포넌트 · 연동 · 생성) · 02 = 맥락설계 (전체 화면 + 컴포넌트별 콘텐츠)
          { id: 'ctx', n: '01', t: M.ctx?.comps ? '화면설계' : '맥락', s: M.ctx?.comps ? `컴포넌트 ${M.ctx.steps.length}개 · 연동 · 생성` : M.ctx?.steps?.length ? `${M.ctx.steps.length}걸음 · 생략 ${M.ctx.extras?.length || 0}개` : '아직 빈 맥락' },
          { id: 'check', n: '02', t: M.ctx?.comps ? '맥락설계' : '화면', s: M.ctx?.comps ? `칸 ${M.ctx.comps.length}개 · 컴포넌트별 콘텐츠` : M.brief?.done ? '걸음이 프레임으로' : '실행하면 열려요' },
          ...(M.pub ? [{ id: 'final', n: '03', t: '완성본', s: '설계한 화면 전체보기' }] : []), // publish하면 생김
        ];
        const railOpen = M.intentOk || !!M.ctx?.declared; // 검색으로 들어오면 intention 확인 단계 없이 바로 열림 · sketch를 누르면 01 · 02 함께 열림
        const go = id => {
          setHist(false);
          if (id === 'purpose') return openPurpose(true);
          if (id === 'final') return openFinal(true);
          const i = covers.findIndex(c => c.id === id);
          if (i >= 0) setFocus(i);
        };
        return (
          <nav className="mkr" aria-label="생성 단계">
            <button className="mkr-home" onClick={closeMake} title="홈으로" aria-label="홈으로">
              <span className="n"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" /></svg></span>
              <span className="tx"><b>홈</b></span>
            </button>
            {/* 맥락(목적)은 따로 칸이 없음 — 맨 위 intention이 곧 맥락. 누르면 목적 편집 */}
            <button className={'mkr-brand' + (selId === 'purpose' ? ' on' : '')} onClick={() => go('purpose')} title="intention — 누르면 고쳐요"><span className="n">I</span><span className="tx"><b>intention</b><small>{purBullets().map(x => x.t).join(' · ') || M.brief?.title || M.topic || ''}</small></span></button>
            {items.map(x => (
              <button key={x.id} className={(selId === x.id ? 'on' : '') + (railOpen ? '' : ' lock')} disabled={!railOpen}
                onClick={() => go(x.id)} aria-current={selId === x.id ? 'page' : undefined} title={railOpen ? undefined : 'intention에서 sketch하면 열려요'}>
                <span className="n">{x.n}</span>
                <span className="tx"><b>{x.t}</b><small>{x.s}</small></span>
              </button>
            ))}
          </nav>
        );
      })()}
      {!M.ctx?.comps && <div className="mk-board-h">
        {plan && nav && (
          /* 2-2 · 위 네비바: 목적 – 재료 – 결과 · HISTORY (실행 전엔 회색 기운 · 눌러 볼 수는 있음) */
          <span className="mk22-brand"><i>B</i>{(M.brief?.title || M.brief?.dt || M.topic || '').toUpperCase()}</span>
        )}
        {plan && nav && (
          <nav className={'mk22-nav' + (M.brief?.done ? '' : ' gray') + (M.brief?.busy ? ' busy' : '')}>
            {covers.filter(c => c.id === 'ctx' || c.id === 'purpose' || c.on).map((c, i) => {
              const idx = covers.findIndex(x => x.id === c.id), on = !hist && selId === c.id;
              return <Fragment key={c.id}>
                {i > 0 && <i className="sep" />}
                <button className={on ? 'on' : ''} style={{ '--c': c.c }} onClick={() => { setHist(false); setFocus(idx); }} aria-current={on ? 'page' : undefined}>{c.t}</button>
              </Fragment>;
            })}
            <i className="sep" />
            <button className={'hist' + (hist ? ' on' : '')} onClick={() => setHist(h => !h)} aria-pressed={hist}>HISTORY</button>
          </nav>
        )}
        {plan ? (() => { const on = M.stages.filter(x => x.on); return (<>
          {!nav && <span className="mk-runsum">{on.length}단계</span>}
          <span className="sp" />
          {/* 목적에서 '실행'한 뒤엔 '반영': 재료를 바꾸면 눌러서 목적 · 결과 화면을 다시 설계 */}
          {M.brief?.ver
            ? <button className={'mk-btn run' + (matChanged() ? ' dirty' : '')} disabled={!matChanged()} onClick={reflow} title={matChanged() ? '바뀐 재료에 맞춰 목적과 결과 화면을 다시 설계해요' : '재료가 바뀌면 누를 수 있어요'}>↻ 반영{M.brief.ver > 1 && <small>{M.brief.ver - 1}</small>}</button>
            : <button className={'mk-btn run' + (briefReady() ? ' dirty' : '')} disabled={!briefReady() || !!M.brief?.busy} onClick={() => runBrief()} title={briefReady() ? '의도에 맞춰 아이템을 가져오고 화면을 설계해요' : '콘텐츠 제목과 의도를 적으면 눌러요'}>▶ 실행</button>}
        </>); })() : <span className="mk-k">{M.phase === 'done' ? '완성' : '작업 중'}</span>}
      </div>}
      {!plan && <section className="mk-macro">
        <Graph ids={macroIds} label={macroLabel} edges={M.macro} state={macroState} sel={selId} fixed={['purpose', 'out']} onPick={pickMacro}
          onConnect={(a, b) => wire('macro', a, b)} onCut={(a, b) => cut('macro', a, b)} W={68} H={34} G={20} />
        {Object.values(macroState).includes('skip') && <span className="mk-sub">흐린 단계는 목적에서 이어지지 않아 건너뛰어요. 점을 끌어 다시 이어 주세요.</span>}
      </section>}
      {nav && hist && (
        <section className="mk22-hist">
          <header><b>HISTORY</b><small>내가 정한 것 · 고친 것 · 반영한 것 — 최근 순 {M.log.length}개</small></header>
          {M.log.length ? M.log.slice().reverse().map(l => <LogRow key={l.id} l={l} />) : <p className="mk-sub">아직 기록이 없어요. 목적을 적고 실행하면 여기에 쌓여요.</p>}
        </section>
      )}
      {M.brief?.busy === 'reflow' && <div className="mk-reflow" role="status"><span className="mk-pb-spin" /><b>바뀐 재료에 맞춰 목적과 결과 화면을 다시 설계합니다</b><span className="mk-pb-prog"><i /></span></div>}
      {M.reflow?.fresh && selId !== 'purpose' && <div className="mk-reflow-note" onClick={ackReflow}>✓ 반영했어요 · {M.reflow.notes.purpose.replace(/^반영 \d+ · /, '')} · {M.reflow.notes.check}</div>}
      {blank && <div className="mk-blank" style={{ left: blank.x, top: blank.y, width: blank.w, height: blank.h }}>
        {blank.open && <div className="mk-blank-pop" onPointerDown={e => e.stopPropagation()}><RuleAsk where={blank.where} M={M} onDone={() => setBlank(null)} /></div>}
      </div>}
      {(() => {
        const body = nav && hist ? null : plan && selId !== 'purpose' && selId !== 'ctx' && !M.brief?.done && !M.ctx?.comps
          ? <div className="mk-locked" inert>{slot()}<span className="mk-locked-t">{M.brief?.busy ? '의도에 맞춰 화면을 설계하는 중…' : '맨 위 intention에서 의도를 적고 실행하면 열려요'}</span></div>
          : slot();
        return body; // 2-2: 재료/도구 패널은 뺌 — 재료에선 오른쪽 반이 디깅 화면 (App)
      })()}
      {!plan && (
        <section className={'mk-cell final' + (selId === 'out' ? ' focus' : '')}>
          <Out M={M} onCtx={onCtx} />
          {td.length > 0 && <div className="mk-tends"><span className="mk-k">보인 성향</span>{td.slice(0, 6).map(t => <span key={t.t} className="mk-tend">{t.t}<i>{t.ev.length}</i></span>)}</div>}
        </section>
      )}
      {askRun && createPortal(
        <div className="mk-modal-bg" onPointerDown={e => { if (e.target === e.currentTarget) setAskRun(false); }} onKeyDown={e => { if (e.key === 'Escape') setAskRun(false); }}>
          <div className="mk-modal" role="alertdialog" aria-modal="true" aria-labelledby="mk-run-t">
            <b id="mk-run-t">{askRun.map(x => `‘${x.t.replace(/\?$/, '')}’`).join(', ')}는 블립 판단으로 할까요?</b>
            <ul className="mk-run-ls">{askRun.map(x => <li key={x.k}><span>{x.t.replace(/\?$/, '')}</span><b>{x.g}</b></li>)}</ul>
            <p>손대지 않은 칸이에요. 다인님의 기록으로 블립이 짐작한 대로 진행해요.</p>
            <div className="bt">
              <button autoFocus onClick={() => setAskRun(false)}>직접 정하기</button>
              <button className="go" onClick={() => { setAskRun(false); startWork(); }}>블립 판단으로 실행</button>
            </div>
          </div>
        </div>, document.body
      )}
      {sctx && (() => { const st = M.stages.find(x => x.id === sctx.id); return (
        <div className="mk-ctx" style={{ left: sctx.x, top: sctx.y }} role="menu">
          {(st.id === 'gather' || st.id === 'check') && (sctx.rule
            ? <RuleAsk where={st.id} M={M} onDone={() => setSctx(null)} />
            : <button onClick={() => setSctx({ ...sctx, rule: 1 })}>＋ 규칙 붙이기<small>{st.id === 'gather' ? '모은 것을 한 줄로 거르기' : '결과 글을 한 줄로 바꾸기'}</small></button>)}
          {!sctx.rule && <button onClick={() => { setSkip(st.id, !st.skip); setSctx(null); }}>{st.skip ? '맡김 취소 · 직접 하기' : '블립에게 실행 맡기기'}<small>{st.t} · {st.skip ? '블립이 멈추면 다시 직접 정해요' : '블립이 기준대로 정하고 넘어가요'}</small></button>}
        </div>); })()}
      {ctx && (
        <div className="mk-ctx" style={{ left: ctx.x, top: ctx.y }} role="menu">
          <button disabled={!ctx.n} onClick={() => { setBv({ id: ctx.id, x: ctx.x, y: ctx.y }); setCtx(null); }}>.blip 보기<small>{ctx.n ? `다인의 흔적 ${ctx.n}개` : '손대지 않은 곳이라 흔적이 없어요'}</small></button>
        </div>
      )}
      {bv && (
        <div className="mk-bv" style={{ left: Math.max(8, Math.min(bv.x, (ref.current?.clientWidth || 400) - 340)), top: bv.y }}>
          <button className="x" onClick={() => setBv(null)} aria-label="닫기">×</button>
          <h4>{bv.id === '_all' ? (M.title || M.topic) : `${P(bv.id).n} · ${P(bv.id).b}`} <code>.blip</code></h4>
          {bv.id !== '_all' && P(bv.id).line !== P(bv.id).line0 && <span className="mk-sub">블립 첫 초안 “{P(bv.id).line0}”</span>}
          {trace(bv.id).map(l => <LogRow key={l.id} l={l} />)}
        </div>
      )}
    </div>
  );
}
