import sharp from 'sharp';
import fs from 'fs';
const [,, img, js, outPrefix] = process.argv;
const { W, H, masks } = JSON.parse(fs.readFileSync(js));
const { data } = await sharp(img).raw().toBuffer({ resolveWithObject: true });
for (let k = 0; k < masks.length; k++) {
  const m = Buffer.from(masks[k], 'base64');
  const o = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = m[i] ? data[i * 3 + c] : Math.round(data[i * 3 + c] * 0.25);
  await sharp(o, { raw: { width: W, height: H, channels: 3 } }).extract({ left: +(process.env.CL || 220), top: +(process.env.CT || 230), width: +(process.env.CW || 340), height: +(process.env.CH || 453) }).jpeg().toFile(`${outPrefix}${k}.jpg`);
}
