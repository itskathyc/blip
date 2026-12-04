// 블립 3 · 사물 분할 (SlimSAM, 브라우저 안에서 실행)
// embed: 사진 분석 (무거움, 한 번) → decode: 누른 점으로 자르기 (가벼움, 즉시)
import { SamModel, AutoProcessor, RawImage, Tensor } from '@huggingface/transformers';

const ID = 'Xenova/slimsam-77-uniform';
let model, processor;
const cache = new Map();

async function load() {
  if (model) return;
  const progress = p => { if (p.status === 'progress' && p.total) postMessage({ type: 'progress', pct: Math.round(p.loaded / p.total * 100), file: p.file }); };
  [model, processor] = await Promise.all([
    SamModel.from_pretrained(ID, { dtype: 'fp32', progress_callback: progress }),
    AutoProcessor.from_pretrained(ID),
  ]);
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'embed') {
      if (!cache.has(data.key)) {
        postMessage({ type: 'status', text: 'model' });
        await load();
        postMessage({ type: 'status', text: 'analyze' });
        const image = await RawImage.fromURL(data.src);
        const inputs = await processor(image);
        const emb = await model.get_image_embeddings(inputs);
        cache.set(data.key, { inputs, emb });
      }
      postMessage({ type: 'ready', key: data.key });
    }
    if (data.type === 'decode') {
      const { inputs, emb } = cache.get(data.key);
      const [h, w] = inputs.reshaped_input_sizes[0];
      const input_points = new Tensor('float32', [data.u * w, data.v * h], [1, 1, 1, 2]);
      const input_labels = new Tensor('int64', [1n], [1, 1, 1]);
      const { pred_masks } = await model({ ...emb, input_points, input_labels });
      const [t] = await processor.post_process_masks(pred_masks, inputs.original_sizes, inputs.reshaped_input_sizes);
      const [, n, H, W] = t.dims;
      const masks = [];
      for (let c = 0; c < n; c++) {
        const m = new Uint8Array(H * W);
        const src = t.data;
        let area = 0;
        for (let i = 0; i < H * W; i++) if (src[c * H * W + i]) { m[i] = 1; area++; }
        if (area) masks.push({ m, area });
      }
      masks.sort((a, b) => b.area - a.area); // 큰 것(사람 전체) → 작은 것(원피스 일부)
      postMessage({ type: 'masks', id: data.id, W, H, masks }, masks.map(x => x.m.buffer));
    }
  } catch (e) {
    postMessage({ type: 'error', text: String(e?.message || e) });
  }
};
