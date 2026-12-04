// 이미지 편집창 — 누르면 AI가 사물을 잘라냄. 같은 곳을 또 누르면 더 작게 (사람 → 원피스 → 원피스 일부)
// 데모 사진은 미리 구운 프리셋(원피스)이 먼저 — 누르면 즉시 깔끔하게
import { useEffect, useMemo, useRef, useState } from 'react';
import { rleEncode, maskOf, rleDecode, PRESETS, thumbOf } from './lib';
import { Composer, Contexts } from './Composer';

let worker;
const getWorker = () => (worker ??= new Worker(new URL('./sam.worker.js', import.meta.url), { type: 'module' }));
const LEVEL = ['전체', '부분', '세부'];
const presetCache = new Map();
async function loadPresets(key) {
  if (!presetCache.has(key)) {
    presetCache.set(key, Promise.all((PRESETS[key] || []).map(async n => {
      const j = await (await fetch(`${import.meta.env.BASE_URL}wow-demo/${n}.json`)).json();
      return { ...j, m: rleDecode(j.rle, j.w * j.h) };
    })));
  }
  return presetCache.get(key);
}

export default function ImageEditor({ info, doc, onAdd, onClose, onPick }) {
  const [status, setStatus] = useState('model'); // model | analyze | ready | error
  const [pct, setPct] = useState(0);
  const [sel, setSel] = useState(null); // { u, v, W, H, masks, level, anchorId, preset }
  const [presets, setPresets] = useState([]);
  const cv = useRef(null);
  const tags = useMemo(() => doc.anchors.filter(a => a.type === 'image' && a.page === info.page && a.idx === info.idx), [doc.anchors, info]);

  useEffect(() => { loadPresets(info.key).then(ps => setPresets(ps.filter(p => p.w === info.w && p.h === info.h))); }, [info]);

  useEffect(() => {
    const w = getWorker();
    w.onmessage = ({ data }) => {
      if (data.type === 'status') setStatus(data.text);
      else if (data.type === 'progress') setPct(data.pct);
      else if (data.type === 'ready' && data.key === info.key) setStatus('ready');
      else if (data.type === 'error') { setStatus('error'); console.error(data.text); }
      else if (data.type === 'masks') {
        // 거의 같은 크기의 단계는 하나로
        const ms = data.masks.filter((m, i, all) => i === 0 || m.area < all[i - 1].area * 0.93);
        setSel(s => s && s.id === data.id ? pickExisting({ ...s, W: data.W, H: data.H, masks: ms, level: 0 }, tags) : s);
      }
    };
    w.postMessage({ type: 'embed', key: info.key, src: info.src });
  }, [info]); // eslint-disable-line react-hooks/exhaustive-deps

  // 태그가 새로 생기면(오른쪽에서 붙이기 등) 지금 고른 영역을 그 태그로 이어 줌
  useEffect(() => { setSel(s => (s?.masks && !s.anchorId ? pickExisting(s, tags) : s)); }, [tags]);

  // 그리기: 기존 태그는 옅게, 고른 영역은 진하게
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    c.width = info.w; c.height = info.h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(info.w, info.h);
    const cur = sel?.masks?.[sel.level];
    const on = cur ? [cur.m, sel.W, sel.H] : (() => { const t = sel?.anchorId && tags.find(x => x.id === sel.anchorId); return t ? [maskOf(t), t.w, t.h] : null; })();
    if (on) spotlight(img, ...on, info); // 고른 사물만 밝게, 나머지는 어둡게
    else for (const t of tags) if (t.contexts.length) paint(img, maskOf(t), t.w, t.h, info, [255, 255, 255], 0, 170); // 이미 태그된 곳은 옅은 윤곽
    ctx.putImageData(img, 0, 0);
  }, [sel, tags, info]);

  const anchor = sel?.anchorId && tags.find(t => t.id === sel.anchorId);
  const cur = sel?.masks?.[sel.level];

  // 고른 사물 → 오른쪽 제안 (정보 · 구매처)
  useEffect(() => {
    if (!onPick) return;
    if (anchor) { onPick({ target: anchor.id, label: anchor.label, query: anchor.query, desc: anchor.desc, thumb: anchor.thumb }); return; }
    if (!cur) { onPick(null); return; }
    let dead = false;
    draftOf().then(d => !dead && onPick({ target: d, label: d.label, query: d.query, desc: d.desc, thumb: d.thumb }));
    return () => { dead = true; };
  }, [anchor?.id, cur]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onPick?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = e => {
    const b = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
    // 데모 프리셋 안이면 AI 없이 바로
    const pre = presets.find(p => p.m[Math.min(p.h - 1, Math.floor(v * p.h)) * p.w + Math.min(p.w - 1, Math.floor(u * p.w))]);
    if (pre) { setSel(pickExisting({ id: Math.random(), u, v, W: pre.w, H: pre.h, masks: [{ m: pre.m, area: pre.area }], level: 0, preset: pre }, tags)); return; }
    if (status !== 'ready') return;
    if (sel?.masks?.length && !sel.preset && Math.hypot(u - sel.u, (v - sel.v) * info.h / info.w) < 0.03) {
      // 같은 곳 다시 → 한 단계 작게 (끝이면 처음으로)
      setSel(s => pickExisting({ ...s, level: (s.level + 1) % s.masks.length, anchorId: null }, tags));
      return;
    }
    const id = Math.random();
    setSel({ id, u, v, masks: null, level: 0 });
    getWorker().postMessage({ type: 'decode', key: info.key, id, u, v });
  };

  async function draftOf() {
    const bbox = sel.preset?.bbox || bboxOf(cur.m, sel.W, sel.H);
    const thumb = await thumbOf(info.src, cur.m, sel.W, sel.H, bbox);
    return { type: 'image', page: info.page, idx: info.idx, w: sel.W, h: sel.H, area: cur.area, bbox, rle: sel.preset?.rle || rleEncode(cur.m), thumb, label: sel.preset?.label, query: sel.preset?.query, desc: sel.preset?.desc };
  }
  const submit = async ctx => {
    if (anchor) { onAdd(anchor.id, ctx); return; }
    if (!cur) return;
    const id = onAdd(await draftOf(), ctx);
    setSel(s => ({ ...s, anchorId: id }));
  };

  const ready = status === 'ready' || presets.length > 0;
  return (
    <div className="wow-ied">
      <header className="wow-bar dark">
        <button onClick={onClose}>‹</button>
        <b>사진</b>
        <button className="wow-done" onClick={onClose}>완료</button>
      </header>
      <div className="wow-ied-stage">
        <div className="wow-ied-img" onClick={tap} style={{ aspectRatio: `${info.w} / ${info.h}`, width: `min(100%, ${Math.round(520 * info.w / info.h)}px)`, margin: '0 auto' }}>
          <img src={info.src} alt="" draggable={false} />
          <canvas ref={cv} />
          {sel && !sel.masks && !sel.anchorId && <i className="wow-dot" style={{ left: `${sel.u * 100}%`, top: `${sel.v * 100}%` }} />}
        </div>
        <p className="wow-ied-hint">
          {sel?.masks && sel.preset && <span className="wow-lv"><i className="on">{sel.preset.label}</i></span>}
          {sel?.masks && !sel.preset && <span className="wow-lv">{sel.masks.map((_, i) => <i key={i} className={i === sel.level ? 'on' : ''}>{LEVEL[i] || i + 1}</i>)}</span>}
          {!sel?.masks && ready && !sel && '사물을 눌러보세요. 같은 곳을 또 누르면 더 작게 잘려요'}
          {!sel?.masks && !ready && status === 'model' && `AI 준비 중${pct ? ` ${pct}%` : '…'} (처음 한 번만)`}
          {!sel?.masks && !ready && status === 'analyze' && '사진을 분석하고 있어요…'}
          {status === 'error' && !presets.length && '분석에 실패했어요'}
        </p>
      </div>
      {(cur || anchor) && (
        <div className="wow-ied-sheet">
          {anchor && <Contexts doc={doc} anchorId={anchor.id} contexts={anchor.contexts} />}
          <Composer key={sel.id + '-' + sel.level} onSubmit={submit} autoFocus={false} />
        </div>
      )}
    </div>
  );
}

// 지금 고른 영역이 이미 태그된 영역과 거의 같으면 그 태그로 (맥락 이어 달기)
function pickExisting(s, tags) {
  const m = s.masks?.[s.level];
  if (!m) return s;
  const hit = tags.find(t => t.w === s.W && t.h === s.H && iou(maskOf(t), m.m) > 0.85);
  return { ...s, anchorId: hit?.id || null };
}
function iou(a, b) {
  let i = 0, u = 0;
  for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; }
  return u ? i / u : 0;
}
function bboxOf(m, W, H) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
function spotlight(img, m, W, H, info) {
  const sx = W / info.w, sy = H / info.h;
  const at = (x, y) => x >= 0 && y >= 0 && x < info.w && y < info.h && m[Math.floor(y * sy) * W + Math.floor(x * sx)];
  for (let y = 0; y < info.h; y++) for (let x = 0; x < info.w; x++) {
    const p = (y * info.w + x) * 4;
    if (!at(x, y)) { img.data[p + 3] = 150; continue; } // 바깥: 검게
    if (!at(x - 2, y) || !at(x + 2, y) || !at(x, y - 2) || !at(x, y + 2)) { img.data[p] = img.data[p + 1] = img.data[p + 2] = 255; img.data[p + 3] = 255; } // 흰 윤곽
  }
}
// 마스크 → 채움 + 윤곽선
function paint(img, m, W, H, info, [r, g, b], fillA, lineA) {
  const sx = W / info.w, sy = H / info.h;
  const at = (x, y) => x >= 0 && y >= 0 && x < info.w && y < info.h && m[Math.floor(y * sy) * W + Math.floor(x * sx)];
  for (let y = 0; y < info.h; y++) for (let x = 0; x < info.w; x++) {
    if (!at(x, y)) continue;
    const edge = !at(x - 2, y) || !at(x + 2, y) || !at(x, y - 2) || !at(x, y + 2);
    const a = edge ? lineA : fillA;
    if (!a) continue;
    const p = (y * info.w + x) * 4;
    img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = a;
  }
}

