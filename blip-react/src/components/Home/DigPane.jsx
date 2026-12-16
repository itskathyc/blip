// '웹에서 찾기' 탭 안의 디깅 화면 (12-14): 검색 결과가 아니라 내 상황에 데이터를 매치하는 화면.
// 위 한 줄 = 관점(왼쪽 위 이모지 토글) · 육하원칙 드롭다운 · 조건 드롭다운 — 아래 본문은 양옆을 다 쓴다.
// 본문 첫 화면 = 레거시 웹 새 탭 비율의 바로가기(관점 켜면 검색창 + 추천 질문) + 핀 보드(경험자·생산자 원본) + 선반.
// 핀·검색 결과를 열면 그때부터 주소줄. 기록 핀은 실제 그 화면(StepView) 그대로. 클래스는 전부 g6- 접두사.
import { useEffect, useMemo, useState } from 'react';
import { digOf, POSTER } from './digData';
import StepView from './StepView';
import WebPane from './WebPane';
import { MARK_TXT } from './startData';
import './DigPane.css';

const W5 = [['when', '언제'], ['where', '어디서'], ['who', '누구랑'], ['what', '무엇을'], ['how', '어떻게'], ['why', '왜']];
const thumbStyle = (p, W, H) => {
  if (p.ex) return { background: `linear-gradient(135deg, ${p.ex[0]}, ${p.ex[1]})` };
  if (!p.box) return { background: '#f1eee8' };
  const [x, y, w, h] = p.box, s = Math.max(W / w, (H || W * h / w) / h);
  return { backgroundImage: `url(${POSTER.url})`, backgroundSize: `${POSTER.W * s}px ${POSTER.H * s}px`, backgroundPosition: `${-x * s}px ${-y * s}px` };
};
// 기록 핀의 주소줄 — 재구성된 화면이 어디 것인지
const urlOf = st => {
  const v = st.v || {};
  return { ig: `instagram.com/${v.who || ''}`, yt: 'youtube.com/watch', nv: `map.naver.com/search/${v.q || ''}`, nvdir: 'map.naver.com/directions', gg: `google.com/search?q=${v.q || ''}`, web: v.host || '', bl: 'blip.app', gen: 'blip.app/재료' }[v.k] || '';
};
const STOP = /알려줘|말고|다른|없는|유명한|곳|지점|한정선/g;

export default function DigPane({ ctx, onPut }) {
  const D = useMemo(() => digOf(ctx), [ctx]);
  const keys = Object.keys(D.scn);
  const [scn, setScn] = useState(keys[0]);
  const S = D.scn[scn] || D.scn[keys[0]];
  const [fl, setFl] = useState(() => [...S.filters]);
  const [on, setOn] = useState(() => new Set(S.filters));
  const [ov, setOv] = useState({}); // 드롭다운 '직접 입력'으로 바꾼 칸
  const [dd, setDd] = useState(null); // 열린 드롭다운: when… | cond
  const [what, setWhat] = useState(null); // 무엇을 칸에 꽂힌 핀
  const [shelf, setShelf] = useState([]); // 레퍼런스 선반
  const [lens, setLens] = useState({}); // 관점 {이름: true(켬) | false(비활성화)} — 누른 순서대로 왼쪽 위에 놓임
  const [q, setQ] = useState('');
  const [page, setPage] = useState(null); // null(첫 화면) | {k:'pin', id} | {k:'q', q} | {k:'open', t}
  const [cur, setCur] = useState(null); // 서랍에 열린 핀 (케이크 원문 케이스)
  const [mode, setMode] = useState('mine'); // mine | raw | vid
  const [cmp, setCmp] = useState(false);
  const [bp, setBp] = useState(true); // 열리는 순간 설계도 틀 → 내용
  useEffect(() => { const t = setTimeout(() => setBp(false), 900); return () => clearTimeout(t); }, []);

  const pickScn = k => { setScn(k); const s = D.scn[k]; setFl([...s.filters]); setOn(new Set(s.filters)); setOv(o => ({ ...o, when: undefined })); };
  const score = p => { let n = 0; on.forEach(f => { if (p.kw.includes(f) || (f.includes('픽업') && p.real)) n++; }); return n; };
  const pins = [...D.pins].sort((a, b) => score(b) - score(a));
  const byId = id => D.pins.find(p => p.id === id);
  const toStep = p => p.step ? { ...p.step, id: 'dg' + Date.now() } : { id: 'dg' + Date.now(), s: 'web', a: p.nm, r: `${p.src}${p.real && D.how ? ' · ' + D.how.v : ''}`, d: '웹에서 찾음' };
  const plant = id => { setWhat(id); setCur(null); setDd(null); };
  const shelve = id => { if (!shelf.includes(id)) setShelf(s => [...s, id]); setCur(null); };
  const drop = (e, to) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (!id) return; to === 'what' ? plant(id) : shelve(id); };
  const dragStart = (e, id) => { e.dataTransfer.setData('text/plain', id); };
  const openPin = p => { if (p.step) { setPage({ k: 'pin', id: p.id }); setDd(null); } else { setCur(p.id); setMode('mine'); } };
  const whatP = what ? byId(what) : null;
  const howOn = whatP?.real && D.how;
  const cell = {
    when: [S.when[0], S.when[1]], where: [S.where[0], S.where[1]], who: [S.who[0], S.who[1]],
    what: [whatP ? whatP.nm : null, whatP ? '꽂음' : ''],
    how: [howOn ? D.how.v : null, howOn ? '원문' : ''],
    why: [S.why[0], S.why[1]],
  };
  W5.forEach(([k]) => { if (ov[k]) cell[k] = [ov[k], '직접']; });
  const typeIn = k => { const v = prompt(`${W5.find(x => x[0] === k)[1]} — 직접 입력`); if (v) setOv(o => ({ ...o, [k]: v })); setDd(null); };

  // 관점: 바로가기를 누르면 왼쪽 위에 이모지가 놓이고(관점 켬), 다시 누르면 회색(비활성화). 화면은 넘어가지 않음
  const toggleLens = n => setLens(l => ({ ...l, [n]: l[n] !== true }));
  const icOf = n => D.home.find(h => h.lens === n)?.ic || '●';
  const act = Object.keys(lens).filter(n => lens[n]);
  const search = s => { const t = (s || '').trim(); if (t) { setPage({ k: 'q', q: t }); setQ(''); } };
  const hitsOf = s => { const ts = s.replace(STOP, ' ').split(/\s+/).filter(t => t.length >= 2); return pins.filter(p => ts.some(t => p.nm.includes(t) || p.kw.some(k => k.includes(t)))); };

  const rows = ['언제', '누구랑', '왜'];
  const cmpCell = (p, k) => {
    if (k === '언제') return p.real ? '사전예약 12/20 · 픽업 12/18–31 (원문)' : p.step ? (p.step.r || p.step.d || '—') : '주문 마감 미확인 (예시)';
    if (k === '누구랑') return p.kw.filter(x => ['아이 입맛', '나눠먹기 쉬운', '호불호 없음', '어른 입맛', '큰 사이즈', '캐릭터 모양', '혼자'].includes(x)).join(' · ') || '—';
    return p.kw.filter(x => on.has(x)).join(' · ') || '조건에 닿는 키워드 없음';
  };
  const pinCard = p => { const sc = score(p); return (
    <div key={p.id} className={'g6-pin' + (on.size && !sc ? ' g6-dimpin' : '')} draggable onDragStart={e => dragStart(e, p.id)} onClick={() => openPin(p)}>
      <div className={'g6-ph' + (p.ex ? ' g6-ex' : '') + (p.step ? ' g6-st' : '')} style={p.box ? { ...thumbStyle(p, 200, Math.min(300, Math.round(200 * p.box[3] / p.box[2]))), height: Math.min(300, Math.round(200 * p.box[3] / p.box[2])) } : p.ex ? { ...thumbStyle(p), height: 150 } : p.step?.v?.bg ? { background: p.step.v.bg, height: 124 } : undefined}>
        {p.ex && <><span className="g6-ext">예시</span>{p.nm}</>}
        {p.step && <i className={'g5-s g5s-' + p.step.s}>{MARK_TXT[p.step.s] || ''}</i>}
        {p.step?.v?.img && <span className="g6-pimg">{p.step.v.img}</span>}
        {sc > 0 && <span className="g6-match">조건 {sc}개 닿음</span>}
      </div>
      <div className="g6-pb"><div className="g6-psrc">{p.src}</div><div className="g6-pnm">{p.nm}</div>
        <div className="g6-kw">{p.kw.map(k => <span key={k} className={on.has(k) ? 'hit' : ''}>{k}</span>)}</div></div>
    </div>); };
  const menuOf = k => {
    if (k === 'what') return <>
      {pins.map(p => <div key={p.id} className={'g6-mi' + (what === p.id ? ' on' : '')} onClick={() => plant(p.id)}>{p.nm}<small>{p.src}</small></div>)}
      {what && <div className="g6-mi g6-add" onClick={() => { setWhat(null); setDd(null); }}>비우기</div>}
    </>;
    if (k === 'when' && keys.length > 1) return <>
      {keys.map(x => <div key={x} className={'g6-mi' + (x === scn && !ov.when ? ' on' : '')} onClick={() => { pickScn(x); setDd(null); }}>{D.scn[x].when[0]}<small>{D.scn[x].t} · {D.scn[x].when[1]}</small></div>)}
      <div className="g6-mi g6-add" onClick={() => typeIn(k)}>직접 입력…</div>
    </>;
    if (k === 'how') return <>
      {D.how && <div className={'g6-mi' + (howOn && !ov.how ? ' on' : '')} onClick={() => setDd(null)}>{D.how.v}<small>{D.how.sub}</small></div>}
      <div className="g6-mi g6-add" onClick={() => typeIn(k)}>직접 입력…</div>
    </>;
    return <>
      {cell[k][0] && <div className="g6-mi on" onClick={() => setDd(null)}>{cell[k][0]}<small>{cell[k][1]}{k === 'who' && S.whoSub ? ` · ${S.whoSub}` : ''}</small></div>}
      <div className="g6-mi g6-add" onClick={() => typeIn(k)}>직접 입력…</div>
    </>;
  };
  const pg = page?.k === 'pin' ? byId(page.id) : null;

  return (
    <div className={'g6' + (bp ? ' g6-bp' : '')}>
      {dd && <div className="g6-veil" onClick={() => setDd(null)} />}
      {/* ── 위 한 줄: 관점 · 육하원칙 · 조건 ── */}
      <header className="g6-top" data-bp="맥락 — 언제 · 어디서 · 누구랑 · 무엇을 · 어떻게 · 왜 + 조건">
        {Object.keys(lens).length > 0 && (
          <div className="g6-lens">{Object.keys(lens).map(n => (
            <button key={n} className={'g6-lt' + (lens[n] ? ' on' : '')} onClick={() => toggleLens(n)}><i>{icOf(n)}</i><span>{lens[n] ? n + '관점' : '비활성화'}</span></button>
          ))}</div>
        )}
        {W5.map(([k, lb]) => (
          <div key={k} className={'g6-dd' + (dd === k ? ' open' : '') + (k === 'what' && what ? ' g6-hot' : '')}
            onDragOver={k === 'what' || k === 'how' ? e => e.preventDefault() : undefined} onDrop={k === 'what' || k === 'how' ? e => drop(e, 'what') : undefined}>
            <button className="g6-ddb" onClick={() => setDd(d => d === k ? null : k)}><b>{lb}</b><span className={cell[k][0] ? '' : 'g6-dim'}>{cell[k][0] || '—'}</span><i>▾</i></button>
            {dd === k && <div className="g6-menu">{menuOf(k)}</div>}
          </div>
        ))}
        <div className={'g6-dd g6-cond' + (dd === 'cond' ? ' open' : '')}>
          <button className="g6-ddb" onClick={() => setDd(d => d === 'cond' ? null : 'cond')}><b>조건</b><span>{on.size ? `${on.size}개` : '없음'}</span><i>▾</i></button>
          {dd === 'cond' && (
            <div className="g6-menu g6-mcond">
              {fl.map(f => <div key={f} className={'g6-mi g6-chk' + (on.has(f) ? ' on' : '')} onClick={() => setOn(s => { const n = new Set(s); n.has(f) ? n.delete(f) : n.add(f); return n; })}>{f}<s onClick={e => { e.stopPropagation(); setFl(l => l.filter(x => x !== f)); setOn(s => { const n = new Set(s); n.delete(f); return n; }); }}>✕</s></div>)}
              <div className="g6-mi g6-add" onClick={() => { const v = prompt('조건 추가 (예: 견과류 없음)'); if (v) { setFl(l => [...l, v]); setOn(s => new Set([...s, v])); } }}>＋ 조건 추가</div>
            </div>
          )}
        </div>
      </header>

      {/* ── 본문: 양옆을 다 씀 ── */}
      <main className="g6-body">
        {!page && (
          <>
            {D.home.length > 0 && (
              <section className="g6-home" data-bp="첫 화면 — 바로가기 · 관점을 켜면 검색창">
                <div className="g6-tiles">{D.home.map(h => (
                  <button key={h.t} className={'g6-tile' + (h.lens && lens[h.lens] ? ' on' : '') + (h.lens && lens[h.lens] === false ? ' off' : '')}
                    onClick={() => h.lens ? toggleLens(h.lens) : setPage({ k: 'open', t: h.open })}>
                    <span className="g6-ti">{h.ic}</span><span className="g6-tn">{h.t}</span>
                  </button>
                ))}</div>
                {act.length > 0 && (
                  <div className="g6-ask">
                    <label className="g6-sbox"><i>⌕</i><input value={q} placeholder={`${act.join('·')}관점에서 무엇을 찾을까요?`} spellCheck="false" autoFocus
                      onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(q); }} /></label>
                    <div className="g6-sugg">{D.sugg.map(s => <button key={s.t} onClick={() => s.open ? setPage({ k: 'open', t: s.open }) : search(s.t)}>{s.t}</button>)}</div>
                  </div>
                )}
              </section>
            )}
            <section className="g6-board" data-bp="무엇을 — 경험자 · 생산자의 원본을 핀으로">
              {pins.length === 0 && <div className="g6-empty">아직 닿는 기록이 없어요</div>}
              {pins.map(pinCard)}
            </section>
            <div className="g6-shelf" data-bp="레퍼런스 선반" onDragOver={e => e.preventDefault()} onDrop={e => drop(e, 'shelf')}>
              <div className="g6-slb">레퍼런스<small>아직 결정 전</small></div>
              <div className="g6-slot">
                {shelf.length === 0 && <span className="g6-sempty">핀을 여기로 끌어 두면 결정 없이 모아 둘 수 있어요 — 2개 이상이면 내 맥락으로 비교</span>}
                {shelf.map(id => { const p = byId(id); return <div key={id} className="g6-ref" style={thumbStyle(p, 64, 64)} draggable onDragStart={e => dragStart(e, id)} onClick={() => openPin(p)}><em>{p.nm}</em></div>; })}
              </div>
              <button className="g6-cmp" disabled={shelf.length < 2} onClick={() => setCmp(true)}>내 맥락으로 비교</button>
            </div>
          </>
        )}

        {page && (
          <>
            {/* 주소줄 — 결과가 열린 뒤부터 */}
            <div className="g6-bar">
              <button className="g6-nav" onClick={() => setPage(null)} aria-label="뒤로">‹</button>
              <div className="g6-url"><i>🔒</i>{pg ? urlOf(pg.step) : page.k === 'q' ? page.q : `blip.app/${D.title}/${page.t}`}</div>
              {pg && <div className="g6-act">
                <button className="g6-bshelf" onClick={() => shelve(pg.id)}>선반에 두기</button>
                <button className="g6-bwhat" onClick={() => plant(pg.id)}>무엇을에 꽂기</button>
                <button className="g6-bput" onClick={() => onPut(toStep(pg))}>⤵ 이 자리에 넣기</button>
              </div>}
            </div>
            {pg && <div className="g6-page"><div className="g6-real"><StepView step={pg.step} /></div></div>}
            {page.k === 'q' && (
              <div className="g6-page g6-res">
                <h2>{page.q}</h2>
                <div className="g6-rsub">{act.map(n => <i key={n}>{icOf(n)}</i>)}{act.length ? act.join('·') + '관점' : ''}</div>
                <div className="g6-board">{hitsOf(page.q).map(pinCard)}</div>
              </div>
            )}
            {page.k === 'open' && <div className="g6-page g6-res"><h2>{page.t}</h2></div>}
          </>
        )}
      </main>

      {/* ── 서랍 (케이크 케이스): 미리보기 → 쭉 내리면 원문 · 영상 ── */}
      {cur && (() => { const p = byId(cur); const A = D.article; return (
        <aside className="g6-drawer">
          <div className="g6-dh">
            <button className="g6-x" onClick={() => setCur(null)}>✕</button>
            <div className="g6-tabs">{[['mine', '내 맥락으로 읽기'], ['raw', '원문 그대로'], ['vid', '영상 먼저']].map(([m, t]) => <i key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{t}</i>)}</div>
            <div className="g6-act">
              <button className="g6-bshelf" onClick={() => shelve(cur)}>선반에 두기</button>
              <button className="g6-bwhat" onClick={() => plant(cur)}>무엇을에 꽂기</button>
              <button className="g6-bput" onClick={() => onPut(toStep(p))}>⤵ 이 자리에 넣기</button>
            </div>
          </div>
          <div className={'g6-dbody g6-m-' + mode}>
            {mode !== 'vid' && (
              <article className="g6-rd">
                <div className="g6-meta">{p.src}</div>
                <h2>{p.real && A ? A.title : p.nm}</h2>
                {mode === 'mine' && <div className="g6-mine"><b>내 맥락에서 이 글이 닿는 곳</b><div><span>{S.when[0]} · {S.who[0]}</span><br />{p.real && D.mine ? D.mine[scn] : `${p.kw.filter(k => on.has(k)).join(' · ') || '닿는 조건 없음'} — ${S.pick || ''}`}</div></div>}
                {p.real && A ? (<>
                  <div className="g6-lead">{A.lead.map((l, i) => <div key={i}>- {l}</div>)}</div>
                  <img src={POSTER.url} alt="투썸 홀리데이 케이크 포스터" /><div className="g6-cap">{A.cap}</div>
                  {A.paras.map((pa, i) => <p key={i} className="g6-t">{pa.map((seg, j) => typeof seg === 'string' ? seg : <mark key={j} data-why={seg[1]}>{seg[0]}</mark>)}</p>)}
                </>) : <p className="g6-t g6-dim">{p.src} — 예시 핀이라 원문이 없어요.</p>}
                <div className="g6-more">여기까지가 블립 안에서 읽은 글이에요 · 내리면 원문과 영상<b>⌄</b></div>
              </article>
            )}
            <section className="g6-origin">
              <h3>원문 보기 · 같이 보기</h3>
              <div className="g6-osub">원문은 원문대로 — 블립은 출처를 바꾸지 않아요. 옆에는 같은 대상을 다룬 영상을 같이 띄워요.</div>
              <div className={'g6-og' + (mode === 'vid' ? ' g6-vfirst' : '')}>
                <div className="g6-browser">
                  <div className="g6-bbar"><i /><i /><i /><span>🔒 {p.real && A ? A.origin : '레거시 웹'}</span></div>
                  <div className="g6-legacy"><WebPane onPut={onPut} /></div>
                </div>
                {p.real && A && <div className="g6-vcol"><div className="g6-vid"><iframe src={`https://www.youtube.com/embed/${A.video}`} title="투썸플레이스 쇼츠" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div><div className="g6-vlb">YouTube 쇼츠 · 투썸플레이스<br />youtube.com/shorts/{A.video}</div></div>}
              </div>
            </section>
          </div>
        </aside>); })()}

      {cmp && (
        <div className="g6-cmpv" onClick={() => setCmp(false)}>
          <div className="g6-card" onClick={e => e.stopPropagation()}>
            <h3>내 맥락으로 비교</h3><div className="g6-osub">가격순 정렬이 아니라 — 맥락의 칸마다 각 레퍼런스가 어떻게 닿는지</div>
            <div className="g6-ctab" style={{ gridTemplateColumns: `120px repeat(${shelf.length}, 1fr)` }}>
              <div className="g6-rh">내 맥락</div>{shelf.map(id => { const p = byId(id); return <div key={id} className="g6-ch"><i style={thumbStyle(p, 160, 90)} /><b>{p.nm}</b></div>; })}
              {rows.map(k => <div key={k} className="g6-rrow" style={{ display: 'contents' }}><div className="g6-rh">{k}<br /><span>{k === '언제' ? S.when[0] : k === '누구랑' ? S.who[0] : S.why[0]}</span></div>{shelf.map(id => <div key={id}>{cmpCell(byId(id), k)}</div>)}</div>)}
            </div>
            <button className="g6-close" onClick={() => setCmp(false)}>닫기</button>
          </div>
        </div>
      )}
    </div>
  );
}
