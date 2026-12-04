// 댓글 달듯이 — 글 · 🎙 목소리 · 🎬 영상(촬영/업로드) · 🔗 url 을 한 칸에서
import { useContext, useEffect, useRef, useState } from 'react';
import { WowCtx } from './ctx';
import { mediaUrl, colorOf } from './lib';

const I = {
  mic: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>,
  film: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3z" /></svg>,
  link: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>,
  up: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>,
};

export function Composer({ onSubmit, autoFocus = true }) {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [showUrl, setShowUrl] = useState(false);
  const [audio, setAudio] = useState(null);
  const [video, setVideo] = useState(null);
  const [rec, setRec] = useState(null); // { mr, t0 }
  const [sec, setSec] = useState(0);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!rec) return;
    const t = setInterval(() => {
      const s = Math.floor((Date.now() - rec.t0) / 1000);
      setSec(s);
      if (s >= 120) rec.mr.stop(); // 최대 2분
    }, 250);
    return () => clearInterval(t);
  }, [rec]);

  const toggleRec = async () => {
    if (rec) { rec.mr.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        setAudio(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
        setRec(null);
      };
      mr.start();
      setSec(0);
      setRec({ mr, t0: Date.now() });
    } catch { alert('마이크를 쓸 수 없어요'); }
  };

  const pickVideo = e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { alert('영상은 50MB까지 넣을 수 있어요'); return; }
    setVideo(f);
  };

  const ok = (text.trim() || url.trim() || audio || video) && !rec;
  const send = () => {
    if (!ok) return;
    let u = url.trim();
    if (u && !/^https?:\/\//.test(u)) u = 'https://' + u;
    onSubmit({ text: text.trim(), url: u, audio, video });
    setText(''); setUrl(''); setShowUrl(false); setAudio(null); setVideo(null);
  };

  return (
    <div className="wow-comp" onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      {(audio || video) && (
        <div className="wow-comp-att">
          {audio && <span className="wow-chip">🎙 목소리 <button onClick={() => setAudio(null)}>×</button></span>}
          {video && <span className="wow-chip">🎬 {video.name?.slice(0, 14) || '영상'} <button onClick={() => setVideo(null)}>×</button></span>}
        </div>
      )}
      {showUrl && <input className="wow-comp-url" value={url} onChange={e => setUrl(e.target.value)} placeholder="링크 붙여넣기" onKeyDown={e => e.key === 'Enter' && send()} />}
      <div className="wow-comp-row">
        {rec
          ? <button className="wow-rec" onClick={toggleRec}><i />녹음 중 {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')} · 멈추기</button>
          : <input autoFocus={autoFocus} className="wow-comp-text" value={text} onChange={e => setText(e.target.value)} placeholder="맥락을 남겨요…" onKeyDown={e => e.key === 'Enter' && !e.nativeEvent.isComposing && send()} />}
        {!rec && <>
          <button className="wow-ic" onClick={toggleRec} title="목소리">{I.mic}</button>
          <button className="wow-ic" onClick={() => fileRef.current.click()} title="영상 촬영·업로드">{I.film}</button>
          <button className={`wow-ic${showUrl ? ' on' : ''}`} onClick={() => setShowUrl(s => !s)} title="링크">{I.link}</button>
        </>}
        <button className="wow-send" disabled={!ok} onClick={send}>{I.up}</button>
      </div>
      <input ref={fileRef} type="file" accept="video/*" hidden onChange={pickVideo} />
    </div>
  );
}

const pretty = u => { try { return decodeURI(u).replace(/^https?:\/\//, ''); } catch { return u.replace(/^https?:\/\//, ''); } };

// 달린 맥락들 (말풍선 안)

// 달린 맥락들 — 내 것은 고칠 수 있음
// 달린 맥락들 — 댓글은 부모 아래로 이어짐. 우클릭(모바일은 길게 누르기) → 댓글 · 수정
export function Contexts({ doc, anchorId, contexts, chat }) {
  const kids = id => contexts.filter(c => c.replyTo === id);
  const ids = new Set(contexts.map(c => c.id));
  const roots = contexts.filter(c => !c.replyTo || !ids.has(c.replyTo));
  const tree = (c, depth) => (
    <Ctx key={c.id} doc={doc} anchorId={anchorId} c={c} chat={chat} depth={depth}>
      {kids(c.id).map(k => tree(k, depth + 1))}
    </Ctx>
  );
  return roots.map(c => tree(c, 0));
}
function Ctx({ doc, anchorId, c, chat, depth, children }) {
  const { me, edit, reply } = useContext(WowCtx);
  const [ed, setEd] = useState(null); // { text, linkText }
  const [menu, setMenu] = useState(null); // { x, y }
  const [replying, setReplying] = useState(false);
  const mine = edit && anchorId && c.author === me;
  useEffect(() => {
    if (!menu) return;
    const off = () => setMenu(null);
    addEventListener('pointerdown', off);
    return () => removeEventListener('pointerdown', off);
  }, [menu]);
  if (ed) return (
    <div className="wow-ctx editing" onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      <textarea className="wow-ed" value={ed.text} onChange={e => setEd({ ...ed, text: e.target.value })} placeholder="내 의견" rows={2} autoFocus />
      {(c.url || c.linkText) && <textarea className="wow-ed sub" value={ed.linkText} onChange={e => setEd({ ...ed, linkText: e.target.value })} placeholder="링크 설명 (비우면 링크만)" rows={3} />}
      <div className="wow-ed-row">
        <button onClick={() => setEd(null)}>취소</button>
        <button className="on" onClick={() => { edit(anchorId, c.id, { text: ed.text.trim(), linkText: ed.linkText.trim() }); setEd(null); }}>저장</button>
      </div>
    </div>
  );
  const own = c.author === me;
  return (
    <div className={`wow-ctx${chat ? ' chat' : ''}${own ? ' own' : ''}${depth ? ' reply' : ''}`} style={{ '--who': colorOf(c.author) }}>
      <div className="wow-msg-body" onContextMenu={e => { if (!anchorId || !reply) return; e.preventDefault(); e.stopPropagation(); setMenu({ x: e.clientX, y: e.clientY }); }}>
        <div className="wow-ctx-by">
          <b className="wow-who">{c.author}</b> · {new Date(c.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}{c.edited && ' · 수정됨'}
        </div>
        {c.text && <p>{c.text}</p>}
        {c.audio && <audio controls src={mediaUrl(doc, c.audio)} />}
        {c.video && <video controls playsInline src={mediaUrl(doc, c.video)} />}
        {!c.url && (c.linkTitle || c.linkText) && <div className="wow-ctx-card"><b>{c.linkTitle}</b>{c.linkText && <span>{c.linkText}</span>}</div>}
        {c.url && (c.linkText
          ? <a className="wow-ctx-card" href={c.url} target="_blank" rel="noreferrer">
              <b>{c.linkTitle || pretty(c.url)}</b>
              <span>{c.linkText}</span>
              <small>{I.link}{host(c.url)}</small>
            </a>
          : <a className="wow-ctx-url" href={c.url} target="_blank" rel="noreferrer">{I.link}<span>{c.linkTitle || pretty(c.url)}</span></a>)}
      </div>
      {children}
      {replying && (
        <div className="wow-reply-in">
          <span className="wow-reply-to">↳ <b style={{ color: colorOf(c.author) }}>{c.author}</b>에게 댓글</span>
          <Composer onSubmit={ctx => { reply(anchorId, c.id, ctx); setReplying(false); }} />
          <button className="wow-reply-x" onClick={() => setReplying(false)}>취소</button>
        </div>
      )}
      {menu && (
        <div className="wow-menu" style={{ left: menu.x, top: menu.y }} onPointerDown={e => e.stopPropagation()}>
          <button onClick={() => { setMenu(null); setReplying(true); }}>댓글</button>
          {mine && <button onClick={() => { setMenu(null); setEd({ text: c.text || '', linkText: c.linkText || '' }); }}>수정</button>}
        </div>
      )}
    </div>
  );
}
const host = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } };

export function Bubble({ x, y, w = 300, children, onClose }) {
  const left = Math.max(8, Math.min(x - w / 2, 390 - w - 8));
  return (
    <div className="wow-bub" style={{ left, top: y, width: w }} onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      <i className="wow-bub-tip" style={{ left: Math.max(14, Math.min(x - left, w - 14)) }} />
      {onClose && <button className="wow-bub-x" onClick={onClose}>×</button>}
      {children}
    </div>
  );
}
