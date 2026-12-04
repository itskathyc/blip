// 왼쪽: 계획 중엔 '앨범 커버처럼 넘어가는 단계 슬라이더', 작업 중엔 '작업에 필요한 것 같이 찾기'(히스토리 · 인터넷)
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMake, coverList, setFocus, toggleStage, setSkip, why, setDig, webSearch, takeAsset, curStage, addStage, moveStage, setSrc, toggleFilter, addFilter, togglePhoto, P, pointerDrag, copyGather, toggleClip, editWhy, dropStage, closeTarget, setTgtText, setTgtCond, toggleFind, makeTarget, ackFresh, setMapApp, askLog, askBlip } from './store';
import { MAP_APPS, DOTS, MW, MH, px, py, HIST, PHOTO_FILTERS, PHOTOS, DIGS, WEB_HITS, CLIPS, TGT_KEYS, TGT_EXAMPLE, TGT_FINDS } from './makeData';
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
    rule: <g fill="none" stroke={g} strokeWidth="3" strokeLinecap="round"><path d="M16 20h68M16 34h68M16 48h68" /><circle cx="36" cy="20" r="5" fill={g} /><circle cx="62" cy="34" r="5" fill={g} /><circle cx="28" cy="48" r="5" fill={g} /></g>,
    check: <g fill="none" stroke={g} strokeWidth="3" strokeLinecap="round"><path d="M16 22l5 5 9-10M16 44l5 5 9-10" /><path d="M40 22h44M40 44h34" /></g>,
    music: <g fill={g}>{[10, 22, 16, 30, 12, 26, 18, 8, 24].map((h, i) => <rect key={i} x={14 + i * 8} y={38 - h / 2} width="4" height={h} rx="2" />)}</g>,
    thumb: <g><rect x="22" y="10" width="56" height="48" rx="5" fill="none" stroke={g} strokeWidth="3" /><circle cx="50" cy="34" r="10" fill={g} /></g>,
    trans: <text x="50" y="44" textAnchor="middle" fontSize="26" fontWeight="800" fill={g}>Aa あ</text>,
    publish: <g fill={g}><rect x="14" y="18" width="72" height="12" rx="4" /><rect x="14" y="38" width="40" height="6" rx="3" /></g>,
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
const modeOf = s => (s.id !== 'purpose' && !s.on ? 'sug' : s.custom ? 'own' : null);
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
    if (cur.id === 'purpose' || e.button !== 0) return;
    dragX.current = e.clientX;
    const mv = ev => { const dx = ev.clientX - dragX.current; if (Math.abs(dx) > 110) { moveStage(cur.id, dx > 0 ? 1 : -1); dragX.current = ev.clientX; } };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); dragX.current = null; };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  const planning = M.phase === 'planrun';
  const fresh = id => M.changes.some(c => c.sid === id && c.fresh);
  const anyFresh = M.changes.some(c => c.fresh);
  useEffect(() => { if (anyFresh) { const t = setTimeout(ackFresh, 4200); return () => clearTimeout(t); } }, [anyFresh]);
  const on = list.filter(s => s.id === 'purpose' || s.on);
  const w = cur.id === 'purpose' ? ['블립이 다인의 기록으로 짐작한 목적이에요. 모든 단계가 이 기준으로 움직여요.', '누구에게 · 무엇을 위해 · 어디까지 · 몇 곳 · 기준'] : why(cur.id);
  const mode = modeOf(cur), mi = MODE[mode];
  const add = v => { if (v.trim()) { addStage(v); setAdding(false); } };
  const [cm, setCm] = useState(null); // 커버 우클릭 메뉴
  const [ew, setEw] = useState(false); // 설명 고치는 중
  const [drop, setDrop] = useState(null); // 단계 빼기 전에 묻기
  useEffect(() => setEw(false), [cur.id]);
  useEffect(() => { const c = () => setCm(null); addEventListener('pointerdown', c); return () => removeEventListener('pointerdown', c); }, []);
  return (
    <div className="mk-left">
      <div className="mk-left-h">
        <b>{planning ? '시작하기 전에 계획부터 세울게요' : '이렇게 진행해도 될까요?'}</b>
        {planning && <span className="mk-sub mk-mono">{M.planLogs[Math.min(M.pshown, M.planLogs.length - 1)]}…</span>}
      {!planning && (
        <div className="mk-addwrap">
          <button className={'mk-addbtn' + (adding ? ' on' : '')} onClick={() => setAdding(a => !a)}>＋ 추가할 단계</button>
          {adding && (
            <div className="mk-addpop">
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
          const dealt = !planning || i <= M.pshown * 2;
          const md = modeOf(s), b = MODE[md];
          const style = {
            transform: `translateX(${d === 0 ? 0 : Math.sign(d) * (110 + (ad - 1) * 50)}px) translateZ(${d === 0 ? 0 : -150}px) rotateY(${d === 0 ? 0 : -Math.sign(d) * 52}deg)`,
            zIndex: 50 - ad, opacity: dealt ? (ad > 4 ? 0 : 1) : 0,
          };
          return (
            <button key={s.id} className={'mk-cover' + (fresh(s.id) ? ' fresh' : '') + (d === 0 ? ' center' : '') + (md === 'sug' ? ' off' : '') + (s.custom ? ' own' : '')} style={{ ...style, '--c': s.c }}
              onClick={() => (d === 0 ? null : setFocus(i))} onPointerDown={d === 0 ? grab : undefined} onContextMenu={e => { if (s.id === 'purpose' || !s.on) return; e.preventDefault(); setCm({ id: s.id, x: e.clientX, y: e.clientY }); }} aria-label={`${s.t} 단계${b ? " · " + b.t : ""}`} aria-current={d === 0}>
              <span className="mk-cv-n">{s.id === 'purpose' ? '00' : s.on ? String(on.findIndex(x => x.id === s.id)).padStart(2, '0') : '—'}</span>
              <span className="mk-cv-t">{s.t}</span>
              <Mini id={s.id} />
              {fresh(s.id) ? <span className="mk-cv-msg">{M.changes.filter(c => c.sid === s.id && c.fresh).map(c => c.did).join(' · ')}</span>
                : <span className="mk-cv-a">{s.was && <s>{s.was}</s>}{s.ag}</span>}
              {s.by && <Cause M={M} s={s} />}
              {b && <span className={'mk-cv-b ' + md} title={b.d}>{b.i} {b.t}</span>}
              {s.skip && s.on && <span className="mk-cv-b auto" title="우클릭으로 바꿀 수 있어요">블립에게 맡김</span>}
            </button>
          );
        })}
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
      {!planning && (
        <div className="mk-legend"><em>커버를 좌우로 끌면 순서가 바뀌어요</em></div>
      )}
      {!planning && (
        <div className="mk-ctl">
          <div className="mk-ctl-r1">
            <span className="mk-ctl-dot" style={{ background: cur.c }} />
            <b>{cur.t}</b>
            {mi && <span className={'mk-ctl-badge ' + mode} title={mi.d}>{mi.i} {mi.t}</span>}
            <span className="sp" />
            {cur.id !== 'purpose' && (cur.on
              ? <button className="mk-ch no" disabled={cur.status !== 'wait'} onClick={() => setDrop(cur)} title={cur.status === 'wait' ? '이 단계 빼기' : '이미 시작한 단계는 뺄 수 없어요'}>− 빼기</button>
              : <><button className="mk-ch on" onClick={() => toggleStage(cur.id)}>＋ 넣기</button>
                  <button className="mk-ch no" onClick={() => setDrop(cur)} title="이 제안 빼기">− 빼기</button></>)}
          </div>
          {ew && cur.id !== 'purpose'
            ? <textarea className="mk-ctl-why edit" autoFocus defaultValue={w[0]} spellCheck="false" aria-label="설명 고치기"
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } if (e.key === 'Escape') setEw(false); }}
                onBlur={e => { const r = editWhy(cur.id, e.currentTarget.value); setEw(false);
                  if (r && (r.gone.length || r.added.length)) dispatchEvent(new CustomEvent('blip:toast', { detail: { text: [r.gone.length && `노드 빼기: ${r.gone.join(' · ')}`, r.added.length && `노드 추가: ${r.added.join(' · ')}`].filter(Boolean).join(' / ') } })); }} />
            : <p className="mk-ctl-why" onDoubleClick={() => cur.id !== 'purpose' && cur.on && setEw(true)} title={cur.id !== 'purpose' ? '더블클릭해서 고치기 · 지운 말의 노드는 빠지고, 새로 쓴 말은 노드로 들어가요' : undefined}>{w[0]}</p>}
          <span className="mk-dec">{cur.id === 'purpose' ? '오른쪽 카드에서 고르거나 직접 적어요' : mode === 'sug' ? MODE.sug.d : `다인이 정할 것 · ${w[1]}`}</span>
        </div>
      )}
    </div>
  );
}

function Dig({ M, onSearch }) {
  const s = curStage();
  const hist = (s && HIST[s.id]) || [];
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
const SRC_T = { photos: '내 사진첩', saved: '저장 기록', resv: '예약 · 방문 기록', web: '웹 찾기', ask: '추가정보 찾기', maps: '지도 서비스' };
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
function Saved({ M, contents }) {
  const list = DIGS.map(d => ({ ...d, tile: contents?.find(t => t.key === d.key) })).filter(d => d.tile);
  const [i, setI] = useState(0);
  const d = list[Math.min(i, list.length - 1)];
  useCopy(() => (d ? { kind: 'saved', key: d.key, title: d.tile.title } : null));
  if (!d) return <div className="mk-src-body"><span className="mk-sub">저장한 콘텐츠가 없어요</span></div>;
  return (
    <div className="mk-src-body saved">
      <div className="mk-svg">
        {list.map((x, j) => <SavedCard key={x.key} d={x} on={j === i} took={M.collect.some(c => c.key === x.key)} pick={() => setI(j)} />)}
      </div>
      <div className="mk-drag-hint">카드를 끌어 오른쪽 ‘모은 것’에 놓아요 · 눌러 고르고 ⌘C도 돼요 →</div>
    </div>
  );
}

/* ---------- 예약 · 방문 기록: 네이버 예약 '예약·방문 내역'처럼. 버전3 빵지도(DAIN)와 같은 곳 · 같은 방문 횟수 (데모용 가상 기록) ---------- */
const DOW = '일월화수목금토';
const fmt = d => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} (${DOW[d.getDay()]}) ${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
const RESV = (() => {
  const shop = x => (x.addr.includes(' · ') ? x.addr.split(' · ')[0] : `${x.n} ${x.b}`), where = x => (x.addr.includes(' · ') ? x.addr.split(' · ').slice(1).join(' · ') : x.addr);
  const row = (x, i, done, d) => ({ id: 'rv' + i, n: x.n, b: x.b, lon: x.lon, lat: x.lat, line: x.line, emo: x.emo, shop: shop(x), addr: where(x), v: x.v, s: x.s, done, when: fmt(d), ppl: 1 + (i % 3 === 0) });
  const up = DAIN.places.filter(x => x.want).map((x, i) => row(x, 100 + i, false, new Date(2027, i * 2 + 1, 6 + i * 5, 8 + (i % 3), i % 2 ? 30 : 0)));
  const past = DAIN.places.filter(x => !x.want).map((x, i) => row(x, i, true, new Date(2026, 10 - i * 2, 22 - (i * 7) % 20, 7 + (i % 4), (i * 15) % 60)));
  return [...up, ...past];
})();
const PER = 9;
function Resv() {
  const [tab, setTab] = useState('all');
  const [pg, setPg] = useState(0);
  const [sel, setSel] = useState([]);
  const list = RESV.filter(r => tab === 'all' || (tab === 'done') === r.done);
  const pages = Math.max(1, Math.ceil(list.length / PER)), page = list.slice(pg * PER, pg * PER + PER);
  const rows = RESV.filter(r => sel.includes(r.id));
  useCopy(() => (rows.length ? { kind: 'resv', rows } : null));
  const tg = id => setSel(v => (v.includes(id) ? v.filter(x => x !== id) : [...v, id]));
  return (
    <div className="mk-src-body nv">
      <div className="mk-nv">
        <div className="mk-nv-top"><span className="lg">N</span><b>예약</b><span className="sp" /><span className="me">dain_bread 님</span></div>
        <div className="mk-nv-h"><h4>예약 · 방문 내역</h4><span className="mk-sub">버전3 빵지도와 같은 곳들이에요 · 가상 기록</span></div>
        <div className="mk-nv-tabs">{[['all', '전체', RESV.length], ['up', '예약', RESV.filter(r => !r.done).length], ['done', '방문 완료', RESV.filter(r => r.done).length]].map(([k, t, n]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setPg(0); }}>{t} <em>{n}</em></button>))}</div>
        <div className="mk-nv-list">
          {page.map(r => (
            <div key={r.id} className={'mk-nv-it' + (sel.includes(r.id) ? ' on' : '')} onClick={() => tg(r.id)} {...drag({ kind: 'resv', rows: sel.includes(r.id) ? rows : [r] })}>
              <span className="nv-th">{r.emo}</span>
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
          <i /><i /><i />
          {doc && <button className="mk-br-back" onClick={() => setDoc(null)} aria-label="뒤로">‹</button>}
          <input placeholder="검색하거나 주소 입력" defaultValue={q} spellCheck="false" aria-label="웹 검색"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { setQ(e.currentTarget.value.trim()); setDoc(null); } }} />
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
      {q && <div className="mk-drag-hint">{took ? '✓ 모았어요' : '결과나 페이지를 끌어 오른쪽 ‘모은 것’에 놓아요 →'}</div>}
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

function Source({ M, contents }) {
  const list = coverList(M);
  return (
    <div className="mk-left src">
      <div className="mk-mini-covers">
        {list.filter(s => s.id === 'purpose' || s.on).map(s => (
          <button key={s.id} className={'mk-mc' + (s.id === 'gather' || s.id === 'source' ? ' on' : '')} style={{ '--c': s.c }} onClick={() => { setSrc(null); setFocus(list.findIndex(x => x.id === s.id)); }}>{s.t}</button>
        ))}
      </div>
      <div className="mk-src-h">
        <b>재료 · {(M.kind === 'reel' ? SRC_REEL : SRC_T)[M.src]}</b>
        <span className="mk-seg sm">{Object.entries(M.kind === 'reel' ? SRC_REEL : SRC_T).map(([k, t]) => <button key={k} className={M.src === k ? 'on' : ''} onClick={() => setSrc(k)}>{t}</button>)}</span>
        <button className="mk-src-x" onClick={() => setSrc(null)} aria-label="닫기" title="슬라이더로 돌아가기">×</button>
      </div>
      {M.src === 'photos' && <Photos M={M} />}
      {M.src === 'saved' && <Saved M={M} contents={contents} />}
      {M.src === 'resv' && <Resv />}
      {M.src === 'maps' && <MapPick M={M} />}
      {M.src === 'ask' && <AskBlip M={M} />}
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
  if (M.phase === 'planrun' || M.phase === 'plan') return <Covers M={M} />;
  return <Dig M={M} onSearch={onSearch} />;
}
