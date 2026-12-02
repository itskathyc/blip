// 오른쪽 노드 판 (Weavy처럼): 위 = 큰 단계 연결 · 아래 = 가운데 커버 단계의 칸이 길게 열림 (작은 일 노드 + 직접 조작)
// 작업이 시작돼도 같은 판에서 노드에 불이 들어오며 진행 → 맨 아래 완성본
import { useEffect, useRef, useState } from 'react';
import Graph from './Graph';
import Slide from '../Slide/Slide';
import {
  useMake, kept, P, brief, why, match, recs, formRec, ready, see, approve, reopen, setSkip, toggleStage, setFocus,
  setPur, setOwnPur, keep, addPlace, setMemo, setForm, setFormOwn, accept, editLine, request, pickAlt, setAlts, setReason, setStar,
  fix, fixOwn, flagQ, flagL, choose, setTitleDraft, pickTitle, touched, tendencies, coverList,
  visible, view, connect, cut, addNode, removeNode, setOwnVal, microOn, linked, addStage, startWork, qTitle, setQTitle, removeQ, addQ, setExtra, removeExtra, qOpts, setSrc, uncollect, dropGather, DRAG_T, pasteGather, QX, pickFact, addFact, setDur, setSpeed, speedDone,
} from './store';
import { FORM, REASONS, BREAD, DOTS, MW, MH, px, py, DIGS, CLIPS } from './makeData';
import './Make.css';

const commit = fn => e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); fn(e.currentTarget.value); if (e.currentTarget.tagName === 'INPUT') e.currentTarget.value = ''; } };

function Brief() {
  return <span className="mk-brief">{brief().map(([k, n, t]) => (k === 'topic' ? <b key={k}> {t}. </b> : <mark key={k}>{n && <i>{n}</i>}{t}</mark>))}</span>;
}

function PurposeEdit({ M }) {
  // 카드만: 질문 제목도 고치고, 빼고(−), 빈칸을 그려 '목적 추가'로 더함
  const [mq, setMq] = useState(null); // 빈칸 선언 사각형
  const wrap = useRef(null);
  const down = e => {
    if (e.button !== 0 || e.target.closest('input, button, textarea')) return;
    e.stopPropagation(); // 화면 전체 빈칸선언 대신 이 칸의 빈칸선언
    const r = wrap.current.getBoundingClientRect(), o = { x: e.clientX - r.left, y: e.clientY - r.top };
    setMq({ x: o.x, y: o.y, w: 0, h: 0, open: false });
    const mv = ev => setMq({ x: Math.min(o.x, ev.clientX - r.left), y: Math.min(o.y, ev.clientY - r.top), w: Math.abs(ev.clientX - r.left - o.x), h: Math.abs(ev.clientY - r.top - o.y), open: false });
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setMq(m => (m && m.w > 20 && m.h > 20 ? { ...m, open: true } : null)); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  return (
    <div className="mk-qs" ref={wrap} onPointerDown={down}>
      {Object.entries(QX).filter(([k]) => !M.qOff.includes(k)).map(([k, q]) => (
        <div className="mk-q" key={k}>
          <span className="t"><i>{q.n}</i><input className="mk-qt" defaultValue={qTitle(k)} key={k + qTitle(k)} spellCheck="false" aria-label="질문 고치기"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} onBlur={e => setQTitle(k, e.currentTarget.value)} /></span>
          <button className="mk-q-x" onClick={() => removeQ(k)} title="이 목적 빼기" aria-label="빼기">−</button>
          <span className="g">블립의 짐작 · {q.why}</span>
          <div className="os">
            {Object.entries(q.o).map(([v, l]) => {
              const on = !M.own[k] && (q.multi ? M.pur.care.includes(v) : M.pur[k] === v);
              return <button key={v} className={'mk-ch' + (on ? ' on' : '')} onClick={() => setPur(k, v)}>{l}</button>;
            })}
          </div>
          <input className={'mk-own' + (M.own[k] ? ' on' : '')} placeholder="직접 적기 · Enter" defaultValue={M.own[k]} key={k + M.own[k]} spellCheck="false"
            onKeyDown={commit(v => setOwnPur(k, v))} onBlur={e => { if (e.currentTarget.value.trim() !== M.own[k]) setOwnPur(k, e.currentTarget.value); }} aria-label={q.t + ' 직접 적기'} />
        </div>
      ))}
      {M.extraQ.map(q => (
        <div className="mk-q mine" key={q.id}>
          <span className="t"><i>✎</i><input className="mk-qt" defaultValue={q.t} placeholder="무엇이 중요한가요?" autoFocus={M.newQ === q.id} spellCheck="false" aria-label="목적 제목"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} onBlur={e => setExtra(q.id, 't', e.currentTarget.value)} /></span>
          <button className="mk-q-x" onClick={() => removeExtra(q.id)} title="빼기" aria-label="빼기">−</button>
          {qOpts(q.t).length > 0 && <div className="os">{qOpts(q.t).map(o => <button key={o} className={'mk-ch' + (q.v === o ? ' on' : '')} onClick={() => setExtra(q.id, 'v', o)}>{o}</button>)}</div>}
          <input className={'mk-own' + (q.v && !qOpts(q.t).includes(q.v) ? ' on' : '')} placeholder={qOpts(q.t).length ? '직접 적기 · Enter' : '내 답 · Enter'} defaultValue={qOpts(q.t).includes(q.v) ? '' : q.v} key={q.id + q.v} spellCheck="false" aria-label="내 답"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} onBlur={e => setExtra(q.id, 'v', e.currentTarget.value)} />
        </div>
      ))}
      {mq && (
        <div className="mk-mq" style={{ left: mq.x, top: mq.y, width: mq.w, height: mq.h }} onPointerDown={e => e.stopPropagation()}>
          {mq.open && <div className="mk-mq-chips"><button className="on" onClick={() => { setMq(null); addQ(); }}>목적 추가</button><button disabled>메모</button></div>}
        </div>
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
    check: M.flags.length ? `기준 ④⑤와 다른 곳 ${M.flags.length}개를 찾았어요.` : '기준 ④⑤에 어긋나는 게 없어요.',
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
  const scriptOk = !['wait', 'run'].includes(M.stages.find(s => s.id === 'script').status) || !M.stages.find(s => s.id === 'script').on;
  const flagOn = p => M.flags.some(f => f.pid === p.id && !f.res);
  const line = p => (scriptOk ? p.line : <span className="mk-wait">한 줄 기다리는 중…</span>);
  const more = p => (M.form.len === '3' && scriptOk ? <span className="mk-more"> {p.memo || `${p.b}로 여는 ${p.n}의 아침.`}</span> : p.memo ? <span className="mk-more"> · {p.memo}</span> : null);
  const star = p => (M.form.stars === 'yes' ? <span className="mk-sr">{'★'.repeat(p.stars) + '☆'.repeat(5 - p.stars)}</span> : null);
  let body;
  if (!k.length) body = <div className="mk-empty">수집에서 넣은 곳이 여기 모여요.</div>;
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
        ? <div className="mk-col-empty"><span>여기에 끌어다 놓아요. 위 노드를 눌러 왼쪽에서 직접 고르세요.</span>
            <span className="mk-col-go">{(M.kind === 'reel' ? [['clips', '블립 화면']] : [['photos', '내 사진첩'], ['saved', '저장 기록'], ['web', '웹 찾기']]).map(([k, t]) => <button key={k} className="mk-ch" onClick={() => setSrc(k)}>{t}</button>)}</span></div>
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
    const sub = Object.fromEntries(g.nodes.map(n => [n.id, { own: n.own }]));
    const editable = s.status === 'wait' || s.status === 'open' || plan;
    const own = g.nodes.filter(n => n.own);
    const r = !plan && s.status === 'open' ? ready(s) : null;
    return (
      <section className={'mk-slot ' + (plan ? 'plan' : s.status)} style={{ '--c': s.c }} onContextMenu={e => { if (e.target.closest('input, textarea, [data-item]') || s.status === 'done') return; e.preventDefault(); const r = ref.current.getBoundingClientRect(); setSctx({ id: s.id, x: e.clientX - r.left, y: e.clientY - r.top + ref.current.scrollTop }); }}>
        <header>
          <b>{s.t}</b><span className="mk-sub" title={why(s.id)[0]}>{s.ag} ⓘ</span>
          <span className="sp" />
          {s.skip && s.status !== 'done' && <span className="mk-tag src" title="우클릭으로 바꿀 수 있어요">블립에게 맡김</span>}
        </header>
        <Graph ids={ids} label={lab} edges={g.edges} state={st} fixed={['in', 'out']} sub={sub} sel={s.id === 'gather' ? { photos: 'photos', saved: 'saved', web: 'web' }[M.src] : undefined}
          onPick={id => { if (s.id === 'gather' && ['photos', 'saved', 'web'].includes(id)) setSrc(id); if (s.id === 'source' && ['record', 'shots', 'democlip'].includes(id)) setSrc('clips'); }}
          onConnect={editable ? (a, b) => wire(s.id, a, b) : undefined} onCut={editable ? (a, b) => cut(s.id, a, b) : undefined}
          onRemove={editable ? id => removeNode(s.id, id) : undefined} />
        {editable && <input className="mk-own add" placeholder="＋ 일 끼워 넣기 (예: 친구 추천 받기) · Enter" onKeyDown={commit(v => addNode(s.id, v))} spellCheck="false" aria-label="일 끼워 넣기" />}
        {own.length > 0 && !plan && (
          <div className="mk-ownvals">{own.map(n => (
            <label key={n.id}><span>✎ {n.t}</span><input className={'mk-own' + (M.ownVals[n.id] ? ' on' : '')} defaultValue={M.ownVals[n.id] || ''} key={n.id + (M.ownVals[n.id] || '')}
              placeholder={s.id === 'gather' ? '결과를 직접 적기 (예: 교토 · 앙팡)' : '결과를 직접 적기'} onKeyDown={commit(v => setOwnVal(s.id, n.id, v))} spellCheck="false" /></label>))}</div>
        )}
        {(s.id === 'gather' || s.id === 'source') && <Collected M={M} contents={contents} />}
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
    <div className="mk-board" ref={ref}>
      <div className="mk-board-h">
        {plan ? (() => { const on = M.stages.filter(x => x.on); return (<>
          <span className="mk-runsum">{on.length}단계</span>
          <span className="sp" />
          <button className="mk-btn run" disabled={M.phase !== 'plan'} onClick={startWork}>▶ 실행</button>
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
