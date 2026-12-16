// 걸음을 누르면 펼쳐지는 '그때 봤던 콘텐츠' — 원본 모양대로 재구성 (카드뉴스화 금지 원칙)
// 크롭된 높이 안에서 스크롤 · 패널 폭에 맞춤 · 전부 시연용 재구성
import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SITE, MARK_TXT, insertExtra } from './startData';
import { GenCard } from './MatGen';
import { Flight, Stay, Tour, Law, GMap } from './TripViews';
import { useFd, GiftScreen } from './FilterStudio';
import { Kurly, YtList } from './NextViews';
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
          <p className="g5vd-big"><b>15</b>분 <span>| 오후 6:19 도착 | 1,650원</span></p>
          <div className="g5vd-bar"><i className="w" style={{ flex: 2 }}>2분</i><i className="b" style={{ flex: 9 }}>🚌 9분</i><i className="w" style={{ flex: 4 }}>4분</i></div>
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
          <p className="g5vd-big"><b>20</b>분 <span>| 3.2km</span></p>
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

const Gen = v => <div className="mgx-stepv"><GenCard {...v} /></div>; // 재료 생성으로 만든 것

/* 파티준비 루트 (12-15): 카톡 · 문자 · 캘린더 · 메모 재구성 — 여러 플랫폼이 한 화면으로 모이는 재료 */
/* 사장님 문자 = 실제 문자창 (12-15): iOS 메시지 UI — 상단 아바타·이름, 회색/초록 말풍선, 아래 입력줄 */
/* 문자 (iOS 메시지) — 12-16: 카톡처럼 실제로 쳐서 보낼 수 있음 · 마지막 말풍선과 입력창 사이 여백 유지 */
function Sms({ room, msgs, only }) {
  const { sent, txt, setTxt, send, end } = useChatRoom('sms:' + room);
  return (
    <div className="g5v-ios">
      <div className="g5v-iosbar"><b>11:15</b><span>●●●● ᯤ ▮</span></div>
      <div className="g5v-iosh">
        <i className="back">‹</i>
        <div className="who"><u>{room.replace(/[^가-힣A-Za-z]/g, '').slice(0, 1) || '☺'}</u><small>{room} ›</small></div>
        <svg className="vid" viewBox="0 0 24 16" width="22" height="15" aria-hidden="true"><rect x="1" y="2" width="15" height="12" rx="3" fill="#0a84ff" /><path d="M17 6l6-3v10l-6-3z" fill="#0a84ff" /></svg>
      </div>
      <div className={'g5v-iosmsgs' + (sent.length ? ' scr' : '')}>
        <em>12월 13일 (토) 오후 2:14</em>
        {msgs.map(([w, t], i) => (!only || only.includes(w)) && <div key={i} className={'g5v-iosm' + (w === 'me' ? ' me' : '')}><span>{t}</span></div>)}
        {sent.length > 0 && (!only || only.includes('me')) && <em className="now">오늘 {ampm(new Date(sent[0].at))}</em>}
        {(!only || only.includes('me')) && sent.map((x, i) => <div key={'s' + i} className="g5v-iosm me"><span>{x.t}</span></div>)}
        <small className="dl">전달됨</small>
        <i ref={end} />
      </div>
      <div className="g5v-iosin" onClick={e => e.stopPropagation()}>
        <i>⊕</i>
        <div className="fld">
          <textarea rows={1} value={txt} placeholder="문자 메시지" onChange={e => setTxt(e.target.value)}
            onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
          {txt.trim() ? <button className="go" onPointerDown={e => e.preventDefault()} onClick={send} aria-label="보내기">↑</button> : <i className="mic">🎙</i>}
        </div>
      </div>
    </div>
  );
}
const Chat = v => v.app === 'sms' ? <Sms {...v} /> : v.app === 'kakao' ? <Kakao {...v} /> : (
  <div className={'g5v-chat ' + v.app}>
    <div className="g5v-chath"><b>{v.room}</b><i>문자</i></div>
    {v.msgs.map(([w, t], i) => (
      <div key={i} className={'g5v-msg' + (w === 'me' ? ' me' : '')}>
        {w !== 'me' && w !== 'them' && <small>{w}</small>}
        <span>{t}</span>
      </div>
    ))}
  </div>
);

/* 카카오톡 채팅방 (12-16) — 실제 채팅 UI: 위 바(‹ 방이름 인원 · 검색 · 메뉴) · 날짜 알약 · 프로필+이름+꼬리 말풍선 ·
   시간과 안 읽은 수 · 아래 입력창(＋ · 입력 · 이모티콘 · # / 전송). 친 글은 방마다 남아서 같은 방이 보이는 곳 어디서나 같이 보임 */
const KK = { m: {}, ls: new Set() };
const kkSub = f => { KK.ls.add(f); return () => KK.ls.delete(f); };
const kkSend = (room, t) => { KK.m = { ...KK.m, [room]: [...(KK.m[room] || []), { t, at: Date.now() }] }; KK.ls.forEach(f => f()); };
const KK_EMPTY = [];
// 모든 방에서 내가 친 글 {방: [{t, at}]} — 첫 화면이 '단톡방에 쓴 말'을 다른 걸음의 +1 알림으로 이어 줌 (12-16)
export const useChatSent = () => useSyncExternalStore(kkSub, () => KK.m);
// 방 하나의 '내가 친 글' — 첫 화면은 원래 대화가 스크롤 없이 다 보이는 높이로, 보낸 뒤엔 대화 목록만 맨 아래로
function useChatRoom(key) {
  const sent = useSyncExternalStore(kkSub, () => KK.m[key] || KK_EMPTY);
  const [txt, setTxt] = useState('');
  const end = useRef(null);
  const first = useRef(true);
  useLayoutEffect(() => { const b = end.current?.parentElement; if (b && !(KK.m[key] || []).length) b.style.maxHeight = b.scrollHeight + 8 + 'px'; }, [key]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const b = end.current?.parentElement; if (b && b.scrollHeight > b.clientHeight) b.scrollTop = b.scrollHeight;
  }, [sent.length]);
  const send = () => { const t = txt.trim(); if (!t) return; kkSend(key, t); setTxt(''); };
  return { sent, txt, setTxt, send, end };
}
const AVA = ['#f4a6a0', '#9fc3ea', '#b5d99c', '#f5c98a', '#c9b3e6', '#8fd3cf'];
const avaOf = n => AVA[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % AVA.length];
const ampm = d => { const h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0'); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + m; };
function Kakao({ room, msgs, date, only }) {
  const { sent, txt, setTxt, send, end } = useChatRoom(room);
  const m = /^(.*?)\s*\((\d+)\)$/.exec(room || '');
  const name = m ? m[1] : room, n = m ? +m[2] : 2;
  // 원래 대화 시간: 오후 3:02부터 1~3분씩 · 안 읽은 수는 뒤로 갈수록 많음
  const base = [...msgs.map(([w, t], i) => ({ w, t, tm: `오후 3:${String(2 + i * 2 + (i % 2)).padStart(2, '0')}`, un: Math.max(0, i - msgs.length + 3) })),
    ...(only && !only.includes('me') ? [] : sent).map(x => ({ w: 'me', t: x.t, tm: ampm(new Date(x.at)), un: n - 1 }))].filter(x => !only || only.includes(x.w)); // only = 보여줄 사람들 (필터 · 복수)
  return (
    <div className="g5v-kk">
      <div className="g5v-kkh">
        <i className="bk">‹</i>
        <b>{name}<em>{n}</em></b>
        <span className="ic"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" strokeLinecap="round" /></svg><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M3 5h14M3 10h14M3 15h14" /></svg></span>
      </div>
      <div className={'g5v-kkb' + (sent.length ? ' scr' : '')}>
        {date && <div className="g5v-kkd"><span>📅 {date}</span></div>}
        {base.map((x, i) => {
          const prev = base[i - 1], next = base[i + 1];
          const head = !prev || prev.w !== x.w; // 같은 사람이 이어 말하면 프로필 · 이름 · 꼬리는 첫 줄만
          const last = !next || next.w !== x.w || next.tm !== x.tm; // 시간은 묶음의 마지막에만
          const meta = <span className="mt">{x.un > 0 && <u>{x.un}</u>}{last && <time>{x.tm}</time>}</span>;
          return x.w === 'me' ? (
            <div key={i} className={'g5v-kkm me' + (head ? ' hd' : '')}>{meta}<p>{x.t}</p></div>
          ) : (
            <div key={i} className={'g5v-kkm' + (head ? ' hd' : '')}>
              <span className="av" style={head ? { background: avaOf(x.w) } : { visibility: 'hidden' }}>{x.w.slice(0, 1)}</span>
              <div>{head && <small>{x.w}</small>}<span className="row"><p>{x.t}</p>{meta}</span></div>
            </div>
          );
        })}
        <i ref={end} />
      </div>
      <div className="g5v-kkin" onClick={e => e.stopPropagation()}>
        <button className="pl" tabIndex={-1} aria-label="더보기">＋</button>
        <textarea rows={1} value={txt} placeholder="메시지 입력" onChange={e => setTxt(e.target.value)}
          onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        <span className="em" aria-hidden="true">☺</span>
        {txt.trim() ? <button className="go" onPointerDown={e => e.preventDefault()} onClick={send}>전송</button> : <span className="sh" aria-hidden="true">#</span>}
      </div>
    </div>
  );
}
const Cal = v => (
  <div className="g5v-cal">
    <div className="g5v-calh"><b>{v.date}</b><i>캘린더</i></div>
    {v.items.map(([t, s]) => <div key={t} className="g5v-calit"><em>{t}</em><span>{s}</span></div>)}
  </div>
);
const Memo = v => (
  <div className="g5v-memo">
    <div className="g5v-memoh"><b>{v.title}</b><i>메모</i></div>
    {v.items.map(([ok, t]) => <div key={t} className={'g5v-chk' + (ok ? ' on' : '')}><i>{ok ? '✓' : ''}</i><span>{t}</span></div>)}
  </div>
);
/* 맥락 페이지 ＋ (12-15): Google 연동(시각적 구현)과 재료 생성 — onEdit으로 고친 데이터가 걸음에 남음 */
const GH = ({ t, s, badge = '연동됨', logo = 'G' }) => <div className="g5v-gh"><b className={'g5v-glogo' + (logo === 'X' ? ' xls' : '')}>{logo}</b><span><b>{t}</b><small>{s}</small></span><em>{badge}</em></div>;
const GCal = ({ date, items }) => (
  <div className="g5v-gc">
    <GH t={date} s="Google 캘린더 · 일정 관리" />
    {items.map(([t, s], i) => <div key={t} className="g5v-gci" style={{ '--c': ['#4285f4', '#0b8043', '#f4511e', '#8e24aa', '#f6bf26'][i % 5] }}><em>{t}</em><span>{s}</span></div>)}
    <button className="g5v-gadd">＋ 일정 만들기</button>
  </div>
);
const GSheet = ({ title, cols, rows, onEdit, xls, foot, ...v }) => { // xls = 엑셀 연결 (12-15) · foot = 아래 합계 줄
  const [at, setAt] = useState(null);
  // 에이전트가 이 표를 '보는' 자리 (12-16): blip:agentlook {col, rows} → 그 칸들을 잠시 하이라이트
  const [look, setLook] = useState(null);
  useEffect(() => {
    let t;
    const on = e => { setLook(e.detail); clearTimeout(t); t = setTimeout(() => setLook(null), 2600); };
    addEventListener('blip:agentlook', on);
    return () => { removeEventListener('blip:agentlook', on); clearTimeout(t); };
  }, []);
  const lit = (r, c) => look && c === look.col && look.rows.includes(r);
  const edit = (r, c, t) => { if (rows[r][c] === t) return; onEdit?.({ ...v, k: 'gsheet', xls, foot, title, cols, rows: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? t : x)) : row)) }); setAt(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })); };
  return (
    <div className="g5v-gs">
      <GH t={title} s={xls ? 'Excel — 여기서 고치면 파일에도 바뀌어요' : 'Google Drive 시트 — 여기서 고치면 거기도 바뀌어요'} badge={at ? `✓ ${xls ? '파일' : 'Drive'} 반영 ${at}` : '연동됨'} logo={xls ? 'X' : 'G'} />
      <table className="g5v-gt">
        <thead><tr><th />{cols.map((c, j) => <th key={c} className={look && j === look.col ? 'g5v-glook' : undefined}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((row, r) => <tr key={r}><td className="g5v-gn">{r + 1}</td>{row.map((x, c) => <td key={c} className={lit(r, c) ? 'g5v-glook' : undefined} style={lit(r, c) ? { animationDelay: look.rows.indexOf(r) * 0.12 + 's' } : undefined} contentEditable={!!onEdit} suppressContentEditableWarning spellCheck="false" onBlur={e => edit(r, c, e.currentTarget.textContent.trim())}>{x}</td>)}</tr>)}</tbody>
      </table>
      <small className="g5v-gfoot">{foot || `참석 ${rows.filter(r => r[1] === '참석').length}명 · 미정 ${rows.filter(r => r[1] === '미정').length}명 · 회비 ${rows.filter(r => r[2]).length}명 완료`}</small>
    </div>
  );
};
const Todo = ({ title, items, onEdit, ...v }) => {
  const set = next => onEdit?.({ ...v, k: 'todo', title, items: next });
  const toggle = i => set(items.map((it, k) => (k === i ? [it[0] ? 0 : 1, it[1]] : it)));
  const text = (i, t, add) => { const nx = items.map((it, k) => (k === i ? [it[0], t] : it)); set(add ? [...nx.slice(0, i + 1), [0, ''], ...nx.slice(i + 1)] : nx); };
  return (
    <div className="g5v-td">
      <div className="g5v-tdh"><b>{title}</b><small>재료 생성 — 히스토리에 없어서 만든 것</small></div>
      {items.map(([ok, t], i) => (
        <div key={i} className={'g5v-tdi' + (ok ? ' on' : '')}>
          <button onClick={() => toggle(i)} aria-label={ok ? '되돌리기' : '완료'} disabled={!onEdit}>{ok ? '✓' : ''}</button>
          <span contentEditable={!!onEdit} suppressContentEditableWarning spellCheck="false" data-ph="할 일을 적어요"
            onBlur={e => { if (e.currentTarget.textContent !== t) text(i, e.currentTarget.textContent); }}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); text(i, e.currentTarget.textContent, true); } }}>{t}</span>
        </div>
      ))}
      {onEdit && <button className="g5v-tdadd" onClick={() => set([...items, [0, '']])}>＋ 할 일</button>}
    </div>
  );
};
/* 파티룩 (12-15): 카테고리(DJ복장 · 파티복장) → 상품 '페이지'를 캐러셀로 — 릴스처럼 옆으로 넘기되 한 장이 통째로 한 페이지.
   페이지 안은 원래 웹처럼 위아래로 스크롤 · 오른쪽 세로 줄 = 하트 · 바로구매 · 홈페이지보기 (릴스의 프로필 자리에 가게 로고 · 가게명 · 가격) */
const Photo = ({ p, cls = '' }) => (
  <div className={'g5v-lkph ' + cls} style={{ background: p.bg }}>{p.img && <img src={p.img} alt="" onError={e => e.currentTarget.remove()} />}</div>
);
const MALL = { ably: 'ABLY', musinsa: 'MUSINSA', '29cm': '29CM' }; // 상단바 몰 이름 (12-15)
const LookPage = ({ p }) => {
  const [liked, setLiked] = useState(false);
  return (
    <article className="g5v-lkp">
      <div className="g5v-lkpage">
        <div className="g5v-lkbar"><span>‹</span><b className={'g5v-lkmall g5v-lkm-' + ({ '29cm': 'c29' }[p.mall] || p.mall || 'ably')}>{MALL[p.mall || 'ably']}</b><span className="sp" /><span>⌂</span><span>⌕</span><span className="bag">🛍<i>35</i></span></div>
        <div className="g5v-lkhero"><Photo p={p} />{(p.mall || 'ably') === 'ably' && <b className="ai">✨ AI로 바로입기</b>}<i className="dots"><u className="on" /><u /></i><em>⤢</em></div>
        <div className="g5v-lksale">⏰ 마지막 빅세일 종료까지 <b>{p.timer} 남음</b><span>›</span></div>
        <div className="g5v-lkshop"><b>{p.shop} ›</b><span>♥ {p.likes}</span></div>
        <div className="g5v-lkbody">
          <div className="g5v-lktags">{p.tags.map(t => <em key={t} className={/ABLY/.test(t) ? 'ab' : /무신사/.test(t) ? 'g5v-lkt-ms' : /29CM/.test(t) ? 'g5v-lkt-29' : ''}>{t}</em>)}</div>
          <h3>{p.title}</h3>
          {p.was && <small className="g5v-lkwas">🏷 쿠폰적용가 <s>{p.was}</s></small>}
          <div className="g5v-lkprice">{p.off && <b className="off">{p.off}</b>}<b>{p.price}</b><span className="share">⇪ {p.share}</span></div>
        </div>
        <div className="g5v-lksec"><span>나의 예상 구매가</span><b className="my">{p.my}</b><i>⌃</i></div>
        <div className="g5v-lksec"><span>배송정보 <i>?</i></span><b>{p.ship}</b></div>
        <div className="g5v-lksec"><span>출발예정 <i>?</i></span><b>{p.dep}</b><em>판매자 지정</em></div>
        <div className="g5v-lkcoord"><b>함께 코디한 상품</b><div>{[0, 1, 2].map(i => <i key={i} style={{ background: p.bg, opacity: .9 - i * .15 }}>♡</i>)}</div></div>
        <div className="g5v-lktabs">{['상품정보', '리뷰 3', '사이즈', '문의'].map((t, i) => <span key={t} className={i ? '' : 'on'}>{t}</span>)}</div>
        <div className="g5v-lkdetail"><b>**detail**</b>{p.detail.map(d => <span key={d}>- {d}</span>)}</div>
        {(p.photos || []).map((ph, i) => <Photo key={i} p={ph} cls="more" />)}
        <div className="g5v-lkbuying">{p.buying}</div>
      </div>
      <div className="g5v-lkfoot">
        <button onClick={() => setLiked(l => !l)} className={liked ? 'on' : ''}>{liked ? '♥' : '♡'}<small>{p.hearts}</small></button>
        <button>🎁<small>선물하기</small></button>
        <button className="buy">구매하기<em>무료배송 🚚</em></button>
      </div>
      <div className="g5v-lkside">
        <button onClick={() => setLiked(l => !l)} className={liked ? 'on' : ''}><i>{liked ? '♥' : '♡'}</i><small>{p.likes}</small></button>
        <button><i>🛍</i><small>바로구매</small></button>
        <button><i>🌐</i><small>홈페이지보기</small></button>
      </div>
    </article>
  );
};
const Look = ({ cats }) => {
  const [ci, setCi] = useState(0);
  const rail = useRef(null);
  const go = d => { const el = rail.current; if (!el) return; const w = (el.firstElementChild?.offsetWidth || 400) + 16; el.scrollBy({ left: d * w, behavior: 'smooth' }); };
  const cat = cats[ci];
  return (
    <div className="g5v-lk">
      <div className="g5v-lkt" role="tablist">{cats.map((c, i) => <button key={c.t} role="tab" aria-selected={i === ci} className={i === ci ? 'on' : ''} onClick={() => { setCi(i); rail.current?.scrollTo({ left: 0 }); }}>{c.t}<small>{c.pages.length}</small></button>)}<span className="hint">옆으로 넘기면 다음 옷 페이지</span></div>
      <div className="g5v-lkc">
        <button className="g5v-lkarr l" onClick={() => go(-1)} aria-label="이전 페이지">‹</button>
        <div className="g5v-lkrail" ref={rail}>{cat.pages.map(p => <LookPage key={p.title} p={p} />)}</div>
        <button className="g5v-lkarr r" onClick={() => go(1)} aria-label="다음 페이지">›</button>
      </div>
    </div>
  );
};
/* 쿠팡 검색결과 (12-15): '음식 메뉴 정하기' 컴포넌트의 디깅 브라우저가 처음부터 띄우는 화면 — 원래 쿠팡 그대로(상단 · 로고 · 검색 · 필터 · 상품 그리드).
   onPick(브라우저) / onEdit(칸 안) 으로 상품을 '담음' — 담은 것이 걸음에 남음. 사진은 /demo/food/f01~f12.jpg 가 있으면 쓰고 없으면 색판 */
export const CP_ITEMS = [
  { id: 'f01', n: '곰곰 미니 핫도그 (냉동), 500g, 1개', p: 9980, was: 12900, unit: '(100g당 1,996원)', rocket: 'fresh', star: 4.5, rv: 23412, bg: '#f7d9a8', e: '🌭' },
  { id: 'f02', n: '하림 치킨너겟 1kg + 치킨텐더 500g 세트', p: 15900, was: 19800, unit: '(100g당 1,060원)', rocket: 'rocket', star: 4.5, rv: 51209, bg: '#f3c89a', e: '🍗' },
  { id: 'f03', n: '피코크 파티 카나페 세트 24p (크래커 + 토핑)', p: 18900, was: 0, unit: '(1개당 788원)', rocket: 'fresh', star: 4, rv: 1842, bg: '#e9d7c3', e: '🫒', opt: '옵션별 가격 상이 (24p · 48p · 72p)' },
  { id: 'f04', n: '쿠캣 치즈 떡볶이 밀키트 2인분 x 3팩', p: 21500, was: 25800, unit: '(1팩당 7,167원)', rocket: 'fresh', star: 4.5, rv: 9630, bg: '#f2b8a8', e: '🍢' },
  { id: 'f05', n: '노브랜드 미니 치즈볼 (냉동), 800g', p: 8980, was: 0, unit: '(100g당 1,123원)', rocket: 'rocket', star: 4.5, rv: 30211, bg: '#f6e3a4', e: '🧀' },
  { id: 'f06', n: '샤퀴테리 플래터 세트 (프로슈토 · 살라미 · 하몽) 300g', p: 32900, was: 39000, unit: '(100g당 10,967원)', rocket: 'fresh', star: 4.5, rv: 2210, bg: '#e8b7b0', e: '🥓' },
  { id: 'f07', n: '오뚜기 감자튀김 크링클컷 1.2kg', p: 7490, was: 8990, unit: '(100g당 624원)', rocket: 'rocket', star: 4.5, rv: 44120, bg: '#f5d8a0', e: '🍟' },
  { id: 'f08', n: '풀무원 모짜렐라 콘 치즈스틱 + 디핑소스 500g', p: 11900, was: 13900, unit: '(100g당 2,380원)', rocket: 'fresh', star: 4.5, rv: 18700, bg: '#f4d1a0', e: '🧀' },
  { id: 'f09', n: '제철 과일 플래터 (딸기 · 샤인머스캣 · 블루베리) 1.5kg', p: 36900, was: 0, unit: '(100g당 2,460원)', rocket: 'fresh', star: 4.5, rv: 4120, bg: '#f2b6c6', e: '🍓' },
  { id: 'f10', n: '파티용 컵케이크 믹스 12구 + 토핑 세트', p: 14900, was: 17900, unit: '(1개당 1,242원)', rocket: 'rocket', star: 4, rv: 3380, bg: '#f4cfe0', e: '🧁' },
  { id: 'f11', n: '미니 샌드위치 플래터 20p (햄치즈 · 에그 · 참치)', p: 23900, was: 0, unit: '(1개당 1,195원)', rocket: 'fresh', star: 4, rv: 2965, bg: '#efd9b6', e: '🥪', opt: '옵션별 가격 상이 (20p · 40p)' },
  { id: 'f12', n: '코카콜라 제로 190ml x 30캔 + 스프라이트 190ml x 30캔', p: 29900, was: 36000, unit: '(100ml당 262원)', rocket: 'rocket', star: 5, rv: 128400, bg: '#d9dde6', e: '🥤' },
];
const won = n => n.toLocaleString('ko-KR');
// 블립 필터(가격 범위) 판정 — 옵션마다 값이 다르면 한 값으로 못 정함 → 'unk'(판정불가)
export const cpJudge = (it, lens) => (it.opt ? 'unk' : it.p >= (lens.min ?? -Infinity) && it.p <= (lens.max ?? Infinity) ? 'in' : 'out');
export const cpShown = (items, lens) => (!lens ? items : items.filter(it => { const j = cpJudge(it, lens); return j === 'in' || (j === 'unk' && lens.unk); }));
/* 상품 상세 (12-16): 목록에서 상품을 누르면 실제 쿠팡처럼 상세로 — 원래 버튼은 찜 · 구매하기뿐, '선물하기 버튼 추가' 필터가 걸리면 그 옆에 선물하기가 새로 생김 */
const CpDetail = ({ it, gift, giftNow, onBack }) => {
  const [qty, setQty] = useState(1);
  const [liked, setLiked] = useState(false);
  const [done, setDone] = useState('');
  const fd = useFd('f-gift'); // 필터 설계대로 — 버튼 모양 · 위치 · 누르면 뜨는 화면 · 채울 정보
  const [sheet, setSheetRaw] = useState(giftNow ? 1 : 0); // 0 없음 · 1 선물 보내기 · 2 완료
  const root = useRef(null);
  const [vp, setVp] = useState(null); // 시트를 지금 보이는 자리에 — 스크롤된 위치 · 높이
  const setSheet = n => { const sc = root.current?.closest('.g6-vscr'); if (n && sc) setVp({ top: sc.scrollTop - root.current.offsetTop, h: sc.clientHeight }); setSheetRaw(n); };
  useEffect(() => { if (giftNow) setSheet(1); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [sent, setSent] = useState(null);
  const gOn = gift && fd && fd.verb === 'insert' && fd.scope === 'shop';
  const tapGift = () => {
    if (fd.link.action === 'open') setSheet(1);
    else if (fd.link.action === 'agent') say(`‘${it.n.split(',')[0]}’ ${fd.el.label} — 받는 사람을 고를까요? 파티 단톡방 사람들 중에서 골라도 돼요.`, `쿠팡 상세 · ${fd.el.label}`);
    else setDone('선물하기');
  };
  const gBtn = k => gOn && fd.part === 'detail' && fd.anchor === k && <button type="button" className={'gift g7-ins ' + fd.el.style} onClick={tapGift}>{fd.el.ico} {fd.el.label}</button>;
  const onSend = r => { setSent(r); setSheet(2); if (fd.after.agent) say(`${r.to.join(', ') || '받는 사람'}에게 ‘${it.n.split(',')[0]}’ ${r.q}개를 선물로 보냈어요.${fd.blocks.find(x => x.k === 'addr' && x.on)?.src === 'them' ? ' 주소는 받는 사람이 카톡 링크로 입력해요.' : ''}${fd.after.share ? ' 단톡방에 공유할 문구도 만들어 둘게요.' : ''}`, `쿠팡 상세 · ${fd.el.label}`); };
  const off = it.was ? Math.round((1 - it.p / it.was) * 100) : 0;
  const say = (t, saw) => dispatchEvent(new CustomEvent('blip:agentsay', { detail: { t, saw } }));
  return (
    <div className="g5v-cpd" ref={root}>
      <div className="g5v-cpcrumb"><button type="button" className="g5v-cpback" onClick={onBack}>‹ 검색결과</button> 식품 › 간편식/냉동식품</div>
      <div className="g5v-cpdg">
        <div className="g5v-cpdimg" style={{ background: it.bg }}><img src={`/demo/food/${it.id}.jpg`} alt="" onError={e => e.currentTarget.remove()} /><span>{it.e}</span>{gBtn('photo')}</div>
        <div className="g5v-cpdi">
          <h3>{it.n}</h3>{gBtn('title')}
          <div className="g5v-cps"><span>{'★'.repeat(Math.round(it.star))}</span><small>{won(it.rv)}개 상품평</small></div>
          <div className="g5v-cpdp">{off > 0 && <div><em>{off}%</em><s>{won(it.was)}원</s></div>}<b>{won(it.p)}<i>원</i></b><small>{it.unit}</small></div>{gBtn('price')}
          {it.opt && <p className="g5v-cpopt">{it.opt}</p>}
          <div className="g5v-cpr">{it.rocket === 'fresh' ? <i className="fr">🚀 로켓프레시</i> : <i className="rk">🚀 로켓배송</i>}<span>내일(목) 새벽 도착 보장</span></div>
          <p className="g5v-cpdm">최대 {won(Math.round(it.p * qty * .01 / 10) * 10)}원 적립 · 무료배송</p>
          <div className="g5v-cpdq"><button type="button" onClick={() => setQty(n => Math.max(1, n - 1))}>−</button><b>{qty}</b><button type="button" onClick={() => setQty(n => n + 1)}>＋</button><span>총 {won(it.p * qty)}원</span></div>
          <div className={'g5v-cpdb' + (gOn && fd.anchor === 'buy' && fd.pos === 'below' ? ' wrap' : '')}>
            {fd?.pos === 'left' && gBtn('buy')}
            <button type="button" className={'like' + (liked ? ' on' : '')} onClick={() => setLiked(l => !l)} aria-label="찜">{liked ? '♥' : '♡'}<small>찜</small></button>
            <button type="button" className="buy" onClick={() => setDone('구매하기')}>구매하기</button>
            {fd?.pos !== 'left' && gBtn('buy')}
          </div>
          {done && <p className="g5v-cpdok">{done === '구매하기' ? `주문서로 이동 — ${qty}개 · ${won(it.p * qty)}원` : '받는 사람 선택으로 이동 — 카카오톡 친구에게 보내기'}</p>}
        </div>
      </div>
      {sheet > 0 && (
        <div className="g5v-cpsheet" style={vp ? { top: Math.max(0, vp.top), height: vp.h, bottom: 'auto' } : undefined} onClick={() => setSheet(0)}>
          <div className={'in ' + fd.link.motion} onClick={e => e.stopPropagation()}>
            {sheet === 1 ? <GiftScreen live fd={fd} item={it} qty={qty} onSend={onSend} onClose={() => setSheet(0)} />
              : <div className="g7-done"><span>✓</span><b>{sent.to.join(', ') || '받는 사람'}에게 보냈어요</b><small>{won(it.p * sent.q)}원 · {sent.q}개</small><button className="g7-again" onClick={() => setSheet(0)}>닫기</button></div>}
          </div>
        </div>
      )}
      <div className="g5v-cpdt"><span className="on">상품상세</span><span>상품평 ({won(it.rv)})</span><span>상품문의</span><span>배송/교환/반품 안내</span></div>
      <div className="g5v-cpdx" style={{ background: it.bg }}><span>{it.e}</span><p>{it.n}</p></div>
    </div>
  );
};
export const Coupang = ({ q = '파티음식', picks = [], onPick, onEdit, lens, gift, ...v }) => {
  const pick = onPick || (onEdit ? id => onEdit({ ...v, k: 'cp', q, picks: picks.includes(id) ? picks.filter(x => x !== id) : [...picks, id] }) : null);
  const [open, setOpen] = useState(null); // 담기 모드가 아닐 땐 상품을 누르면 상세로
  const [giftNow, setGiftNow] = useState(false);
  const fd = useFd('f-gift');
  const listGift = gift && fd && fd.verb === 'insert' && fd.part === 'list';
  const items = cpShown(onPick ? CP_ITEMS : [...CP_ITEMS].sort((a, b) => picks.includes(b.id) - picks.includes(a.id)), lens); // 칸 안에선 담은 것이 먼저
  const cur = open && CP_ITEMS.find(x => x.id === open);
  const tap = pick || (id => setOpen(id));
  return (
    <div className="g5v-cp">
      <div className="g5v-cptop"><span>즐겨찾기</span><span>입점신청</span><span className="sp" /><span>로그인</span><span>회원가입</span><span>고객센터</span><span>마이쿠팡 ▾</span><span>장바구니 <b>2</b></span></div>
      <div className="g5v-cph">
        <b className="g5v-cpcat">☰ 카테고리</b>
        <b className="g5v-cplogo" aria-label="coupang">{'coupang'.split('').map((ch, i) => <i key={i}>{ch}</i>)}</b>
        <label className="g5v-cpq"><input defaultValue={q} readOnly aria-label="쿠팡 검색" /><button type="button" aria-label="검색">⌕</button></label>
        <span className="g5v-cpic"><i>🔔</i><i>👤</i><i>🛒</i></span>
      </div>
      <nav className="g5v-cpnav">{['로켓배송', '로켓프레시', '로켓직구', '골드박스', '와우회원할인', '이벤트/쿠폰', '기획전', '트래블', '쿠팡플레이'].map(t => <span key={t} className={/로켓|골드/.test(t) ? 'hot' : ''}>{t}</span>)}</nav>
      {cur ? <CpDetail key={cur.id} it={cur} gift={gift} giftNow={giftNow} onBack={() => { setOpen(null); setGiftNow(false); }} /> : <>
      <div className="g5v-cpcrumb">홈 › <b>‘{q}’</b> 검색결과 <small>총 1,243,120개</small></div>
      <div className="g5v-cpbody">
        <aside className="g5v-cpf">
          <b>카테고리</b><span>식품 <em>›</em></span><span className="in">간편식/냉동식품</span><span className="in">과자/초콜릿/시리얼</span><span className="in">생수/음료</span><span className="in">축산/계란</span>
          <b>배송</b><label><input type="checkbox" defaultChecked readOnly /> 로켓배송</label><label><input type="checkbox" defaultChecked readOnly /> 로켓프레시</label><label><input type="checkbox" readOnly /> 로켓직구</label>
          <b>가격</b><span className="in">1만원 이하</span><span className="in">1만 ~ 3만원</span><span className="in">3만원 이상</span>
          <b>평점</b><span className="in">★★★★★ 4.5 이상</span><span className="in">★★★★☆ 4 이상</span>
        </aside>
        <div className="g5v-cpmain">
          <div className="g5v-cpsort">{['쿠팡랭킹순', '낮은가격순', '높은가격순', '판매량순', '최신순'].map((t, i) => <span key={t} className={i ? '' : 'on'}>{t}</span>)}<span className="sp" /><span>36개씩 보기 ▾</span></div>
          <ul className="g5v-cpgrid">
            {items.map(it => { const on = picks.includes(it.id), off = it.was ? Math.round((1 - it.p / it.was) * 100) : 0; return (
              <li key={it.id} className={on ? 'on' : ''} onClick={() => tap(it.id)} role="button" title={pick ? (on ? '담은 것 — 누르면 빼요' : '누르면 담아요') : undefined}>
                <div className="g5v-cpimg" style={{ background: it.bg }}><img src={`/demo/food/${it.id}.jpg`} alt="" onError={e => e.currentTarget.remove()} /><span>{it.e}</span>{on && <em>담음 ✓</em>}</div>
                <p className="g5v-cpn">{it.n}</p>
                <div className="g5v-cpp">{off > 0 && <><em>{off}%</em><s>{won(it.was)}원</s></>}<b>{won(it.p)}<i>원</i></b></div>
                <small className="g5v-cpu">{it.unit}</small>
                {it.opt && <small className="g5v-cpopt">{it.opt}</small>}
                {lens && cpJudge(it, lens) === 'unk' && <em className="g5v-cpunk" title="옵션마다 가격이 달라 범위 안인지 정할 수 없어요">◐ 블립 판정불가</em>}
                <div className="g5v-cpr">{it.rocket === 'fresh' ? <i className="fr">🚀 로켓프레시</i> : <i className="rk">🚀 로켓배송</i>}<span>내일(목) 새벽 도착 보장</span></div>
                <div className="g5v-cps"><span>{'★'.repeat(Math.round(it.star))}</span><small>({won(it.rv)})</small></div>
                <small className="g5v-cpm">최대 {won(Math.round(it.p * .01 / 10) * 10)}원 적립</small>
                {listGift && <button type="button" className={'g7-ins sm ' + fd.el.style} onClick={e => { e.stopPropagation(); setGiftNow(true); setOpen(it.id); }}>{fd.el.ico} {fd.el.label}</button>}
              </li>); })}
            {!items.length && <li className="g5v-cpnone">조건에 맞는 상품이 없습니다</li>}
          </ul>
        </div>
      </div></>}
    </div>
  );
};
/* 계좌정보 연결 (12-15): 모임통장 — 잔액 · 회비 입금 현황 · 거래내역 (시각적 구현) */
const Bank = ({ bank, name, acct, bal, tx, members, paid }) => (
  <div className="g5v-bank">
    <div className="g5v-bkh"><i>₩</i><span><b>{name}</b><small>{bank} · {acct}</small></span><em>연동됨</em></div>
    <div className="g5v-bkbal"><small>모임통장 잔액</small><b>{bal}원</b><span>회비 {paid}/{members}명 입금 · 미입금 {members - paid}명</span></div>
    <div className="g5v-bkbtns"><button>채우기</button><button>보내기</button><button>회비 요청</button></div>
    <div className="g5v-bktx">{tx.map(([d, t, a]) => <div key={d + t} className={/^-/.test(a) ? 'out' : /^\+/.test(a) ? 'in' : ''}><small>{d}</small><span>{t}</span><b>{a === '0' ? '' : a + '원'}</b></div>)}</div>
  </div>
);
/* 화면 캡쳐 그대로 (12-16) — pages = [[이미지…], …]: 한 화면 = 캡쳐 여러 장을 위아래로 이어 붙임 · 스크롤.
   첫 화면에서 아무 데나 누르면 다음 화면, 다음 화면에선 왼쪽 위 ‹ 로 돌아감 */
const Shot = ({ pages, host, page = 0, tapTo }) => { // page = 밖(에이전트 · 하위 불릿)이 정한 화면 · tapTo = 누르기로 갈 수 있는 마지막 화면
  const [pi, setPi] = useState(page);
  const ref = useRef(null);
  const go = i => { setPi(i); ref.current?.closest('.g6-vscr, .g5v-crop')?.scrollTo({ top: 0 }); };
  useEffect(() => { go(page); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = pi >= Math.min(pages.length - 1, tapTo ?? Infinity);
  return (
    <div className="g5v-shot" ref={ref}>
      {pi > 0 && <button className="g5v-shotbk" onClick={() => go(pi - 1)} aria-label="뒤로" title={host}>‹</button>}
      <div className={'g5v-shotpg' + (last ? '' : ' go')} onClick={last ? undefined : () => go(pi + 1)}>
        {pages[pi].map(src => <img key={src} src={src} alt="" draggable="false" />)}
      </div>
    </div>
  );
};
const BODY = { shot: Shot, ig: Ig, yt: Yt, nv: Nv, gg: Gg, web: Web, bl: Bl, nvdir: NvDir, gen: Gen, chat: Chat, cal: Cal, memo: Memo, gcal: GCal, gsheet: GSheet, todo: Todo, look: Look, cp: Coupang, bank: Bank, fl: Flight, stay: Stay, tour: Tour, law: Law, gm: GMap, ku: Kurly, ytl: YtList };

export default function StepView({ step, onEdit }) { // onEdit(v) = 고칠 수 있는 재구성(시트 · todo)이 바뀐 데이터를 돌려줌
  const v = step.v;
  if (!v) return null;
  const B = BODY[v.k]; // 컴포넌트로 렌더 (NvDir처럼 상태 있는 재구성도 되게)
  return (
    <div className="g5v" onClick={e => e.stopPropagation()}>
      <div className="g5v-crop">{B ? <B {...v} onEdit={onEdit} /> : null}</div>
    </div>
  );
}

/* 걸음 타임라인 (시작페이지 · [00 맥락] 카드가 같이 씀)
   - 걸음 누름 = 그때 본 콘텐츠 펼침 · 올리면 × 빼기
   - 걸음 사이 ＋ = 기본으로 생략된 기록(요약 검정 + 이유 빨강, 살리기)이 먼저,
     그 외는 [웹에서 찾기 · 히스토리 상세 · 재료 생성] — 홈(A′)에선 onSource로 오른쪽 패널이 열리고,
     패널이 없는 자리([00 맥락] 카드)에선 인라인 폴백. 데이터에서 가져오기만, 직접 입력 없음 */
export function Timeline({ steps, extras = [], flowLen, onChange, around, onSource, pinGap, readOnly, onPick, picked, tail, nameOf, onRename, badges, subs }) {
  // 이름 (12-16): nameOf가 있으면 그 이름으로 보임 · onRename이 있으면 우클릭으로 그 자리에서 다시 짓기
  const [ren, setRen] = useState(null); // 이름 고치는 중인 걸음 id
  const nm = f => (nameOf ? nameOf(f) : f.a);
  const commit = (f, t) => { setRen(null); if (t !== nm(f)) onRename(f, t.trim()); };
  const [open, setOpen] = useState(null); // 펼친 걸음 id
  const [gap, setGap] = useState(null); // 연 divider 자리
  const [tab, setTab] = useState(null); // 소스 인라인 폴백([00 맥락] 칸처럼 오른쪽 패널이 없을 때): hist · web · make
  const [wq, setWq] = useState(''); // 웹에서 찾기 검색어 (폴백)
  const [mv, setMv] = useState(null); // 꾹 눌러 이동 중인 걸음 id
  const [shown, setShown] = useState([]); // 읽기 전용: ＋로 펼친 생략 기록 자리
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
  // 맥락 칸(onSource 있음): ＋ = 바로 폴더링된 레거시 웹 — 중간 버튼 단계 없음 (12-14)
  const openGap = g => { if (onSource && onSource('web', g) !== false) return; setGap(o => (o === g ? null : g)); setTab(null); setWq(''); };
  // 소스 셋: onSource가 받으면 패널이 열리고(홈 전부 · 맥락 칸은 웹만) · false를 돌려주면 인라인 폴백
  const srcGo = (k, g) => { if (onSource && onSource(k, g) !== false) { setGap(null); return; } setTab(t => (t === k ? null : k)); setWq(''); };
  const pool = [...(around?.before || []), ...(around?.after || [])].filter(x => !steps.some(s => s.a === x.a)); // 히스토리 상세 = 이 루트 앞뒤 기록
  const Gap = ({ g }) => {
    const items = left.filter(e => insAt(e) === g);
    const put = x => { onChange([...steps.slice(0, g), x, ...steps.slice(g)]); setGap(null); }; // 이 자리에 넣기
    const hits = wq.trim() ? [
      { s: 'gg', a: `${wq.trim()} — 검색 상위`, d: '웹에서 찾음' },
      { s: 'web', a: `${wq.trim()} 후기 모음`, d: '웹에서 찾음' },
      { s: 'nv', a: `${wq.trim()} 위치 · 영업시간`, d: '웹에서 찾음' },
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
  /* 읽기 전용(홈): 블립이 생략한 기록은 숨김 — 그 자리(앞뒤 걸음 사이)의 ＋를 눌러야 펼쳐짐.
     펼쳐도 흐리게 하지 않고 보통 걸음처럼 · 더하고 빼기는 없음 (12-14) */
  const Skipped = ({ g }) => {
    const items = left.filter(e => insAt(e) === g);
    if (!items.length) return null;
    const on = shown.includes(g);
    return (
      <>
        <div className={'g5x-gap g5x-ro' + (on ? ' on' : '')}>
          <button className="g5x-plus" onClick={() => setShown(v => (on ? v.filter(x => x !== g) : [...v, g]))}
            aria-expanded={on} title={on ? '생략한 기록 접기' : `블립이 생략한 기록 ${items.length}개 보기`}>
            <span className="g5x-pc">{on ? '−' : '＋'}</span>
          </button>
        </div>
        {on && items.map(e => {
          const id = 'x:' + e.a;
          return (
            <div key={id} className={'g5x-st g5x-skip' + (open === id ? ' g5x-op' : '')}>
              <i className={'g5-s g5s-' + e.s} title={SITE[e.s]}>{MARK_TXT[e.s] || ''}</i>
              <button className="g5x-a" onClick={() => e.v && setOpen(o => (o === id ? null : id))} title={e.v ? (open === id ? '접기' : '그때 봤던 콘텐츠 펼치기') : undefined}>
                <b>{e.a}</b>
                <small className="g5x-why">블립이 생략 · {e.why}</small>
                {e.v && <i className="g5-chev">{open === id ? '▴' : '▾'}</i>}
              </button>
              {open === id && <StepView step={e} />}
            </div>
          );
        })}
      </>
    );
  };
  return (
    <div className="g5x-tl">
      {steps.map((f, i) => (
        <Fragment key={f.id}>
          {!readOnly && <Gap g={i} />}
          {readOnly && <Skipped g={i} />}
          {/* 상태 클래스도 g5x- 접두사 (전역 .open 충돌 방지) · 꾹 누르면 순서 이동 */}
          <div className={'g5x-st' + (f.dig || f.own ? ' g5x-dig' : '') + (picked === f.id ? ' g5x-pick' : '') + (open === f.id ? ' g5x-op' : '') + (mv === f.id ? ' g5x-mvon' : '')} data-g5i={i}
            onPointerDown={readOnly ? undefined : e => stDown(e, f.id)} title={readOnly || mv ? undefined : '꾹 누르면 순서를 옮길 수 있어요'}>
            <i className={'g5-s g5s-' + f.s} title={SITE[f.s]}>{MARK_TXT[f.s] || ''}</i>
            {ren === f.id ? (
              <input className="g5x-ren" autoFocus defaultValue={nm(f)} spellCheck="false" aria-label="이름 다시 짓기" onFocus={e => e.currentTarget.select()}
                onBlur={e => commit(f, e.currentTarget.value)}
                onKeyDown={e => { if (e.nativeEvent.isComposing) return; if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setRen(null); }} />
            ) : (
            <button className="g5x-a" onClick={() => (onPick ? onPick(f) : f.v && setOpen(o => (o === f.id ? null : f.id)))}
              onContextMenu={onRename ? e => { e.preventDefault(); setRen(f.id); } : undefined}
              title={(onPick ? '오른쪽에 크게 보기' : f.v ? (open === f.id ? '접기' : '그때 봤던 콘텐츠 펼치기') : '') + (onRename ? ' · 우클릭하면 이름 다시 짓기' : '') || undefined}>
              <b>{(f.dig || f.own) && <em className="g5x-digtag">{f.dig ? '추가 디깅' : '직접 추가'}</em>}{f.from && <em className="g5x-digtag g6-from">{f.fromAva} {f.from}</em>}{nm(f)}</b>
              {(f.d || f.r) && <small>{[f.d, f.r].filter(Boolean).join(' · ')}</small>}
              {f.v && !onPick && <i className="g5-chev">{open === f.id ? '▴' : '▾'}</i>}
            </button>
            )}
            {badges?.[f.id] && <button className="g5x-badge" onClick={() => { onPick?.(f); badges[f.id].onClick(); }} title={badges[f.id].title}>+{badges[f.id].n || 1}</button>}
            {!readOnly && <button className="g5x-x" onClick={() => onChange(steps.filter(s => s.id !== f.id))} aria-label={f.a + ' 빼기'}>×</button>}
            {!onPick && open === f.id && <StepView step={f} />}
            {/* 하위 불릿 (12-16): 이 걸음 안에서 더 본 것 — '수진 · 화려한 원피스' · 누르면 그 화면 */}
            {subs?.[f.id]?.length > 0 && (
              <ul className="g5x-subs">{subs[f.id].map(x => (
                <li key={x.id}>{x.editor || (
                  <button className={x.on ? 'on' : ''} onClick={x.onClick} title={x.onCtx ? '우클릭하면 고쳐요' : undefined}
                    onContextMenu={x.onCtx ? e => { e.preventDefault(); x.onCtx(); } : undefined}>{x.label}</button>
                )}</li>
              ))}</ul>
            )}
          </div>
        </Fragment>
      ))}
      {!readOnly && <Gap g={steps.length} />}
      {readOnly && <Skipped g={steps.length} />}
      {/* 마지막 걸음 아래로 선을 이어 다음 걸음 자리 — ──↓── 아래에서 다음 콘텐츠를 부름 (12-16) */}
      {tail && (
        <div className="g5x-tail">{tail}</div>
      )}
    </div>
  );
}
