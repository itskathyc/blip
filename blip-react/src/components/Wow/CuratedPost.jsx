// jimin_home의 모음 콘텐츠 — 18평 신혼집 가구쇼핑과 같은 캐러셀 형식
// 표지 · 주제마다 한 장(여러 출처가 섞인 모음 + 보는 사람의 기준 필터) · 마지막 '좋아요'
import { useState } from 'react';
import { Carousel } from './BreadFeed';
import { won } from './curatedData';
import './Furniture.css';
import './Curated.css';

const HeartIc = ({ on, s = 20 }) => <svg viewBox="0 0 24 24" width={s} height={s} fill={on ? '#e0245e' : 'none'} stroke={on ? '#e0245e' : 'currentColor'} strokeWidth="1.7"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;
const KIND = { web: '웹', shop: '매장', map: '지도', video: '영상', article: '기사', book: '책' };
const SORTS = ['jimin 추천순', '낮은 가격순', '높은 가격순'];

const Src = ({ s }) => <span className="cu-src"><i style={{ background: s.c }} />{s.n}</span>;

/* 아이템 한 칸 (상품 · 장소) 또는 인용 카드 (잡스) */
function Card({ it, post, liked, onLike, onOpen }) {
  const s = post.src[it.src];
  if (post.quotes) return (
    <div className="cu-q" onClick={() => onOpen(it)} style={{ background: it.bg }}>
      <button className="cu-heart" onClick={e => { e.stopPropagation(); onLike(it.id); }} aria-label="좋아요"><HeartIc on={liked} /></button>
      {it.pick && <em className="cu-pick">jimin ✓</em>}
      <b>“{it.name}”</b>
      <small>{it.meta}</small>
      <span className="cu-q-src"><Src s={s} />{it.orig && <em className="cu-orig-tag">📄 원문</em>}</span>
    </div>
  );
  return (
    <div className="cu-card" onClick={() => onOpen(it)}>
      <div className="cu-img" style={{ background: it.bg }}><span>{it.emo}</span>
        <button className="cu-heart" onClick={e => { e.stopPropagation(); onLike(it.id); }} aria-label="좋아요"><HeartIc on={liked} /></button>
        {it.pick && <em className="cu-pick">jimin ✓</em>}
        {it.new && <em className="cu-new">NEW</em>}
      </div>
      <Src s={s} />
      <b>{it.name}</b>
      <small>{it.meta}</small>
      <span className="cu-price">{won(it.price)}원{post.id === 'pangyo' && <i>{it.min ? ' / 1인' : ''}</i>}</span>
    </div>
  );
}

/* 유튜브 영상: 처음엔 캡처(썸네일) + ▶ · 누르면 그 자리에서 재생 */
function Video({ v, note, thumb }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="cu-yt">
      <div className="cu-yt-f">
        {play && !thumb
          ? <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.n} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          : <button onClick={() => setPlay(true)} aria-label={`${v.n} 재생`} style={{ backgroundImage: `url(${import.meta.env.BASE_URL}wow-demo/yt/${v.id}.jpg)` }}>
              <i className="cu-yt-play" />{v.len && <em>{v.len}</em>}
            </button>}
      </div>
      <div className="cu-yt-t"><i className="cu-yt-logo" /><span><b>{v.n}</b><small>{v.by} · YouTube{note ? ` · ${note}` : ''}</small></span></div>
    </div>
  );
}

/* 주제 한 장: 제목 · jimin의 기준 · 내 기준 필터 · 정렬 · 모음 (맵별 출처 칩 필터는 뺌, 12-07 · 출처는 카드마다 표시) */
function Topic({ post, tp, likes, onLike, onOpen, thumb }) {
  const [on, setOn] = useState({}); // { 필터 이름: 옵션 index }
  const [sort, setSort] = useState(0);
  const srcs = [...new Set(tp.items.map(x => x.src))];
  let list = tp.items.filter(it => tp.filters.every(f => on[f.t] == null || f.opts[on[f.t]][1](it)));
  list = [...list].sort((a, b) => sort === 0 ? (b.pick || 0) - (a.pick || 0) : sort === 1 ? a.price - b.price : b.price - a.price);
  const any = Object.values(on).some(v => v != null);
  return (
    <div className="fu-page cu-page">
      <header className="cu-h"><b>{tp.t}</b><small>{tp.items.length}개 · 출처 {srcs.length}곳</small></header>
      <div className="fu-scroll">
        <p className="cu-note"><span className="cu-me">🏠</span><span><b>jimin_home의 기준</b>{tp.note}</span></p>
        {tp.video && <Video v={tp.video} note={tp.vnote} thumb={thumb} />}
        <div className="cu-flt">
          <small>내 기준으로 보기</small>
          {tp.filters.map(f => (
            <div key={f.t}><b>{f.t}</b><div className="fu-chips">{f.opts.map(([t], k) => <button key={t} className={on[f.t] === k ? 'on' : ''} onClick={() => setOn(o => ({ ...o, [f.t]: o[f.t] === k ? null : k }))}>{t}</button>)}</div></div>
          ))}
        </div>
        <div className="cu-bar">
          <span>{list.length}개{any && <button onClick={() => setOn({})}>초기화</button>}</span>
          {!post.quotes && <select value={sort} onChange={e => setSort(+e.target.value)}>{SORTS.map((t, k) => <option key={t} value={k}>{t}</option>)}</select>}
        </div>
        {!list.length && <p className="fu-gl-empty">이 기준에 맞는 게 아직 없어요.</p>}
        <div className={post.quotes ? 'cu-qs' : 'cu-grid'}>
          {list.map(it => <Card key={it.id} it={it} post={post} liked={likes.includes(it.id)} onLike={onLike} onOpen={onOpen} />)}
        </div>
      </div>
    </div>
  );
}

/* 원문 안에서 인용한 문장을 형광펜으로 (대소문자 · 끝 마침표 무시) */
function Marked({ text, q }) {
  const k = q.replace(/[.\s]+$/, ''), i = text.toLowerCase().indexOf(k.toLowerCase());
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + k.length)}</mark>{text.slice(i + k.length)}</>;
}

/* 누르면: 원본 정보 시트 (출처 · 위치 · jimin 한마디) */
function Detail({ post, it, liked, onLike, onClose, onToast }) {
  const s = post.src[it.src];
  const go = { web: '사이트에서 보기', shop: '매장 위치 보기', map: '지도에서 보기', video: '영상 보기', article: '기사 원문 보기', book: '책 정보 보기' }[s.kind];
  return (
    <div className="fu-sheet-bg" onClick={onClose}>
      <div className="fu-sheet cu-sheet" onClick={e => e.stopPropagation()}>
        {post.quotes
          ? <div className="cu-sheet-q" style={{ background: it.bg }}><b>“{it.name}”</b><small>{it.meta}</small></div>
          : <div className="fu-sheet-img cu-sheet-img" style={{ background: it.bg }}><span>{it.emo}</span></div>}
        <div className="cu-sheet-src"><Src s={s} /><small>{KIND[s.kind]} · {s.at}</small></div>
        {!post.quotes && <><b className="fu-sheet-name">{it.name}</b><small className="cu-sheet-meta">{it.meta}</small>
          <div className="fu-sheet-price"><b>{won(it.price)}원{it.min ? ' / 1인' : ''}</b>{it.min && <small>{it.min}~{it.max}명</small>}</div></>}
        {/* 글(기사 · 인터뷰)에서 온 말이면 원문을 같이 — 앞뒤 문맥 그대로 */}
        {it.orig && (
          <div className="cu-orig">
            <small>원문 · {it.orig.lead}</small>
            <p><Marked text={it.orig.text} q={it.meta} /></p>
          </div>
        )}
        <p className="cu-why"><span>🏠</span><span><b>jimin_home</b> {it.why}</span></p>
        <div className="fu-sheet-btns">
          <button onClick={() => onLike(it.id)}><HeartIc on={liked} s={16} /> {liked ? '좋아요함' : '좋아요'}</button>
          <button className="pri" onClick={() => onToast?.(`${s.n} · 원본은 데모에서 열지 않아요`)}>{go}</button>
        </div>
      </div>
    </div>
  );
}

/* 마지막 장 · 내가 좋아요한 것 (주제별) */
function Likes({ post, likes, onLike, onOpen, onToast }) {
  const groups = post.topics.map(tp => [tp, tp.items.filter(x => likes.includes(x.id))]).filter(([, xs]) => xs.length);
  const n = groups.reduce((a, [, xs]) => a + xs.length, 0);
  const sum = post.quotes || post.id === 'pangyo' ? 0 : groups.reduce((a, [, xs]) => a + xs.reduce((b, x) => b + x.price, 0), 0);
  const [pick, setPick] = useState(false);
  return (
    <div className="fu-page fu-likes">
      <header className="fu-lk-h"><b>{post.quotes ? '나에게 온 말' : '좋아요'}</b><small>{n}개</small></header>
      <div className="fu-scroll">
        {!n && <p className="fu-lk-empty">아직 고른 게 없어요.<br />옆 장에서 ♡ 를 눌러 보세요.</p>}
        {groups.map(([tp, xs]) => (
          <section key={tp.key} className="cu-lk-sec">
            <h5>{tp.t}</h5>
            {xs.map(it => (
              <div key={it.id} className="fu-lk-row" onClick={() => onOpen(it)}>
                <span className="fu-lk-img cu-lk-img" style={{ background: it.bg }}>{it.emo}</span>
                <span className="fu-lk-t"><small>{post.src[it.src].n}</small><b>{it.name}</b>{!post.quotes && <span>{won(it.price)}원</span>}</span>
                <button onClick={e => { e.stopPropagation(); onLike(it.id); }} aria-label="좋아요 취소"><HeartIc on /></button>
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="fu-lk-foot">
        {sum > 0 && <p>합계 <b>{won(sum)}원</b></p>}
        <div className="fu-lk-btns cu-lk-btns">
          <button disabled={!n} className="pri" onClick={() => setPick(true)}>{post.quotes ? '잠금화면으로 받기' : post.id === 'pangyo' ? '모임 투표 보내기' : '리스트 보내기'}</button>
        </div>
      </div>
      {pick && (
        <div className="fu-sheet-bg" onClick={() => setPick(false)}>
          <div className="fu-sheet small" onClick={e => e.stopPropagation()}>
            <b className="fu-sheet-name">{post.quotes ? '언제 받을까요' : '누구에게 보낼까요'}</b>
            <div className="fu-people">{(post.quotes ? [['아침', '🌅'], ['점심', '🥪'], ['자기 전', '🌙']] : [['지민', '🙋‍♀️'], ['팀 단톡', '👥'], ['체다', '🧀']]).map(([w, e]) => (
              <button key={w} onClick={() => { setPick(false); onToast?.(post.quotes ? `매일 ${w}에 한 문장씩 보내 드릴게요` : `${w}에게 ${n}개를 보냈어요`); }}><span>{e}</span>{w}</button>
            ))}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CuratedPost(props) {
  const { post, tools, PostTools, onToast } = props;
  const [likes, setLikes] = useState([]);
  const [detail, setDetail] = useState(null);
  const like = id => {
    const on = likes.includes(id);
    onToast?.(on ? '좋아요를 취소했어요' : post.quotes ? '좋아요했어요' : '좋아요 · 마지막 장에 모였어요');
    setLikes(l => on ? l.filter(x => x !== id) : [...l, id]);
  };
  // 잡스 글은 마지막 '나에게 온 말' 장을 뺌 (12-07) · 다른 글은 마지막 장이 좋아요 모음
  const labels = [post.title, ...post.topics.map(t => t.t), ...(post.quotes ? [] : ['좋아요'])];
  const nSrc = new Set(post.topics.flatMap(t => t.items.map(x => x.src))).size;
  const nItem = post.topics.reduce((a, t) => a + t.items.length, 0);
  return (
    <article className="bf-post">
      <header className="bf-post-h">
        <span className="bf-ava fu-ava">{post.ava}</span>
        <span className="bf-who"><b>jimin_home</b><small><i className="bf-appdot">B</i>{post.live ? <em className="cu-live">● 업데이트 중</em> : null}{post.title.replace('<계속 업데이트 됨> ', '')} · 앱</small></span>
        <PostTools id={post.post} {...tools} />
      </header>
      <div className="fu-wrap">
        <Carousel className="fu-car" labels={labels} render={(k, _, thumb) => {
          const open = thumb ? () => {} : setDetail;
          if (k === 0) return (
            <div className={`fu-page cu-cover${post.quotes ? ' q' : ''}`}>
              <div className="cu-collage">{post.cover.map(([e, bg], i) => <span key={i} className={`c${i}`} style={{ background: bg }}>{e}</span>)}</div>
              <div className="fu-cover-t cu-cover-t">
                {post.updated && <em className="cu-upd">{post.updated}</em>}
                <b>{post.title}</b><small>{post.sub}</small>
              </div>
              <div className="cu-toc">
                {post.topics.map((t, i) => <span key={t.key}><i>{i + 1}</i>{t.t}<small>{t.items.length}</small></span>)}
                <p>{nSrc}곳에서 모은 {nItem}개 · 넘기면서 내 기준으로 골라 보세요</p>
              </div>
            </div>
          );
          if (!post.quotes && k === labels.length - 1) return <Likes post={post} likes={likes} onLike={like} onOpen={open} onToast={onToast} />;
          return <Topic post={post} tp={post.topics[k - 1]} likes={likes} onLike={like} onOpen={open} thumb={thumb} />;
        }} />
        {detail && <Detail post={post} it={detail} liked={likes.includes(detail.id)} onLike={like} onClose={() => setDetail(null)} onToast={onToast} />}
      </div>
    </article>
  );
}
