/* [+] 다음 걸음으로 추천되는 페이지 (12-16) — 마켓컬리 · 유튜브 검색결과. 안에서 무언가 누르면(행동) 히스토리에 담김 — g8- */
const won = n => n.toLocaleString('ko-KR');

export const Kurly = ({ q = '파티음식', items = [] }) => (
  <div className="g8 g8-ku">
    <div className="g8-kut"><span>회원가입</span><span>로그인</span><span>고객센터 ▾</span></div>
    <div className="g8-kuh">
      <b className="logo">Kurly</b><span className="tabs"><em className="on">마켓컬리</em><em>뷰티컬리</em></span>
      <label><input defaultValue={q} readOnly aria-label="컬리 검색" /><i>⌕</i></label>
      <span className="ic">📍 ♡ 🛒</span>
    </div>
    <nav className="g8-kun"><b>☰ 카테고리</b><span>신상품</span><span>베스트</span><span>알뜰쇼핑</span><span>특가/혜택</span><em>샛별·하루 배송안내</em></nav>
    <p className="g8-kuq">‘{q}’에 대한 검색결과 <small>총 {items.length * 37}건</small></p>
    <ul className="g8-kug">
      {items.map(it => (
        <li key={it.n} role="button">
          <div className="img" style={{ background: it.bg }}><span>{it.e}</span><button type="button">🛒 담기</button>{it.tag && <em>{it.tag}</em>}</div>
          <small className="dl">샛별배송</small>
          <p>{it.n}</p>
          <div className="pr">{it.off ? <em>{it.off}%</em> : null}<b>{won(it.p)}원</b></div>
          {it.was ? <s>{won(it.was)}원</s> : null}
          <small className="rv">💬 후기 {it.rv}</small>
        </li>
      ))}
    </ul>
  </div>
);

export const YtList = ({ q, vids = [] }) => (
  <div className="g8 g8-yt">
    <div className="g8-yth"><b>▶ YouTube</b><label><input defaultValue={q} readOnly aria-label="유튜브 검색" /><i>⌕</i></label><span>🎙 ＋ 🔔 👤</span></div>
    <div className="g8-ytc">{['전체', '동영상', 'Shorts', '최근 업로드', '시청하지 않음', '재생목록'].map((t, i) => <em key={t} className={i ? '' : 'on'}>{t}</em>)}</div>
    <ul className="g8-ytl">
      {vids.map(v => (
        <li key={v.t} role="button">
          <div className="th" style={{ background: v.bg }}><span>{v.e}</span><em>{v.dur}</em></div>
          <div className="i">
            <b>{v.t}</b>
            <small>조회수 {v.views} · {v.ago}</small>
            <span className="ch"><i>{v.ava}</i>{v.ch}</span>
            <p>{v.desc}</p>
            {v.tags && <span className="tg">{v.tags.map(t => <em key={t}>{t}</em>)}</span>}
          </div>
        </li>
      ))}
    </ul>
  </div>
);
