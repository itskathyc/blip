// 피드 두 번째 글 — 일반적인 인스타그램 게시물 (koreamagazine · 사진 여러 장 · 점 · 캡션 더 보기)
import { useRef, useState } from 'react';
import './KoPost.css';

const SRC = n => `${import.meta.env.BASE_URL}wow-demo/ko/ko${n}.jpg`;
const PICS = [1, 2, 3].map(SRC);
const CAPTION = `November is the time to start thinking about Christmas gifts, and what better way to kick off 2027 than with a fresh set of Korean stationery?

Forget another pair of socks. From planners inspired by traditional Korean art to playful memo pads shaped like your favorite Korean street foods, these finds bring a little culture and character to everyday essentials.

Whether you‘re looking for stocking stuffers for a stationery lover or a little something to help someone get organized for the year ahead, these Korean picks make thoughtful gifts with a playful twist.

Swipe through for 10 K.O. picks to add to your Christmas list.

#KoreanStationery #KoreanDesign #ChristmasGiftGuide #StockingStuffers #GiftIdeas

Photo: MU:DS / OHCHAE / Gimcheon Gimbap City / Miffy Store Gyeongju / AHMUGAE-C / Ban8 / Unjo Mansion / Korean Folk Village / Starbucks Korea`;

const I = {
  heart: on => <svg viewBox="0 0 24 24" width="24" height="24" fill={on ? '#ed4956' : 'none'} stroke={on ? '#ed4956' : 'currentColor'} strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>,
  bubble: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-3.2-6.4A8 8 0 0 1 20 12zM20 12l1 7-5-2" /></svg>,
  send: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="m21 3-9.5 9.5M21 3l-6 18-3.5-8.5L3 9z" /></svg>,
  mark: on => <svg viewBox="0 0 24 24" width="24" height="24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>,
};

export default function KoPost() {
  const [at, setAt] = useState(0);
  const [like, setLike] = useState(false);
  const [mark, setMark] = useState(false);
  const [more, setMore] = useState(false);
  const ref = useRef(null);
  const go = k => ref.current?.scrollTo({ left: k * ref.current.clientWidth, behavior: 'smooth' });
  const tags = t => t.split(/(#\S+)/).map((w, k) => w.startsWith('#') ? <em key={k}>{w}</em> : w);
  const first = CAPTION.split('\n')[0];
  return (
    <article className="ko-post">
      <header className="ko-h">
        <span className="ko-ava"><i>K<br />O</i></span>
        <span className="ko-who"><b>koreamagazine</b><small>Seoul, Korea</small></span>
        <i className="ko-more">⋯</i>
      </header>
      <div className="ko-media">
        <div className="ko-track" ref={ref} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} onDoubleClick={() => setLike(true)}>
          {PICS.map((src, k) => <img key={k} src={src} alt="" draggable={false} />)}
        </div>
        <span className="ko-count">{at + 1}/{PICS.length}</span>
        {at > 0 && <button className="ko-arrow l" onClick={() => go(at - 1)} aria-label="이전">‹</button>}
        {at < PICS.length - 1 && <button className="ko-arrow r" onClick={() => go(at + 1)} aria-label="다음">›</button>}
      </div>
      <div className="ko-acts">
        <button onClick={() => setLike(l => !l)} aria-label="좋아요" aria-pressed={like}>{I.heart(like)}</button>
        <button aria-label="댓글">{I.bubble}</button>
        <button aria-label="보내기">{I.send}</button>
        <span className="ko-dots">{PICS.map((_, k) => <i key={k} className={k === at ? 'on' : ''} />)}</span>
        <button onClick={() => setMark(m => !m)} aria-label="저장" aria-pressed={mark}>{I.mark(mark)}</button>
      </div>
      <p className="ko-likes"><b>좋아요 {(2318 + (like ? 1 : 0)).toLocaleString('ko-KR')}개</b></p>
      <div className="ko-cap">
        <b>koreamagazine</b>{' '}
        {more ? <span className="ko-full">{tags(CAPTION)}</span> : <>{first}… <button onClick={() => setMore(true)}>더 보기</button></>}
      </div>
      <p className="ko-cm">댓글 47개 모두 보기</p>
      <p className="ko-time">11월 28일</p>
    </article>
  );
}
