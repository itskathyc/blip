// 걸음을 누르면 펼쳐지는 '그때 봤던 콘텐츠' — 원본 모양대로 재구성 (카드뉴스화 금지 원칙)
// 크롭된 높이 안에서 스크롤 · 패널 폭에 맞춤 · 전부 시연용 재구성
import { Fragment, useRef, useState } from 'react';
import { SITE, MARK_TXT, insertExtra } from './startData';
const Ig = v => (
  <div className="g5v-ig">
    <header className="g5v-h"><span className="g5v-ava">{v.ava}</span><b>{v.who}</b>{v.reel && <em>릴스</em>}<i>⋯</i></header>
    <div className="g5v-ph" style={{ background: v.bg }}><span>{v.img}</span>{v.reel && <i className="g5v-play">▶</i>}</div>
    <div className="g5v-acts"><span>♡</span><span>💬</span><span>↗</span><i className="sp" /><span>⋈</span></div>
    <p className="g5v-strong">좋아요 {v.likes}개</p>
    <p><b>{v.who}</b> {v.cap}</p>
    {v.cmts?.map(([w, t]) => <p key={w} className="g5v-cmt"><b>{w}</b> {t}</p>)}
    <p className="g5v-dim">{v.ago}</p>
  </div>
);

const Yt = v => (
  <div className="g5v-yt">
    <div className="g5v-vid" style={{ background: v.bg }}><span>{v.img}</span><i className="g5v-play">▶</i><em>{v.dur}</em></div>
    <h6>{v.title}</h6>
    <p className="g5v-dim">조회수 {v.views} · {v.ago}</p>
    <div className="g5v-ch"><span className="g5v-ava">{v.ava}</span><span><b>{v.ch}</b><small>구독자 {v.subs}</small></span><button type="button">구독</button></div>
    <p className="g5v-strong">댓글</p>
    {v.cmts?.map(([w, t]) => <p key={w} className="g5v-cmt"><b>@{w}</b> {t}</p>)}
  </div>
);

const Nv = v => (
  <div className="g5v-nv">
    <div className="g5v-nvbar"><i>N</i><span>{v.q}</span><em>⌕</em></div>
    <div className="g5v-map"><span>📍</span></div>
    <div className="g5v-card">
      <p className="g5v-strong">{v.place}{v.rating && <em className="g5v-star">★ {v.rating}</em>}</p>
      {v.kind && <p className="g5v-dim">{v.kind}</p>}
      {v.dist && <p>{v.dist}</p>}
      {v.time && <p>{v.time}</p>}
      {v.addr && <p className="g5v-dim">{v.addr}</p>}
    </div>
    {v.revs?.map(([w, st, t], k) => <div key={k} className="g5v-rev"><p className="g5v-dim">{w} <em className="g5v-star">{st}</em></p><p>{t}</p></div>)}
    {v.pins?.map(([n, note]) => <div key={n} className="g5v-rev"><p><b>📍 {n}</b></p><p className="g5v-dim">{note}</p></div>)}
  </div>
);

const Gg = v => (
  <div className="g5v-gg">
    <div className="g5v-ggbar"><i>G</i><span>{v.q}</span><em>⌕</em></div>
    {v.res.map(([t, sn]) => <div key={t} className="g5v-res"><b>{t}</b><p>{sn}</p></div>)}
  </div>
);

const Web = v => (
  <div className="g5v-web">
    <div className="g5v-webbar"><i /><span>{v.host}</span></div>
    <div className="g5v-heroo" style={{ background: v.bg }}><b>{v.brand}</b><span>{v.hero}</span></div>
    {v.note && <p className="g5v-note">{v.note}</p>}
    {v.items.map(([n, p]) => <div key={n} className="g5v-item"><span>{n}</span><em>{p}</em></div>)}
  </div>
);

const Bl = v => (
  <div className="g5v-bl">
    <div className="g5v-blbar"><i>✦</i><span>블립 — {v.title}</span></div>
    {v.items.map(n => <div key={n} className="g5v-item"><span>{n}</span><em>♥</em></div>)}
    {v.note && <p className="g5v-note">{v.note}</p>}
  </div>
);

/* 네이버 길찾기 재구성 — 대중교통 · 자동차 · 도보 탭이 실제로 전환됨 (자전거는 시연에서 제외 · 수치는 시연용) */
function NvDir(v) {
  const [m, setM] = useState('bus');
  return (
    <div className="g5vd">
      <div className="g5vd-tabs">
        {[['bus', '🚌', '대중교통'], ['car', '🚗', '자동차'], ['walk', '🚶', '도보']].map(([k, ic, t]) => (
          <button key={k} className={m === k ? 'on' : ''} onClick={() => setM(k)}><i>{ic}</i>{t}</button>
        ))}
        <button className="dim" disabled><i>🚲</i>자전거</button>
      </div>
      <div className="g5vd-od">
        <p><i className="o" />{v.from}</p>
        <p><i className="d" />{v.to}</p>
        <span className="g5vd-swap">⇅</span>
      </div>
      <div className="g5vd-go"><span>⟳ 다시입력</span><b>길찾기 ›</b></div>
      {m === 'bus' && (
        <div className="g5vd-res">
          <small className="g5vd-k">최적</small>
          <p className="g5vd-big"><b>26</b>분 <span>| 오후 6:30 도착 | 1,650원</span></p>
          <div className="g5vd-bar"><i className="w" style={{ flex: 2 }}>2분</i><i className="b" style={{ flex: 18 }}>🚌 18분</i><i className="w" style={{ flex: 4 }}>4분</i></div>
          <p className="g5vd-row"><em className="grn">🚌 일반</em><b>I_SQUARE.창업주택</b><u>도착정보</u></p>
          <p className="g5vd-chips"><i>55</i><i>310</i><i>누리2</i></p>
          <p className="g5vd-sub">🚌 누리2 <b className="red">4분</b> 3정류장 <i className="ok">여유</i></p>
          <p className="g5vd-sub">🚌 310 <b className="red">11분</b> 8정류장 <i className="ok">여유</i></p>
          <p className="g5vd-row"><em>○ 하차</em><b>판교역동편</b></p>
          <p className="g5vd-more">상세보기 ›</p>
        </div>
      )}
      {m === 'car' && (
        <div className="g5vd-res">
          <small className="g5vd-k">① 실시간 추천</small>
          <p className="g5vd-big"><b>18</b>분 <span>| 3.2km</span></p>
          <p className="g5vd-sub">택시비 7,600원 | 통행료 무료 | 연료비 519원</p>
          <p className="g5vd-sub"><i className="tag jam">정체</i> 창업로 381m → <i className="tag slow">서행</i> 대왕판교로 1.6km →</p>
          <p className="g5vd-sub"><i className="tag slow">서행</i> 판교역로 675m</p>
          <p className="g5vd-more">상세보기 ›</p>
        </div>
      )}
      {m === 'walk' && (
        <div className="g5vd-res">
          <small className="g5vd-k">추천</small>
          <p className="g5vd-big"><b>52</b>분 <span>| 3.1km | 4,921 걸음</span></p>
          <p className="g5vd-sub">횡단보도 6회</p>
          <p className="g5vd-more">상세보기 ›</p>
        </div>
      )}
    </div>
  );
}

const BODY = { ig: Ig, yt: Yt, nv: Nv, gg: Gg, web: Web, bl: Bl, nvdir: NvDir };

export default function StepView({ step }) {
  const v = step.v;
  if (!v) return null;
  const B = BODY[v.k]; // 컴포넌트로 렌더 (NvDir처럼 상태 있는 재구성도 되게)
  return (
    <div className="g5v" onClick={e => e.stopPropagation()}>
      <span className="g5v-tag">시연용 재구성</span>
      <div className="g5v-crop">{B ? <B {...v} /> : null}</div>
    </div>
  );
}

/* 걸음 타임라인 (시작페이지 · [00 맥락] 카드가 같이 씀)
   - 걸음 누름 = 그때 본 콘텐츠 펼침 · 올리면 × 빼기
   - 걸음 사이 ＋ = 기본으로 생략된 기록(요약 검정 + 이유 빨강, 살리기)이 먼저,
     그 외는 [웹에서 찾기 · 히스토리 상세 · 재료 생성] — 홈(A′)에선 onSource로 오른쪽 패널이 열리고,
     패널이 없는 자리([00 맥락] 카드)에선 인라인 폴백. 데이터에서 가져오기만, 직접 입력 없음 */
export function Timeline({ steps, extras = [], flowLen, onChange, around, onSource, pinGap }) {
  const [open, setOpen] = useState(null); // 펼친 걸음 id
  const [gap, setGap] = useState(null); // 연 divider 자리
  const [tab, setTab] = useState(null); // 소스 인라인 폴백([00 맥락] 칸처럼 오른쪽 패널이 없을 때): hist · web · make
  const [wq, setWq] = useState(''); // 웹에서 찾기 검색어 (폴백)
  const [mv, setMv] = useState(null); // 꾹 눌러 이동 중인 걸음 id
  const stepsRef = useRef(steps); stepsRef.current = steps;
  // 걸음 꾹 누르기(0.45초) → 이동 모드: 끌어서 다른 걸음 위에 올리면 그 자리로 (12-11)
  const stDown = (e, id) => {
    if (e.button !== 0 || !onChange) return;
    const x0 = e.clientX, y0 = e.clientY;
    let fired = false;
    const begin = () => {
      fired = true; setMv(id);
      const mvF = ev => {
        const el = document.elementsFromPoint(ev.clientX, ev.clientY).find(n => n.dataset?.g5i != null);
        if (!el) return;
        const to = +el.dataset.g5i, cur = stepsRef.current, from = cur.findIndex(s => s.id === id);
        if (to === from || to < 0 || from < 0) return;
        const n = [...cur]; const [it] = n.splice(from, 1); n.splice(to, 0, it); onChange(n);
      };
      const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); removeEventListener('click', swallow, true); };
      const upF = () => { setMv(null); removeEventListener('pointermove', mvF); removeEventListener('pointerup', upF); addEventListener('click', swallow, true); setTimeout(() => removeEventListener('click', swallow, true), 80); };
      addEventListener('pointermove', mvF); addEventListener('pointerup', upF);
    };
    const t = setTimeout(begin, 450);
    const cancelMove = ev => { if (!fired && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 8) clear(); };
    const clear = () => { clearTimeout(t); removeEventListener('pointermove', cancelMove); removeEventListener('pointerup', clear); };
    addEventListener('pointermove', cancelMove); addEventListener('pointerup', clear);
  };
  const left = extras.filter(e => !steps.some(s => s.a === e.a));
  // 생략된 걸음이 살아날 자리 = 지금 걸음 리스트 기준의 끼움 위치
  const insAt = e => { for (let i = e.at ?? flowLen; i < flowLen; i++) { const k = steps.findIndex(s => s.id === 'st' + i); if (k >= 0) return k; } return steps.length; };
  const openGap = g => { setGap(o => (o === g ? null : g)); setTab(null); setWq(''); };
  // 소스 셋: onSource가 받으면 패널이 열리고(홈 전부 · 맥락 칸은 웹만) · false를 돌려주면 인라인 폴백
  const srcGo = (k, g) => { if (onSource && onSource(k, g) !== false) { setGap(null); return; } setTab(t => (t === k ? null : k)); setWq(''); };
  const pool = [...(around?.before || []), ...(around?.after || [])].filter(x => !steps.some(s => s.a === x.a)); // 히스토리 상세 = 이 루트 앞뒤 기록
  const Gap = ({ g }) => {
    const items = left.filter(e => insAt(e) === g);
    const put = x => { onChange([...steps.slice(0, g), x, ...steps.slice(g)]); setGap(null); }; // 이 자리에 넣기
    const hits = wq.trim() ? [
      { s: 'gg', a: `${wq.trim()} — 검색 상위`, d: '웹에서 찾음 · 시연' },
      { s: 'web', a: `${wq.trim()} 후기 모음`, d: '웹에서 찾음 · 시연' },
      { s: 'nv', a: `${wq.trim()} 위치 · 영업시간`, d: '웹에서 찾음 · 시연' },
    ] : [];
    return (
      <div className={'g5x-gap' + (gap === g || pinGap === g ? ' on' : '') + (items.length ? '' : ' none')}>
        <button className="g5x-plus" onClick={() => openGap(g)} aria-label="이 자리에 재료 넣기" title="이 자리에 재료 넣기 — 생략된 기록 · 웹 · 히스토리 상세 · 생성"><span className="g5x-pc">＋</span></button>
        {pinGap === g && gap !== g && <div className="g5x-omit"><small className="g5x-empty">고른 것이 이 자리에 들어와요</small></div>}
        {gap === g && (
          <div className="g5x-omit">
            {/* 소스 셋이 맨 위 — 홈에선 오른쪽 패널이 열려요 */}
            <div className="g5x-srcs">
              {[['web', '웹에서 찾기'], ['hist', '히스토리 상세'], ['make', '재료 생성']].map(([k, t]) => (
                <button key={k} className={tab === k ? 'on' : ''} onClick={() => srcGo(k, g)}>{t}</button>
              ))}
            </div>
            {/* 그 아래: 블립이 생략한 기록 — 요약(검정) + 생략한 이유(빨강), 한 번에 살리기 */}
            {items.map(e => (
              <button key={e.a} className="g5x-om" onClick={() => { onChange(insertExtra(steps, e, flowLen)); if (items.length <= 1) setGap(null); }} title="누르면 이 걸음이 살아나요">
                <i className={'g5-s g5s-' + e.s} title={SITE[e.s]}>{MARK_TXT[e.s] || ''}</i>
                <span><b>{e.a}</b><em>{e.why}</em></span>
                <u>살리기</u>
              </button>
            ))}
            {!items.length && <small className="g5x-empty">이 사이에 생략된 기록은 없어요</small>}
            {tab === 'hist' && <>
              {pool.map(x => (
                <button key={x.a} className="g5x-om data" onClick={() => put({ ...x, id: 'ar' + x.a })} title="이 기록을 이 자리에 넣어요">
                  <i className={'g5-s g5s-' + x.s} title={SITE[x.s]}>{MARK_TXT[x.s] || ''}</i>
                  <span><b>{x.a}</b><em>{x.d} · 이 루트 밖 기록</em></span>
                  <u>넣기</u>
                </button>
              ))}
              {!pool.length && <small className="g5x-empty">가져올 다른 기록이 없어요</small>}
            </>}
            {tab === 'web' && <>
              <input className="g5x-add" autoFocus placeholder="웹에서 찾기 · Enter" defaultValue={wq} spellCheck="false" aria-label="웹에서 찾기"
                onKeyDown={e => { if (e.key === 'Escape') setGap(null); if (e.key === 'Enter' && !e.nativeEvent.isComposing) setWq(e.currentTarget.value); }} />
              {hits.map(h => (
                <button key={h.a} className="g5x-om data" onClick={() => put({ ...h, id: 'w' + Date.now() })} title="이 결과를 이 자리에 넣어요">
                  <i className={'g5-s g5s-' + h.s} title={SITE[h.s]}>{MARK_TXT[h.s] || ''}</i>
                  <span><b>{h.a}</b><em>{h.d}</em></span>
                  <u>넣기</u>
                </button>
              ))}
            </>}
            {tab === 'make' && (
              <input className="g5x-add" autoFocus placeholder="만들 재료 (예: 메뉴 비교표) · Enter" spellCheck="false" aria-label="재료 생성"
                onKeyDown={e => {
                  if (e.key === 'Escape') setGap(null);
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing || !e.currentTarget.value.trim()) return;
                  put({ id: 'mk' + Date.now(), s: 'bl', a: `만든 재료 — ${e.currentTarget.value.trim()}`, d: '재료 생성' });
                }} />
            )}
          </div>
        )}
      </div>
    );
  };
  return (
    <div className="g5x-tl">
      {steps.map((f, i) => (
        <Fragment key={f.id}>
          <Gap g={i} />
          {/* 상태 클래스도 g5x- 접두사 (전역 .open 충돌 방지) · 꾹 누르면 순서 이동 */}
          <div className={'g5x-st' + (open === f.id ? ' g5x-op' : '') + (mv === f.id ? ' g5x-mvon' : '')} data-g5i={i}
            onPointerDown={e => stDown(e, f.id)} title={mv ? undefined : '꾹 누르면 순서를 옮길 수 있어요'}>
            <i className={'g5-s g5s-' + f.s} title={SITE[f.s]}>{MARK_TXT[f.s] || ''}</i>
            <button className="g5x-a" onClick={() => f.v && setOpen(o => (o === f.id ? null : f.id))} title={f.v ? (open === f.id ? '접기' : '그때 봤던 콘텐츠 펼치기') : undefined}>
              <b>{f.a}</b>
              {(f.d || f.r) && <small>{[f.d, f.r].filter(Boolean).join(' · ')}</small>}
              {f.v && <i className="g5-chev">{open === f.id ? '▴' : '▾'}</i>}
            </button>
            <button className="g5x-x" onClick={() => onChange(steps.filter(s => s.id !== f.id))} aria-label={f.a + ' 빼기'}>×</button>
            {open === f.id && <StepView step={f} />}
          </div>
        </Fragment>
      ))}
      <Gap g={steps.length} />
    </div>
  );
}
