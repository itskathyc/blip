// 걸음을 누르면 펼쳐지는 '그때 봤던 콘텐츠' — 원본 모양대로 재구성 (카드뉴스화 금지 원칙)
// 크롭된 높이 안에서 스크롤 · 패널 폭에 맞춤 · 전부 시연용 재구성
import { Fragment, useState } from 'react';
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

const BODY = { ig: Ig, yt: Yt, nv: Nv, gg: Gg, web: Web, bl: Bl };

export default function StepView({ step }) {
  const v = step.v;
  if (!v) return null;
  return (
    <div className="g5v" onClick={e => e.stopPropagation()}>
      <span className="g5v-tag">시연용 재구성</span>
      <div className="g5v-crop">{BODY[v.k]?.(v)}</div>
    </div>
  );
}

/* 걸음 타임라인 (시작페이지 · 맥락 확인 · [00 맥락] 카드가 같이 씀)
   - 걸음 누름 = 그때 본 콘텐츠 펼침 · 올리면 × 빼기
   - 걸음 사이 divider의 ＋ = 블립이 생략한 히스토리: 한 줄 요약(검정) + 생략한 이유(빨강),
     줄을 한 번 누르면 그 자리에 살아남 (조작 하나) */
export function Timeline({ steps, extras = [], flowLen, onChange }) {
  const [open, setOpen] = useState(null); // 펼친 걸음 id
  const [gap, setGap] = useState(null); // 연 divider 자리
  const left = extras.filter(e => !steps.some(s => s.a === e.a));
  // 생략된 걸음이 살아날 자리 = 지금 걸음 리스트 기준의 끼움 위치
  const insAt = e => { for (let i = e.at ?? flowLen; i < flowLen; i++) { const k = steps.findIndex(s => s.id === 'st' + i); if (k >= 0) return k; } return steps.length; };
  const Gap = ({ g }) => {
    const items = left.filter(e => insAt(e) === g);
    return (
      <div className={'g5x-gap' + (gap === g ? ' on' : '') + (items.length ? '' : ' none')}>
        <button className="g5x-plus" onClick={() => setGap(o => (o === g ? null : g))} aria-label="이 사이에 생략된 히스토리" title="이 사이에 생략된 히스토리">＋</button>
        {gap === g && (
          <div className="g5x-omit">
            {items.map(e => (
              <button key={e.a} className="g5x-om" onClick={() => { onChange(insertExtra(steps, e, flowLen)); if (items.length <= 1) setGap(null); }} title="누르면 이 걸음이 살아나요">
                <i className={'g5-s g5s-' + e.s} title={SITE[e.s]}>{MARK_TXT[e.s] || ''}</i>
                <span><b>{e.a}</b><em>{e.why}</em></span>
                <u>살리기</u>
              </button>
            ))}
            {!items.length && <small className="g5x-empty">이 사이엔 생략된 기록이 없어요</small>}
          </div>
        )}
      </div>
    );
  };
  return (
    <div className="g5x-tl">
      {steps.map((f, i) => (
        <Fragment key={f.id}>
          {i > 0 && <Gap g={i} />}
          {/* 상태 클래스도 g5x- 접두사 (전역 .open 충돌 방지) */}
          <div className={'g5x-st' + (open === f.id ? ' g5x-op' : '')}>
            <i className={'g5-s g5s-' + f.s} title={SITE[f.s]}>{MARK_TXT[f.s] || ''}</i>
            <button className="g5x-a" onClick={() => setOpen(o => (o === f.id ? null : f.id))} title={open === f.id ? '접기' : '그때 봤던 콘텐츠 펼치기'}>
              <b>{f.a}</b>
              {(f.d || f.r) && <small>{[f.d, f.r].filter(Boolean).join(' · ')}</small>}
              <i className="g5-chev">{open === f.id ? '▴' : '▾'}</i>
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
