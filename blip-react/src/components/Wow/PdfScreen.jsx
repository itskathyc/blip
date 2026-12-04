// PDF 편집창 — 원본 그대로. 글자 선택 → 그 자리에 댓글칸 + 오른쪽 바로 검색. 사진: 짧게 = 태그, 0.4초 = 편집창
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import 'pdfjs-dist/web/pdf_viewer.css';
import { pdfjsLib, openPdf, findImageRects, cropImage, tagsAt, maskOf, colorOf, authorsOf, rgba } from './lib';
import { Composer, Contexts, Bubble } from './Composer';

const W = 390;

export default function PdfScreen({ doc, mode, onAdd, onEditImage, onReveal, onSearch, closeKey, traces }) {
  const [pdf, setPdf] = useState(null);
  const [pop, setPop] = useState(null); // { page, x, y, anchorId | draft }
  useEffect(() => {
    let dead = false;
    openPdf(doc.bytes).then(async p => {
      // 인쇄용 PDF의 넓은 여백을 걷어내고 본문 폭을 휴대폰 폭에 맞춘다 (1쪽 글자·이미지 범위 기준)
      const pg = await p.getPage(1);
      const vp1 = pg.getViewport({ scale: 1 });
      const tc = await pg.getTextContent();
      const xs = [];
      const H = pg.view[3];
      for (const it of tc.items) if (it.str?.trim() && it.transform[5] > H * 0.08 && it.transform[5] < H * 0.92) { xs.push(it.transform[4], it.transform[4] + it.width); } // 머리말·꼬리말 제외
      for (const r of await findImageRects(pg, vp1)) xs.push(r.x, r.x + r.w);
      const pad = 10;
      const x0 = xs.length ? Math.max(0, Math.min(...xs) - pad) : 0;
      const x1 = xs.length ? Math.min(pg.view[2], Math.max(...xs) + pad) : pg.view[2];
      if (!dead) setPdf({ p, x0, x1 });
    });
    return () => { dead = true; };
  }, [doc.bytes]);
  useEffect(() => setPop(null), [mode, closeKey]);
  if (!pdf) return <div className="wow-wait">PDF를 여는 중…</div>;
  return (
    <div className="wow-pages" onClick={() => setPop(null)}>
      {Array.from({ length: pdf.p.numPages }, (_, i) => (
        <Page key={i} pdf={pdf.p} crop={pdf} n={i + 1} doc={doc} mode={mode} onAdd={onAdd} onEditImage={onEditImage} onReveal={onReveal} onSearch={onSearch} traces={traces}
          pop={pop?.page === i + 1 ? pop : null} setPop={setPop} />
      ))}
    </div>
  );
}

function Page({ pdf, crop, n, doc, mode, onAdd, onEditImage, onReveal, onSearch, traces, pop, setPop }) {
  const wrap = useRef(null), inner = useRef(null), canvas = useRef(null), tl = useRef(null);
  const [st, setSt] = useState(null); // { page, viewport, divs, images }
  const [rects, setRects] = useState({}); // anchorId → [{x,y,w,h}]

  useEffect(() => {
    let dead = false, task, layer;
    (async () => {
      const page = await pdf.getPage(n);
      if (dead) return;
      const scale = W / (crop.x1 - crop.x0);
      const viewport = page.getViewport({ scale }); // 페이지 전체를 그리고, 판을 왼쪽으로 밀어 본문만 보이게
      const dpr = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
      const c = canvas.current;
      c.width = Math.floor(viewport.width * dpr); c.height = Math.floor(viewport.height * dpr);
      c.style.height = `${viewport.height}px`;
      task = page.render({ canvas: c, canvasContext: c.getContext('2d'), viewport, transform: [dpr, 0, 0, dpr, 0, 0] });
      try { await task.promise; } catch { return; } // 취소됨 (StrictMode 재실행)
      if (dead) return;
      const box = tl.current;
      box.replaceChildren();
      box.style.setProperty('--scale-factor', viewport.scale);
      box.style.setProperty('--total-scale-factor', viewport.scale);
      layer = new pdfjsLib.TextLayer({ textContentSource: page.streamTextContent(), container: box, viewport });
      try { await layer.render(); } catch { return; }
      const images = await findImageRects(page, viewport);
      if (!dead) setSt({ page, viewport, divs: layer.textDivs, images, off: crop.x0 * scale });
    })();
    return () => { dead = true; task?.cancel(); layer?.cancel(); };
  }, [pdf, n, crop]);

  // 글자 맥락 위치 → 사각형들 (밑줄 · 누름 판정)
  const textAnchors = doc.anchors.filter(a => a.type === 'text' && a.page === n);
  useLayoutEffect(() => {
    if (!st) return;
    const base = inner.current.getBoundingClientRect();
    const out = {};
    for (const a of textAnchors) {
      const r = rangeOf(st.divs, a);
      if (r) out[a.id] = [...r.getClientRects()].filter(q => q.width > 1).map(q => ({ x: q.left - base.left, y: q.top - base.top, w: q.width, h: q.height }));
    }
    setRects(out);
  }, [st, doc.anchors]); // eslint-disable-line react-hooks/exhaustive-deps

  // 만들기: 글자를 고르면 바로 그 아래에 댓글칸
  const onUp = () => {
    if (!st) return;
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const r = sel.getRangeAt(0);
      if (!tl.current.contains(r.commonAncestorContainer)) return;
      const s = pointOf(st.divs, r.startContainer, r.startOffset), e = pointOf(st.divs, r.endContainer, r.endOffset);
      const quote = sel.toString().replace(/\s*\n\s*/g, '').replace(/\s+/g, ' ').trim(); // 줄바꿈으로 끊긴 단어 잇기
      if (!s || !e || !quote) return;
      const base = inner.current.getBoundingClientRect();
      const qs = [...r.getClientRects()].filter(q => q.width > 1);
      const last = qs.at(-1), first = qs[0];
      const same = textAnchors.find(a => a.start.s === s.s && a.start.o === s.o && a.end.s === e.s && a.end.o === e.o);
      const draft = { type: 'text', page: n, start: s, end: e, quote };
      onSearch?.(quote, same ? same.id : draft); // 드래그 = 오른쪽에 바로 검색
      if (mode !== 'make') return;
      setPop({
        page: n, x: (first.left + last.right) / 2 - base.left, y: last.bottom - base.top + 10,
        ...(same ? { anchorId: same.id } : { draft }),
      });
    }, 0);
  };

  // 누르기: 글자 맥락 위면 말풍선, 아니면 아무 일도 없음
  const onClick = e => {
    e.stopPropagation();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    const base = inner.current.getBoundingClientRect();
    const x = e.clientX - base.left, y = e.clientY - base.top;
    const hit = textAnchors.find(a => a.contexts.length && rects[a.id]?.some(q => x >= q.x - 2 && x <= q.x + q.w + 2 && y >= q.y - 3 && y <= q.y + q.h + 3));
    if (hit) {
      const qs = rects[hit.id];
      const q = qs.find(q => y >= q.y - 3 && y <= q.y + q.h + 3) || qs.at(-1);
      setPop({ page: n, x, y: q.y + q.h + 10, anchorId: hit.id });
      onReveal?.(hit.id);
    } else setPop(null);
  };

  const anchor = pop?.anchorId && doc.anchors.find(a => a.id === pop.anchorId);
  const add = ctx => {
    const id = onAdd(anchor ? anchor.id : pop.draft, ctx);
    window.getSelection()?.removeAllRanges();
    setPop({ ...pop, draft: null, anchorId: id });
  };

  return (
    <div className={`wow-page ${mode}`} ref={wrap} onPointerUp={onUp} onClick={onClick} style={{ height: st?.viewport.height || 600 }}>
      <div className="wow-plate" ref={inner} style={{ left: -(st?.off || 0), width: st?.viewport.width }}>
      <canvas ref={canvas} />
      <div className="textLayer" ref={tl} />
      {(mode === 'make' || traces) && textAnchors.filter(a => a.contexts.length).map(a => (rects[a.id] || []).map((q, i) => (
        <i key={a.id + i} className={`wow-uline${traces ? ' trace' : ''}`} style={{ ...(traces ? { left: q.x, top: q.y, width: q.w, height: q.h } : { left: q.x, top: q.y + q.h - 1, width: q.w }), ...whoStyle(a) }} />
      )))}
      {traces && st?.images.map((r, i) => <Trace key={'t' + i} rect={r} tags={doc.anchors.filter(a => a.type === 'image' && a.page === n && a.idx === i && a.contexts.length)} />)}
      {st?.images.map((r, i) => (
        <Hotspot key={i} rect={r} mode={mode}
          onTap={(u, v, x, y) => {
            const tags = tagsAt(doc.anchors.filter(a => a.type === 'image' && a.page === n && a.idx === i && a.contexts.length), u, v);
            if (tags.length) { setPop({ page: n, x: r.x + x, y: r.y + y + 16, anchorId: tags[0].id }); onReveal?.(tags[0].id); }
            else setPop(null);
          }}
          onLong={async () => {
            setPop(null);
            const crop2 = await cropImage(st.page, r, st.viewport.scale);
            onEditImage({ key: `${doc.name}-${n}-${i}`, page: n, idx: i, ...crop2 });
          }} />
      ))}
      </div>
      {pop && (
        <Bubble x={pop.x - st.off} y={pop.y} onClose={() => setPop(null)}>
          {anchor && <Contexts doc={doc} anchorId={anchor.id} contexts={anchor.contexts} />}
          {mode === 'make' && <Composer onSubmit={add} autoFocus={!anchor} />}
        </Bubble>
      )}
    </div>
  );
}

// 누가 남겼는지: 첫 작성자 색, 둘 이상이면 밑줄을 두 색으로
function whoStyle(a) {
  const ws = authorsOf(a).map(colorOf);
  const line = ws.length > 1 ? `linear-gradient(90deg, ${ws.map((c, i) => `${c} ${i / ws.length * 100}% ${(i + 1) / ws.length * 100}%`).join(', ')})` : ws[0];
  return { '--who': ws[0], '--who-bg': rgba(ws[0], 0.16), '--who-line': line };
}

// 👁 발자취: 사진 속 태그된 사물의 윤곽 (작성자 색)
function Trace({ rect, tags }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, w = Math.round(rect.w * 2), h = Math.round(rect.h * 2);
    c.width = w; c.height = h;
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, h);
    for (const t of tags) {
      const col = colorOf(authorsOf(t)[0]), cr = parseInt(col.slice(1, 3), 16), cg = parseInt(col.slice(3, 5), 16), cb = parseInt(col.slice(5, 7), 16);
      const m = maskOf(t), sx = t.w / w, sy = t.h / h;
      const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[Math.floor(y * sy) * t.w + Math.floor(x * sx)];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!at(x, y)) continue;
        const p = (y * w + x) * 4, edge = !at(x - 2, y) || !at(x + 2, y) || !at(x, y - 2) || !at(x, y + 2);
        img.data[p] = edge ? cr : cr; img.data[p + 1] = edge ? cg : cg; img.data[p + 2] = edge ? cb : cb; img.data[p + 3] = edge ? 255 : 70;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [rect, tags]);
  return <canvas ref={ref} className="wow-trace" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />;
}

// 사진 위 누름 영역: 짧게 = 태그 보기, 0.4초 = 편집창 (만들기에서만)
function Hotspot({ rect, mode, onTap, onLong }) {
  const t = useRef(null);
  const [ring, setRing] = useState(null);
  const start = e => {
    if (e.button > 0) return;
    e.stopPropagation();
    const b = e.currentTarget.getBoundingClientRect();
    const p = { x: e.clientX - b.left, y: e.clientY - b.top, cx: e.clientX, cy: e.clientY, fired: false };
    t.current = p;
    if (mode === 'make') {
      setRing(p);
      p.timer = setTimeout(() => { p.fired = true; setRing(null); onLong(); }, 400);
    }
  };
  const move = e => {
    const p = t.current;
    if (p && Math.hypot(e.clientX - p.cx, e.clientY - p.cy) > 10) { clearTimeout(p.timer); t.current = null; setRing(null); }
  };
  const end = e => {
    e.stopPropagation();
    const p = t.current;
    t.current = null; setRing(null);
    if (!p || p.fired) return;
    clearTimeout(p.timer);
    onTap(p.x / rect.w, p.y / rect.h, p.x, p.y);
  };
  return (
    <div className="wow-hot" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { clearTimeout(t.current?.timer); t.current = null; setRing(null); }}
      onClick={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}>
      {ring && <svg className="wow-ring" style={{ left: ring.x - 28, top: ring.y - 28 }} viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" /></svg>}
    </div>
  );
}

/* 텍스트 레이어 span 번호 + 글자 위치 ↔ DOM Range */
function pointOf(divs, node, off) {
  const el = node.nodeType === 3 ? node.parentElement : node;
  const span = el.closest?.('span') || (node.nodeType === 1 && node.childNodes[off]?.closest?.('span'));
  const s = divs.indexOf(span);
  if (s < 0) return null;
  return { s, o: node.nodeType === 3 ? off : 0 };
}
function rangeOf(divs, a) {
  const sn = divs[a.start.s]?.firstChild, en = divs[a.end.s]?.firstChild;
  if (!sn || !en) return null;
  const r = document.createRange();
  try {
    r.setStart(sn, Math.min(a.start.o, sn.length));
    r.setEnd(en, Math.min(a.end.o, en.length));
  } catch { return null; }
  return r;
}

// 인스타그램 게시물 화면 (이미지 한 장). 짧게 = 태그, 0.4초 = 편집창 — PDF 속 사진과 같은 규칙
export function ImgScreen({ doc, mode, onEditImage, onReveal, onAdd, closeKey, traces }) {
  const [pop, setPop] = useState(null);
  const photo = useRef(null);
  useEffect(() => setPop(null), [mode, closeKey]);
  const r = { x: 0, y: 0, w: W, h: Math.round(W * doc.h / doc.w) };
  const top = () => photo.current?.offsetTop || 0;
  const tags = doc.anchors.filter(a => a.type === 'image' && a.contexts.length);
  const anchor = pop?.anchorId && doc.anchors.find(a => a.id === pop.anchorId);
  return (
    <div className="wow-pages wow-ig" onClick={() => setPop(null)}>
      <div className="wow-ig-in">
      <div className="wow-ig-head"><i className="wow-ig-ava" /><b>릴스</b><span>· 서울 밤거리</span><em>···</em></div>
      <div className="wow-ig-photo" ref={photo} style={{ height: r.h }}>
        <img src={doc.src} alt="" draggable={false} />
        {traces && <Trace rect={r} tags={tags} />}
        <Hotspot rect={r} mode={mode}
          onTap={(u, v, x, y) => {
            const hit = tagsAt(tags, u, v);
            if (hit.length) { setPop({ x, y: top() + Math.min(y + 16, r.h - 40), anchorId: hit[0].id }); onReveal?.(hit[0].id); } else setPop(null);
          }}
          onLong={() => { setPop(null); onEditImage({ key: 'insta-1-0', page: 1, idx: 0, src: doc.src, w: doc.w, h: doc.h }); }} />
      </div>
      <div className="wow-ig-act"><span>♡</span><span>💬</span><span>➤</span><em>🔖</em></div>
      <p className="wow-ig-cap"><b>좋아요 16.3k</b><br />{doc.caption}</p>
      {pop && anchor && (
        <Bubble x={pop.x} y={pop.y} onClose={() => setPop(null)}>
          <Contexts doc={doc} anchorId={anchor.id} contexts={anchor.contexts} />
          {mode === 'make' && <Composer onSubmit={ctx => onAdd(anchor.id, ctx)} autoFocus={false} />}
        </Bubble>
      )}
      </div>
    </div>
  );
}
