// 블립 3 · wow — PDF 렌더 · 이미지 위치 · 마스크 압축 · .wow.pdf 저장/불러오기
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
export { pdfjsLib };

export const DEMO = { name: '앨리스황젠슨황', file: '앨리스황젠슨황.pdf', host: 'zdnet.co.kr' };
// macOS에서 넣은 파일은 한글 이름이 자모 분리(NFD)로 저장됨 → 두 형태 모두 시도
export async function fetchDemo() {
  for (const f of [DEMO.file.normalize('NFC'), DEMO.file.normalize('NFD')]) {
    const r = await fetch(import.meta.env.BASE_URL + encodeURIComponent(f));
    const b = new Uint8Array(await r.arrayBuffer());
    if (r.ok && b[0] === 0x25 && b[1] === 0x50) return b; // %P(DF)
  }
  throw new Error('데모 PDF를 찾을 수 없어요');
}

// 데모 사진별 미리 구운 사물 (public/wow-demo/<이름>.json, scripts/wow-preset 으로 생성)
export const PRESETS = { '앨리스황젠슨황-1-0': ['dress', 'jacket'], 'insta-1-0': ['insta-jacket', 'insta-hood', 'insta-boots'] };

// 누가 남겼는지 색으로 — 나 = 파랑, 지민 = 주황, 그 밖은 이름으로 고정 배정
const AUTHOR_COLORS = { '나': '#2f7cf6', '지민': '#f2683a' };
const PALETTE = ['#16a34a', '#9333ea', '#db2777', '#0891b2', '#ca8a04'];
export const colorOf = name => AUTHOR_COLORS[name] || PALETTE[[...(name || '')].reduce((h, c) => h + c.charCodeAt(0), 0) % PALETTE.length];
export const authorsOf = a => [...new Set(a.contexts.map(c => c.author))];
export const rgba = (hex, al) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${al})`;

export const uid = () => Math.random().toString(36).slice(2, 9);

// pdf.js가 PDF 데이터를 워커로 넘기며 버퍼를 비우므로 항상 복사본을 준다
export const openPdf = bytes => pdfjsLib.getDocument({ data: bytes.slice() }).promise;

/* ── PDF 속 이미지가 그려지는 사각형 (뷰포트 좌표) ── */
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
export async function findImageRects(page, viewport) {
  const { fnArray, argsArray } = await page.getOperatorList();
  const O = pdfjsLib.OPS;
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [], out = [];
  fnArray.forEach((fn, i) => {
    const a = argsArray[i];
    if (fn === O.save) stack.push(ctm);
    else if (fn === O.restore) ctm = stack.pop() || ctm;
    else if (fn === O.transform) ctm = mul(ctm, a);
    else if (fn === O.paintFormXObjectBegin) { stack.push(ctm); if (Array.isArray(a?.[0]) && a[0].length === 6) ctm = mul(ctm, a[0]); }
    else if (fn === O.paintFormXObjectEnd) ctm = stack.pop() || ctm;
    else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject || fn === O.paintImageXObjectRepeat) {
      const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const t = viewport.transform, vp = (x, y) => [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]];
      const [x0, y0] = vp(Math.min(...xs), Math.min(...ys)), [x1, y1] = vp(Math.max(...xs), Math.max(...ys));
      const r = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
      if (r.w > 40 && r.h > 40) out.push(r);
    }
  });
  return out;
}

// 이미지 한 장을 고해상도로 잘라낸다 (긴 변 최대 1024px — 사물 분할 입력)
export async function cropImage(page, rect, viewScale) {
  const S = Math.min(4, 1024 / (Math.max(rect.w, rect.h) / viewScale));
  const vp = page.getViewport({ scale: S });
  const c = document.createElement('canvas');
  c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
  await page.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise;
  const k = S / viewScale;
  const w = Math.round(rect.w * k), h = Math.round(rect.h * k);
  const o = document.createElement('canvas');
  o.width = w; o.height = h;
  o.getContext('2d').drawImage(c, Math.round(rect.x * k), Math.round(rect.y * k), w, h, 0, 0, w, h);
  return { src: o.toDataURL('image/jpeg', 0.92), w, h };
}

/* ── 마스크 압축 (0/1 런 길이, 0부터 시작) ── */
export function rleEncode(m) {
  const runs = []; let cur = 0, n = 0;
  for (let i = 0; i < m.length; i++) { const v = m[i] ? 1 : 0; if (v === cur) n++; else { runs.push(n); cur = v; n = 1; } }
  runs.push(n);
  return runs;
}
export function rleDecode(runs, len) {
  const m = new Uint8Array(len); let p = 0, v = 0;
  for (const n of runs) { if (v) m.fill(1, p, p + n); p += n; v ^= 1; }
  return m;
}
const decoded = new Map();
export const maskOf = a => {
  if (!decoded.has(a.id)) decoded.set(a.id, rleDecode(a.rle, a.w * a.h));
  return decoded.get(a.id);
};
// 이미지 위 (u,v) 0..1 지점에 걸린 태그들 — 가장 작은 영역이 먼저
export const tagsAt = (anchors, u, v) => anchors
  .filter(a => maskOf(a)[Math.min(a.h - 1, Math.floor(v * a.h)) * a.w + Math.min(a.w - 1, Math.floor(u * a.w))])
  .sort((x, y) => x.area - y.area);

/* ── .wow.pdf ──
   원본 PDF + PDF 표준 첨부 파일: wow-<시각>.json (맥락 목록) + media/<id> (목소리·영상)
   → 일반 PDF 앱에서는 원본 그대로, 블립에서는 맥락이 살아남 */
export async function saveWow(doc) {
  const pdf = await PDFDocument.load(doc.bytes, { ignoreEncryption: true });
  for (const [key, blob] of doc.media) {
    if (doc.attached?.has(key)) continue;
    pdf.attach(new Uint8Array(await blob.arrayBuffer()), `media-${key}`, { mimeType: blob.type || 'application/octet-stream', description: 'wow media' });
  }
  const json = JSON.stringify({ v: 1, anchors: doc.anchors, mediaTypes: Object.fromEntries([...doc.media].map(([k, b]) => [k, b.type])) });
  pdf.attach(new TextEncoder().encode(json), `wow-${Date.now()}.json`, { mimeType: 'application/json', description: 'wow contexts' });
  return pdf.save();
}

export async function loadWow(bytes, name) {
  const pdf = await openPdf(bytes);
  // pdf.js 6: getAttachments()는 Map(이름 → 정보), 내용은 getAttachmentContent(id)로 따로
  const att = (await pdf.getAttachments()) || new Map();
  const entries = att instanceof Map ? [...att] : Object.entries(att);
  const files = await Promise.all(entries.map(async ([id, f]) => ({ filename: f.filename, content: f.content || await pdf.getAttachmentContent(id) })));
  const jsons = files.filter(f => /^wow-\d+\.json$/.test(f.filename)).sort((a, b) => a.filename.localeCompare(b.filename));
  const doc = { name, bytes, anchors: [], media: new Map(), attached: new Set() };
  if (jsons.length) {
    const data = JSON.parse(new TextDecoder().decode(jsons.at(-1).content));
    doc.anchors = data.anchors || [];
    for (const f of files) {
      const m = /^media-(.+)$/.exec(f.filename);
      if (m) { doc.media.set(m[1], new Blob([f.content], { type: data.mediaTypes?.[m[1]] || '' })); doc.attached.add(m[1]); }
    }
  }
  return doc;
}

export const countWow = doc => doc?.anchors.filter(a => a.contexts.length).length || 0;

export function download(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const urls = new Map();
export const mediaUrl = (doc, key) => {
  const b = doc.media.get(key);
  if (!b) return null;
  if (!urls.has(b)) urls.set(b, URL.createObjectURL(b));
  return urls.get(b);
};

// 잘라낸 사물만 남긴 작은 썸네일 (오른쪽 '찾은 wow' 카드용)
export function thumbOf(src, m, W, H, [x, y, w, h]) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 160 / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const ctx = c.getContext('2d');
      ctx.drawImage(im, x * im.width / W, y * im.height / H, w * im.width / W, h * im.height / H, 0, 0, c.width, c.height);
      const d = ctx.getImageData(0, 0, c.width, c.height);
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++)
        if (!m[(y + Math.floor(j / k)) * W + x + Math.floor(i / k)]) d.data[(j * c.width + i) * 4 + 3] = 0;
      ctx.putImageData(d, 0, 0);
      res(c.toDataURL('image/png'));
    };
    im.src = src;
  });
}

/* ── 지민이 보내는 인스타그램 (이미지 한 장 = .wow.img) ──
   태그는 지민이 미리 남겨 둔 것. 재킷 브랜드·가격은 데모용 가상의 값 */
const SEED = Date.now() - 1000 * 60 * 7;
export const INSTA = {
  name: 'insta', host: 'instagram.com', src: 'wow-demo/insta.jpg', w: 575, h: 1024,
  caption: 'how everyone walks in Seoul 🍂',
  tags: [
    { preset: 'insta-jacket', text: '로우필드 숏 블루종이래 — 139,000원', linkTitle: '로우필드 숏 블루종 (블랙)', linkText: '139,000원 · 데모용 가상 상품' },
    { preset: 'insta-boots', text: '어디꺼인지 알아?ㅠㅠ??' },
    { preset: 'insta-hood', text: '이거 살려고했는데 이 여자가 입은거 ㄱㅊ지 않음?',
      product: { shop: '무드웨어', host: 'moodwear.kr', path: '/products/grey-fleece-hood', name: '보송 플리스 후드 집업 (멜란지 그레이)', price: 59000, was: 79000,
        desc: '양털처럼 보송한 플리스 후드. 아우터 안에 레이어드하기 좋은 오버핏.', sizes: ['S', 'M', 'L'], colors: ['#b9bcbf', '#2b2b2b', '#e9e2d6'] } },
  ],
};
export async function loadInsta(author) {
  const base = import.meta.env.BASE_URL;
  const src = base + INSTA.src;
  const anchors = await Promise.all(INSTA.tags.map(async (t, i) => {
    const j = await (await fetch(`${base}wow-demo/${t.preset}.json`)).json();
    const thumb = await thumbOf(src, rleDecode(j.rle, j.w * j.h), j.w, j.h, j.bbox);
    const { text, linkTitle, linkText, product } = t;
    return {
      id: 'ins' + i, type: 'image', page: 1, idx: 0, w: j.w, h: j.h, area: j.area, bbox: j.bbox, rle: j.rle,
      label: j.label, query: j.query, desc: j.desc, thumb,
      contexts: [{ id: 'insc' + i, author, at: SEED + i * 40000, text, linkTitle, linkText, product }],
    };
  }));
  return { kind: 'img', name: INSTA.name, host: INSTA.host, src, w: INSTA.w, h: INSTA.h, caption: INSTA.caption, anchors, media: new Map() };
}
