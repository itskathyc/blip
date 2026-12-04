// 오른쪽 노드 판 (Weavy처럼): 위 = 큰 단계 연결 · 아래 = 가운데 커버 단계의 칸이 길게 열림 (작은 일 노드 + 직접 조작)
// 작업이 시작돼도 같은 판에서 노드에 불이 들어오며 진행 → 맨 아래 완성본
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Graph from './Graph';
import Slide from '../Slide/Slide';
import {
  useMake, kept, P, brief, why, match, recs, formRec, ready, see, approve, reopen, setSkip, toggleStage, setFocus,
  setPur, setOwnPur, keep, addPlace, setMemo, setForm, setFormOwn, accept, editLine, request, pickAlt, setAlts, setReason, setStar,
  fix, fixOwn, flagQ, flagL, choose, setTitleDraft, pickTitle, touched, tendencies, coverList,
  visible, view, connect, cut, addNode, removeNode, setOwnVal, microOn, linked, addStage, startWork, qTitle, setQTitle, removeQ, addQ, setExtra, removeExtra, qOpts, setSrc, uncollect, dropGather, DRAG_T, pasteGather, QX, pickFact, addFact, setDur, setSpeed, speedDone, people, toggleAud, pinPerson, newPerson, openTarget, focusWho, addTrait, removeTrait, pending, cards, confirmAud, confirmStage, cancelStage, chatOf, sayChat, purText, removeCareQ, addCareQ, toggleCareOwn, removeCareOwn, toggleConn, setNodeSize, untouched, linkCard, simToggle, simNew, simRate, simHarnessAdd, simHarnessToggle, simHarnessRemove, simRun,  applyStory, undoStory,  toggleDesign, setShape, ASSETS, elName, layRemove, layAdd, layLabel, layLink, layUnlink, layMoveLink, layMoveFrame, layAddFrame, layRemoveFrame, layRenameFrame, askDesign, layUndo, layResizeFrame, setComm, commPick, audName, setMapApp, setSys, setSwap, toggleSlot, setFeed,
} from './store';
import { FORM, REASONS, BREAD, DOTS, MW, MH, px, py, DIGS, CLIPS, FACES, CONNS, GATHER_GROUPS, SCOPET, MAP_APPS, SYS, SLOTS } from './makeData';
import { AppPage } from '../Wow/BreadFeed';
import { DAIN, ME, OTHERS } from '../Wow/breadData';
import './Make.css';

const commit = fn => e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); fn(e.currentTarget.value); if (e.currentTarget.tagName === 'INPUT') e.currentTarget.value = ''; } };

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
      <button className={'mk-design-sw' + (M.design ? ' on' : '')} role="switch" aria-checked={M.design} onClick={toggleDesign} aria-label="디자인 보여주기" />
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
    case 'memo': return <div className="mk-ph-memo"><V v={p0?.line} n="한 줄 메모" /></div>;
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
    const r = box.current.getBoundingClientRect(), xs = L.frames.map(f => f.x), ys = L.frames.map(f => f.y);
    if (!xs.length) return setView({ x: 24, y: 40, z: 0.82 });
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...L.frames.map(f => f.x + fw(f))) - x0, h = Math.max(...L.frames.map(f => f.y + fh(f))) + 30 - y0;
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
    <div className="mk-fg" ref={box} onPointerDown={panDown} onContextMenu={e => ctx(e, null, null)}>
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
        </svg>
        {L.frames.map(f => (
          <div key={f.id} className={'mk-fg-f' + (sel?.t === 'frame' && sel.id === f.id ? ' sel' : '') + (pend && pend.mode !== 'start' ? ' drop' : '')} data-frame={f.id} style={{ left: f.x, top: f.y }} data-comp={f.comp ? 1 : undefined}>
            <span className="mk-fg-fn" onPointerDown={e => frameDrag(e, f)} onDoubleClick={() => setEdit(f.id)} onContextMenu={e => ctx(e, f.id, null)}>
              {edit === f.id ? <input autoFocus defaultValue={f.t} spellCheck="false" aria-label="화면 이름" onPointerDown={e => e.stopPropagation()}
                onBlur={e => { layRenameFrame(f.id, e.currentTarget.value); setEdit(null); }} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); if (e.key === 'Escape') setEdit(null); }} /> : f.t}
            </span>
            <div className={'mk-ph-scr' + (f.comp ? ' comp' : '')} style={{ width: fw(f), height: fh(f) }} onPointerDown={e => frameDrag(e, f)} onContextMenu={e => ctx(e, f.id, null)}>
              {f.els.map(el => {
                const on = sel?.t === 'el' && sel.id === el.id, lk = linkOf(el.id);
                return (
                  <div key={el.id} data-el={el.id} className={'mk-fg-el k-' + el.kind + (on ? ' sel' : '') + (lk ? ' lk' : '')}
                    onPointerDown={e => frameDrag(e, f, { t: 'el', id: el.id })}
                    onDoubleClick={e => { if (TEXTY.includes(el.kind)) { e.stopPropagation(); setEdit(el.id); } }} onContextMenu={e => ctx(e, f.id, el)}>
                    <LayEl el={el} d={d} M={M} editing={edit === el.id} onEdited={t => { layLabel(el.id, t); setEdit(null); }} />
                    {on && <span className="tag" style={{ fontSize: 11 / z }}>{elName(el)}</span>}
                    {!edit && <span className="hd" onPointerDown={e => linkDrag(e, el.id)} title="끌어서 다른 화면에 놓으면 화살표가 생겨요" style={{ transform: `translateY(-50%) scale(${1 / z})` }}>＋</span>}
                  </div>);
              })}
              {!f.els.length && <span className="mk-fg-empty">우클릭 · 애셋 넣기</span>}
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
      <div className="mk-fg-hint">화면 끌기 · 옮기기 &nbsp;·&nbsp; 빈 곳 끌기 · 새 화면 &nbsp;·&nbsp; 우클릭 · 애셋 &nbsp;·&nbsp; <b>＋</b> 끌기 · 화살표</div>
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

/* 결과 · 디자인 아래: 블립에게 고쳐 달라고 하기. 레이아웃 요청은 바로 바꾸고(되돌리기), 설명 요청은 제안 → 적용 */
function BlipAsk({ M, fid }) {
  const [t, setT] = useState('');
  const box = useRef(null);
  const send = v => { askDesign(v, fid); setT(''); };
  useEffect(() => { box.current?.scrollTo(0, 1e6); }, [M.story.thread.length]);
  return (
    <div className="mk-ask2">
      {M.story.thread.length > 0 && (
        <div className="mk-story-th" ref={box}>{M.story.thread.map((m, i) => m.me
          ? <div key={i} className="b me"><p>{m.t}</p></div>
          : <div key={i} className="b bl"><p>{m.t}</p>
              {m.prop && <div className="prop">{m.prop.map((l, j) => <span key={j}>{l}</span>)}</div>}
              {m.lay ? <div className="acts"><em>{m.done === 'ok' ? '✓ 바꿨어요' : '되돌렸어요'}</em>{m.done === 'ok' && <button onClick={() => layUndo(i)}>되돌리기</button>}</div>
                : !m.done ? <div className="acts"><button className="ok" onClick={() => applyStory(i)}>적용</button></div>
                : <div className="acts"><em>{m.done === 'ok' ? '✓ 적용했어요' : '되돌렸어요'}</em>{m.done === 'ok' && <button onClick={() => undoStory(i)}>되돌리기</button>}</div>}
            </div>)}</div>
      )}
      <div className="mk-story-in">
        <div className="row">
          <textarea value={t} rows={1} placeholder="블립에게 고쳐 달라고 하기 · 예) 내 여행기록 불러오기 빼 줘 · 여권 화면에 별점 넣어 줘" spellCheck="false" aria-label="블립에게 고쳐 달라고 하기"
            onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(t); } }} />
          <button className="send" disabled={!t.trim()} onClick={() => send(t)} aria-label="보내기">↑</button>
        </div>
      </div>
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

/* 결과 · 다른 사람이 자기 데이터로 보기 (12-04): 허용 · 바뀌는 칸 · 누구 데이터로 미리보기 (블립 3 피드의 👁 · '내 데이터로 보기') */
function SwapPreview({ M }) {
  const sw = M.swap;
  const WHO = [[null, '다인 (원본)', DAIN], ['나', '나', ME], ...OTHERS.map(o => [o.who, o.who, o])];
  const cur = WHO.find(w => w[0] === sw.who) || WHO[0];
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
        <div className="row"><span className="lb">미리보기</span>
          <div className="chips">{WHO.map(([id, t]) => <button key={t} className={sw.who === id ? 'on' : ''} onClick={() => setSwap({ who: id })}>{t}</button>)}</div>
        </div>
        <div className="mk-swap-ph"><div className="in"><AppPage data={cur[2]} i={0} sel={null} /></div><small>{cur[1]}의 데이터 · 핀 {cur[2].places.length}개</small></div>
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

/* 결과 칸 전체: 디자인(맨 위) → 블립에게 고쳐 달라고 하기 → 커뮤니티 (흐름 요약 · '…은 이런 걸 보게 돼요' 설명은 뺌, 12-04) */
function ResultBody({ M }) {
  const [sel, setSel] = useState(null);
  const fid = sel?.t === 'frame' ? sel.id : sel?.t === 'el' ? M.lay.frames.find(f => f.els.some(e => e.id === sel.id))?.id : null;
  return (
    <div className="mk-res">
      <DesignHead M={M} />
      {M.design && (M.shape === 'pdf' ? <ResultPdf M={M} /> : <LayoutCanvas M={M} sel={sel} setSel={setSel} />)}
      <BlipAsk M={M} fid={fid} />
      <Community M={M} />
      <SwapPreview M={M} />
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

/* 규칙 단계 (12-04): 무엇을 고를지가 아니라 완성본이 늘 어떻게 움직일지 — 시스템 규칙.
   누구의 데이터가 들어와도 지켜짐 (말투 · 출력 언어 · 한 번에 보여줄 개수 · 정렬 · 누르면 · 데이터가 바뀔 때) */
function RuleBody({ M }) {
  const v = M.sys;
  return (
    <div className="mk-rule mk-sys">
      {Object.entries(SYS).map(([k, q]) => (
        <section key={k}>
          <span className="mk-k">{q.t}</span><small className="mk-sub">{q.d}</small>
          <div className="mk-sys-o">{q.o.map(([id, t]) => {
            const on = q.one ? v[k] === id : v[k].includes(id);
            return <button key={id} className={on ? 'on' : ''} aria-pressed={on}
              onClick={() => setSys(k, q.one ? id : on ? v[k].filter(x => x !== id) : [...v[k], id])}>{t}</button>;
          })}</div>
        </section>
      ))}
      <p className="mk-sys-sum">→ {SYS.tone.o.find(o => o[0] === v.tone)[1]} · {SYS.per.o.find(o => o[0] === v.per)[1]}씩 · {SYS.sort.o.find(o => o[0] === v.sort)[1]} 순</p>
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

function PurposeEdit({ M }) {
  // 카드만: 질문 제목도 고치고, 빼고(−), 빈칸을 그려 '목적 추가'로 더함
  const [mq, setMq] = useState(null); // 빈칸 선언 사각형
  const [del, setDel] = useState(null); // 지우기 전에 묻기: { t, go }
  const [opn, setOpn] = useState(['who']); // 펼친 칸 · '무엇을 위한'은 누구를 정한 뒤 사용자가 엶
  const op = k => opn.includes(k), tg = k => setOpn(o => (o.includes(k) ? o.filter(x => x !== k) : [...o, k]));
  const wrap = useRef(null);
  const down = e => {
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
    <div className="mk-qs rows" ref={wrap} onPointerDown={down}>
      <WhoPicker M={M} open={op('who')} toggle={() => tg('who')} />
      {Object.entries(QX).filter(([k]) => k !== 'who' && !M.qOff.includes(k)).map(([k, q]) => {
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
  if (id === 'publish') return <div className="mk-ghost title"><i /><i /></div>;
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
    rule: '대화와 지난 기록으로 규칙을 채워 뒀어요. 바꾸거나 기준을 더해 주세요.',
    check: M.flags.length ? `완성본을 미리 봤어요. 규칙과 다른 곳 ${M.flags.length}개를 찾았어요.` : '완성본을 미리 봤어요. 규칙에 어긋나는 게 없어요.',
    publish: '② 목적에 맞춰 제목을 지어 봤어요. 그대로 쓰거나 고쳐 주세요.',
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
  if (s.id === 'rule' || s.kind === 'sim') return null; // 규칙 · 시뮬레이션은 전용 화면이 늘 보여줌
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
          const m = match(p), isRec = r.rec.includes(p.id), over = r.over.includes(p.id);
          return (
            <div key={p.id} className={'mk-row' + (p.pick === true ? ' on' : p.pick === false ? ' off' : '')}>
              <span className="t">{p.n} · {p.b} {isRec && <span className="mk-tag rec">추천</span>}{p.own && <span className="mk-tag me">직접</span>}</span>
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
  if (s.id === 'publish' || s.id === 'render') {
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
    rule: [SCOPET[M.pur.scope], `${M.own.count || M.pur.count}곳`, ...M.pur.care.map(c => QX.care.o[c]), ...M.careOwn.filter(c => c.on).map(c => c.t)],
    check: M.flags.length ? M.flags.map(f => `${f.pid === '_all' ? '곳 수' : P(f.pid)?.n} · ${f.res}`) : ['어긋남 없음'],
    publish: [M.title], render: [M.title],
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
const SRC_NAME = { photo: '내 사진첩', saved: '저장 기록', web: '웹' };
/* 수집 흐름: 입구·출구 없이 네 묶음이 이어지고(내 데이터 → 브라우징 → MCP 연결 → 비교분석), 누르면 그 아래로 일이 뻗어 나옴.
   실제 실행 순서·연결은 그대로(store의 micro 그래프) · 여기선 보여주는 방식만 다름. Ctrl(⌘)+휠로 확대·축소 */
const groupOf = n => (n.conn ? 'mcp' : n.by ? 'browse' : GATHER_GROUPS.find(gr => gr.of?.includes(n.id) || gr.one === n.id)?.id || 'analyze');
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
  const [askCard, setAskCard] = useState(false); // 카드 결제: 연결 전이면 먼저 연결을 물음
  const pick = id => { if (id === 'pay' && !M.cardLinked) { setAskCard(true); return; } if (['photos', 'saved', 'resv', 'web'].includes(id)) setSrc(id); };
  const stOf = ids => (ids.some(i => st[i] === 'run') ? 'run' : ids.length && ids.every(i => st[i] === 'done') ? 'done' : 'idle');
  return (
    <div className="mk-gt-frame" onPointerDown={e => e.stopPropagation()}>
    <div className="mk-gt-wrap" ref={wrap}>
      <div className="mk-gt" style={{ zoom: z }}>
        {GATHER_GROUPS.map((gr, i) => {
          const kids = g.nodes.filter(n => groupOf(n) === gr.id), on = open.includes(gr.id), gs = stOf(kids.map(n => n.id));
          const conns = gr.mcp ? CONNS : null;
          return (
            <div key={gr.id} className="mk-gt-col">
              <div className="mk-gt-top">
                <button className={'mk-gt-g ' + gs + (on && !gr.one ? ' on' : '') + (gr.one ? ' one' : '') + (gr.one && !kids.length ? ' gone' : '')} onClick={() => { const L = gr.maps ? 'maps' : gr.ask ? 'ask' : null; if (L) setSrc(M.src === L ? null : L); else if (!gr.one) tg(gr.id); }} aria-expanded={gr.one || gr.maps || gr.ask ? undefined : on}>
                  <i>{gr.e}</i><b>{gr.t}</b>{!gr.one && <em>{gr.mcp ? `${M.conns.length}/${CONNS.length}` : gr.maps ? MAP_APPS.find(m => m.id === M.mapApp)?.n : gr.ask ? '블립' : kids.length}</em>}
                  {gr.one && kids.length > 0 && editable && <span className="x" role="button" tabIndex={0} onClick={e => { e.stopPropagation(); removeNode('gather', gr.one); }} aria-label={gr.t + ' 빼기'} title="빼기">−</span>}
                  {gs === 'run' && <span className="mk-spin" />}{gs === 'done' && <span className="ok">✓</span>}
                </button>
                {i < GATHER_GROUPS.length - 1 && <span className="mk-gt-arrow" aria-hidden="true" />}
              </div>
              {on && !gr.one && !gr.maps && !gr.ask && <div className="mk-gt-kids">
                {gr.maps ? MAP_APPS.map(m => (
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
                {!conns && !gr.maps && !kids.length && <span className="mk-gt-none">비어 있어요</span>}
              </div>}
            </div>
          );
        })}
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

function Collected({ M, contents }) {
  const [over, setOver] = useState(false);
  useEffect(() => { // ⌘V = 왼쪽에서 복사한 것 붙여넣기
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && !e.target.closest?.('input, textarea') && pasteGather()) e.preventDefault(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return (
    <div className={'mk-cdig' + (over ? ' over' : '')}
      onDragOver={e => { if (!e.dataTransfer.types.includes(DRAG_T)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true); }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
      onDrop={e => { const d = e.dataTransfer.getData(DRAG_T); setOver(false); if (d) { e.preventDefault(); dropGather(d); } }}>
      <span className="mk-k">모은 것 · 직접 디깅해서 고른 것</span>
      {!M.collect.length
        ? <div className="mk-col-empty"><span>여기에 끌어다 놓아요. 위 노드를 눌러 왼쪽에서 직접 고르세요.</span></div>
        : <div className="mk-cdig-row">{M.collect.map(c => {
            const tile = c.key && contents?.find(t => t.key === c.key);
            return (
              <div key={c.id} className="mk-cd">
                <div className="mk-cd-thumb as">
                  {c.imgs ? <span className="mk-cd-imgs">{c.imgs.slice(0, 4).map((x, i) => <i key={i} style={{ background: x.bg }}>{x.video ? <video src={x.video} autoPlay muted loop playsInline /> : <img src={x.img} alt="" />}</i>)}</span>
                    : tile ? <span className="mk-cd-scale"><Slide layer={tile.cover} /></span> : null}
                </div>
                <button className="mk-cd-x" onClick={() => uncollect(c.id)} aria-label="빼기" title="빼기">×</button>
                <span className="mk-tag src">{SRC_NAME[c.kind]}</span><b>{c.title}</b>
              </div>
            );
          })}</div>}
    </div>
  );
}

export default function MakeBoard({ contents }) {
  const M = useMake();
  const ref = useRef(null);
  const [ctx, setCtx] = useState(null);
  const [bv, setBv] = useState(null);
  const [sctx, setSctx] = useState(null); // 단계 우클릭 메뉴 (블립에게 실행 맡기기)
  const [askRun, setAskRun] = useState(false); // 무엇을 위한 건지 아무것도 안 적고 실행하면 먼저 물음
  const run = () => { const u = untouched(); if (u.length) setAskRun(u); else startWork(); };
  const plan = M && (M.phase === 'plan' || M.phase === 'planrun');
  const covers = M ? coverList(M) : [];
  const selId = !M ? null : plan ? covers[Math.min(M.focus, covers.length - 1)].id : (M.cell || 'out');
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
  const pickMacro = id => { if (plan) { const i = covers.findIndex(c => c.id === id); if (i >= 0) setFocus(i); } else view(id); };

  /* 아래: 고른 칸 (길게 열림) */
  const slot = () => {
    if (selId === 'purpose') return (
      <section className="mk-slot" style={{ '--c': '#2b2a27' }}>
        <header><b>목적</b><span className="mk-sub">블립의 짐작 · 고르거나 직접 적기</span></header>
        {M.phase === 'planrun' ? <div className="mk-ghost lines">{[80, 64].map((w, i) => <i key={i} style={{ width: w + '%' }} />)}</div> : <PurposeEdit M={M} />}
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
      <section className={'mk-slot ' + (plan ? 'plan' : s.status) + (s.id === 'gather' || s.id === 'source' ? ' fill' : '')} style={{ '--c': s.c }} onContextMenu={e => { if (e.target.closest('input, textarea, [data-item]') || s.status === 'done') return; e.preventDefault(); const r = ref.current.getBoundingClientRect(); setSctx({ id: s.id, x: e.clientX - r.left, y: e.clientY - r.top + ref.current.scrollTop }); }}>
        <header>
          <b>{s.t}</b>{s.id !== 'check' && <span className="mk-sub" title={why(s.id)[0]}>{s.ag} ⓘ</span>}
          <span className="sp" />
          {s.skip && s.status !== 'done' && <span className="mk-tag src" title="우클릭으로 바꿀 수 있어요">블립에게 맡김</span>}
        </header>
        {s.id === 'check' ? null : s.id === 'gather' ? <GatherTree M={M} g={g} st={st} editable={editable} /> : <Graph ids={ids} label={lab} edges={g.edges} state={st} fixed={['in', 'out']} sub={sub} W={136} H={46} G={54} RG={14} size={M.nodeSize} onResize={setNodeSize} zoomable sel={s.id === 'gather' ? { photos: 'photos', saved: 'saved', web: 'web' }[M.src] : undefined}
          onPick={id => { if (s.id === 'gather' && ['photos', 'saved', 'resv', 'web'].includes(id)) setSrc(id); if (s.id === 'source' && ['record', 'shots', 'democlip'].includes(id)) setSrc('clips'); }}
          onConnect={editable ? (a, b) => wire(s.id, a, b) : undefined} onCut={editable ? (a, b) => cut(s.id, a, b) : undefined}
          onRemove={editable ? id => removeNode(s.id, id) : undefined} />}
        {s.id === 'rule' && s.status !== 'done' && <RuleBody M={M} />}
        {s.id === 'check' && <ResultBody M={M} />}
        {s.kind === 'sim' && s.status !== 'done' && <SimBody s={s} M={M} />}
        {editable && s.id !== 'check' && <input className="mk-own add" placeholder="＋ 일 끼워 넣기 (예: 친구 추천 받기) · Enter" onKeyDown={commit(v => addNode(s.id, v))} spellCheck="false" aria-label="일 끼워 넣기" />}
        {own.length > 0 && !plan && (
          <div className="mk-ownvals">{own.map(n => (
            <label key={n.id}><span>✎ {n.t}</span><input className={'mk-own' + (M.ownVals[n.id] ? ' on' : '')} defaultValue={M.ownVals[n.id] || ''} key={n.id + (M.ownVals[n.id] || '')}
              placeholder={s.id === 'gather' ? '결과를 직접 적기 (예: 교토 · 앙팡)' : '결과를 직접 적기'} onKeyDown={commit(v => setOwnVal(s.id, n.id, v))} spellCheck="false" /></label>))}</div>
        )}
        {(s.id === 'gather' || s.id === 'source') && <Collected M={M} contents={contents} />}
        {!plan && s.status === 'review' && <div className="mk-foot"><span>{reviewText(s, M)}</span><button className="mk-btn" onClick={() => see(s.id)}>결과 확인</button></div>}
        {!plan && s.status === 'open' && (<>
          <Work s={s} M={M} />
          <div className="mk-foot"><span>{r.need}</span><button className="mk-btn" disabled={!r.ok} onClick={() => approve(s.id)}>{s.id === 'publish' ? '저장' : '✓ 승인'}</button></div>
        </>)}
        {!plan && s.status === 'done' && <><Done s={s} M={M} /><button className="mk-ch" style={{ justifySelf: 'start' }} onClick={() => reopen(s.id)}>다시 열기</button></>}
      </section>
    );
  };

  return (
    <div className="mk-board" ref={ref}>
      <div className="mk-board-h">
        {plan ? (() => { const on = M.stages.filter(x => x.on); return (<>
          <span className="mk-runsum">{on.length}단계</span>
          <span className="sp" />
          <button className="mk-btn run" disabled={M.phase !== 'plan'} onClick={run}>{selId === 'publish' ? '저장' : '▶ 실행'}</button>
        </>); })() : <span className="mk-k">{M.phase === 'done' ? '완성' : '작업 중'}</span>}
      </div>
      {!plan && <section className="mk-macro">
        <Graph ids={macroIds} label={macroLabel} edges={M.macro} state={macroState} sel={selId} fixed={['purpose', 'out']} onPick={pickMacro}
          onConnect={(a, b) => wire('macro', a, b)} onCut={(a, b) => cut('macro', a, b)} W={68} H={34} G={20} />
        {Object.values(macroState).includes('skip') && <span className="mk-sub">흐린 단계는 목적에서 이어지지 않아 건너뛰어요. 점을 끌어 다시 이어 주세요.</span>}
      </section>}
      {slot()}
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
          <button onClick={() => { setSkip(st.id, !st.skip); setSctx(null); }}>{st.skip ? '맡김 취소 · 직접 하기' : '블립에게 실행 맡기기'}<small>{st.t} · {st.skip ? '블립이 멈추면 다시 직접 정해요' : '블립이 기준대로 정하고 넘어가요'}</small></button>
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
