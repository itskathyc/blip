import { useEffect, useRef, useState } from 'react';
import Slide from '../Slide/Slide';
import EditSurface from '../Edit/EditSurface';
import './Canvas.css';

// 오른쪽 생산 영역 = 캔버스 하나 (피그마처럼). 모드 구분 없음 — 확대 · 축소로 포커싱.
//   스페이스 + 끌기 = 화면 이동 · 그냥 빈 곳을 끌면 = 빈칸 선언 (영역을 그리면 → 레이어추가 · 드로잉키드 · 텍스트 · 새로만들기)
//   장(프레임): 한 번 누르면 선택(끌어서 옮김), 선택한 장은 그 자리에서 바로 편집(피드에서 하던 그대로),
//   두 번 누르면 가득 보기, 오른쪽 아래 모서리를 잡아당기면 크기 조절.
//   장을 꾹(0.45초) 누르면 들려서 → 아래 발행 줄의 칸에 끌어다 담는다 (발행 줄은 캔버스와 별개).
//   ⌘휠 = 줌 · ⌘D 복제 · ⌘C/⌘V 복사 · ⌥+화살표 = 그 방향으로 격자 복제
const W = 390, H = 488;
// 의도 선언 (위브 데모에서 가져온 개념, 2026-11-30): 콘텐츠를 '내가 원하는 대로 바꾸는' 선언.
//   사진을 올리면 미리 적힌 의도 알약이 함께 나타나고, 알약을 사진 위에 끌어다 놓으면 결과가 생긴다.
//   결과 이미지는 AI 편집(gpt-image-2.5)으로 미리 만들어 둔 것 — 시연 결과임을 배지로 표기.
const INTENT_TEXT = '사람 손에 있는 빵을 누끼 따서, 손 때문에 가려진 빵 표면을 채워 넣어 줘';
const INTENT_RESULT = '/intent-baguette.png';

export default function Canvas({ layers, pos, setPos, onAdd, onDup, onPub, onAct, onRemove, onDeclare, onSelectIndex, focus, edit, editSel, pieceWiggle, onPick, onRename, pubOrder, onPubToggle }) {
  const [naming, setNaming] = useState(null); // 이름을 고치는 중인 장 (이름표 두 번 누르기)
  const box = useRef(null);
  const [view, setView] = useState({ x: 70, y: 30, z: .42 });
  const [selId, setSelId] = useState(null);
  const [panKey, setPanKey] = useState(false); // 스페이스를 누르는 동안만 = 화면 이동
  const [marq, setMarq] = useState(null); // 끌어서 그리는 중인 빈칸
  const [decl, setDecl] = useState(null); // 그려 둔 빈칸 (선언 카드가 붙음)
  const [items, setItems] = useState([]); // 캔버스 위의 글 · 드로잉 (장이 아닌 것)
  const [pubDrag, setPubDrag] = useState(null); // 꾹 눌러 든 장 (발행 줄로 끌고 가는 중)
  const selRef = useRef(null); selRef.current = selId;
  const itemsRef = useRef(items); itemsRef.current = items;
  const fileRef = useRef(null); // 사진 올리기 (빈칸 선언의 '사진')
  const photoAt = useRef(null); // 사진이 놓일 자리 (선언한 빈칸)
  const panRef = useRef(false); // 키 핸들러가 직접 세움 — setState 렌더를 기다리면 '누르자마자 끌기'에서 늦음
  const viewRef = useRef(view); viewRef.current = view;
  const posRef = useRef(pos); posRef.current = pos;
  const focusedTxt = useRef(new Set()); // 새 텍스트에 커서를 한 번만

  // 아직 자리가 없는 장은 격자로
  useEffect(() => {
    const miss = layers.filter(l => !pos[l.id]);
    if (!miss.length) return;
    setPos(p => {
      const n = { ...p };
      let i = Object.keys(p).length;
      miss.forEach(l => { n[l.id] = { x: (i % 3) * (W + 90), y: Math.floor(i / 3) * (H + 120), s: 1 }; i += 1; });
      return n;
    });
  }, [layers, pos, setPos]);

  const centerAt = (p, z0) => {
    const r = box.current?.getBoundingClientRect();
    if (!p || !r) return;
    const s = p.s || 1;
    const z = z0 ?? viewRef.current.z;
    setView({ z, x: (r.width - W * s * z) / 2 - p.x * z, y: (r.height - H * s * z) / 2 - p.y * z });
  };
  const center = (id, z0) => centerAt(posRef.current[id], z0);
  const fitZ = s => {
    const r = box.current.getBoundingClientRect();
    return Math.min(1.4, (r.height - 90) / (H * s), (r.width - 90) / (W * s));
  };
  // 아래 슬라이더에서 장을 고르면: 그 프레임을 선택하고 가운데로
  useEffect(() => {
    if (!focus?.id) return;
    setSelId(focus.id);
    center(focus.id);
  }, [focus?.tick]); // eslint-disable-line react-hooks/exhaustive-deps -- 슬라이더에서 고를 때만

  // 빈 곳 끌기: 스페이스를 누르고 있으면 화면 이동, 아니면 빈칸 선언(영역 그리기)
  const down = e => {
    if (e.button !== 0) return;
    const v = viewRef.current;
    // 스페이스를 누른 동안: 어디서 끌어도 오직 화면 이동 (빈칸 선언 · 프레임 이동 없음, 선택은 그대로)
    if (panRef.current) {
      if (e.target.closest('.cv-zoom')) return;
      e.preventDefault();
      const s = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y };
      const move = ev => setView(w => ({ ...w, x: s.vx + ev.clientX - s.x, y: s.vy + ev.clientY - s.y }));
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
      return;
    }
    if (e.target.closest('.cv-frame, .cv-zoom, .cv-dec-card, .cv-item, input, button')) return;
    setSelId(null); setDecl(null);
    const r = box.current.getBoundingClientRect();
    const w0 = { x: (e.clientX - r.left - v.x) / v.z, y: (e.clientY - r.top - v.y) / v.z };
    let rect = null;
    const move = ev => {
      if (!rect && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return;
      const wx = (ev.clientX - r.left - v.x) / v.z, wy = (ev.clientY - r.top - v.y) / v.z;
      rect = { x: Math.min(w0.x, wx), y: Math.min(w0.y, wy), w: Math.abs(wx - w0.x), h: Math.abs(wy - w0.y) };
      setMarq(rect);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      setMarq(null);
      if (rect && rect.w * viewRef.current.z > 24 && rect.h * viewRef.current.z > 18) {
        setDecl(rect); // 파일 탐색기는 자동으로 열지 않음 — 선언 카드의 '파일업로드'를 눌렀을 때만
      }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  const wheel = e => {
    const v = viewRef.current;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const r = box.current.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      const nz = Math.min(4, Math.max(.1, v.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
      const k = nz / v.z;
      setView({ z: nz, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
      return;
    }
    // 선택한 장 안의 스크롤(웹처럼 생긴 페이지)은 그대로 — 그 밖에선 휠 = 캔버스 이동
    if (e.target.closest('[data-scroll], .cv-dec-card')) return;
    e.preventDefault();
    setView({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const fit = () => {
    const r = box.current.getBoundingClientRect();
    const xs = layers.map(l => pos[l.id]?.x || 0), ys = layers.map(l => pos[l.id]?.y || 0);
    if (!xs.length) return;
    const bw = Math.max(...xs) + W + 90 - Math.min(...xs), bh = Math.max(...ys) + H + 120 - Math.min(...ys);
    const z = Math.min(1.5, (r.width - 80) / bw, (r.height - 80) / bh);
    setView({ z, x: 40 - Math.min(...xs) * z, y: 40 - Math.min(...ys) * z });
  };

  // 프레임: 끌면 옮김 · 꾹(0.45초) 누르면 들려서 아래 발행 줄에 담을 수 있음
  const grab = (e, id, n) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (selRef.current !== id) { setSelId(id); onSelectIndex?.(id); }
    const p0 = posRef.current[id] || { x: 0, y: 0, s: 1 };
    const s = { x: e.clientX, y: e.clientY, px: p0.x, py: p0.y, moved: false, pub: false };
    const hold = setTimeout(() => {
      if (s.moved) return;
      s.pub = true;
      setPubDrag({ id, n, x: e.clientX, y: e.clientY });
      document.body.classList.add('pub-aim');
    }, 450);
    const move = ev => {
      if (s.pub) { setPubDrag(d => (d ? { ...d, x: ev.clientX, y: ev.clientY } : d)); return; }
      if (!s.moved && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 4) return;
      s.moved = true; clearTimeout(hold);
      const dx = (ev.clientX - s.x) / viewRef.current.z, dy = (ev.clientY - s.y) / viewRef.current.z;
      setPos(p => ({ ...p, [id]: { ...p[id], x: s.px + dx, y: s.py + dy } }));
    };
    const up = ev => {
      clearTimeout(hold);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (!s.pub) {
        // 장을 그냥 끌어 아래 발행 줄 위에 놓아도 담김(복사) — 장은 원래 자리로 되돌아감
        if (!s.moved) return;
        const under = document.elementsFromPoint(ev.clientX, ev.clientY);
        const slot = under.map(x => x.closest?.('[data-slot]')).find(Boolean);
        if (slot || under.some(x => x.closest?.('.slider'))) {
          onPub?.(id, slot ? +slot.dataset.slot : null);
          setPos(pp => ({ ...pp, [id]: { ...pp[id], x: s.px, y: s.py } }));
        }
        return;
      }
      setPubDrag(null);
      document.body.classList.remove('pub-aim');
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const slot = el?.closest?.('[data-slot]');
      if (slot) onPub?.(id, +slot.dataset.slot);
      else if (el?.closest?.('.slider')) onPub?.(id, null);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  const frameDown = (e, id, n) => {
    if (selRef.current === id) { e.stopPropagation(); return; } // 선택된 장: 안의 내용과 바로 상호작용
    const pcEl = e.target.closest?.('[data-piece]');
    if (pcEl) { pieceGrab(e, id, pcEl.dataset.piece); return; } // 조각은 장을 선택하지 않아도 바로 끌어 빼냄
    grab(e, id, n);
  };
  // 선택 안 된 장 안의 조각 끌기: 장 밖에 놓으면 떠 있는 아이템으로 (조각은 어디에도 갇히지 않음)
  const pieceGrab = (e, layerId, pieceId) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const pc = layers.find(x => x.id === layerId)?.pieces?.find(q => q.id === pieceId);
    if (!pc) { grab(e, layerId); return; }
    const s0 = { x: e.clientX, y: e.clientY, moved: false };
    const k = ((posRef.current[layerId] || {}).s || 1) * viewRef.current.z; // 화면 px → 장 좌표
    const move = ev => {
      if (!s0.moved && Math.hypot(ev.clientX - s0.x, ev.clientY - s0.y) < 4) return;
      s0.moved = true;
      edit.movePiece(layerId, pieceId, pc.x + (ev.clientX - s0.x) / k, pc.y + (ev.clientY - s0.y) / k);
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (!s0.moved) { setSelId(layerId); onSelectIndex?.(layerId); return; } // 그냥 누르면 = 그 장 선택
      const fr = box.current?.querySelector(`.cv-frame[data-layer="${CSS.escape(layerId)}"]`)?.getBoundingClientRect();
      if (fr && (ev.clientX < fr.left || ev.clientX > fr.right || ev.clientY < fr.top || ev.clientY > fr.bottom)) {
        dispatchEvent(new CustomEvent('blip:unpin', { detail: { layerId, piece: pieceId, x: ev.clientX, y: ev.clientY } }));
      }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  // 두 번 누르면: 그 장이 화면에 가득 (포커싱)
  const zoomTo = id => {
    setSelId(id); onSelectIndex?.(id);
    center(id, fitZ(posRef.current[id]?.s || 1));
  };
  // 오른쪽 아래 모서리를 잡아당기면 크기 조절
  const rsz = (e, id) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const s0 = (posRef.current[id] || {}).s || 1;
    const s = { x: e.clientX, y: e.clientY };
    const move = ev => {
      const d = ((ev.clientX - s.x) + (ev.clientY - s.y)) / 2 / viewRef.current.z;
      const ns = Math.min(3, Math.max(.3, (W * s0 + d) / W));
      setPos(ps => ({ ...ps, [id]: { ...ps[id], s: ns } }));
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  // 빈칸 선언의 제안들
  const scaleOf = () => Math.min(2, Math.max(.3, decl.w / W));
  const addLayerHere = () => {
    const id = onAdd({ x: decl.x, y: decl.y, s: scaleOf() });
    if (id) setSelId(id);
    setDecl(null);
  };
  const makeNewHere = () => {
    const s = scaleOf();
    const id = onAdd({ x: decl.x, y: decl.y, s });
    if (id) { setSelId(id); centerAt({ x: decl.x, y: decl.y, s }, fitZ(s)); }
    setDecl(null);
  };
  const addTextHere = () => {
    setItems(a => [...a, { id: 't' + Date.now(), t: 'text', x: decl.x, y: decl.y, w: Math.max(decl.w, 140) }]);
    onAct?.('텍스트 · 추가');
    setDecl(null);
  };
  // 프롬프트: 내가 직접 쓰는 알약 — 다 쓰면(Enter) 끌어서 사진 위에 놓을 수 있음 (미리 적힌 의도 알약과 같은 쓰임)
  const addPromptHere = () => {
    setItems(a => [...a, { id: 'i' + Date.now(), t: 'intent', text: '', editing: true, x: decl.x, y: decl.y }]);
    onAct?.('프롬프트 · 추가');
    setDecl(null);
  };
  const promptDone = (id, v) => {
    const t = v.trim();
    setItems(a => (t ? a.map(x => (x.id === id ? { ...x, text: t, editing: false } : x)) : a.filter(x => x.id !== id || x.text)
      .map(x => (x.id === id ? { ...x, editing: false } : x))));
  };
  const addDrawHere = () => {
    setItems(a => [...a, { id: 'd' + Date.now(), t: 'draw', x: decl.x, y: decl.y, w: Math.max(decl.w, 180), h: Math.max(decl.h, 130), strokes: [] }]);
    onAct?.('드로잉 · 시작');
    setDecl(null);
  };
  // 사진: 파일을 고르면 그 자리에 사진이 놓이고, 미리 적힌 의도 알약이 함께 나타난다
  const addPhotoHere = () => {
    photoAt.current = { x: decl.x, y: decl.y, w: Math.max(decl.w, 230) };
    fileRef.current?.click();
    setDecl(null);
  };
  const onPhotoFile = e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    const at = photoAt.current;
    if (!f || !at) return;
    const rd = new FileReader();
    rd.onload = () => {
      const hasPill = itemsRef.current.some(x => x.t === 'intent');
      setItems(a => [...a,
        { id: 'p' + Date.now(), t: 'photo', src: rd.result, x: at.x, y: at.y, w: at.w },
        ...(hasPill ? [] : [{ id: 'i' + Date.now(), t: 'intent', x: at.x, y: at.y - 64 }]),
      ]);
      setDecl(null); // 사진을 골랐으면 선언 카드는 닫힘
      onAct?.('사진 · 올림');
    };
    rd.readAsDataURL(f);
  };
  // 의도 알약: 끌어서 사진 위에 놓으면 결과 사진이 옆에 생긴다 (알약은 닳지 않음 — 재사용)
  const intentDrag = (e, id) => {
    if (e.button !== 0) return;
    e.stopPropagation(); e.preventDefault();
    const it = items.find(x => x.id === id);
    if (!it) return;
    const s = { x: e.clientX, y: e.clientY, ix: it.x, iy: it.y, moved: false };
    const move = ev => {
      if (!s.moved && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 4) return;
      s.moved = true;
      const dx = (ev.clientX - s.x) / viewRef.current.z, dy = (ev.clientY - s.y) / viewRef.current.z;
      setItems(a => a.map(x => (x.id === id ? { ...x, x: s.ix + dx, y: s.iy + dy } : x)));
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (!s.moved) return;
      const phEl = document.elementsFromPoint(ev.clientX, ev.clientY)
        .map(x => x.closest?.('.cv-photo:not([data-made])')).find(Boolean);
      const ph = phEl && itemsRef.current.find(x => x.id === phEl.dataset.item);
      if (!ph) return;
      const k = itemsRef.current.filter(x => x.made).length; // 반복 적용은 어긋나게 쌓임
      setItems(a => a
        .map(x => (x.id === id ? { ...x, x: ph.x, y: ph.y - 64 } : x)) // 알약은 사진 위쪽으로 비켜남 (재사용 가능)
        .concat({ id: 'p' + Date.now(), t: 'photo', src: INTENT_RESULT, made: true, x: ph.x + ph.w + 40 + k * 26, y: ph.y + k * 26, w: ph.w }));
      onAct?.(it.text != null ? '프롬프트 · 적용' : '의도 · 누끼 적용');
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  // 글 · 드로잉 옮기기 (⠿ 잡고)
  const moveItem = (e, id) => {
    if (e.button !== 0) return;
    e.stopPropagation(); e.preventDefault();
    const it = items.find(x => x.id === id);
    if (!it) return;
    const s = { x: e.clientX, y: e.clientY, ix: it.x, iy: it.y };
    const move = ev => {
      const dx = (ev.clientX - s.x) / viewRef.current.z, dy = (ev.clientY - s.y) / viewRef.current.z;
      setItems(a => a.map(x => (x.id === id ? { ...x, x: s.ix + dx, y: s.iy + dy } : x)));
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  // 드로잉키드: 패드 안에서 그리기
  const draw = (e, id) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    const z = viewRef.current.z;
    let pts = `${(e.clientX - r.left) / z},${(e.clientY - r.top) / z}`;
    setItems(a => a.map(x => (x.id === id ? { ...x, strokes: [...x.strokes, pts] } : x)));
    const move = ev => {
      pts += ` ${(ev.clientX - r.left) / z},${(ev.clientY - r.top) / z}`;
      setItems(a => a.map(x => (x.id === id ? { ...x, strokes: [...x.strokes.slice(0, -1), pts] } : x)));
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  // 단축키: 스페이스(누르는 동안) 화면 이동 · ⌘D 복제 · ⌘C/⌘V 복사 · ⌥+화살표 격자 복제 · +/- 줌 · 0 전체 보기
  const clip = useRef(null);
  useEffect(() => {
    // 스페이스는 캡처 단계에서 항상 추적 — 포커스가 입력창에 있어도, 안쪽에서 이벤트를 삼켜도 놓치지 않게
    const space = e => {
      if (e.key !== ' ') return;
      if (!e.target.closest?.('input, textarea, [contenteditable="true"]')) e.preventDefault(); // 글 쓰는 중엔 띄어쓰기 그대로
      panRef.current = true; // 즉시 — 누르자마자 끌어도 팬
      setPanKey(true);
    };
    const key = e => {
      if (e.key === ' ' || e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      const id = selRef.current;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 'd' && id) { e.preventDefault(); onDup(id, 40, 40); }
      else if (mod && e.key === 'c' && id) { clip.current = id; }
      else if (mod && e.key === 'v' && clip.current) { e.preventDefault(); onDup(clip.current, 60, 60); }
      else if (e.altKey && e.key.startsWith('Arrow') && id) {
        e.preventDefault();
        const d = { ArrowRight: [W + 60, 0], ArrowLeft: [-(W + 60), 0], ArrowDown: [0, H + 90], ArrowUp: [0, -(H + 90)] }[e.key];
        onDup(id, d[0], d[1]);
      } else if (e.key === '=' || e.key === '+') setView(v => ({ ...v, z: Math.min(4, v.z * 1.2) }));
      else if (e.key === '-' && !mod) setView(v => ({ ...v, z: Math.max(.1, v.z / 1.2) }));
      else if (e.key === '0' && !mod) fit();
      else if (e.key === 'Escape') { setSelId(null); setDecl(null); }
    };
    const unkey = e => { if (e.key === ' ') { panRef.current = false; setPanKey(false); } };
    const blur = () => { panRef.current = false; setPanKey(false); };
    addEventListener('keydown', space, true);
    addEventListener('keydown', key);
    addEventListener('keyup', unkey, true);
    addEventListener('blur', blur);
    return () => { removeEventListener('keydown', space, true); removeEventListener('keydown', key); removeEventListener('keyup', unkey, true); removeEventListener('blur', blur); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 전역 단축키 한 번만

  return (
    <div className={'cv' + (panKey ? ' pan' : '')} ref={box} onPointerDown={down}>
      <div className="cv-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
        {layers.map((l, i) => {
          const p = pos[l.id] || { x: 0, y: 0, s: 1 };
          const on = selId === l.id;
          return (
            <div key={l.id} className={'cv-frame' + (on ? ' on' : '') + (pubDrag?.id === l.id ? ' lift' : '')} data-layer={l.id}
              style={{ left: p.x, top: p.y, width: W * (p.s || 1), height: H * (p.s || 1) }}
              onPointerDown={e => frameDown(e, l.id, i + 1)} onDoubleClick={() => zoomTo(l.id)}>
              {/* 이름표 (피그마 프레임 라벨): 선택된 장도 이걸 잡아 옮기고, 꾹 누르면 발행 줄로 */}
              {/* 이름표 두 번 누르기 = 이름 고치기 (Enter · 바깥 누르기 = 저장, Esc = 그대로). 비우면 다시 '장 n' */}
              {naming === l.id
                ? <input className="cv-tag cv-tag-in" autoFocus defaultValue={l.name || ''} placeholder={'장 ' + (i + 1)} spellCheck="false"
                    onPointerDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}
                    onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur(); if (e.key === 'Escape') setNaming(null); }}
                    onBlur={e => { if (naming === l.id) onRename?.(l.id, e.currentTarget.value.trim()); setNaming(null); }} />
                : <span className="cv-tag" onPointerDown={e => grab(e, l.id, i + 1)} onDoubleClick={e => { e.stopPropagation(); setNaming(l.id); }} title="두 번 눌러 이름 바꾸기">{l.name || '장 ' + (i + 1)}</span>}
              {/* 발행 표기 (슬라이더 대신, 2026-11-30): 켜면 출력 순서가 붙고 그 순서대로 발행 */}
              {onPubToggle && (() => {
                const pi = (pubOrder || []).indexOf(l.id);
                return (
                  <button className={'cv-pub' + (pi >= 0 ? ' on' : '')} onPointerDown={e => e.stopPropagation()}
                    onClick={() => onPubToggle(l.id)} title={pi >= 0 ? '출력에서 빼기' : '발행에 담기'}>
                    {pi >= 0 ? '출력 ' + (pi + 1) : <><i />발행</>}
                  </button>
                );
              })()}
              <div className={'cv-scale' + (on ? ' live' : '')} style={{ transform: `scale(${p.s || 1})` }}
                data-declare={on && l.kind === 'blank' ? '' : undefined}
                data-empty={on && l.kind === 'blank' && !l.pieces?.length ? l.id : undefined}>
                {on
                  ? (
                    /* 선택한 장 = 그 자리에서 바로 편집 (피드에서 하던 그대로) */
                    <EditSurface layer={l} edit={edit} wiggle={pieceWiggle === l.id}>
                      <Slide layer={l} interactive play sel={editSel?.layerId === l.id ? editSel.key : null}
                        wiggle={pieceWiggle === l.id} onPick={k => onPick(l.id, k)} />
                    </EditSurface>
                  )
                  : <Slide layer={l} />}
              </div>
              {/* 오른쪽 아래 모서리 = 크기 조절 · 오른쪽 위 − = 이 장 삭제 */}
              {on && <span className="cv-rsz" onPointerDown={e => rsz(e, l.id)} title="잡아당겨 크기 조절" aria-label="크기 조절" />}
              {on && <button className="cv-del" onPointerDown={e => e.stopPropagation()} onClick={() => onRemove?.(l.id)} title="이 장 삭제" aria-label="이 장 삭제">×</button>}
            </div>
          );
        })}
        {/* 캔버스 위의 글 · 드로잉 · 사진 · 의도 (장이 아닌 것 — ⠿ 잡고 옮기고, ×로 지움) */}
        {items.map(it => {
          if (it.t === 'intent' && it.editing) {
            return (
              <div key={it.id} className="cv-item cv-intent editing" style={{ left: it.x, top: it.y }} onPointerDown={e => e.stopPropagation()}>
                <i>프롬프트</i>
                <input autoFocus defaultValue={it.text} placeholder="프롬프트를 쓰세요" aria-label="프롬프트"
                  onKeyDown={e => { if (e.key === 'Escape' || (e.key === 'Enter' && !e.nativeEvent.isComposing)) { e.preventDefault(); e.currentTarget.blur(); } }}
                  onBlur={e => promptDone(it.id, e.currentTarget.value)} />
              </div>
            );
          }
          if (it.t === 'intent') {
            return (
              <button key={it.id} className="cv-item cv-intent" style={{ left: it.x, top: it.y }}
                onPointerDown={e => intentDrag(e, it.id)} onDoubleClick={() => it.text != null && setItems(a => a.map(x => (x.id === it.id ? { ...x, editing: true } : x)))}
                title={it.text != null ? '끌어서 사진 위에 놓기 · 두 번 눌러 고치기' : '끌어서 사진 위에 놓기'}>
                <i>{it.text != null ? '프롬프트' : '의도'}</i><span>{it.text ?? INTENT_TEXT}</span>
              </button>
            );
          }
          if (it.t === 'photo') {
            return (
              <div key={it.id} className="cv-item cv-photo" data-item={it.id} data-made={it.made ? '' : undefined}
                style={{ left: it.x, top: it.y, width: it.w }}>
                <span className="cv-grip" onPointerDown={e => moveItem(e, it.id)} title="잡아서 옮기기">⠿</span>
                <button className="cv-item-x" onClick={() => setItems(a => a.filter(x => x.id !== it.id))} aria-label="지우기">×</button>
                <img src={it.src} alt={it.made ? '의도 적용 결과' : '올린 사진'} draggable="false" />
                {it.made && <span className="cv-ph-badge">의도 적용 · 시연 결과</span>}
              </div>
            );
          }
          return (
          <div key={it.id} className={'cv-item cv-' + it.t} style={{ left: it.x, top: it.y, ...(it.t === 'draw' ? { width: it.w, height: it.h } : { minWidth: it.w }) }}>
            <span className="cv-grip" onPointerDown={e => moveItem(e, it.id)} title="잡아서 옮기기">⠿</span>
            <button className="cv-item-x" onClick={() => setItems(a => a.filter(x => x.id !== it.id))} aria-label="지우기">×</button>
            {it.t === 'text'
              ? (
                <div className="cv-txt-body" contentEditable suppressContentEditableWarning data-ph="글을 쓰세요"
                  onPointerDown={e => e.stopPropagation()}
                  ref={el => { if (el && !focusedTxt.current.has(it.id)) { focusedTxt.current.add(it.id); setTimeout(() => el.focus(), 0); } }} />
              )
              : (
                <svg width={it.w} height={it.h} onPointerDown={e => draw(e, it.id)}>
                  {it.strokes.map((s, i) => (
                    <polyline key={i} points={s} fill="none" stroke="#1d1d1f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                </svg>
              )}
          </div>
          );
        })}
        {/* 끌어서 그리는 중인 빈칸 · 그려 둔 빈칸 */}
        {marq && <div className="cv-marq" style={{ left: marq.x, top: marq.y, width: marq.w, height: marq.h }} />}
        {decl && <div className="cv-dec-rect" style={{ left: decl.x, top: decl.y, width: decl.w, height: decl.h }} />}
      </div>
      {/* 빈칸 선언 카드: 그린 영역 바로 아래 (화면 크기 그대로 — 줌과 무관하게 읽힘) */}
      {decl && (
        <div className="cv-dec-card" style={{ left: decl.x * view.z + view.x, top: (decl.y + decl.h) * view.z + view.y + 8 }}
          onPointerDown={e => e.stopPropagation()}>
          <b>여기에 무엇을 둘까요?</b>
          {/* 절충안 (2026-11-27): 이 카드가 곧 빈칸 선언 — 아래 제안을 고르거나, 무엇이든 적고 Enter */}
          <input className="cv-dec-in" autoFocus placeholder="무엇이든 적고 Enter (빈칸 선언)" spellCheck="false" aria-label="빈칸 선언 입력"
            onKeyDown={e => {
              if (e.key === 'Escape') { setDecl(null); return; }
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              const q = e.currentTarget.value.trim();
              if (!q) return;
              onDeclare?.(q);
              setDecl(null);
            }} />
          <div className="cv-dec-chips">
            <button onClick={addLayerHere}>레이어추가</button>
            <button onClick={addPhotoHere}>파일업로드</button>
            <button onClick={addPromptHere}>프롬프트</button>
            <button onClick={addDrawHere}>드로잉키드</button>
            <button onClick={addTextHere}>텍스트</button>
            <button onClick={makeNewHere}>새로만들기</button>
          </div>
          <button className="cv-dec-x" onClick={() => setDecl(null)} aria-label="닫기">×</button>
        </div>
      )}
      {/* 사진 올리기 (빈칸 선언의 '파일업로드' 칩) */}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhotoFile} aria-label="사진 올리기" />
      {/* 꾹 눌러 든 장: 발행 줄로 끌고 가는 중 */}
      {pubDrag && <div className="cv-pubghost" style={{ left: pubDrag.x, top: pubDrag.y }}>{layers.find(x => x.id === pubDrag.id)?.name || '장 ' + pubDrag.n} · 아래 발행 줄에 놓기</div>}
      {/* 줌 바는 뺌 (2026-11-27) — 줌은 ⌘휠 · +/− 키 · 0(전체 보기) */}
    </div>
  );
}
