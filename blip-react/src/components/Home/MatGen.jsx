// 재료 생성 (12-14) — 맥락 ＋ 폴더의 '재료 생성' 탭. 사용자가 콘텐츠에 쓸 영상 · 이미지 · 음성을 만드는 창작 영역.
// 생성형 스튜디오 문법: 위 = 프리셋 · 결과 갤러리, 아래 = 떠 있는 프롬프트 바(참고 이미지 · 프롬프트 · 모델 · 비율 · 길이 · 개수 · 생성).
// 텍스트 입력을 줄이려고 맥락에서 짐작한 프롬프트 · 맥락 속 콘텐츠를 참고로 바로 고를 수 있게.
// 결과는 ⤵ 이 자리에 넣기 = 맥락의 그 자리에 걸음으로. 클래스는 mgx- 접두사 (전역 CSS 충돌 방지)
import { useEffect, useRef, useState } from 'react';

const MODES = {
  image: { t: '이미지', models: ['나노바나나', 'Seedream 4.0', 'GPT Image', 'Soul'], ratios: ['1:1', '3:4', '9:16', '16:9'],
    pk: '화풍', presets: [['실사', '📷'], ['필름', '🎞️'], ['일러스트', '🖍️'], ['3D', '🧊'], ['수채화', '🎨'], ['미니어처', '🔍']] },
  video: { t: '영상', models: ['Veo 3', 'Kling 2.5', 'Seedance', 'Hailuo 02'], ratios: ['9:16', '16:9', '1:1'], durs: ['4초', '8초'],
    pk: '카메라', presets: [['크래시 줌', '💥'], ['돌리 인', '🎥'], ['360 회전', '🔄'], ['슬로모션', '🐢'], ['핸드헬드', '🤳'], ['FPV 드론', '🛸']] },
  audio: { t: '음성', models: ['ElevenLabs v3', 'Multilingual v2'], ratios: null,
    pk: '목소리', presets: [['차분한 내레이션', '🎙️'], ['밝은 브이로그', '☀️'], ['속삭이는 ASMR', '🤫'], ['뉴스 톤', '📰']] },
};
const RATIO = { '1:1': 1, '3:4': 4 / 3, '9:16': 16 / 9, '16:9': 9 / 16 };
const bars = seed => Array.from({ length: 36 }, (_, i) => 18 + Math.round(Math.abs(Math.sin(seed * 7.1 + i * 1.7) * 62)));

/* 결과 한 장 — 갤러리와 맥락 걸음(StepView 'gen')이 같이 씀 */
export function GenCard({ mode, img = '✦', bg = 'linear-gradient(160deg,#3a3550,#1c1a26)', hue = 0, ratio = '1:1', dur, preset, voice, seed = 1, prompt, p = 1 }) {
  const busy = p < 1;
  return (
    <div className={'mgx-card mgx-' + mode + (busy ? ' busy' : '')} style={{ aspectRatio: mode === 'audio' ? '16 / 7' : `1 / ${RATIO[ratio] || 1}` }}>
      {mode === 'audio' ? (
        <div className="mgx-wave">
          <b>▶</b>
          <span>{bars(seed).map((h, i) => <i key={i} style={{ height: h + '%', opacity: busy && i / 36 > p ? .2 : 1 }} />)}</span>
          <small>{voice || preset || '내레이션'}</small>
        </div>
      ) : (
        <div className="mgx-pic" style={{ background: bg, filter: `hue-rotate(${hue}deg)` }}>
          <span className={mode === 'video' && !busy ? 'mgx-kb' : ''}>{img}</span>
          {mode === 'video' && <em className="mgx-dur">▶ {dur || '4초'}</em>}
          {preset && <em className="mgx-pre">{preset}</em>}
        </div>
      )}
      {busy && <div className="mgx-busy"><i style={{ width: Math.round(p * 100) + '%' }} /><small>{Math.round(p * 100)}%</small></div>}
      {prompt && !busy && <p className="mgx-cap">{prompt}</p>}
    </div>
  );
}

export default function MatGen({ ctx, onPut }) {
  const [mode, setMode] = useState('video');
  const M = MODES[mode];
  const [model, setModel] = useState({ image: MODES.image.models[0], video: MODES.video.models[0], audio: MODES.audio.models[0] });
  const [ratio, setRatio] = useState({ image: '3:4', video: '9:16' });
  const [dur, setDur] = useState('4초');
  const [preset, setPreset] = useState({});
  const [n, setN] = useState(2);
  const [prompt, setPrompt] = useState('');
  const [ref, setRef] = useState(null); // 맥락 속 콘텐츠를 참고로
  const [menu, setMenu] = useState(null);
  const [jobs, setJobs] = useState([]);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  const refs = (ctx?.steps || []).filter(s => s.v?.img && s.v?.bg);
  const sugg = ctx?.gen || [];
  const base = ref || refs[0]?.v || {};
  const pre = preset[mode];

  const run = () => {
    const t = prompt.trim(); if (!t) return;
    const now = Date.now();
    const made = Array.from({ length: n }, (_, i) => ({
      id: now + '-' + i, mode, prompt: t, model: model[mode], ratio: ratio[mode], dur: mode === 'video' ? dur : null,
      preset: pre, voice: mode === 'audio' ? pre : null, img: base.img, bg: base.bg, hue: i * 28, seed: (now % 97) + i, p: 0,
    }));
    setJobs(j => [...made, ...j]);
    clearInterval(timer.current);
    const t0 = performance.now(), DUR = mode === 'video' ? 3200 : 2200;
    timer.current = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / DUR);
      setJobs(js => js.map(j => (made.some(m => m.id === j.id) ? { ...j, p } : j)));
      if (p >= 1) clearInterval(timer.current);
    }, 60);
  };
  const put = j => onPut({
    id: 'gen' + j.id, s: 'bl', a: `만든 ${MODES[j.mode].t} — ${j.prompt}`, d: `재료 생성 · ${j.model}${j.preset ? ' · ' + j.preset : ''}`,
    v: { k: 'gen', mode: j.mode, img: j.img, bg: j.bg, hue: j.hue, ratio: j.ratio, dur: j.dur, preset: j.preset, voice: j.voice, seed: j.seed, prompt: j.prompt },
  });
  const Pill = ({ k, label, opts, val, set }) => (
    <span className="mgx-pillw">
      <button className={'mgx-pill' + (menu === k ? ' on' : '')} onClick={() => setMenu(m => (m === k ? null : k))}>{label}<b>{val}</b><i>▾</i></button>
      {menu === k && (
        <span className="mgx-menu" role="menu">
          {opts.map(o => <button key={o} role="menuitem" className={o === val ? 'on' : ''} onClick={() => { set(o); setMenu(null); }}>{o}{o === val && <i>✓</i>}</button>)}
        </span>
      )}
    </span>
  );
  const shown = jobs.filter(j => j.mode === mode);

  return (
    <div className="mgx" onPointerDown={e => { if (!e.target.closest('.mgx-pillw, .mgx-refw')) setMenu(null); }}>
      <div className="mgx-top">
        <div className="mgx-modes" role="tablist">
          {Object.entries(MODES).map(([k, m]) => (
            <button key={k} role="tab" aria-selected={mode === k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setMenu(null); }}>{m.t}</button>
          ))}
        </div>
        <span className="mgx-k">{shown.length ? `만든 ${M.t} ${shown.length}개` : `${M.pk}를 고르고 프롬프트를 적어요`}</span>
      </div>

      <div className="mgx-body">
        {/* 프리셋 줄 — 고르면 프롬프트 바에 칩으로 붙음 */}
        <div className="mgx-presets">
          {M.presets.map(([t, ic]) => (
            <button key={t} className={pre === t ? 'on' : ''} onClick={() => setPreset(p => ({ ...p, [mode]: p[mode] === t ? null : t }))}>
              <span>{ic}</span><b>{t}</b>
            </button>
          ))}
        </div>
        {shown.length ? (
          <div className="mgx-grid">
            {shown.map(j => (
              <div key={j.id} className="mgx-cell">
                <GenCard {...j} />
                {j.p >= 1 && <button className="mgx-put" onClick={() => put(j)}>⤵ 이 자리에 넣기</button>}
              </div>
            ))}
          </div>
        ) : (
          <div className="mgx-empty">
            <b>맥락에서 바로 시작하기</b>
            <div className="mgx-sugg">
              {sugg.map(s => <button key={s} onClick={() => setPrompt(s)}>{s}</button>)}
              {!sugg.length && <small>아래에 만들 장면을 적어요</small>}
            </div>
          </div>
        )}
      </div>

      {/* 떠 있는 프롬프트 바 */}
      <div className="mgx-bar">
        <div className="mgx-row">
          <span className="mgx-refw">
            <button className={'mgx-ref' + (ref ? ' has' : '')} onClick={() => setMenu(m => (m === 'ref' ? null : 'ref'))} title="맥락 속 콘텐츠를 참고로"
              style={ref ? { background: ref.bg } : undefined}>{ref ? ref.img : '＋'}</button>
            {menu === 'ref' && (
              <span className="mgx-menu mgx-refs">
                <small>맥락에서 참고 고르기</small>
                {refs.map(s => (
                  <button key={s.id} onClick={() => { setRef(r => (r === s.v ? null : s.v)); setMenu(null); }} className={ref === s.v ? 'on' : ''}>
                    <i style={{ background: s.v.bg }}>{s.v.img}</i><span>{s.a}</span>
                  </button>
                ))}
                {!refs.length && <small>참고할 콘텐츠가 없어요</small>}
              </span>
            )}
          </span>
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={2} spellCheck="false"
            placeholder={mode === 'audio' ? '읽을 문장을 적어요' : '만들 장면을 적어요'}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); run(); } }} />
        </div>
        <div className="mgx-row mgx-opts">
          <Pill k="model" label="" opts={M.models} val={model[mode]} set={v => setModel(m => ({ ...m, [mode]: v }))} />
          {M.ratios && <Pill k="ratio" label="" opts={M.ratios} val={ratio[mode]} set={v => setRatio(r => ({ ...r, [mode]: v }))} />}
          {M.durs && <Pill k="dur" label="" opts={M.durs} val={dur} set={setDur} />}
          {pre && <span className="mgx-chip">{M.pk} · {pre}<button onClick={() => setPreset(p => ({ ...p, [mode]: null }))} aria-label="빼기">×</button></span>}
          <span className="mgx-n">
            <button onClick={() => setN(x => Math.max(1, x - 1))} aria-label="개수 줄이기">−</button>
            <b>{n}/4</b>
            <button onClick={() => setN(x => Math.min(4, x + 1))} aria-label="개수 늘리기">＋</button>
          </span>
          <span className="sp" />
          <button className="mgx-go" disabled={!prompt.trim()} onClick={run}>생성 ✦</button>
        </div>
      </div>
    </div>
  );
}
