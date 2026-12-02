// 버전 2 첫 화면 (2026-12-01): 흰 배경의 아이패드 홈 화면처럼 — 내가 만든 앱들이 아이콘·폴더로 놓여 있음.
// 빈 곳을 끌어 빈칸선언 → '앱만들기' → 의도를 적으면 만들기 흐름으로 넘어감
import { useEffect, useRef, useState } from 'react';
import AppIcon from '../AppIcon/AppIcon';
import { EXPERIENCES } from '../../data/worldmap';
import { startMake } from '../Make/store';
import Slide from '../Slide/Slide';
import { makeLayer } from '../../data/apps';
import './Home.css';

const MINE = [
  { t: '빵메뉴추천', art: 'bread' },
  { t: '내 위치기반 BEST 빵 찾기', art: 'map' },
  ...EXPERIENCES.map(([t, e, bg]) => ({ t, e, bg })),
  // 플레이어블은 폴더로 묶지 않고 하나씩 (2026-12-01)
  { t: '빵 사진 필름 감성', e: '🎞️', bg: '#efe9df' }, { t: '블로거 글투로 리뷰 쓰기', e: '✍️', bg: '#f4efe6' },
  { t: '냉장고 재료로 요리', e: '🧊', bg: '#e6f1f6' }, { t: '내 빵으로 스티커', e: '🌟', bg: '#fff4d6' },
];
const FOLDERS = [
  { t: '빵 앱 도감', items: [['가슴속 3천원', '🐟', '#fde9d7'], ['붕어빵 지도', '🗺️', '#e7f2ea'], ['빵모닝', '☀️', '#fff3cf'], ['빵글', '📝', '#eef0fb'], ['건빵', '🍪', '#f3ead8']] },
];

// 이미지를 넣었을 때 띄우는 앱: 이미지를 받는 앱이 앞, 나머지는 흐리게
const RUN = [
  { t: '빵 사진 필름 감성', e: '🎞️', bg: '#efe9df', pk: 'film', app: 'pl-film', by: '저장한 앱' },
  { t: '내 빵으로 스티커', e: '🌟', bg: '#fff4d6', pk: 'sticker', app: 'pl-sticker', by: '저장한 앱' },
];
const NORUN = [{ t: '빵메뉴추천', art: 'bread' }, { t: '블로거 글투로 리뷰 쓰기', e: '✍️', bg: '#f4efe6' }, { t: '냉장고 재료로 요리', e: '🧊', bg: '#e6f1f6' }, { t: '포르투갈 여행기록', e: '🇵🇹', bg: '#fde7e4' }];

const Icon = ({ a, size = 64 }) => (a.art
  ? <AppIcon art={a.art} size={size} />
  : <span className="hm-ic" style={{ width: size, height: size, background: a.bg, fontSize: size * .5 }}>{a.e}</span>);

export default function Home() {
  const ref = useRef(null);
  const [box, setBox] = useState(null); // 빈칸선언 사각형
  const [step, setStep] = useState(null); // null | 'menu' | 'intent'
  const [folder, setFolder] = useState(null);
  const [bump, setBump] = useState(null);
  const [img, setImg] = useState(null); // 넣은 이미지 (object URL)
  const [vid, setVid] = useState(null); // 넣은 영상 (.mp4 등)
  const [win, setWin] = useState(null); // 실행한 앱 창 { a, layer }
  const fileRef = useRef(null);
  const drag = useRef(null);
  const center = () => { const r = ref.current.getBoundingClientRect(); return { x: r.width / 2 - 170, y: r.height / 2 - 150, w: 340, h: 200 }; };
  const takeImage = f => {
    if (!f) return;
    const isV = f.type?.startsWith('video/') || /\.mp4$/i.test(f.name || '');
    if (!isV && !f.type?.startsWith('image/')) return;
    const url = URL.createObjectURL(f);
    if (isV) { setVid(url); setImg(null); } else { setImg(url); setVid(null); }
    setStep('pick'); setBox(b => b || center());
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: '이미지 넣기', kind: 'make', ctx: 'work' } }));
  };
  const run = a => {
    setWin({ a, layer: { ...makeLayer('playable', { app: a.app, pk: a.pk, title: a.t }), seed: img } });
    setBox(null); setStep(null);
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: `‘${a.t}’ 실행 · 내 이미지로`, kind: 'make', ctx: 'work' } }));
  };
  const now = new Date();
  const date = `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일`;

  useEffect(() => {
    const k = e => { if (e.key === 'Escape') { setBox(null); setStep(null); setFolder(null); setWin(null); } };
    // 복사 · 붙여넣기로 이미지 넣기 (빈칸이 없으면 가운데에 하나 만듦)
    const paste = e => { const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/') || x.type.startsWith('video/')); if (f) { e.preventDefault(); takeImageRef.current(f); } };
    addEventListener('keydown', k); addEventListener('paste', paste);
    return () => { removeEventListener('keydown', k); removeEventListener('paste', paste); };
  }, []);

  const takeImageRef = useRef(takeImage);
  takeImageRef.current = takeImage;
  const down = e => {
    if (e.button !== 0 || e.target.closest('.hm-app, .hm-dock, .hm-box, .hm-folder-open, .hm-win')) return;
    const r = ref.current.getBoundingClientRect();
    drag.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    setBox({ x: drag.current.x, y: drag.current.y, w: 0, h: 0 }); setStep(null); setImg(null); setVid(null);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!drag.current) return;
    const r = ref.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, o = drag.current;
    setBox({ x: Math.min(o.x, x), y: Math.min(o.y, y), w: Math.abs(x - o.x), h: Math.abs(y - o.y) });
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    setBox(b => { if (!b || b.w < 24 || b.h < 24) { setStep(null); return null; } setStep('menu'); return { ...b, w: Math.max(b.w, 260), h: Math.max(b.h, 120) }; });
  };
  const declare = t => {
    const v = t.trim() || '전세계 빵지도';
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: '앱만들기 · ' + v, kind: 'make', ctx: 'work' } }));
    startMake(v);
  };

  return (
    <div className="hm" ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onDragOver={e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); }}
      onDrop={e => { const f = e.dataTransfer.files?.[0]; if (f) { e.preventDefault(); const r = ref.current.getBoundingClientRect(); setBox({ x: e.clientX - r.left - 170, y: e.clientY - r.top - 100, w: 340, h: 200 }); takeImage(f); } }}>
      <input ref={fileRef} type="file" accept="image/*,video/mp4,video/*,.mp4" hidden onChange={e => { takeImage(e.target.files?.[0]); e.target.value = ''; }} />
      <div className="hm-status"><b>{now.toTimeString().slice(0, 5)}</b><span>{date}</span></div>
      <div className="hm-grid">
        {MINE.map(a => (
          <button key={a.t} className={'hm-app' + (bump === a.t ? ' bump' : '')} onClick={() => { setBump(a.t); setTimeout(() => setBump(null), 300); }}>
            <Icon a={a} /><span>{a.t}</span>
          </button>
        ))}
        {FOLDERS.map(f => (
          <button key={f.t} className="hm-app" onClick={() => setFolder(f)}>
            <span className="hm-folder">{f.items.slice(0, 9).map(([t, e, bg]) => <i key={t} style={{ background: bg }}>{e}</i>)}</span><span>{f.t}</span>
          </button>
        ))}
      </div>
      <p className="hm-hint">빈 곳을 끌어 빈칸을 그리면 새 앱을 만들 수 있어요</p>
      <div className="hm-dock">
        {[{ t: '블립', e: '✦', bg: '#111' }, { t: '사진', e: '🌄', bg: '#f1eee8' }, { t: '메모', e: '🗒️', bg: '#fff6d6' }, { t: '지도', art: 'map' }].map(a => (
          <span key={a.t} className="hm-dock-app" title={a.t}>{a.art ? <AppIcon art={a.art} size={52} /> : <span className="hm-ic" style={{ width: 52, height: 52, background: a.bg, color: '#fff', fontSize: 24 }}>{a.e}</span>}</span>
        ))}
      </div>

      {box && (
        <div className="hm-box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
          {step === 'menu' && (
            <div className="hm-chips">
              <button className="on" onClick={() => setStep('intent')}>앱만들기</button>
              <button onClick={() => fileRef.current?.click()}>파일올리기</button>
              <button disabled title="버전 1에서 해요">검색</button>
            </div>
          )}
          {img && <img className="hm-img" src={img} alt="넣은 이미지" />}
          {vid && <video className="hm-img" src={vid} autoPlay muted loop playsInline />}
          {step === 'intent' && (
            <div className="hm-intent">
              <input autoFocus placeholder="무엇을 만들까요?" spellCheck="false" aria-label="만들 것"
                onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) declare(e.currentTarget.value); }} />
              <small>예: 전세계 빵지도 · Enter</small>
            </div>
          )}
        </div>
      )}

      {box && step === 'pick' && vid && (
        <div className="hm-pick" style={{ left: Math.min(box.x + box.w + 14, (ref.current?.clientWidth || 1200) - 330), top: Math.max(60, box.y) }} onPointerDown={e => e.stopPropagation()}>
          <b>어떤 앱을 실행시킬까요?</b>
          <span className="hm-sub">내 영상을 넣어 바로 작업해요</span>
          <div className="hm-pick-grid">
            <button className="hm-app" onClick={() => { const v = vid; setBox(null); setStep(null); setVid(null); dispatchEvent(new CustomEvent('blip:act', { detail: { label: '영상 넣기 · 블립 릴스 편집기', kind: 'make', ctx: 'work' } })); startMake('블립 릴스 편집기', { video: v }); }}>
              <span className="hm-ic" style={{ width: 56, height: 56, background: '#1d1d1f', fontSize: 26 }}>🎬</span><span>블립 릴스 편집기</span></button>
            {[...RUN, ...NORUN].map(a => <span key={a.t} className="hm-app off" title="영상을 받지 않는 앱이에요"><Icon a={a} size={56} /><span>{a.t}</span></span>)}
          </div>
        </div>
      )}
      {box && step === 'pick' && img && (
        <div className="hm-pick" style={{ left: Math.min(box.x + box.w + 14, (ref.current?.clientWidth || 1200) - 330), top: Math.max(60, box.y) }} onPointerDown={e => e.stopPropagation()}>
          <b>어떤 앱을 실행시킬까요?</b>
          <span className="hm-sub">내 이미지를 넣어 바로 작업해요</span>
          <div className="hm-pick-grid">
            {RUN.map(a => <button key={a.t} className="hm-app" onClick={() => run(a)}><Icon a={a} size={56} /><span>{a.t}</span></button>)}
            {NORUN.map(a => <span key={a.t} className="hm-app off" title="이미지를 받지 않는 앱이에요"><Icon a={a} size={56} /><span>{a.t}</span></span>)}
          </div>
        </div>
      )}

      {win && (
        <div className="hm-win-back" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setWin(null); }}>
          <div className="hm-win" role="dialog" aria-label={win.a.t}>
            <div className="hm-win-h"><Icon a={win.a} size={22} /><b>{win.a.t}</b><span className="hm-sub">내 이미지로 실행 중</span><button onClick={() => setWin(null)} aria-label="닫기">×</button></div>
            <div className="hm-win-body"><div className="hm-win-scale"><Slide layer={win.layer} play /></div></div>
          </div>
        </div>
      )}

      {folder && (
        <div className="hm-folder-open" onClick={e => { if (e.target === e.currentTarget) setFolder(null); }}>
          <b>{folder.t}</b>
          <div className="hm-folder-grid">
            {folder.items.map(([t, e, bg]) => <span key={t} className="hm-app"><span className="hm-ic" style={{ width: 64, height: 64, background: bg, fontSize: 32 }}>{e}</span><span>{t}</span></span>)}
          </div>
        </div>
      )}
    </div>
  );
}
