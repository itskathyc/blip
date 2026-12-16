/* 태현의 네덜란드 4월 루트 (12-16) — 항공 · 숙소(아고다 · 트립어드바이저 · 에어비앤비) · 관광 · 법 · 구글맵 맛집.
   사진: Wikimedia Commons (CC) → /demo/nl/*.jpg. 평점 · 리뷰 수는 화면용 값. */
import { useEffect, useState } from 'react';

const P = n => `/demo/nl/${n}.jpg`;
const won = n => n.toLocaleString('ko-KR');
const Img = ({ n, e, bg = '#ddd' }) => (
  <div className="g5t-img" style={{ background: bg }}>{n ? <img src={P(n)} alt="" loading="lazy" /> : <span>{e}</span>}</div>
);

/* ── 항공 ── */
export const Flight = ({ from = 'ICN 인천', to = 'AMS 암스테르담', dates = '4/18(토) – 4/28(화)', pax = '성인 1 · 일반석', res = [], pick, ticket }) => {
  const [sel, setSel] = useState(pick);
  const t = res.find(r => r.id === sel);
  return (
    <div className="g5t g5t-fl">
      <div className="g5t-flh" style={{ backgroundImage: `linear-gradient(90deg,rgba(8,30,60,.88),rgba(8,30,60,.35)),url(${P('klm')})` }}>
        <b>{from} <i>⇄</i> {to}</b><span>{dates} · {pax}</span>
        <div className="g5t-flsort">{['추천순', '최저가', '최단 시간', '직항만'].map((x, i) => <em key={x} className={i === 3 ? 'on' : ''}>{x}</em>)}</div>
      </div>
      <ul className="g5t-fll">
        {res.map(r => (
          <li key={r.id} className={r.id === sel ? 'on' : ''} onClick={() => setSel(r.id)} role="button">
            <span className="air" style={{ background: r.c }}>{r.code}</span>
            <div><b>{r.dep}</b><small>ICN</small></div>
            <div className="line"><small>{r.dur}</small><i />{r.via ? <small className="via">{r.via} 경유</small> : <small className="dir">직항</small>}</div>
            <div><b>{r.arr}</b><small>AMS</small></div>
            <span className="nm">{r.air}</span>
            <strong>{won(r.p)}원</strong>
            {r.id === pick && <em className="tag">발권함</em>}
          </li>
        ))}
      </ul>
      {t && ticket && t.id === pick && (
        <div className="g5t-tk">
          <div><small>예약번호</small><b>{ticket.ref}</b></div>
          <div><small>가는 편</small><b>{ticket.out}</b></div>
          <div><small>오는 편</small><b>{ticket.back}</b></div>
          <div><small>좌석</small><b>{ticket.seat}</b></div>
          <div><small>수하물</small><b>{ticket.bag}</b></div>
          <p>{ticket.note}</p>
        </div>
      )}
    </div>
  );
};

/* ── 숙소: 세 사이트 탭 + 태현의 필터 (내 Filter 에는 없음 · 우클릭 → 내 필터로 가져오기) ── */
const myLabels = () => { try { return (JSON.parse(localStorage.getItem('blip.g6.myfilters')) || []).map(f => f.label); } catch { return []; } };
export const importFilter = f => dispatchEvent(new CustomEvent('blip:importfilter', { detail: { label: f.label, ico: f.ico } }));
const SITE_T = {
  agoda: { t: '아고다', c: '#5392f9', logo: 'agoda' },
  ta: { t: '트립어드바이저', c: '#00aa6c', logo: 'Tripadvisor' },
  bnb: { t: '에어비앤비', c: '#ff385c', logo: 'airbnb' },
};
const pass = (it, f) => (f.walk != null ? it.walk <= f.walk : f.score != null ? it.s10 >= f.score : f.free ? it.free : f.max != null ? it.p <= f.max : f.sh ? it.sh : true);
export const Stay = ({ who = '태현', tabs = [], tf = [] }) => {
  const [ti, setTi] = useState(0);
  const [off, setOff] = useState([]); // 잠깐 꺼본 태현 필터
  const [mine, setMine] = useState(myLabels);
  const [menu, setMenu] = useState(null); // {id, x, y}
  useEffect(() => { const h = () => setTimeout(() => setMine(myLabels()), 0); addEventListener('blip:importfilter', h); return () => removeEventListener('blip:importfilter', h); }, []);
  useEffect(() => { if (!menu) return; const h = () => setMenu(null); addEventListener('click', h); return () => removeEventListener('click', h); }, [menu]);
  const tab = tabs[ti]; const st = SITE_T[tab.site];
  const fs = tf.filter(f => !f.only || f.only === tab.site);
  const on = fs.filter(f => !off.includes(f.id));
  const shown = tab.items.filter(it => on.every(f => pass(it, f)));
  const hid = tab.items.length - shown.length;
  return (
    <div className="g5t g5t-st" style={{ '--st': st.c }}>
      <nav className="g5t-sttab">{tabs.map((x, i) => <button key={x.site} className={i === ti ? 'on' : ''} style={{ '--st': SITE_T[x.site].c }} onClick={() => setTi(i)}><i />{SITE_T[x.site].t}<small>{x.when}</small></button>)}</nav>
      <div className="g5t-sth"><b className="logo">{st.logo}</b><span className="q">{tab.q}</span><span className="d">{tab.dates}</span></div>
      <div className="g5t-tf">
        <span className="who">{who}의 필터</span>
        {fs.map(f => (
          <button key={f.id} className={'chip' + (off.includes(f.id) ? ' off' : '') + (mine.includes(f.label) ? ' mine' : '')}
            title="누르면 잠깐 끄기 · 우클릭하면 내 필터로 가져오기"
            onClick={() => setOff(o => (o.includes(f.id) ? o.filter(x => x !== f.id) : [...o, f.id]))}
            onContextMenu={e => { e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(), b = e.currentTarget.closest('.g5t').getBoundingClientRect(); setMenu({ id: f.id, x: r.left - b.left, y: r.bottom - b.top + 4 }); }}>
            <i>{f.ico}</i>{f.label}{mine.includes(f.label) && <em>내 필터</em>}
          </button>
        ))}
        <span className="cnt">{shown.length}곳{hid > 0 && ` · ${hid}곳 숨김`}</span>
      </div>
      {menu && (() => { const f = tf.find(x => x.id === menu.id); const has = mine.includes(f.label); return (
        <div className="g5t-cm" style={{ left: menu.x, top: menu.y }} onClick={e => e.stopPropagation()}>
          <button disabled={has} onClick={() => { importFilter(f); setMenu(null); }}>{has ? '✓ 이미 내 필터에 있어요' : '⤓ 내 필터로 가져오기'}</button>
          <button onClick={() => { setOff(o => (o.includes(f.id) ? o.filter(x => x !== f.id) : [...o, f.id])); setMenu(null); }}>{off.includes(f.id) ? '다시 켜기' : '잠깐 끄기'}</button>
        </div>); })()}
      <ul className={'g5t-stl ' + tab.site}>
        {shown.map(it => (
          <li key={it.id} className={it.booked ? 'bk' : ''}>
            <Img n={it.img} />
            <div className="i">
              <b>{it.n}</b>
              <small>{it.area} · 운하까지 도보 {it.walk}분</small>
              <div className="tags">{it.free && <em className="free">무료 취소</em>}{it.sh && <em>🏅 슈퍼호스트</em>}{it.tag && <em>{it.tag}</em>}</div>
              {it.rv && <p className="rv">“{it.rv}”</p>}
            </div>
            <div className="r">
              {tab.site === 'agoda' && <span className="sc"><b>{it.s10.toFixed(1)}</b><small>{it.word} · 리뷰 {won(it.cnt)}</small></span>}
              {tab.site === 'ta' && <span className="bub">{'●'.repeat(Math.round(it.s10 / 2))}{'○'.repeat(5 - Math.round(it.s10 / 2))}<small>리뷰 {won(it.cnt)} · {it.rank}</small></span>}
              {tab.site === 'bnb' && <span className="bs">★ {(it.s10 / 2).toFixed(2)}<small>후기 {won(it.cnt)}개</small></span>}
              <strong>{won(it.p)}원<small>/박</small></strong>
              {it.booked && <em className="bked">{it.booked}</em>}
            </div>
          </li>
        ))}
        {!shown.length && <li className="none">{who}의 필터에 맞는 숙소가 없어요</li>}
      </ul>
    </div>
  );
};

/* ── 관광: 날짜별 동선 + 사진 ── */
export const Tour = ({ title, days = [] }) => (
  <div className="g5t g5t-tour">
    <h2>{title}</h2>
    {days.map(d => (
      <section key={d.d}>
        <h3><b>{d.d}</b>{d.t}</h3>
        <div className="g5t-tg">
          {d.spots.map(s => (
            <article key={s.n}>
              <Img n={s.img} e={s.e} bg={s.bg} />
              <div><b>{s.n}</b>{s.time && <span className="tm">{s.time}</span>}<p>{s.tip}</p>{s.bk && <em className={s.bk.startsWith('✓') ? 'ok' : 'warn'}>{s.bk}</em>}</div>
            </article>
          ))}
        </div>
      </section>
    ))}
  </div>
);

/* ── 모르면 안 되는 네덜란드 법 ── */
export const Law = ({ title, lead, img, rules = [] }) => (
  <div className="g5t g5t-law">
    <div className="g5t-lawh" style={{ backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.75),rgba(0,0,0,.1)),url(${P(img)})` }}><h2>{title}</h2><p>{lead}</p></div>
    <ol>
      {rules.map(r => (
        <li key={r.t} className={r.lv}>
          <span className="ic">{r.ic}</span>
          <div><b>{r.t}</b><p>{r.d}</p>{r.fine && <small>{r.fine}</small>}</div>
        </li>
      ))}
    </ol>
  </div>
);

/* ── 구글맵 맛집: 평점 4.5↑ · 리뷰 1,000↑ ── */
export const GMap = ({ q, minR = 4.5, minN = 1000, places = [] }) => {
  const [showHid, setShowHid] = useState(false);
  const ok = p => p.r >= minR && p.n >= minN;
  const list = showHid ? places : places.filter(ok);
  const hid = places.length - places.filter(ok).length;
  return (
    <div className="g5t g5t-gm">
      <div className="g5t-gml">
        <label className="g5t-gmq"><span>≡</span><input defaultValue={q} readOnly /><span>⌕</span></label>
        <div className="g5t-gmc"><em className="on">평점 {minR}+</em><em className="on">리뷰 {won(minN)}개+</em><em>영업 중</em><em>가격</em></div>
        <button className="g5t-gmh" onClick={() => setShowHid(s => !s)}>{showHid ? '조건에 맞는 곳만 보기' : `조건에 안 맞아 숨긴 ${hid}곳 보기`}</button>
        <ul>
          {list.map((p, i) => (
            <li key={p.n + p.t} className={ok(p) ? '' : 'out'}>
              <div className="t">
                <b>{p.t}</b>
                <span className="r">{p.r.toFixed(1)} <i>{'★'.repeat(Math.round(p.r))}</i> <small>({won(p.n)})</small></span>
                <small>{p.cat} · {p.price} · {p.area}</small>
                <small className="op">{p.open}</small>
                {!ok(p) && <em>{p.r < minR ? `평점 ${p.r}` : `리뷰 ${won(p.n)}개`} — 조건 밖</em>}
                {p.th && <p>“{p.th}” — 태현</p>}
              </div>
              <Img n={p.img} e={p.e} bg={p.bg} />
              <span className="pin">{i + 1}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="g5t-gmm" aria-hidden>
        {list.map((p, i) => <span key={p.t} className={ok(p) ? '' : 'out'} style={{ left: p.x + '%', top: p.y + '%' }}><em>{i + 1}</em></span>)}
        <i className="c1" /><i className="c2" /><i className="c3" />
        <b className="lbl" style={{ left: '44%', top: '20%' }}>Centraal</b><b className="lbl" style={{ left: '22%', top: '40%' }}>Jordaan</b><b className="lbl" style={{ left: '40%', top: '78%' }}>Museumplein</b><b className="lbl" style={{ left: '66%', top: '72%' }}>De Pijp</b>
      </div>
    </div>
  );
};
