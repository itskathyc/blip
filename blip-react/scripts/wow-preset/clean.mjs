import fs from 'fs';
import sharp from 'sharp';
const [,, js, k, out, img, viz] = process.argv;
const { W, H, masks } = JSON.parse(fs.readFileSync(js));
let m = Uint8Array.from(Buffer.from(masks[+k], 'base64'));
const N = W * H;
// 지울 영역 (ERASE='x,y,w,h;x,y,w,h') — 옆 사람·얼굴 등 번진 곳
for (const r of (process.env.ERASE || '').split(';').filter(Boolean)) {
  const [ex, ey, ew, eh] = r.split(',').map(Number);
  for (let y = Math.max(0, ey); y < Math.min(H, ey + eh); y++) for (let x = Math.max(0, ex); x < Math.min(W, ex + ew); x++) m[y * W + x] = 0;
}
// 큰 덩어리만
const lab = new Int32Array(N); const sizes = [0]; let id = 0;
for (let i = 0; i < N; i++) if (m[i] && !lab[i]) { id++; let c = 0; const st = [i]; lab[i] = id; while (st.length) { const p = st.pop(); c++; const x = p % W, y = (p / W) | 0; for (const q of [x > 0 && p - 1, x < W - 1 && p + 1, y > 0 && p - W, y < H - 1 && p + W]) if (q !== false && m[q] && !lab[q]) { lab[q] = id; st.push(q); } } sizes.push(c); }
console.log('components', sizes.slice(1).filter(c => c > 200).sort((a, b) => b - a));
const MIN = +(process.env.MIN || 4000);
for (let i = 0; i < N; i++) m[i] = lab[i] && sizes[lab[i]] >= MIN ? 1 : 0;
// 구멍 메우기 (테두리에서 닿지 않는 빈칸)
const out0 = new Uint8Array(N); const st = [];
for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); } for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
while (st.length) { const p = st.pop(); if (out0[p] || m[p]) continue; out0[p] = 1; const x = p % W, y = (p / W) | 0; if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1); if (y > 0) st.push(p - W); if (y < H - 1) st.push(p + W); }
for (let i = 0; i < N; i++) if (!out0[i]) m[i] = 1;
// 가장자리 다듬기 (박스 블러 r=3 → 0.5 기준)
const r = 3, s = new Float32Array(N);
const tmp = new Float32Array(N);
for (let y = 0; y < H; y++) { let acc = 0; for (let x = -r; x < W; x++) { if (x + r < W) acc += m[y * W + x + r]; if (x - r - 1 >= 0) acc -= m[y * W + x - r - 1]; if (x >= 0) tmp[y * W + x] = acc; } }
for (let x = 0; x < W; x++) { let acc = 0; for (let y = -r; y < H; y++) { if (y + r < H) acc += tmp[(y + r) * W + x]; if (y - r - 1 >= 0) acc -= tmp[(y - r - 1) * W + x]; if (y >= 0) s[y * W + x] = acc; } }
const area0 = (2 * r + 1) ** 2; let area = 0;
for (let i = 0; i < N; i++) { m[i] = s[i] / area0 > 0.5 ? 1 : 0; area += m[i]; }
const runs = []; let cur = 0, n = 0; for (let i = 0; i < N; i++) { if (m[i] === cur) n++; else { runs.push(n); cur = m[i]; n = 1; } } runs.push(n);
let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let i = 0; i < N; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
fs.writeFileSync(out, JSON.stringify({ label: process.env.LABEL || '노란 민소매 원피스', query: process.env.QUERY || '노란 레이스 민소매 원피스', desc: process.env.DESC, w: W, h: H, area, bbox: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], rle: runs }));
console.log('area', area, 'bbox', x0, y0, x1, y1, 'runs', runs.length);
const [cl, ct, cw, ch] = (process.env.CROP || '220,230,340,453').split(',').map(Number);
const crop = { left: cl, top: ct, width: cw, height: ch };
const { data } = await sharp(img).raw().toBuffer({ resolveWithObject: true });
const o = Buffer.alloc(N * 3); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = m[i] ? data[i * 3 + c] : Math.round(data[i * 3 + c] * 0.2);
await sharp(o, { raw: { width: W, height: H, channels: 3 } }).extract(crop).jpeg().toFile(viz);
