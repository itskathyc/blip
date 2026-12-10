import { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import StoryStrip from './components/StoryStrip/StoryStrip';
import Viewer from './components/Viewer/Viewer';
import Carousel from './components/Carousel/Carousel';
import LayerSlider from './components/LayerSlider/LayerSlider';
import BlankDeclare from './components/BlankDeclare/BlankDeclare';
import TearSurface from './components/Edit/TearSurface';
import ImportModal from './components/Import/ImportModal';
import GptPanel from './components/Gpt/GptPanel';
import { KIT_COLORS } from './components/BlankDeclare/kit';
import { BREADS } from './data/breads';
import { AIG_APP } from './data/aiglass';
import { DBTN_APP, remixPiece } from './data/designButtons';
import { PLAY_APPS, PLAY_KEYS } from './data/playable';
import { BAPPS_APP } from './data/bapps';
import { isMapShop, MAPSHOP_APP } from './data/mapShop';
import CardHead from './components/Viewer/CardHead';
import AskModal from './components/Import/AskModal';
import HowTo from './components/HowTo/HowTo';
import Trail from './components/Trail/Trail';
import WorkHistory from './components/WorkHistory/WorkHistory';
import { isWorldMap, experiencePieces } from './data/worldmap';
import { expApp, expId } from './data/experiences';
import { seedApps, makeNewBoard, makeLayer, NEXT_KIND, matchScore } from './data/apps';
import { WEB, MENU_COLOR } from './data/web';
import { PRIMARY, PRIMARY_LABEL, matchUrls } from './data/blog';
import { STARTERS, topicOf } from './data/starters';
import { makeCriterion, nextTemplates, splitBy, traitOfPiece } from './data/criteria';
import { suggestNext } from './data/suggest';
import { RELATED, NEXT_OF } from './data/related';
import MakeLeft from './components/Make/MakeLeft';
import MakeBoard from './components/Make/MakeBoard';
import { useMake, startMake, coverList } from './components/Make/store';
import { FOUND, FOUND_NEXT, SEED_TURNS, START_TURN, ctxOf } from './data/found';
import FlowStrip from './components/FlowStrip/FlowStrip';
import Slide, { Piece } from './components/Slide/Slide';
import BlipHistory from './components/BlipHistory/BlipHistory';
import Stash from './components/Stash/Stash';
import TextThrow from './components/Edit/TextThrow';
import { TRIP, TRIP_NEXT, DAIN_TASTE, detailApp } from './data/trip';
import { CELEB_BAKERIES, isCeleb } from './data/celebMap';
import { findPlace } from './components/Map/places';
import { isNear, nearPage } from './data/near';
import { topicOf as refineTopic } from './data/refine';
import { isKarinaFood } from './data/karina';
import { isTrips, TRIPS_APP } from './data/trips';
import { PRODUCTS } from './data/looks';
import MiniWin from './components/MiniWin/MiniWin';
import ProjectsPanel from './components/Projects/ProjectsPanel';
import Canvas from './components/Canvas/Canvas';
import { projectLayers } from './data/projects';
import './App.css';

// 콘텐츠 틀 크기 (Publish 메뉴 맨 위 아이콘)
const ic = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const SIZES = [
  { k: 'web', label: '웹', w: 1920, h: 1080, svg: ic('<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8.5 20h7M12 16.5V20"/>') },
  { k: 'mobile', label: '모바일', w: 390, h: 488, // 모바일 = 지금 카드 크기 그대로 (더 길어지지 않음)
    svg: ic('<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>') },
  { k: 'tablet', label: '태블릿', w: 820, h: 1180, svg: ic('<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M11 18.5h2"/>') }
];
const webBoard = w => ({ id: 'web:' + w.t, title: w.t, mine: false, color: MENU_COLOR[w.m], layers: [{ id: 'web:' + w.t, kind: 'web', w }] });
const postLayer = p => ({ id: 'post:' + p.id, kind: 'post', post: p });
// 불러온 블로그 글 묶음: 위 띠에는 이것 하나만, 누르면 둘째 칸에 글들이 펼쳐짐
const BUNDLE = 'bundle:today';
const bundleCover = posts => ({
  id: BUNDLE, kind: 'card', color: '#e8f6ee', bread: 'loaf', head: '오늘 불러온\n블로그글', sub: '네이버 블로그 · ' + posts.length + '개',
  lines: posts.slice(0, 4).map(p => p.title.replace(/^\[[^\]]*\]\s*/, '').slice(0, 14))
});
const postBoard = p => ({ id: 'post:' + p.id, title: p.title, mine: false, layers: [postLayer(p)] });

// 지금 편집 중인 장면이 어떤 주제 쪽인지 (첫 칸의 순서를 정하는 단서)
const LAYER_HINT = { location: '연남 동네', nearby: '연남 동네', best: '연남 마늘바게트', result: '소금빵 크루아상 베이글', bakery: '소금빵 크루아상 베이글' };

// 드로잉키트 맨 위에 보이는 "지금 고른 것"의 이름
const EL_LABEL = { q: '질문', c0: '갈래', c1: '갈래', kick: '작은 글', big: '제목', mid: '제목', pill: '라벨', chip: '라벨' };

// 미리보기 칸 하나의 순서: 가까운 것 먼저, 같으면 원래 순서
// 블립은 많이 보여주지 않음: 한 칸에 확률 높은 몇 개만, 스크롤 없이
const PER_COL = 6;
const rankBy = (list, text, onlyHits) => list
  .map((t, i) => ({ t, i, s: text ? matchScore(t.text, text) : 0 }))
  .filter(x => !onlyHits || x.s > 0)
  .sort((a, b) => b.s - a.s || a.i - b.i)
  .map(x => x.t);

// 기준을 나눌 때 쓰는 글: 확정한 글이 있으면 그것만
const basisOf = posts => {
  const ok = posts.filter(p => p.state === 'ok');
  return ok.length ? ok : posts;
};
// 아직 아무것도 안 만든 판 (빈 장면 하나뿐)
const isEmptyStart = ls => ls.length === 1 && ls[0].kind === 'blank' && !ls[0].pieces?.length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 지운 템플릿도 "써 본 것"으로 쳐서 다시 제안하지 않음
const usedWith = (ls, rejected = []) => [...ls, ...rejected.map(q => ({ kind: 'criterion', tpl: q }))];

let pid = 0;
// 잠김 떨림(선언 전에 오른쪽을 누르면 흔들리며 막힘): 사용자 요청으로 잠시 끔 (2026-11-19). 다시 쓰려면 true
const LOCK_SHAKE = false;
let tid = 0;
const nowStr = () => { const d = new Date(); return '오늘 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const PER_TURN = 3; // A안: 블립은 한 차례에 3개만
// 첫 화면: 우리가 채워 둔 것 중 서로 다른 주제 3개 (빵집지도 · 수능날 옷차림 · 아이폰듀오)
const FIRST_FEED = [...PLAY_KEYS, 'app:bapps', 'app:dbtn', 'app:s5', 'app:s2', 'app:s3']; // 플레이어블 → 빵 앱 도감 → Design Buttons → 아이폰듀오 → 수능날 날씨 → 빵집지도
const TODAY = 'today'; // 처음 3개를 묶은 썸네일 '오늘의 제안'
// 어느 검색에나 붙는 말은 주제를 가르지 않음 ("일본 디저트 추천"이 파리 빵집 '추천'에 걸리지 않게)
const GENERIC_WORDS = /^(추천|랭킹\d*위?|순위|\d+위|가장|제일|많|먹|best|top)$/i;
// 검색어의 조사를 떼서 낱말로 ("프랑스에서" → "프랑스", "먹는" → "먹")
const stem = q => q
  .replace(/(\S+?)빵(?=\s|$)/g, '$1 빵') // 붙여 쓴 말 나누기: "먹는빵" → "먹는 빵"
  .replace(/(\d+)(개|가지|곳)(?=\s|$)/g, '$1') // "10개" · "10가지" · "10곳" → "10"
  .split(/\s+/).map(w => (w.length > 1 ? w.replace(/(에서|으로|에게|까지|부터|이랑|하고|은|는|이|가|을|를|의|에|로|와|과|도)$/, '') : w)).filter(w => w && !GENERIC_WORDS.test(w)).join(' ');
const SHAPE_LABEL = { rect: '사각형', frame: '프레임', line: '선', arrow: '화살표', ellipse: '원', polygon: '다각형', star: '별', pen: '펜', pencil: '연필' };

// variant 'A' (/1): 위 띠 = 블립과 실시간으로 주고받는 얇은 띠(FlowStrip) + 히스토리 전경(.blip). 없으면 기존 Finder 띠
// 히스토리 (2026-11-30): 맨 위 줄을 없앰. 평소엔 왼쪽 위 작은 시계 하나 — 누르거나 ⌘Y = 왼쪽에서 시트가 열림 (포토샵 히스토리 패널처럼 볼 때만)
//   트레일은 늘 마운트 (닫혀 있어도 기록은 쌓임). 닫혀 있는 동안 새 기록이 생기면 시계에 점 하나
function HistBar() {
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState(false);
  const sheet = useRef(null);
  const openRef = useRef(false);
  openRef.current = open;
  useEffect(() => {
    const key = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); setOpen(o => !o); setFresh(false); }
      else if (e.key === 'Escape' && openRef.current) setOpen(false);
    };
    const out = e => { if (openRef.current && !sheet.current?.contains(e.target) && !e.target.closest?.('.hb-clock, .tr-menu, .fm, [role="menu"]')) setOpen(false); };
    // 트레일이 바뀌면(클릭 · 하이라이트 · 행동 무엇이든) 닫혀 있는 동안엔 시계에 점
    const mo = new MutationObserver(() => { if (!openRef.current) setFresh(true); });
    if (sheet.current) mo.observe(sheet.current.querySelector('.hb-sheet-body'), { childList: true, subtree: true, characterData: true });
    addEventListener('keydown', key); addEventListener('pointerdown', out, true);
    return () => { mo.disconnect(); removeEventListener('keydown', key); removeEventListener('pointerdown', out, true); };
  }, []);
  return (
    <>
      <button className={'hb-clock' + (open ? ' on' : '') + (fresh ? ' fresh' : '')} onClick={() => { setOpen(o => !o); setFresh(false); }}
        aria-label="히스토리" aria-expanded={open} title="히스토리 (⌘Y)">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M10 6v4.3l2.8 1.7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
      </button>
      <aside className={'hb-sheet' + (open ? ' open' : '')} ref={sheet} aria-hidden={!open} aria-label="히스토리">
        <div className="hb-sheet-h"><b>히스토리</b><button className="hb-x" onClick={() => setOpen(false)} aria-label="닫기">×</button></div>
        <div className="hb-sheet-body"><Trail /></div>
      </aside>
    </>
  );
}

export default function App({ variant, handMode = false, flipbook = false, version = 1 }) {
  const A = variant === 'A';
  const NEXT = A ? { ...NEXT_OF, ...FOUND_NEXT, ...TRIP_NEXT } : NEXT_OF;
  const [apps, setApps] = useState(() => (A ? [...seedApps(), ...TRIP(), ...FOUND(), ...PLAY_APPS.map(f => f()), BAPPS_APP(), DBTN_APP(), ...STARTERS(), ...RELATED()] : [...seedApps(), ...STARTERS(), ...RELATED()]));
  const [projectId, setProjectId] = useState(() => apps[0].id); // 오른쪽(편집)의 내 판. 처음엔 제목 없는 새 판
  const [index, setIndex] = useState(0);
  // A: 왼쪽은 처음부터 채워져 있음 — 서로 다른 주제 3개. 카드뉴스엔 다인 취향에 가장 가까운 것, 나머지는 아래 슬라이더
  const [feed, setFeed] = useState(() => (A ? FIRST_FEED : []));
  const [path, setPath] = useState(() => (A ? [FIRST_FEED[0]] : [])); // 위 칸들에서 차례로 고른 것들. 마지막 것이 왼쪽(디깅)에 뜸
  const [, setSuggestOpen] = useState(false); // '오늘의 제안' 묶음 (지금은 접지 않아서 값은 안 씀)
  const [burst, setBurst] = useState(null); // 방금 새로 띄운 것 (아래 슬라이더에서 그 카드만 살짝 튀어나옴)
  useEffect(() => { if (!burst) return undefined; const t = setTimeout(() => setBurst(null), 700); return () => clearTimeout(t); }, [burst]);
  const [pIndex, setPIndex] = useState(0);
  const [query, setQuery] = useState('');
  const [seen, setSeen] = useState(() => new Set());
  const [_fresh, setFresh] = useState([]); // 하단 발행 줄 제거(2026-11-30)로 새 장 강조 표시는 지금 안 씀
  const [posts, setPosts] = useState([]); // 불러온 블로그 글 (정적객체)
  const [lastPrimary, setLastPrimary] = useState(null);
  const [importing, setImporting] = useState(false);
  const [gpt, setGpt] = useState(null); // 왼쪽에 붙은 GPT 대화창 { seed, from }
  const [sel, setSel] = useState(null); // 오른쪽에서 고른 것 { layerId, key }
  const [pieceWiggle, setPieceWiggle] = useState(null); // 조각이 흔들리는 장
  const [tool, setTool] = useState('move'); // 드로잉키트에서 고른 도구 (move = 고르고 옮기기)
  const [dropOver, setDropOver] = useState(false);
  const [copied, setCopied] = useState(false);
  // Peel: 왼쪽 원본을 컴포넌트 단위로 뜯을 수 있는 상태. 버튼 없음 — Cmd(맥)/Ctrl을 누르고 있는 동안만
  const [peel, setPeel] = useState(false);
  useEffect(() => {
    const isMod = e => e.key === 'Meta' || e.key === 'Control';
    const down = e => { if (isMod(e)) setPeel(true); };
    const up = e => { if (isMod(e)) setPeel(false); };
    const off = () => setPeel(false); // 창을 벗어나면(⌘+Tab 등) 떼는 신호가 안 올 수 있음
    // ⌘를 누른 채 끌다가 놓으면(맥) 그 사이에 뗀 신호(keyup)가 페이지에 오지 않음 → Peel이 켜진 채 남음.
    // 그래서 마우스가 움직일 때마다 ⌘(Ctrl)가 지금 실제로 눌려 있는지를 그대로 따름
    const sync = e => setPeel(!!(e.metaKey || e.ctrlKey));
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', off);
    addEventListener('pointermove', sync, true);
    addEventListener('pointerdown', sync, true);
    addEventListener('dragend', sync, true);
    addEventListener('drop', sync, true);
    return () => {
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', off);
      removeEventListener('pointermove', sync, true); removeEventListener('pointerdown', sync, true);
      removeEventListener('dragend', sync, true); removeEventListener('drop', sync, true);
    };
  }, []);
  // Cmd를 떼면 다시 읽기: 오른쪽에서 고른 것 · 흔들림도 풀림 (Cmd는 스위치가 아니라 누르는 동안만 움직이는 버튼)
  useEffect(() => { if (!peel) { setSel(null); setPieceWiggle(null); } }, [peel]);
  // Cmd를 누르는 순간: 뜯을 수 있는 모든 것에 점선 (어디를 잡을 수 있는지 먼저 보임)
  useEffect(() => { document.body.classList.toggle('peel', peel); }, [peel]);
  // Peel이 꺼지면 왼쪽에 남은 점선·고름 표시도 지움 (리액트가 모르는 속성이라 저절로 안 지워짐)
  useEffect(() => {
    if (peel) return;
    document.querySelectorAll('[data-thov], [data-tsel], [data-tmulti]').forEach(el => { el.removeAttribute('data-thov'); el.removeAttribute('data-tsel'); el.removeAttribute('data-tmulti'); });
  }, [peel]);
  // 위아래 2분할: 콘텐츠 안의 한 항목(예: 주연 영상)을 잡아 왼쪽 콘텐츠 화면 밖 아무 데나 놓으면 아래에 따로 열림
  const [split, setSplit] = useState(null);
  // Split View: 아래 슬라이더의 카드를 왼쪽 콘텐츠로 끌어 놓으면 그 콘텐츠가 옆에 나란히 (왼쪽이 넓어짐). × = 다시 한 화면
  const [pair, setPair] = useState(null), [pairIdx, setPairIdx] = useState(0), [pairOver, setPairOver] = useState(false);
  const [viewOver, setViewOver] = useState(false);
  useEffect(() => {
    const isView = e => [...(e.dataTransfer?.types || [])].includes('text/blip-view');
    const outside = e => !e.target.closest?.('.pane.dig .stage > .viewer-box .viewer');
    const over = e => { if (isView(e) && outside(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setViewOver(true); } };
    const drop = e => {
      setViewOver(false);
      if (!isView(e) || !outside(e)) return;
      e.preventDefault();
      const v = JSON.parse(e.dataTransfer.getData('text/blip-view'));
      setSplit({ id: Date.now(), app: v.app, layer: makeLayer('videos', { app: v.app, open: v.open }) });
    };
    const end = () => setViewOver(false);
    addEventListener('dragover', over);
    addEventListener('drop', drop);
    addEventListener('dragend', end);
    return () => { removeEventListener('dragover', over); removeEventListener('drop', drop); removeEventListener('dragend', end); };
  }, []);
  const [me, setMe] = useState(null); // Insert ME: 왼쪽 원본을 바닐라로 띄워 내가 직접 고르고 적는 상태
  const stageRef = useRef(null);
  const postsRef = useRef(posts);
  postsRef.current = posts;

  const project = apps.find(a => a.id === projectId);
  // 생산 영역 = 캔버스 하나 (모드 구분 없음) · 디깅(왼쪽) 접기 · 프레임 자리 · 슬라이더에서 고른 장으로 포커싱
  const [digOpen, setDigOpen] = useState(true);
  const [canvasPos, setCanvasPos] = useState({});
  const [canvasFocus] = useState(null); // 슬라이더 제거 후 포커스 지정은 안 씀 (장 두 번 누르기 = 가득 보기)
  // 발행 줄(아래 슬라이더) = 캔버스 장들과 별개 — 담긴 칸의 순서가 발행 순서 ('e:…' = 빈 칸).
  //   캔버스에서 만든 장(끌어 선언 · ⌘D 복제)은 저절로 담기지 않음: 장을 꾹 눌러 아래 칸에 끌어다 담는다.
  //   발행 줄에 빈 칸이 남아 있으면 Publish가 막힘 (캔버스에 빈 장이 있는 건 상관없음).
  const [pubSlots, setPubSlots] = useState({});
  const canvasBorn = useRef(new Set());
  const slotsOf = () => {
    const raw = pubSlots[projectId] ?? project.layers.filter(l => !canvasBorn.current.has(l.id)).map(l => l.id);
    return raw.filter(id => id.startsWith('e:') || project.layers.some(l => l.id === id));
  };
  const setSlots = fn => { const cur = slotsOf(); setPubSlots(m => ({ ...m, [projectId]: fn(cur) })); };
  // 캔버스의 장을 꾹 눌러 발행 줄에 놓기: 빈 칸 위 = 그 칸에 담김 · 카드 위 = 그 앞에 끼움 · 줄 위 = 맨 뒤
  const pubAt = (id, at) => {
    setSlots(sl => {
      const n = [...sl];
      const old = n.indexOf(id);
      let to = at;
      if (old >= 0) { n.splice(old, 1); if (to !== null && to !== undefined && to > old) to -= 1; }
      if (to === null || to === undefined || to >= n.length) n.push(id);
      else if (n[to].startsWith('e:')) n[to] = id;
      else n.splice(to, 0, id);
      return n;
    });
    const n = project.layers.findIndex(l => l.id === id) + 1;
    workAct('발행 줄에 담음 · 장 ' + n);
    dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '발행 줄에 담았어요 — 이 줄의 순서대로 발행돼요' } }));
  };
  // 발행 줄 슬라이더는 뺌 (2026-11-30, 위브 데모 결정): 출력 표기는 장(노드) 자체에 — 장의 ○발행을 켜면 순서가 붙는다
  const pubOrder = slotsOf().filter(x => !x.startsWith('e:'));
  const pubToggle = id => {
    const cur = slotsOf().filter(x => !x.startsWith('e:'));
    if (cur.includes(id)) {
      setSlots(() => cur.filter(x => x !== id));
      workAct('출력 · 해제');
    } else {
      setSlots(() => [...cur, id]);
      const n = project.layers.findIndex(l => l.id === id) + 1;
      workAct('출력 · 장 ' + n);
      dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '출력 ' + (cur.length + 1) + '번 — 이 순서대로 발행돼요' } }));
    }
  };
  // 창작 히스토리의 각 줄 = 그 시점의 판 스냅숏 (보기 · 여기까지 내보내기 · 되돌아가기가 씀)
  //   스냅숏은 참조 복사라 가벼움 — 다음 기록이 생기기 전까지의 상태가 그 줄의 시점
  const snapRef = useRef({});
  const [peek, setPeek] = useState(null); // { id, label, snap } — 그 시점을 가림막 위로 잠깐 보는 중
  const peekAt = (row, i) => { const sn = snapRef.current[row.id]; if (sn) setPeek({ id: row.id, label: (i + 1) + '번째 · ' + row.label, snap: sn }); };
  // 되돌아가기: 판 · 자리 · 발행 줄을 그 시점으로. 그 아래 기록은 지워짐(포토샵처럼) — 여정(아래 트레일)에는 남음
  const revertTo = row => {
    const sn = snapRef.current[row.id];
    if (!sn) return;
    updateProject(a => ({ ...a, layers: sn.layers }));
    setCanvasPos(sn.pos);
    setPubSlots(m => ({ ...m, [projectId]: sn.slots }));
    setWorkRows(r => { const i = r.findIndex(x => x.id === row.id); return i >= 0 ? r.slice(0, i + 1) : r; });
    setPeek(null); setSel(null);
    dispatchEvent(new CustomEvent('blip:act', { detail: { label: '되돌아감 · ' + row.label, kind: 'make', ctx: 'work' } }));
    dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '이 시점으로 되돌아갔어요 — 그 뒤 기록은 지워졌어요' } }));
  };
  // 여기까지 내보내기: 그 시점의 발행 줄만 담은 복사본을 만들어 링크 복사 — 공유 범위를 시점으로 자름
  const exportUpTo = (row, i) => {
    const sn = snapRef.current[row.id];
    if (!sn) return;
    if (!sn.slots.length || sn.slots.some(x => String(x).startsWith('e:'))) {
      dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '그 시점의 발행 줄이 비거나 빈 칸이 있어요 — 내보낼 수 없어요' } }));
      return;
    }
    const id = projectId + '-x' + Date.now();
    const layers = sn.slots.map(k => sn.layers.find(l => l.id === k)).filter(Boolean).map(vivid);
    setApps(list => [...list, { id, title: (project.title.trim() || '무제') + ' — ' + (i + 1) + '번째 기록까지', by: '나', mine: true, detail: true, layers }]);
    navigator.clipboard?.writeText(location.origin + location.pathname + '#/b/' + id)?.catch(() => { /* 복사가 막혀도 그대로 */ });
    workAct('내보내기 · ' + (i + 1) + '번째까지');
    dispatchEvent(new CustomEvent('blip:toast', { detail: { text: (i + 1) + '번째 기록까지 내보냈어요 — 링크 복사됨' } }));
  };
  // 오른쪽(캔버스 · 발행 줄)에서 한 행동도 아래 히스토리에 기록 — 표면은 '콘텐츠 제작' 카드, 행동은 그 안의 줄
  const workOpen = useRef(false);
  useEffect(() => {
    const on = e => { if (e.detail?.kind === 'open') workOpen.current = e.detail.ctx === 'work'; };
    addEventListener('blip:act', on);
    return () => removeEventListener('blip:act', on);
  }, []);
  const actT = useRef(null); // 끌기·크기 조절처럼 연달아 오는 편집: 손을 멈추면 한 번만 기록
  const workActSoon = label => { clearTimeout(actT.current); actT.current = setTimeout(() => workActRef.current(label), 600); };
  const workActRef = useRef(null);
  const [workRows, setWorkRows] = useState([]); // 오른쪽 히스토리 패널 줄 (패널이 늦게 떠도 행동을 잃지 않게 App이 듦)
  useEffect(() => { setWorkRows([]); }, [projectId]); // 새 판 = 새 히스토리 (포토샵이 문서마다 히스토리를 갖듯)
  const workAct = (label, kind = 'make') => {
    if (!workOpen.current) {
      const t = project.title.trim();
      dispatchEvent(new CustomEvent('blip:act', { detail: { kind: 'open', ctx: 'work', label: '콘텐츠 제작', title: t ? '제작 · ' + t : '콘텐츠 제작', key: '' } }));
    }
    const last = workRows[workRows.length - 1];
    const wid = last && last.label === label ? last.id : 'w' + Date.now() + Math.random().toString(36).slice(2, 6);
    dispatchEvent(new CustomEvent('blip:act', { detail: { label, kind, ctx: 'work', wid } })); // wid: 트레일 줄 ↔ 스냅숏 연결
    setWorkRows(r => { // 같은 일 연속 반복 = 줄 하나에 N번 반복
      const l2 = r[r.length - 1];
      if (l2 && l2.label === label) return [...r.slice(0, -1), { ...l2, n: (l2.n || 1) + 1 }];
      return [...r, { id: wid, label }];
    });
  };
  workActRef.current = workAct;
  useEffect(() => { // 마지막 기록 줄의 스냅숏 = 다음 기록 전까지의 최신 상태
    const last = workRows[workRows.length - 1];
    if (last) snapRef.current[last.id] = { layers: project.layers, pos: canvasPos, slots: slotsOf() };
  }); // 매 렌더마다 가볍게 갱신 (참조 복사)
  const locked = !project.title.trim();
  // 오른쪽 콘텐츠 영역을 보여 줄지: 무엇을 만들지 선언했거나, 이미 뭔가 놓였으면
  // 콘텐츠 화면은 + 로 선언했을 때만 (또는 장 자체를 가져왔을 때). 조각·글을 놓기만 해선 생기지 않음 → 떠 있는 아이템(floats)
  const showBoard = !locked || project.layers.some(l => l.kind !== 'blank');
  const [floats, setFloats] = useState([]);
  // 창을 만들고 의도를 선언하는 순간: 모아 둔 아이템들이 아이콘으로 줄어 위쪽에 한 줄로 정렬 (끌어서 콘텐츠에 넣으면 다시 원래 모양)
  const hadBoard = useRef(showBoard);
  useEffect(() => {
    if (showBoard && !hadBoard.current) {
      const pane = document.querySelector('.pane.edit');
      const perRow = Math.max(1, Math.floor(((pane?.clientWidth || 700) - 220) / 78));
      setFloats(fs => fs.map((f, i) => ({ ...f, piece: { ...f.piece, min: true }, x: 60 + (i % perRow) * 78, y: 50 + Math.floor(i / perRow) * 84 })));
    }
    hadBoard.current = showBoard;
  }, [showBoard]);
  // Enter = 지금 오른쪽 화면을 그대로 저장 (고치던 것 확정 · 제안이었으면 선명해짐 · 고르던 것 놓기)
  const [saved, setSaved] = useState(0);
  const lastPane = useRef('dig');
  const saveRef = useRef(null);
  saveRef.current = () => {
    const L = project.layers[index];
    if (!showBoard || !L) return false;
    touch(L.id);
    setSel(null); setPieceWiggle(null); setTool('move');
    setSaved(Date.now());
    return true;
  };
  useEffect(() => {
    const where = e => { lastPane.current = e.target.closest?.('.pane.edit') ? 'edit' : e.target.closest?.('.pane.dig') ? 'dig' : lastPane.current; };
    const key = e => {
      if (e.key !== 'Enter' || e.shiftKey || e.metaKey || e.ctrlKey || e.isComposing || lastPane.current !== 'edit') return;
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"], .imp-modal')) return; // 글 쓰는 중엔 그 글의 Enter (고쳐 쓰기 확정)
      if (saveRef.current()) e.preventDefault();
    };
    addEventListener('pointerdown', where, true);
    addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', where, true); removeEventListener('keydown', key); };
  }, []);
  useEffect(() => {
    if (!saved) return undefined;
    const t = setTimeout(() => setSaved(0), 1300);
    return () => clearTimeout(t);
  }, [saved]); // 오른쪽에 둥둥 떠 있는 아이템 { id, piece, x, y } (오른쪽 화면 기준 px)

  const tiles = useMemo(() => [
    ...(posts.length ? [{ key: BUNDLE, type: 'bundle', title: '오늘 불러온 블로그글', cover: bundleCover(posts), text: '블로그 ' + posts.map(p => p.title + ' ' + (p.bread || '')).join(' ') }] : []),
    ...posts.map(p => ({ key: 'post:' + p.id, type: 'post', post: p, title: p.title, cover: postLayer(p), text: [p.title, p.bread || '', p.shop, p.area].join(' ') })),
    ...apps.filter(a => a.title.trim() && !a.board).map(a => ({ // 내 판(새 판·복제본)은 위 띠에 안 뜸: 위는 타인의 콘텐츠만
      key: 'app:' + a.id, type: 'app', id: a.id, title: a.title, by: a.by, cover: a.layers[0], text: [a.title, a.by || '', a.tags || ''].join(' ')
    })),
    ...WEB.map(w => ({ key: 'web:' + w.t, type: 'web', w, title: w.t, cover: { id: 'web:' + w.t, kind: 'web', w }, text: [w.t, w.a, w.m, w.d].join(' ') }))
  ], [apps, posts]);
  const tileByKey = key => tiles.find(t => t.key === key);
  const sourceOf = tile => (tile.type === 'bundle' ? { id: BUNDLE, title: tile.title, mine: false, layers: [tile.cover] }
    : tile.type === 'web' ? webBoard(tile.w) : tile.type === 'post' ? postBoard(tile.post) : apps.find(a => a.id === tile.id));

  // 첫 칸의 기준은 오른쪽에서 편집 중인 장면(고른 빵 등). 왼쪽에서 둘러보는 동안엔 흔들리지 않음
  const focus = useMemo(() => {
    const L = project.layers[index];
    if (L?.kind === 'pick') {
      const names = (L.picked || [0, 2, 5]).map(i => BREADS[i]);
      if (names.length) return { label: names.join(' · '), text: names.join(' ') };
    }
    if (L?.kind === 'criterion') return { label: L.texts?.q ?? L.q, text: L.choices.flatMap(c => c.breads).join(' ') };
    if (L && LAYER_HINT[L.kind]) return { label: LAYER_HINT[L.kind].split(' ')[0], text: LAYER_HINT[L.kind] };
    if (L?.kind === 'card') return { label: L.head, text: L.head + ' ' + L.lines.join(' ') };
    if (L?.kind === 'web') return { label: L.w.m, text: L.w.m + ' ' + L.w.a };
    return null;
  }, [project, index]);

  // 고른 것과 가까운 것들: 맥락상 다음 것(NEXT)을 먼저, 남는 자리는 낱말이 겹치는 것으로
  const relatedOf = (picked, used) => {
    const others = tiles.filter(t => !used.includes(t.key));
    const next = picked.type === 'app' ? (NEXT[picked.id] || []).map(tk => others.find(t => t.key === tk)).filter(Boolean) : [];
    const near = rankBy(others.filter(t => !next.includes(t)), picked.text, true);
    return next.length || near.length ? [...next, ...near] : others;
  };

  // 하나를 정하면 나머지도 같은 방식으로 (빵을 물어봐야 하는 글은 빼고)
  const canBatch = p => p.state === 'pending' && !(lastPrimary === 'bread' && !p.bread);
  const batchN = lastPrimary ? posts.filter(canBatch).length : 0;

  // 칸들: 첫 칸(불러온 글이 맨 앞) + 고른 것마다 그 오른쪽에 "가까운 것들" 한 칸씩
  const columns = useMemo(() => {
    // 불러온 글들은 첫 칸에 낱개로 늘어놓지 않고 "오늘 불러온 블로그글" 하나로 묶음
    const postTiles = tiles.filter(t => t.type === 'post');
    const bundle = tiles.filter(t => t.type === 'bundle');
    const rest = tiles.filter(t => t.type !== 'post' && t.type !== 'bundle');
    const room = query ? PER_COL - 1 : PER_COL; // 첫 칸 맨 앞의 칩 자리
    // 아직 무엇을 만들지 안 정했으면: 처음 띄우는 다섯 개만. 정하면("빵서관") 그 말에 맞는 것부터
    // Remix로 붙은 제목(…의 복제본)은 위 띠를 바꾸지 않음: 사용자가 직접 선언한 제목만 기준
    const topic = project.forkOf ? '' : topicOf(project.title);
    const starters = rest.filter(t => t.type === 'app' && apps.find(a => a.id === t.id)?.starter);
    const hits = topic ? rankBy(rest, topic + ' ' + (focus?.text || ''), true) : [];
    const root = query ? rankBy(tiles, query, true)
      : !topic ? [...bundle, ...starters]
        : [...bundle, ...(hits.length ? hits : rankBy(rest, focus?.text, false))];
    // 지금 보고 있는 것(첫 칸에서 고른 것)은 무슨 일이 있어도 첫 칸에서 사라지지 않음
    const kept = root.slice(0, room);
    const picked0 = path[0] && !kept.some(t => t.key === path[0]) && tiles.find(t => t.key === path[0]);
    const cols = [{ from: 'root:' + query, items: picked0 ? [picked0, ...kept.slice(0, room - 1)] : kept, sel: path[0] }];
    path.forEach((key, k) => {
      const picked = tiles.find(t => t.key === key);
      if (!picked) return;
      // 묶음을 누르면: 둘째 칸 = 그 안의 글들 (확정 전엔 반투명, "나머지도" 칩도 이 칸에)
      if (picked.type === 'bundle') {
        cols.push({ from: key, items: postTiles.slice(0, batchN ? PER_COL - 1 : PER_COL), sel: path[k + 1], batch: true });
        return;
      }
      cols.push({ from: key, items: relatedOf(picked, path.slice(0, k + 1)).slice(0, PER_COL), sel: path[k + 1] });
    });
    return cols;
  }, [tiles, path, query, focus, batchN, project.title, project.forkOf, apps]); // eslint-disable-line react-hooks/exhaustive-deps -- relatedOf는 tiles에서 나옴
  const start = Math.max(0, columns.length - 3);

  const currentKey = path[path.length - 1];
  const currentTile = currentKey && tileByKey(currentKey);
  const source = currentTile && sourceOf(currentTile);
  const pairTile = pair && pair !== currentKey ? tileByKey(pair) : null, pairSrc = pairTile && sourceOf(pairTile);

  // 아래 히스토리의 [이동]: 그 기록의 화면으로 (경험 기록은 작은 창을 다시 띄움)
  const gotoRef = useRef(null);
  useEffect(() => {
    const on = e => gotoRef.current?.(e.detail?.key);
    addEventListener('blip:goto', on);
    return () => removeEventListener('blip:goto', on);
  }, []);
  const select = (col, tile) => {
    setPath(p => [...p.slice(0, col), tile.key]);
    setPIndex(0);
    setMe(null);
    setSeen(s => new Set(s).add(tile.key));
  };

  // ---------- 뒤로 · 앞으로 (브라우저처럼): 왼쪽에서 본 것들의 기록 ----------
  // 무엇을 열든(띠·슬라이더·검색·GPT) 기록에 쌓이고, 뒤로 간 뒤 새로 열면 앞쪽 기록은 지워짐
  const [nav, setNav] = useState(() => ({ list: currentKey ? [currentKey] : [], i: 0 }));
  const navJump = useRef(false);
  useEffect(() => {
    if (!currentKey) return;
    if (navJump.current) { navJump.current = false; return; }
    setNav(n => (n.list[n.i] === currentKey ? n : { list: [...n.list.slice(0, n.i + 1), currentKey], i: n.list.length ? n.i + 1 : 0 }));
  }, [currentKey]);
  // 히스토리 트레일: 왼쪽에서 콘텐츠를 볼 때마다 한 마디 (처음 열린 화면은 빼고 — 내가 보기 시작한 것부터)
  const firstKey = useRef(currentKey);
  useEffect(() => {
    if (!A || !currentKey || currentKey === firstKey.current) return;
    firstKey.current = null;
    const t = tileByKey(currentKey);
    // soft: 보기만 한 건 트레일이 쥐고만 있음 — 그 화면에서 행동이 생길 때 기록됨 (휠로 넘기기만 한 건 남지 않음)
    if (t) dispatchEvent(new CustomEvent('blip:act', { detail: { label: '‘' + t.title + '’ 보기', kind: 'open', ctx: null, key: currentKey, title: t.title, soft: true } }));
  }, [currentKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const goNav = dir => {
    const j = nav.i + dir, t = nav.list[j] && tileByKey(nav.list[j]);
    if (!t) return;
    navJump.current = true;
    setNav(n => ({ ...n, i: j }));
    select(0, t);
  };
  // 오늘 뭐 입지(무신사처럼)에서 상품을 누르면: 그 상품 하나가 옆에 나란히(Split View)
  useEffect(() => {
    const on = e => {
      const pid = e.detail.id, p = PRODUCTS[pid];
      if (!p) return;
      const id = 'prod-' + pid;
      setApps(list => (list.some(a => a.id === id) ? list : [...list, { id, title: p.brand + ' · ' + p.name, by: '무신사', mine: false, detail: true, found: true, tags: p.name, layers: [makeLayer('product', { app: id, pid })] }]));
      setPair('app:' + id); setPairIdx(0);
    };
    addEventListener('blip:product', on);
    return () => removeEventListener('blip:product', on);
  }, []);
  // 콘텐츠 안에서 한 단계 들어가 있으면(innerBack.js) '뒤로'는 먼저 그 단계를 닫음
  const [inner, setInner] = useState(false);
  useEffect(() => { const on = e => setInner(e.detail.on); addEventListener('blip:depth', on); return () => removeEventListener('blip:depth', on); }, []);
  const goBack = () => { const ev = new CustomEvent('blip:back', { cancelable: true }); dispatchEvent(ev); if (!ev.defaultPrevented) goNav(-1); };

  // 떠 있는 아이템의 − : 그 아이템의 실제 오른쪽 위 모서리에 붙임 (크기가 제각각이라 고정 거리로 두면 가운데에 뜸)
  const pinMinus = () => document.querySelectorAll('.floats .fl-minus').forEach(btn => {
    const pc = btn.previousElementSibling, box = btn.closest('.floats');
    if (!pc?.classList.contains('pc') || !box) return;
    const r = pc.getBoundingClientRect(), b = box.getBoundingClientRect();
    Object.assign(btn.style, { left: r.right - b.left - 9 + 'px', top: r.top - b.top - 9 + 'px', margin: '0' });
  });
  useLayoutEffect(pinMinus);
  useEffect(() => { addEventListener('blip:rxfit', pinMinus); return () => removeEventListener('blip:rxfit', pinMinus); }, []);

  // 잠김: 아직 무엇을 만들지 정하지 않았으면(제목 없음) 오른쪽 콘텐츠가 떨리고 가운데 + 가 깜빡임
  // 제목 칸은 없음 — 콘텐츠의 + 를 눌러 "어떤 콘텐츠를 만드실건가요?"에 답하면 채워짐
  const nudge = () => {
    if (!LOCK_SHAKE) return;
    const el = stageRef.current;
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    const plus = el.querySelector('.import-plus');
    if (plus) { plus.classList.remove('pulse'); void plus.offsetWidth; plus.classList.add('pulse'); }
  };
  const guard = e => {
    if (!LOCK_SHAKE || !locked || e.target.closest('.pane-acts, .import-plus, .lcard-add, .gpt-panel')) return; // 잠겨 있어도 BlipAI 대화창은 씀
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'pointerdown') nudge();
  };

  const updateProject = fn => setApps(list => list.map(a => (a.id === projectId ? fn(a) : a)));
  const updateLayers = fn => updateProject(a => ({ ...a, layers: fn(a.layers) }));
  const updateLayer = (id, fn) => updateLayers(ls => ls.map(l => (l.id === id ? fn(l) : l)));
  // 손대는 순간 선명해짐: Blip의 제안(반투명)은 그저 템플릿
  const vivid = l => (l.draft ? { ...l, draft: false } : l);
  const touch = id => updateLayer(id, vivid);

  // ---------- Blip이 주는 기준 (반투명 템플릿, 한 번에 최대 3개) ----------
  const proposeCriteria = (nextPosts, unlocked = !locked) => {
    if (!unlocked || !nextPosts.some(p => p.state === 'ok')) return;
    if (!isEmptyStart(project.layers) || project.proposed) return;
    const made = nextTemplates([], 3).map(t => makeCriterion(t, basisOf(nextPosts)));
    updateProject(a => ({ ...a, proposed: true, layers: made }));
    setFresh(made.map(m => m.id));
    setIndex(0);
  };

  const setTitle = title => {
    setApps(list => list.map(a => (a.id === projectId ? { ...a, title, forkOf: undefined } : a)));
    if (locked && title.trim()) proposeCriteria(posts, true);
  };

  // ---------- 불러오기 (정적객체) ----------
  const commitPosts = next => {
    setPosts(next);
    // 아직 반투명인 기준은 확정된 글을 따라 다시 나눔. 사용자가 손댄 기준은 그대로
    const basis = basisOf(next);
    setApps(list => list.map(a => ({
      ...a,
      layers: a.layers.map(l => (l.kind === 'criterion' && l.draft ? { ...l, choices: splitBy(l.trait, basis) } : l))
    })));
    proposeCriteria(next);
  };
  const importUrls = text => {
    const add = matchUrls(text, postsRef.current.map(p => p.id)).map(p => ({ ...p, primary: 'bread', state: 'pending' }));
    if (!add.length) return false;
    commitPosts([...postsRef.current, ...add]);
    setQuery(''); setPath([]);
    return true;
  };
  const postFns = {
    // 이름표를 누르면 다음 후보로 — 고치는 순간 확정
    onPrimary: id => {
      let picked = null;
      const next = posts.map(p => {
        if (p.id !== id) return p;
        picked = PRIMARY[(PRIMARY.indexOf(p.primary) + 1) % PRIMARY.length];
        return { ...p, primary: picked, state: picked === 'bread' && !p.bread ? 'pending' : 'ok' };
      });
      setLastPrimary(picked);
      commitPosts(next);
    },
    onBread: (id, bread) => {
      setLastPrimary('bread');
      commitPosts(posts.map(p => (p.id === id ? { ...p, bread, state: 'ok' } : p)));
    },
    onConfirm: id => {
      setLastPrimary(posts.find(p => p.id === id).primary);
      commitPosts(posts.map(p => (p.id === id ? { ...p, state: 'ok' } : p)));
    }
  };
  const batch = batchN ? {
    n: batchN, label: PRIMARY_LABEL[lastPrimary],
    onApply: () => commitPosts(posts.map(p => (canBatch(p) ? { ...p, primary: lastPrimary, state: 'ok' } : p)))
  } : null;

  // 화면 어디서든 블로그 주소를 붙여넣어도 불러옴
  useEffect(() => {
    const paste = e => {
      if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      const text = e.clipboardData?.getData('text') || '';
      if (/https?:\/\//.test(text) && importUrls(text)) e.preventDefault();
    };
    addEventListener('paste', paste);
    return () => removeEventListener('paste', paste);
  });

  // 조각 흔들림은 다른 곳을 누르면 멈춤
  useEffect(() => {
    if (!pieceWiggle) return undefined;
    const stop = e => { if (!e.target.closest?.('[data-piece], [data-comp], [data-el], .cx')) setPieceWiggle(null); };
    addEventListener('pointerdown', stop);
    return () => removeEventListener('pointerdown', stop);
  }, [pieceWiggle]);

  // ---------- 리믹스 ----------
  // 장 하나 복사: 함수(판정 decide 등)는 그대로, 고칠 수 있는 것은 새 객체로.
  // app도 내 판 id로 바꿔서, 오른쪽에서 고르고 체크한 답이 왼쪽 원본과 섞이지 않게
  const copyLayer = (l, boardId, from) => makeLayer(l.kind, {
    ...l, draft: false, from,
    ...(l.app ? { app: boardId } : {}),
    ...(l.opts ? { opts: l.opts.map(o => [...o]) } : {}),
    ...(l.pieces ? { pieces: l.pieces.map(p => ({ ...p })) } : {}),
    ...(l.texts ? { texts: { ...l.texts } } : {}),
    ...(l.styles ? { styles: { ...l.styles } } : {}),
    ...(l.moves ? { moves: { ...l.moves } } : {}),
    ...(l.lines ? { lines: [...l.lines] } : {})
  });

  // 왼쪽에서 보던 장면을 오른쪽 타임라인 끝에 복사 (원본은 그대로). 빈 장면 하나뿐이면 그 자리를 대신함
  // 무엇을 만들지 안 정했어도(잠김) 끌어 온 장은 받음 (Peel 조각과 같은 규칙)
  const remix = (src, layers) => {
    const copies = layers.map(l => copyLayer(l, projectId, src.title));
    const onlyBlank = isEmptyStart(project.layers);
    updateLayers(ls => (onlyBlank ? copies : [...ls, ...copies]));
    setFresh(copies.map(c => c.id));
    setIndex(onlyBlank ? 0 : project.layers.length);
  };

  // Remix: 왼쪽 콘텐츠를 통째로 복제해 오른쪽에 내 판으로 띄움. 제목은 "[제목]의 복제본"
  // 오른쪽이 아직 손대지 않은 빈 새 판이면 그 자리를 쓰고, 아니면 새 판을 하나 더 만듦(지금 판은 그대로 남음)
  // Projects 폴더를 누르면: 그 프로젝트의 장들이 오른쪽에 새 판으로 (슬라이더 · 화면 · 첫 장 위 아이템)
  const openProject = name => {
    const nb = makeNewBoard();
    const layers = projectLayers(name, nb.id);
    if (!layers.length) return;
    setApps(list => [{ ...nb, title: name, layers }, ...list]);
    setProjectId(nb.id); setIndex(0); setSel(null);
    setFresh(layers.map(l => l.id));
    setProjectsOpen(false);
  };
  // 폴더 우클릭 → commit log 확인: 왼쪽 탐색 화면에 그 프로젝트의 커밋 로그 (가상) + 화면 미리보기
  const openLog = name => {
    const id = 'log-' + name + '-' + Date.now();
    setApps(list => [...list, { id, title: name + ' 커밋 로그', by: 'Blip', mine: false, detail: true, found: true, tags: name + ' 커밋 로그', layers: [makeLayer('commitlog', { app: id, project: name })] }]);
    deriveNext('app:' + id);
    setBurst({ id: Date.now(), keys: ['app:' + id] });
    setProjectsOpen(false);
  };
  // ---------- 캔버스 모드 ----------
  const dupLayer = (id, dx = 40, dy = 40) => {
    const l = project.layers.find(x => x.id === id);
    if (!l) return;
    const copy = copyLayer(l, projectId, null);
    canvasBorn.current.add(copy.id); // 캔버스에서 만든 장: 발행 줄엔 저절로 담기지 않음
    updateLayers(ls => [...ls, copy]);
    workAct('장 · 복제');
    const p = canvasPos[id] || { x: 0, y: 0, s: 1 };
    setCanvasPos(ps => ({ ...ps, [copy.id]: { ...p, x: p.x + dx, y: p.y + dy } }));
  };
  const addFrame = at => { // at: 캔버스에서 끌어 그린 자리 (없으면 격자)
    const blank = makeLayer('blank');
    canvasBorn.current.add(blank.id);
    updateLayers(ls => [...ls, blank]);
    const n = project.layers.length;
    setCanvasPos(ps => ({ ...ps, [blank.id]: at || { x: (n % 3) * 480 + 50, y: Math.floor(n / 3) * 610 + 40, s: 1 } }));
    setIndex(n);
    workAct('장 · 추가');
    return blank.id;
  };
  // 잡아뜯어 가져오기: 지금 판을 갈아치우거나 새 판으로 바꾸지 않고, 그 장들을 지금 캔버스에 '추가'
  //   (2026-11-27 버그 수정: 이전엔 fork라 작업하던 장들이 화면에서 사라졌음)
  const tearIn = (src, only = null) => {
    const copies = (only || src.layers).map(l => copyLayer(l, projectId, src.title));
    const n = project.layers.length;
    updateLayers(ls => [...ls, ...copies]);
    setFresh(copies.map(c => c.id));
    setIndex(n);
  };
  // only: 그 장들만 가져오기 (해당 페이지 가져오기 = 지금 보는 장 하나). 비우면 전체
  const _fork = (src, only = null) => { // 지금은 안 씀 (tearIn이 대체) — 새 판 복제가 필요해지면 다시
    // 복제본을 고쳐도 원본(위 띠·왼쪽의 타인 콘텐츠)은 절대 같이 바뀌지 않게
    const title = src.title + '의 복제본';
    const untouched = locked && isEmptyStart(project.layers);
    const nb = untouched ? null : makeNewBoard();
    const copies = (only || src.layers).map(l => copyLayer(l, untouched ? projectId : nb.id, src.title));
    if (untouched) {
      setApps(list => list.map(a => (a.id === projectId ? { ...a, title, forkOf: src.title, layers: copies } : a)));
    } else {
      const b = { ...nb, title, forkOf: src.title, layers: copies };
      setApps(list => [b, ...list]);
      setProjectId(b.id);
    }
    setIndex(0); setSel(null);
    setFresh(copies.map(c => c.id));
  };

  // 끌어 온 것: 'key' = 그 콘텐츠 전체(위 칸의 미리보기), 'key#i' = 그 장면 하나(왼쪽 슬라이더의 카드)
  // 블로그 원본은 통째로 담지 않음 — 조각을 찢어 와서 씀
  const dropTile = data => {
    const [key, n] = data.split('#');
    const t = tileByKey(key);
    if (!t || t.type === 'post') return;
    const src = sourceOf(t);
    remix(src, n === undefined ? src.layers : [src.layers[+n]]);
  };

  const pick = (layerId, i) => { workActSoon('고르기 · 바꿈'); return updateLayer(layerId, l => {
    const picked = l.picked || [0, 2, 5];
    return vivid({ ...l, picked: picked.includes(i) ? picked.filter(x => x !== i) : [...picked, i] });
  }); };
  const _publish = touch; // [이대로 사용] — 캔버스 전환으로 지금은 안 씀 (장을 만지면 선명해지는 건 touch가 함)

  // + : 빈 장 하나. 채우는 건 사용자가 — 빈 장 위에 빈칸을 그려 "새로운 아이템선언"(그린 자리에 그대로 놓임),
  //   왼쪽에서 Peel한 조각·장 끌어오기, 드로잉키트. 아직 아무것도 없는 첫 장이면 새로 만들지 않고 그 장으로
  const _addNext = () => { // 발행 줄 분리로 지금은 안 씀 — 새 장은 캔버스에서 끌어 선언
    const ls = project.layers;
    if (isEmptyStart(ls)) { setIndex(0); return; }
    const blank = makeLayer('blank');
    updateLayers(cur => [...cur, blank]);
    setFresh([blank.id]);
    setIndex(ls.length);
  };

  // 마지막 장에서 휠을 한 번 더 굴리면 = 예전 + 처럼 블립이 다음 장을 제안 (반투명, 손대면 선명)
  const _suggestMore = () => { // 캔버스 전환으로 지금은 안 씀
    const ls = project.layers;
    const nextKind = NEXT_KIND[ls[ls.length - 1]?.kind];
    const made = nextKind && !ls.some(l => l.kind === nextKind)
      ? makeLayer(nextKind, { draft: true })
      : suggestNext(project, posts, basisOf(posts));
    updateLayers(cur => [...cur, made]);
    setFresh([made.id]);
    setIndex(ls.length);
  };

  // 채우기 (빈 장 위 우클릭 → 맨 앞 아이콘): 그 빈 장을 블립이 제안하는 콘텐츠로. 반투명 = 아직 제안,
  //   [이대로 사용]을 누르거나 손대는 순간 선명. (예전 + 의 제안과 같은 규칙)
  //   글을 불러온 빈 판의 첫 장이면 고르는 기준 3장, 직전 장에 정해진 다음 화면이 있으면 그것, 아니면 판의 주제에 맞는 것
  const fillPage = id => {
    const ls = project.layers;
    const i = ls.findIndex(l => l.id === id);
    if (i < 0) return;
    const before = ls.slice(0, i);
    let made;
    if (posts.length && isEmptyStart(ls)) {
      made = nextTemplates(usedWith([], project.rejected), 3).map(t => makeCriterion(t, basisOf(posts)));
    } else {
      const nextKind = NEXT_KIND[before[before.length - 1]?.kind];
      made = [nextKind && !ls.some(l => l.kind === nextKind)
        ? makeLayer(nextKind, { draft: true })
        : suggestNext({ ...project, layers: ls.filter(l => l.id !== id) }, posts, basisOf(posts))];
    }
    updateLayers(cur => [...cur.slice(0, i), ...made, ...cur.slice(i + 1)]);
    // 채운 장은 빈 장이 있던 그 자리를 그대로 이어받음 — 캔버스에서 갑자기 다른 곳으로 가지 않게 (2026-11-27 버그 수정)
    setCanvasPos(ps => {
      const base = ps[id];
      if (!base) return ps;
      const n = { ...ps };
      made.forEach((m, k) => { n[m.id] = { ...base, x: base.x + k * 36, y: base.y + k * 36 }; });
      return n;
    });
    if (canvasBorn.current.has(id)) made.forEach(m => canvasBorn.current.add(m.id)); // 발행 줄에 저절로 담기지 않음
    setFresh(made.map(m => m.id));
    setIndex(i);
  };
  const [askMake, setAskMake] = useState(false);
  const [askIntent, setAskIntent] = useState(null); // 첫 장을 만들기 전: '프로젝트 의도'를 묻는 모달 ({ at } = 선언한 자리)
  const mkAll = useMake(); // 만들기 흐름 (2026-12-01): 선언 → 작업 계획(왼쪽 커버 · 오른쪽 세로판) → 작업 진행
  const v22 = version === 22; // 버전 2-2: 왼쪽 레이어 슬라이더 대신 위 네비바 · 오른쪽이 화면 전체
  const mk = version === 2 || v22 ? mkAll : null; // 버전 2에서만 (버전 1 = 기존 디깅/생산 그대로)
  // 2-2: 재료에선 반반 — 왼쪽 작업 화면 · 오른쪽 디깅 화면 (버전 2의 왼쪽에서 뜨던 그 화면)
  const v22Split = !!(mk && v22 && mk.phase !== 'planrun' && mk.brief?.done && (mk.src || coverList(mk)[mk.focus]?.id === 'gather'));
  const startWithIntent = t => {
    updateProject(a => ({ ...a, title: t })); // 의도가 곧 이 판의 이름
    const at = askIntent?.at;
    const starter = project.layers.find(l => l.kind === 'blank');
    if (starter && at) {
      // 새 판의 빈 장 하나를 선언한 자리로 — 캔버스 출생으로 쳐서 출력엔 저절로 담기지 않음
      setCanvasPos(ps => ({ ...ps, [starter.id]: { x: at.x, y: at.y, s: at.s ?? 1 } }));
      canvasBorn.current.add(starter.id);
    } else addFrame(at);
    requestAnimationFrame(() => workActRef.current?.('프로젝트 의도 · 선언'));
    if (version === 2 || v22) startMake(t); // 선언 다음 = 블립이 목적을 짐작해 작업 계획부터 보여줌 (버전 2)
    setAskIntent(null);
  };
  // 물은 답으로 만들기: 아직 이름 없는 판이면 그 답이 판의 이름이 되고, 새 장을 만들어 블립 제안 콘텐츠로 채움
  const makeNamed = name => {
    if (locked) setTitle(name);
    setTimeout(() => { const id = addFrameRef.current(); if (id) setTimeout(() => fillRef.current(id), 0); }, 0);
  };
  const fillRef = useRef(fillPage);
  fillRef.current = fillPage;
  const addFrameRef = useRef(addFrame);
  addFrameRef.current = addFrame;
  useEffect(() => {
    const on = e => fillRef.current(e.detail.layerId);
    // 빈칸 선언의 '콘텐츠생성' (장 밖): 새 장을 만들고 블립 제안 콘텐츠로 채움
    // 2026-11-27: 바로 만들지 않고 먼저 '어떤 콘텐츠를 만들까요?'를 물음 (askMake → AskModal → makeNamed)
    const make = () => setAskMake(true);
    // '기본 사이즈로 변경': 그 장의 캔버스 배율을 1로 (= 기존 콘텐츠 크기 390×488)
    const size1 = e => { const id = e.detail?.layerId; if (!id) return; setCanvasPos(ps => (ps[id] ? { ...ps, [id]: { ...ps[id], s: 1 } } : ps)); workActRef.current?.('장 · 기본 사이즈'); };
    addEventListener('blip:fillpage', on);
    addEventListener('blip:framesize', size1);
    addEventListener('blip:makecontent', make);
    return () => { removeEventListener('blip:fillpage', on); removeEventListener('blip:framesize', size1); removeEventListener('blip:makecontent', make); };
  }, []);

  // 누른 채 이동 = 순서 바꾸기 (= 질문이 나오는 우선순위). 옮긴 장은 선명해짐
  const _moveLayer = (from, to) => { // 발행 줄 분리로 지금은 안 씀 — 순서는 moveSlot이 바꿈
    updateLayers(ls => {
      const next = ls.slice();
      const [l] = next.splice(from, 1);
      next.splice(to, 0, vivid(l));
      return next;
    });
    if (index === from) setIndex(to);
    else if (from < index && to >= index) setIndex(index - 1);
    else if (from > index && to <= index) setIndex(index + 1);
  };

  // 꾹 누르기 → × : 지우기. 반투명 기준을 지우면 그 자리에 다른 템플릿이 들어옴 (한 번에 3개 유지)
  const removeLayer = id => { // 캔버스에서 선택한 장의 − 가 씀 (슬라이더의 − 는 칸만 뺌)
    const ls = project.layers;
    const i = ls.findIndex(l => l.id === id);
    const gone = ls[i];
    const ghost = gone.kind === 'criterion' && gone.draft;
    const rejected = ghost ? [...(project.rejected || []), gone.tpl] : project.rejected || [];
    let next = ls.filter(l => l.id !== id);
    if (ghost) {
      const [tpl] = nextTemplates(usedWith(ls, rejected), 1);
      if (tpl) {
        const made = makeCriterion(tpl, basisOf(posts));
        next = [...next.slice(0, i), made, ...next.slice(i)];
        setFresh([made.id]);
      }
    }
    if (!next.length) next = [makeLayer('blank')];
    updateProject(a => ({ ...a, rejected, layers: next }));
    setIndex(clamp(index, 0, next.length - 1));
    if (sel?.layerId === id) setSel(null);
  };

  // ---------- 손가락 문법 (오른쪽 내 판) ----------
  const edit = {
    select: (layerId, key) => setSel({ layerId, key }),
    tool, setTool,
    // 드로잉키트로 그린 것 → 그 장의 새 조각 (그리는 순간 선명)
    addPiece: (layerId, piece) => {
      const id = 'pc' + ++pid;
      workAct('조각 · 추가');
      updateLayer(layerId, l => vivid({ ...l, pieces: [...(l.pieces || []), { scale: 1, ...piece, id }] }));
      if (peel) setSel({ layerId, key: 'piece:' + id }); // 새로 생긴 것도 Cmd를 누르고 있을 때만 고른 상태로 (아니면 읽기 그대로)
      return id;
    },
    // 콘텐츠 안에 끼워 넣은 글 칸 (우클릭 → 텍스트 입력)
    addInsert: (layerId, ins) => {
      const id = 'tb' + ++pid;
      workAct('글 칸 · 추가');
      updateLayer(layerId, l => vivid({ ...l, inserts: [...(l.inserts || []), { ...ins, id }] }));
      return id;
    },
    setInsert: (layerId, id, patch) => { workActSoon('글 칸 · 고침'); return updateLayer(layerId, l => vivid({ ...l, inserts: (l.inserts || []).map(i => (i.id === id ? { ...i, ...patch } : i)) })); },
    removeInsert: (layerId, id) => updateLayer(layerId, l => ({ ...l, inserts: (l.inserts || []).filter(i => i.id !== id) })),
    setPieceText: (layerId, id, text) => { workAct('텍스트 · 수정'); return updateLayer(layerId, l => vivid({
      ...l, pieces: l.pieces.map(p => (p.id === id ? { ...p, text } : p))
    })); },
    touch,
    wiggle: layerId => setPieceWiggle(layerId),
    setText: (layerId, key, text) => { workAct('텍스트 · 수정'); return updateLayer(layerId, l => vivid({ ...l, texts: { ...(l.texts || {}), [key]: text } })); },
    movePiece: (layerId, id, x, y) => { workActSoon('조각 · 옮김'); return updateLayer(layerId, l => ({
      ...l, pieces: l.pieces.map(p => (p.id === id ? { ...p, x: clamp(x, -160, 1030), y: clamp(y, -160, 648) } : p)) // 네모 밖으로도 끌 수 있게 (놓으면 떠 있는 아이템)
    })); },
    scalePiece: (layerId, id, f) => { workActSoon('조각 · 크기'); return updateLayer(layerId, l => vivid({
      ...l, pieces: l.pieces.map(p => (p.id === id ? { ...p, scale: clamp((p.scale || 1) * f, .4, 3) } : p))
    })); },
    // 슬라이드의 컴포넌트(글자 포함): 옮긴 자리·크기·지움을 layer.moves에
    moveComp: (layerId, key, dx, dy) => { workActSoon('컴포넌트 · 옮김'); return updateLayer(layerId, l => ({
      ...l, moves: { ...l.moves, [key]: { ...l.moves?.[key], dx, dy } }
    })); },
    scaleComp: (layerId, key, f) => { workActSoon('컴포넌트 · 크기'); return updateLayer(layerId, l => vivid({
      ...l, moves: { ...l.moves, [key]: { ...l.moves?.[key], s: clamp((l.moves?.[key]?.s || 1) * f, .3, 4) } }
    })); },
    hideComp: (layerId, key) => {
      workAct('컴포넌트 · 숨김');
      updateLayer(layerId, l => vivid({ ...l, moves: { ...l.moves, [key]: { ...l.moves?.[key], hide: true } } }));
      setSel(null);
    },
    // 가져온 컴포넌트 펼치기 · 접기 (접으면 첫 줄만)
    minPiece: (layerId, id) => updateLayer(layerId, l => ({ ...l, pieces: l.pieces.map(p => (p.id === id ? { ...p, min: !p.min } : p)) })),
    removePiece: (layerId, id) => {
      workAct('조각 · 삭제');
      updateLayer(layerId, l => vivid({ ...l, pieces: l.pieces.filter(p => p.id !== id) }));
      if (sel?.key === 'piece:' + id) setSel(null);
    },
    // 텍스트 꾸밈 (우클릭 툴바): 컴포넌트는 layer.tstyle[key]에, 조각은 조각 필드에
    setTextStyle: (layerId, key, patch) => {
      workActSoon('텍스트 · 꾸밈');
      updateLayer(layerId, l => vivid({ ...l, tstyle: { ...(l.tstyle || {}), [key]: { ...((l.tstyle || {})[key] || {}), ...patch } } }));
    },
    setPieceStyle: (layerId, id, patch) => {
      workActSoon('텍스트 · 꾸밈');
      updateLayer(layerId, l => vivid({ ...l, pieces: l.pieces.map(q => (q.id === id ? { ...q, ...patch } : q)) }));
    },
    // 조각의 출처 점(•) → 왼쪽에 그 원본을 다시 엶
    openFrom: key => {
      const t = tileByKey(key);
      if (t) select(0, t);
    }
  };

  // 왼쪽에서 찢어 온 조각을 내 화면에 놓기. 기준 위에 놓으면 그 문장이 "증거"가 되어 Blip이 갈래를 다시 나눔
  // 벤치(애셋 슬롯 × 액션)는 뺌 (2026-11-27 사용자 결정) — 기능까지 모두 제거
  // 왼쪽에서 가져온 개체가 '모두 합쳐' 3개가 되는 순간(한 번에든 하나씩이든): 어떻게 사용할지 물어봄 — 직접 입력만 (2026-11-27)
  const brought = useRef(0);
  const useAsked = useRef(false);
  const [useAsk, setUseAsk] = useState(false);
  useEffect(() => { brought.current = 0; useAsked.current = false; setUseAsk(false); }, [projectId]);
  const countBrought = (n = 1) => {
    brought.current += n;
    if (brought.current >= 3 && !useAsked.current) { useAsked.current = true; setUseAsk(true); }
  };
  const dropPiece = e => {
    setDropOver(false);
    // 오른쪽 화면 어디에 놓아도 내 판이 받음 (아래 레이어 줄이 먼저 받았으면 그대로). 던져 두기(Stash)는 오른쪽 밖에서만
    if (e.defaultPrevented) return;
    // 놓는 순간에도 Cmd(Ctrl)를 누르고 있어야 옮겨짐. 떼고 놓으면 아무것도 생기지 않음 (Cmd는 누르는 동안만 움직이는 버튼)
    // Cmd를 누른 채 끌기 시작한 것(Peel 조각 · 슬라이더 카드 · 던져 둔 것)은 놓을 때 Cmd를 뗐어도 놓임.
    //   (브라우저는 놓는 순간의 Cmd를 알려 주지 않을 때가 있음) 그 밖(글자 던지기 등)은 놓는 순간 Cmd가 있어야
    const raw = e.dataTransfer.getData('text/blip-piece');
    const viaCmd = (() => { try { return raw && JSON.parse(raw).viaCmd; } catch { return false; } })();
    const tileOrStash = e.dataTransfer.types.includes('text/blip-tile') || e.dataTransfer.types.includes('text/blip-stash');
    if (!viaCmd && !tileOrStash && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); setHint(Date.now()); return; }
    // 콘텐츠 위면 놓은 자리. 콘텐츠 화면 밖(또는 아직 없음)이면 그 자리에 떠 있는 아이템으로
    const vEl = e.target.closest('.viewer') || null;
    const pane = e.currentTarget.getBoundingClientRect();
    const float = (pc, i = 0) => { countBrought(1); setFloats(fs => [...fs, { id: 'f' + ++pid, piece: pc, x: e.clientX - pane.left + i * 18, y: e.clientY - pane.top + i * 18 }]); };
    // 놓은 자리 = 마우스 자리. 캔버스 프레임이면 그 프레임을 재서, 피드 틀이면 .cs를 재서 계산
    const fEl = e.target.closest?.('.cv-frame[data-layer]') || document.elementsFromPoint(e.clientX, e.clientY).find(n => n.matches?.('.cv-frame[data-layer]'));
    const at = (dx = 0) => {
      const box = fEl || vEl?.querySelector('.cs');
      if (!box) return { x: 195 + dx, y: 244 + dx };
      // 프레임은 논리 크기가 늘 390×488 (크기 슬라이더 · 줌과 무관)
      const v = box.getBoundingClientRect(), lw = fEl ? 390 : (box.offsetWidth || 390), lh = fEl ? 488 : (box.offsetHeight || 488), k = v.width / lw;
      return { x: clamp((e.clientX - v.left) / k + dx, 20, lw - 20), y: clamp((e.clientY - v.top) / k + dx, 20, lh - 20) };
    };
    // 던져 둔 아이콘·폴더를 화면에 넣기 = 불러오기: 링크는 장으로, 조각은 놓은 자리에
    const stash = e.dataTransfer.getData('text/blip-stash');
    if (stash) {
      e.preventDefault();
      const list = JSON.parse(stash);
      list.filter(a => a.tileKey).forEach(a => dropTile(a.tileKey));
      const clips = list.filter(a => !a.tileKey).map(a => a.piece || { kind: 'note', text: a.title + '\n' + (a.url || a.sum) });
      if (!vEl) { clips.forEach((c, i) => float(c, i)); return; }
      const L = project.layers[index];
      if (L && clips.length) {
        countBrought(clips.length);
        const made = clips.map((c, i) => ({ ...c, id: 'pc' + ++pid, ...at(i * 18), scale: 1 }));
        updateLayer(L.id, l => vivid({ ...l, pieces: [...(l.pieces || []), ...made] }));
      }
      return;
    }
    // Peel로 끌어 온 장 전체(또는 위 띠의 콘텐츠)는 오른쪽 어디에 놓아도 레이어로 추가
    const page = e.dataTransfer.getData('text/blip-tile');
    if (!raw && page) { e.preventDefault(); dropTile(page); return; }
    if (!raw) return;
    // 캔버스 프레임 위에 놓으면: 그 장의 조각으로 (vEl이 없어도)
    if (fEl) {
      e.preventDefault();
      countBrought(1);
      const lid = fEl.dataset.layer;
      updateLayer(lid, l => vivid({ ...l, pieces: [...(l.pieces || []), { ...JSON.parse(raw), id: 'pc' + ++pid, ...at(), scale: 1 }] }));
      return;
    }
    e.preventDefault();
    // Cmd+Shift로 여러 개 골라 함께 끈 것: 놓은 자리에서 조금씩 비켜 차례로
    const many = (() => { try { return JSON.parse(e.dataTransfer.getData('text/blip-pieces') || 'null'); } catch { return null; } })();
    if (many?.length > 1) {
      if (!vEl) { many.forEach((pc, i) => float(pc, i)); return; }
      const L0 = project.layers[index];
      if (!L0) return;
      countBrought(many.length);
      updateLayer(L0.id, l => vivid({ ...l, pieces: [...(l.pieces || []), ...many.map((pc, i) => ({ ...pc, id: 'pc' + ++pid, ...at(i * 22), scale: 1 }))] }));
      return;
    }
    if (!vEl) { float(JSON.parse(raw)); return; }
    const L = project.layers[index];
    if (!L) return;
    countBrought(1);
    const piece = { ...JSON.parse(raw), id: 'pc' + ++pid, ...at(), scale: 1 };
    const trait = L.kind === 'criterion' && traitOfPiece(piece);
    updateLayer(L.id, l => vivid({
      ...l,
      pieces: [...(l.pieces || []), piece],
      ...(trait ? { trait, choices: splitBy(trait, basisOf(posts)) } : {})
    }));
    setSel({ layerId: L.id, key: 'piece:' + piece.id });
  };
  const floatDown = e => {
    const el = e.target.closest('[data-piece]');
    if (!el || e.button !== 0) return;
    e.stopPropagation(); // 빈칸 그리기 등이 시작되지 않게
    const id = el.dataset.piece;
    // 최소화 버튼 · 최소화된 아이콘: 눌렀다 바로 떼면 접기/펼치기, 끌면 옮기기 (아래 up에서)
    // 가져온 컴포넌트: × = 바로 지우기 · 오른쪽 아래 = 잡아 끌어 크기
    if (e.target.closest('[data-del]')) { setFloats(fs => fs.filter(f => f.id !== id)); return; }
    const rsEl = e.target.closest('[data-rs]');
    if (rsEl) {
      const f0 = floats.find(f => f.id === id), s0 = f0.piece.scale || 1, w0 = el.getBoundingClientRect().width, x0 = e.clientX;
      rsEl.setPointerCapture(e.pointerId);
      const mv = ev => setFloats(fs => fs.map(f => (f.id === id ? { ...f, piece: { ...f.piece, scale: Math.max(.3, Math.min(3, s0 * (w0 + (ev.clientX - x0) * 2) / w0)) } } : f)));
      const up = () => { rsEl.removeEventListener('pointermove', mv); rsEl.removeEventListener('pointerup', up); rsEl.removeEventListener('pointercancel', up); };
      rsEl.addEventListener('pointermove', mv); rsEl.addEventListener('pointerup', up); rsEl.addEventListener('pointercancel', up);
      return;
    }
    const minHit = !!e.target.closest('[data-min]');
    if (e.target.closest('[data-from]')) { edit.openFrom(e.target.closest('[data-from]').dataset.from); return; }
    const f0 = floats.find(f => f.id === id);
    const x0 = e.clientX, y0 = e.clientY;
    const cmd = true; // 떠 있는 것은 Cmd 없이도 그냥 끌어서 옮김 (놓아 둔 것을 다시 옮기기)
    el.setPointerCapture(e.pointerId);
    const mv = ev => cmd && setFloats(fs => fs.map(f => (f.id === id ? { ...f, x: f0.x + ev.clientX - x0, y: f0.y + ev.clientY - y0 } : f)));
    const up = ev => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      // 네모 위에 뜬 경험 아이콘(전세계 빵지도): 누르면 접기 대신 왼쪽에 그 경험의 폴더가 열림
      if (minHit && id.startsWith('fw') && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) { openExp(f0.piece.name); return; }
      if (minHit && (!cmd || Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5)) { setFloats(fs => fs.map(f => (f.id === id ? { ...f, piece: { ...f.piece, min: !f.piece.min } } : f))); return; }
      if (!cmd) return;
      // 캔버스 프레임(또는 피드 화면) 위에 놓았으면 그 장의 조각으로 옮김 · 벤치 슬롯이면 벤치의 애셋으로
      const under = document.elementsFromPoint(ev.clientX, ev.clientY);
      const fEl = under.find(n => n.matches?.('.cv-frame[data-layer]'));
      const vEl = under.find(n => n.matches?.('.pane.edit .viewer'));
      if (fEl) {
        const v = fEl.getBoundingClientRect(), k = v.width / 390;
        edit.addPiece(fEl.dataset.layer, { ...f0.piece, x: clamp((ev.clientX - v.left) / k, 20, 370), y: clamp((ev.clientY - v.top) / k, 20, 468) });
        setFloats(fs => fs.filter(f => f.id !== id));
        return;
      }
      const L = project.layers[index];
      if (!vEl || !L || !showBoard) return;
      const box = vEl.querySelector('.cs') || vEl, v = box.getBoundingClientRect(), lw = box.offsetWidth || 390, lh = box.offsetHeight || 488, k = v.width / lw;
      edit.addPiece(L.id, { ...f0.piece, x: clamp((ev.clientX - v.left) / k, 20, lw - 20), y: clamp((ev.clientY - v.top) / k, 20, lh - 20) }); // 아이콘이면 아이콘 그대로
      setFloats(fs => fs.filter(f => f.id !== id));
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  const dragOver = e => {
    const ty = e.dataTransfer.types;
    if (!ty.includes('text/blip-piece') && !ty.includes('text/blip-tile') && !ty.includes('text/blip-stash')) return;
    e.preventDefault(); // 오른쪽 화면 전체가 받음
    // 옮기는 커서(화살표). 복사만 허락한 것(위 띠 등)은 복사로
    e.dataTransfer.dropEffect = ['move', 'copyMove', 'linkMove', 'all'].includes(e.dataTransfer.effectAllowed) ? 'move' : 'copy';
    if (!dropOver) setDropOver(true);
  };

  // ---------- 드로잉키트 ----------
  const selLayer = (sel && project.layers.find(l => l.id === sel.layerId)) || null;
  const kitLayer = selLayer || project.layers[index];
  const kitKey = selLayer ? sel.key : 'bg';
  const selPiece = kitKey.startsWith('piece:') ? kitLayer?.pieces?.find(p => 'piece:' + p.id === kitKey) : null;
  const kitTarget = kitKey === 'bg' ? { type: 'bg', label: '배경' }
    : selPiece?.kind === 'note' ? { type: 'text', label: '텍스트', color: kitLayer?.styles?.[kitKey]?.color }
    : selPiece?.kind === 'shape' ? { type: 'shape', label: SHAPE_LABEL[selPiece.shape] || '도형', color: kitLayer?.styles?.[kitKey]?.color }
    : kitKey.startsWith('piece:') ? { type: 'piece', label: '조각' }
    : kitKey.startsWith('comp:') ? { type: 'piece', label: '컴포넌트' }
      : { type: 'text', label: EL_LABEL[kitKey] || '글자', color: kitLayer?.styles?.[kitKey]?.color };
  const onTool = k => {
    if (locked) { nudge(); return; }
    if (!kitLayer) return;
    const styles = { ...(kitLayer.styles || {}) };
    let pieces = kitLayer.pieces;
    let moves = kitLayer.moves;
    // 컴포넌트: 크기·모서리는 moves에 (조각과 같은 도구)
    if (kitKey.startsWith('comp:') && (k === 'scale+' || k === 'scale-' || k === 'round')) {
      const key = kitKey.slice(5), o = moves?.[key] || {};
      const next = k === 'round' ? { ...o, r: !o.r } : { ...o, s: clamp((o.s || 1) * (k === 'scale+' ? 1.15 : 1 / 1.15), .3, 4) };
      updateLayer(kitLayer.id, l => vivid({ ...l, moves: { ...l.moves, [key]: next } }));
      return;
    }
    if (k.startsWith('bg:')) styles.bg = { background: k.slice(3) };
    else if (k === 'size+' || k === 'size-') {
      const el = stageRef.current.querySelector(`[data-layer="${kitLayer.id}"] ` + (kitKey.startsWith('piece:') ? `[data-piece="${kitKey.slice(6)}"]` : `[data-el="${kitKey}"]`));
      const px = el ? parseFloat(getComputedStyle(el).fontSize) : 16;
      styles[kitKey] = { ...styles[kitKey], fontSize: Math.round(px * (k === 'size+' ? 1.15 : 1 / 1.15)) + 'px' };
    } else if (k === 'color') {
      const cur = styles[kitKey]?.color;
      styles[kitKey] = { ...styles[kitKey], color: KIT_COLORS[(KIT_COLORS.indexOf(cur) + 1) % KIT_COLORS.length] };
    } else if (k === 'scale+' || k === 'scale-') {
      const id = kitKey.slice(6);
      pieces = pieces.map(p => (p.id === id ? { ...p, scale: clamp((p.scale || 1) * (k === 'scale+' ? 1.15 : 1 / 1.15), .4, 3) } : p));
    } else if (k === 'round') {
      styles[kitKey] = { ...styles[kitKey], borderRadius: styles[kitKey]?.borderRadius ? undefined : '999px' };
    }
    updateLayer(kitLayer.id, l => vivid({ ...l, styles, pieces, moves }));
  };

  // 드로잉키트의 Image/video… → 지금 장 가운데에
  const addMedia = (src, media) => {
    if (locked) { nudge(); return; }
    const L = project.layers[index];
    if (L) edit.addPiece(L.id, { kind: 'media', media, src, w: 220, x: 195, y: 244 });
  };
  // 그리는 도구를 고른 동안 오른쪽 화면의 커서
  useEffect(() => {
    document.body.classList.toggle('tool-draw', tool !== 'move' && tool !== 'text');
    document.body.classList.toggle('tool-text', tool === 'text');
  }, [tool]);

  // Publish: 반투명 제안까지 모두 확정하고 건넬 링크를 복사
  const share = async () => {
    if (locked) { nudge(); return; }
    // 출력으로 표기한 장이 하나도 없으면 발행 불가 (캔버스의 빈 장은 상관없음)
    const line = slotsOf().filter(x => !x.startsWith('e:'));
    if (!line.length) {
      dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '발행할 장이 없어요 — 장의 ○발행을 눌러 출력 순서를 매겨 주세요' } }));
      return;
    }
    updateLayers(ls => ls.map(vivid));
    workAct('Publish · 링크 복사');
    const url = location.origin + location.pathname + '#/b/' + project.id;
    try { await navigator.clipboard.writeText(url); } catch { /* 복사가 막혀도 표시는 그대로 */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  // Commit: 건네지 않고 지금 판 전체를 그대로 저장 (반투명 제안도 선명해짐)
  const commit = () => {
    if (!showBoard) return;
    updateLayers(ls => ls.map(vivid));
    workAct('Commit · 판 저장');
    setSel(null); setPieceWiggle(null); setTool('move');
    setSaved(Date.now());
  };
  // 빈칸 선언 → Text (판의 장이 아닌 곳): 오른쪽에 떠 있는 글을 놓고 바로 쓰기 (Enter = 끝)
  useEffect(() => {
    const on = e => {
      const pane = document.querySelector('.pane.edit')?.getBoundingClientRect();
      if (!pane) return;
      const inside = e.detail.x >= pane.left && e.detail.x <= pane.right && e.detail.y >= pane.top && e.detail.y <= pane.bottom;
      const x = inside ? e.detail.x - pane.left : pane.width / 2, y = inside ? e.detail.y - pane.top : pane.height / 2;
      const id = 'f' + Date.now();
      setFloats(fs => [...fs, { id, piece: { kind: 'note', text: '텍스트', scale: 1 }, x, y }]);
      setTimeout(() => {
        const el = document.querySelector(`.floats [data-piece="${id}"] [data-ptext]`);
        if (!el) return;
        el.contentEditable = 'true'; el.focus();
        const r = document.createRange(); r.selectNodeContents(el);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        const key = ev => { if (ev.key === 'Escape' || (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing)) { ev.preventDefault(); el.blur(); } };
        el.addEventListener('keydown', key);
        el.addEventListener('blur', () => {
          el.removeEventListener('keydown', key); el.contentEditable = 'false';
          const text = el.innerText.replace(/\n+$/, '') || '텍스트';
          setFloats(fs => fs.map(f => (f.id === id ? { ...f, piece: { ...f.piece, text } } : f)));
        }, { once: true });
      }, 60);
    };
    addEventListener('blip:floattext', on);
    return () => removeEventListener('blip:floattext', on);
  }, []);

  // Create New: 지금 판은 그대로 두고, 제목 없는 새 판을 열기 (+ 하나로 시작 — "어떤 콘텐츠를 만드실건가요?")
  const createNew = () => {
    const nb = makeNewBoard();
    setApps(list => [nb, ...list]);
    setProjectId(nb.id);
    setIndex(0); setSel(null); setPieceWiggle(null); setTool('move');
    setFresh([]);
  };
  const [pubOpen, setPubOpen] = useState(false);
  // 리믹스 = 화면 잡아뜯기 (2026-11-27): 왼쪽 화면 머리(.ch)를 잡아 오른쪽으로 끌어 놓으면
  //   '이 페이지만 / 콘텐츠 전체'를 물어 그대로 복사. 드롭다운은 뺌
  const [tearGhost, setTearGhost] = useState(null); // 끌고 가는 중의 고스트
  const [remixAsk, setRemixAsk] = useState(null);   // 놓은 자리의 선택 카드 { x, y }
  const headTearDown = e => {
    if (e.button !== 0 || !source || currentTile?.type === 'post' || currentTile?.type === 'bundle') return;
    const h = e.target.closest('.ch');
    if (!h || e.target.closest('input, textarea, [contenteditable="true"], .ch-nav')) return; // ‹ › · 입력 중만 빼고 머리 어디든 잡힘
    const st = { x0: e.clientX, y0: e.clientY, on: false };
    const mv = ev => {
      if (!st.on && Math.hypot(ev.clientX - st.x0, ev.clientY - st.y0) < 8) return;
      st.on = true;
      setTearGhost({ x: ev.clientX, y: ev.clientY, title: source.title });
    };
    const up = ev => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      setTearGhost(null);
      if (!st.on) return;
      // 끌고 난 직후의 클릭(제목 편집 열기 등)은 무시
      const eat = c => { c.stopPropagation(); c.preventDefault(); };
      addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', eat, { capture: true }), 0);
      if (document.elementsFromPoint(ev.clientX, ev.clientY).some(n => n.closest?.('.pane.edit'))) {
        setRemixAsk({ x: Math.min(ev.clientX, innerWidth - 230), y: Math.min(ev.clientY, innerHeight - 150) });
      }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [wins, setWins] = useState([]); // 작은 새 창들 (카리나 맛집 등)
  // 빈칸 선언의 BlipAI(B) → 왼쪽 BlipAI 대화창
  useEffect(() => { const on = e => setGpt({ id: Date.now(), seed: e.detail.seed }); addEventListener('blip:ai', on); return () => removeEventListener('blip:ai', on); }, []);
  const [hint, setHint] = useState(0); // Cmd 없이 놓았을 때 잠깐 알림
  const [toast, setToast] = useState(null); // 짧은 알림 (예: 맥락 추가)
  useEffect(() => { const on = e => setToast({ id: Date.now(), text: e.detail.text }); addEventListener('blip:toast', on); return () => removeEventListener('blip:toast', on); }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 1800); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { if (!hint) return undefined; const t = setTimeout(() => setHint(0), 1600); return () => clearTimeout(t); }, [hint]);
  // 콘텐츠 틀 크기 (Publish 메뉴 맨 위): 없으면 기본 카드(390×488)
  const [canvas, setCanvas] = useState(null);
  const [own, setOwn] = useState({ w: '', h: '' });
  useEffect(() => {
    if (!pubOpen) return undefined;
    const close = e => { if (!e.target.closest?.('.pub')) setPubOpen(false); };
    const esc = e => { if (e.key === 'Escape') setPubOpen(false); };
    addEventListener('pointerdown', close, true); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', close, true); removeEventListener('keydown', esc); };
  }, [pubOpen]);

  const search = q => { setQuery(q); setPath([]); };

  // GPT 대화창의 답 (데모: 가진 재료에서 찾아 카드로 보여줌)
  const gptAnswer = q => {
    if (!q) return { text: '무엇을 만들지 같이 정해봐요.\n어떤 빵, 어떤 동네 이야기인가요?' };
    const hits = rankBy(tiles, q, true).slice(0, 3);
    return hits.length
      ? { text: `‘${q}’ 쪽으로 ${hits.length}개 찾았어요.\n눌러서 왼쪽에서 보거나, 오른쪽 아래 타임라인으로 끌어다 담으세요.`, tiles: hits }
      : { text: `가진 재료 중엔 ‘${q}’에 맞는 게 아직 없어요.\n빵 이름(소금빵, 크루아상…)이나 동네(연남, 성수…)로 물어봐 주세요.` };
  };
  const openTile = t => (A ? pickA(t) : select(0, t));

  // 인스타그램처럼: 왼쪽 콘텐츠를 위로 밀면 같은 칸의 다음 콘텐츠, 아래로 밀면 이전 콘텐츠
  // 카드 전체(테두리까지)가 움직임: 손을 따라 밀린 쪽으로 빠져나가고(Carousel) → 다음 카드가 반대쪽에서 들어옴(in)
  const [swipe, setSwipe] = useState(null); // { dir, phase: 'in' }
  const swiping = useRef(false);
  const stepContent = dir => {
    const k = Math.max(0, path.length - 1);
    // A: 첫 슬라이더의 마지막(나만의 빵집지도)에서 위아래로 끌면 = 새 콘텐츠 'AI안경 이슈 몰아보기'가 그 뒤에 생김 (한 번만)
    if (A && !swiping.current && currentKey === slide.items[slide.items.length - 1] && !feed.includes('app:aig')) {
      if (!apps.some(a => a.id === 'aig')) setApps(list => [...list, AIG_APP()]);
      swiping.current = true;
      deriveNext('app:aig');
      setSwipe({ dir, phase: 'in' });
      setTimeout(() => { setSwipe(null); swiping.current = false; }, 380);
      return;
    }
    // A: 위로 밀기 = 다음 것, 끌어내리기 = 이전 것. 맨 첫 콘텐츠에서 끌어내리면 = 새로고침 (새 콘텐츠가 붙지 않음)
    // 넘기는 순서 = 아래 슬라이더에 보이는 순서 그대로 (+로 붙인 건 슬라이더 끝에 있으니 넘겨도 끝에서)
    const list = A ? slide.items.map(tileByKey).filter(Boolean) : columns[k]?.items || [];
    if (!list.length) return;
    const i = path.length ? list.findIndex(t => t.key === path[k]) : -1;
    if (A && dir < 0 && i <= 0) {
      if (swiping.current) return;
      swiping.current = true;
      setPIndex(0);
      setSwipe({ dir, phase: 'in' });
      setTimeout(() => { setSwipe(null); swiping.current = false; }, 380);
      return;
    }
    // A: 맨 끝에서 더 내리면 = 새 콘텐츠 하나가 슬라이더 끝에 붙음 (+ 버튼 대신)
    if (A && dir > 0 && i === list.length - 1) {
      if (swiping.current) return;
      const [t] = freshPicks(1);
      if (!t) return;
      swiping.current = true;
      setFeed(f => [...f.filter(x => x !== t.key), t.key]);
      select(0, t);
      setBurst({ id: Date.now(), keys: [t.key] });
      setSwipe({ dir, phase: 'in' });
      setTimeout(() => { setSwipe(null); swiping.current = false; }, 380);
      return;
    }
    const next = list[i + dir];
    if (!next || swiping.current) return; // 처음/끝이면 그대로, 움직이는 중엔 한 번만
    // 빠져나가는 쪽은 Carousel이 손을 따라 이미 보냄 → 여기선 다음 카드가 반대쪽에서 들어오기만
    swiping.current = true;
    select(A ? 0 : k, next);
    setSwipe({ dir, phase: 'in' });
    setTimeout(() => { setSwipe(null); swiping.current = false; }, 380); // 위 띠에서 고를 땐 방향 애니메이션 없이
  };

  // Insert ME에서 내가 고르고 적는 것 (고른 순서 유지: 먼저 고른 빵이 궁합 1순위)
  const meFns = me && {
    ...me,
    onPick: i => setMe(m => {
      const n = BREADS[i];
      return { ...m, picks: m.picks.includes(n) ? m.picks.filter(x => x !== n) : [...m.picks, n] };
    }),
    onField: (k, v) => setMe(m => ({ ...m, fields: { ...m.fields, [k]: v } }))
  };

  // ---------- A안: 블립과의 대화 (차례 = 내가 한 것 + 블립의 답 3개) ----------
  const [turns, setTurns] = useState(() => (A ? [...SEED_TURNS, { ...START_TURN, when: nowStr() }].map(t => ({ ...t, id: 't' + ++tid })) : []));
  const [heard, setHeard] = useState(null); // 듣는 중인 차례 (잠깐 뒤 답이 띠에 들어옴)
  const [history, setHistory] = useState(false);
  const [hand, setHand] = useState(false); // ✋ 손 따라가기 (/hand에서만): 손이 있는 쪽 화면이 넓어짐. 끄면 반반 고정
  const [paneFocus, setPaneFocus] = useState(null);
  const [ratio] = useState(.5); // 왼쪽(읽기) : 오른쪽(만들기) 비율 — 가운데 선 끌기는 꺼 둠 (다시 켜면 setRatio)
  const [resizing] = useState(false); // 가운데 선 끌기를 다시 켜면 setResizing
  const workRef = useRef(null);
  const [strip] = useState(false); // 위 띠는 처음엔 숨김. 찾은 것들은 히스토리에서만
  useEffect(() => {
    if (!heard) return undefined;
    const t = setTimeout(() => { setTurns(ts => [...ts, { ...heard, id: 't' + ++tid, when: nowStr() }]); setHeard(null); }, 650);
    return () => clearTimeout(t);
  }, [heard]);
  const lastCtx = turns[turns.length - 1]?.ctx;
  const hear = (act, list, ctx) => {
    const items = [...new Set(list.map(t => t.key))].slice(0, PER_TURN);
    if (A && items.length) setHeard({ act, items, ctx });
  };
  // 띠에는 히스토리를 두지 않음: 내 선택의 결과(지금 차례 3개)와 그 다음 예측값만.
  // 예측 = 결과 중 가장 그럴듯한 것(첫째)을 고른다면 블립이 이어서 건넬 것들
  const nowItems = turns[turns.length - 1]?.items || [];
  const lead = nowItems.length ? tileByKey(nowItems[0]) : null;
  const predicted = A && lead ? relatedOf(lead, [lead.key, ...nowItems, ...path]).slice(0, PER_TURN) : []; // 지금 보고 있는 것(path)은 예측에서 뺌
  const pickA = tile => {
    select(0, tile);
    hear({ type: 'pick', key: tile.key }, relatedOf(tile, [tile.key]), ctxOf(tile.title, lastCtx));
  };
  // 블랭크 선언·알고리즘 설정기에서 적은 말: 플랫폼을 가리지 않고 가져온 것(found) 먼저
  // 검색: 결과 3개 → 다인 취향 순으로 왼쪽에 (첫째 = 카드뉴스, 나머지 = 아래 슬라이더).
  // 무엇을 검색했는지는 화면에 띄우지 않고 히스토리(위에서 끌어내리기)로만 감
  // 블립 페이지의 한 줄(예: 라 파리지엥)을 누르면 → 그것만의 페이지가 카드에 크게, 원래 보던 것·나머지는 아래에서 작게
  // 아래 슬라이더: 한 번이라도 찾았으면 처음 3개는 '오늘의 제안' 하나로 묶임.
  //   묶음을 누르면 → 셋이 원래 크기로 펼쳐지고, 찾아 온 것들은 작게
  //   그 밖엔 → 지금 보는 것만 원래 크기, 나머지는 모두 작게
  const slide = (() => {
    const extras = feed.filter(k => !FIRST_FEED.includes(k));
    // 처음 3개를 '오늘의 제안' 하나로 접지 않음 (2026-11-21 사용자 요청): 새 콘텐츠는 셋 뒤에 4번째 · 5번째로 이어 붙음
    const folded = false;
    // 묶음은 처음 3개 중 앞선 것의 자리에 (순서를 바꿔 옮길 수 있음). 펼치면 그 자리에 셋이 나란히
    const firsts = feed.filter(k => FIRST_FEED.includes(k));
    const at0 = feed.findIndex(k => FIRST_FEED.includes(k));
    const group = folded ? [TODAY] : firsts;
    const items = !extras.length || at0 < 0 ? feed : [...feed.slice(0, at0).filter(k => !FIRST_FEED.includes(k)), ...group, ...feed.slice(at0).filter(k => !FIRST_FEED.includes(k))];
    const at = folded && FIRST_FEED.includes(currentKey) ? items.indexOf(TODAY) : items.indexOf(currentKey);
    const mini = items.map(k => (k === TODAY ? !FIRST_FEED.includes(currentKey)
      : k !== currentKey));
    return { items, index: at, mini, extras, firsts };
  })();
  const todayCover = { id: TODAY, kind: 'card', color: '#f3f2ee', bread: 'croissant', head: '오늘의\n제안', sub: FIRST_FEED.length + '개',
    lines: FIRST_FEED.map(k => tileByKey(k)?.title).filter(Boolean) };
  // − : 이 레이어를 왼쪽 슬라이더에서 뺌 (오늘의 제안 묶음이면 셋 다). 보고 있던 것이면 옆 것으로
  // 블립이 새로 건넬 콘텐츠: 아직 안 띄운 것 · 내가 뺀 적 없는 것 중 무작위
  const removedRef = useRef(new Set());
  const freshPicks = (n, except = []) => {
    const skip = new Set([...feed, ...except, ...removedRef.current]);
    const ok = t => t.type === 'app' && !skip.has(t.key) && !apps.find(a => a.id === t.id)?.detail;
    // 무작위로 (아직 안 본 것 · 뺀 적 없는 것 중에서)
    return tiles.filter(ok).map(t => ({ t, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, n).map(x => x.t);
  };
  const dropFromFeed = k => {
    const gone = k === TODAY ? FIRST_FEED : [k];
    gone.forEach(x => removedRef.current.add(x));
    const rest = feed.filter(x => !gone.includes(x));
    // 다 빼면: 블립이 새로 3개를 건넴 (뺀 것은 다시 안 나옴)
    if (!rest.length) {
      const three = freshPicks(3, gone);
      if (three.length) {
        setFeed(three.map(t => t.key));
        setSuggestOpen(false);
        select(0, three[0]);
        setBurst({ id: Date.now(), keys: three.map(t => t.key) });
        return;
      }
    }
    setFeed(rest);
    if (gone.includes(currentKey) && rest.length) {
      const i = Math.max(0, feed.indexOf(currentKey) - 1);
      const t = tileByKey(rest[Math.min(i, rest.length - 1)]);
      if (t) select(0, t);
    }
  };
  const slideGo = k => {
    if (k === TODAY) { setSuggestOpen(true); const t = tileByKey(FIRST_FEED.includes(currentKey) ? currentKey : FIRST_FEED[0]); if (t) select(0, t); return; }
    if (slide.extras.includes(k)) setSuggestOpen(false);
    const t = tileByKey(k);
    if (t) select(0, t);
  };
  // 왼쪽 아래 슬라이더 위에서 마우스 휠(또는 트랙패드 좌우) = 이전 · 다음 콘텐츠 (한 번 굴림 = 한 칸, 몰려 오는 관성은 한 칸으로)
  const wheelNav = useRef(null);
  wheelNav.current = dir => {
    const i = Math.max(0, slide.index) + dir, k = slide.items[i];
    if (k) slideGo(k);
  };
  useEffect(() => {
    const w = { sum: 0, lock: false, t: 0 };
    const on = e => {
      if (!e.target.closest?.('.pane.dig .slider') || e.ctrlKey) return;
      e.preventDefault();
      clearTimeout(w.t);
      w.t = setTimeout(() => { w.lock = false; w.sum = 0; }, 200);
      if (w.lock) return;
      w.sum += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(w.sum) < 30) return;
      w.lock = true;
      wheelNav.current(w.sum > 0 ? 1 : -1);
    };
    addEventListener('wheel', on, { passive: false });
    return () => removeEventListener('wheel', on);
  }, []);
  // 새로 띄우는 것은 맨 끝이 아니라 지금 보던 것 바로 오른쪽에 (파생된 새 레이어). 이미 있던 것이면 그 자리로 옮김
  const deriveNext = key => {
    setSuggestOpen(false); // 새로 찾으면 처음 3개(오늘의 제안)는 다시 묶임
    setFeed(f => {
      const rest = f.filter(k => k !== key);
      const at = rest.indexOf(currentKey);
      return [...rest.slice(0, at + 1), key, ...rest.slice(at + 1)];
    });
    select(0, { key });
  };
  useEffect(() => {
    if (!A) return undefined;
    const open = e => {
      const { row } = e.detail;
      const id = 'd-' + row.name;
      if (!apps.some(a => a.id === id)) setApps(list => [...list, detailApp(id, row)]);
      deriveNext('app:' + id);
      setSwipe({ dir: 1, phase: 'in' });
      setTimeout(() => setSwipe(null), 380);
    };
    addEventListener('blip:open', open);
    return () => removeEventListener('blip:open', open);
  });
  // 콘텐츠 네모 밖에 놓은 조각 → 떠 있는 아이템 / 지도 설계 대화 → 왼쪽 / 대화가 끝나면 아이템이 지도로 / 아이템을 지도에 합치기
  useEffect(() => {
    if (!A) return undefined;
    const pieceOf = (layerId, id) => project.layers.find(l => l.id === layerId)?.pieces?.find(p => p.id === id);
    const unpin = e => {
      const { layerId, piece, x, y } = e.detail;
      const pc = pieceOf(layerId, piece), pane = document.querySelector('.pane.edit')?.getBoundingClientRect();
      if (!pc || !pane) return;
      const { id, ...rest } = pc; void id;
      edit.removePiece(layerId, piece);
      setFloats(fs => [...fs, { id: 'f' + Date.now(), piece: rest, x: x - pane.left, y: y - pane.top }]);
    };
    const design = e => {
      const { layerId, piece, name } = e.detail;
      const id = 'map-' + piece;
      if (!apps.some(a => a.id === id)) {
        setApps(list => [...list, { id, title: name + ' 상세 설계', by: 'Blip', mine: false, detail: true, layers: [makeLayer('mapchat', { app: id, name, layerId, piece })] }]);
      }
      deriveNext('app:' + id);
      setBurst({ id: Date.now(), keys: ['app:' + id] });
    };
    const done = e => {
      const { layerId, piece, cfg } = e.detail;
      updateLayer(layerId, l => ({ ...l, pieces: (l.pieces || []).map(p => (p.id === piece ? { ...p, kind: 'map', cfg, pins: p.pins || [], miss: p.miss || [], min: false, x: 195, y: 244, scale: 1 } : p)) }));
    };
    const merge = e => {
      const { layerId, map, item, name, x, y } = e.detail;
      // 지도에 던진 아이템 → 📍
      //   셀럽 인증 빵집(묶음): 위치를 아는 곳은 📍가 하나씩, 모르는 곳은 '못 찾았어요' (이미 꽂힌 곳은 그대로)
      //   그 밖: 블립이 모아 둔 곳이면 그 위치에, 아니면 놓은 자리에 내 메모 핀
      const now = Date.now();
      const g = document.querySelector(`.pane.edit .stage [data-piece="${map}"] .mm-geo`)?.getBoundingClientRect();
      const drop = g && x != null ? { fx: Math.min(1, Math.max(0, (x - g.left) / g.width)), fy: Math.min(1, Math.max(0, (y - g.top) / g.height)) } : { fx: .5, fy: .5 };
      updateLayer(layerId, l => ({ ...l, pieces: (l.pieces || []).filter(p => p.id !== item).map(p => {
        if (p.id !== map) return p;
        const has = new Set((p.pins || []).map(q => q.name));
        if (!isCeleb(name)) {
          const f = findPlace(name, p.cfg?.region);
          const one = f && !f.outside ? { ...f, id: 'pin' + now, at: now, m: 1, i: 0 } : { id: 'pin' + now, note: name, ...drop, at: now, m: 1, i: 0 };
          return { ...p, merge: { name, at: now }, pins: [...(p.pins || []), one] };
        }
        const add = CELEB_BAKERIES.filter(b => b.lat && !has.has(b.name)).map((b, i) => ({ id: 'pin' + now + i, name: b.name, who: b.who, where: b.where, city: '파리', lat: b.lat, lon: b.lon, at: now, m: 1, i }));
        const miss = CELEB_BAKERIES.filter(b => !b.lat && !(p.miss || []).some(q => q.name === b.name)).map(b => ({ name: b.name, who: b.who }));
        return { ...p, merge: { name, at: now }, pins: [...(p.pins || []), ...add], miss: [...(p.miss || []), ...miss] };
      }) }));
    };
    // 지도 위 📍: 직접 찍기(add) · 옮기기/이름(set) · 빼기(del)
    const pin = e => {
      const { layerId, map, op, pin: q } = e.detail;
      updateLayer(layerId, l => ({ ...l, pieces: (l.pieces || []).map(p => {
        if (p.id !== map) return p;
        const pins = p.pins || [];
        if (op === 'add') return { ...p, pins: [...pins, q] };
        if (op === 'del') return { ...p, pins: pins.filter(x => x.id !== q.id) };
        return { ...p, pins: pins.map(x => (x.id === q.id ? { ...x, ...q } : x)) };
      }) }));
    };
    addEventListener('blip:unpin', unpin); addEventListener('blip:mapdesign', design); addEventListener('blip:mapdone', done); addEventListener('blip:mapmerge', merge); addEventListener('blip:mappin', pin);
    return () => { removeEventListener('blip:unpin', unpin); removeEventListener('blip:mapdesign', design); removeEventListener('blip:mapdone', done); removeEventListener('blip:mapmerge', merge); removeEventListener('blip:mappin', pin); };
  });
  const askA = (q, picks, view) => {
    // 'blip ai' (블립 AI) 만 적으면: 왼쪽에 BlipAI 대화창 (오른쪽에 띄우려면 side: 'right')
    if (/^\s*(blip\s*ai|블립\s*(ai|에이아이))\s*$/i.test(q)) { setGpt({ id: Date.now(), seed: '' }); return; }
    // 지금 열린 콘텐츠가 그 말을 직접 받으면(예: 댓글 거르기) 검색하지 않고 거기서 처리
    const ask = new CustomEvent('blip:ask', { detail: { q }, cancelable: true });
    dispatchEvent(ask);
    if (ask.defaultPrevented) return;
    // '지도'라고만 선언하면 → 왼쪽에 지도 컴포넌트 진열대 (지도 삽입 API · 지도 이미지 · [지역명] 지도). 담으면 오른쪽 판에서 바로 씀
    if (isMapShop(q)) {
      const id = 'mapshop' + Date.now();
      setApps(list => [...list, MAPSHOP_APP(id)]);
      dispatchEvent(new CustomEvent('blip:act', { detail: { label: '‘지도’ 보기', kind: 'open', ctx: 'mapshop', key: 'app:' + id, title: '지도' } }));
      deriveNext('app:' + id);
      return;
    }
    // "내가 다녀온 해외 빵집들" → 왼쪽에 폴더로 (나라 → 도시)
    if (isTrips(q)) {
      const id = 'trips' + Date.now();
      const tapp = TRIPS_APP(id);
      setApps(list => [...list, tapp]);
      dispatchEvent(new CustomEvent('blip:act', { detail: { label: '‘' + tapp.title + '’ 보기', kind: 'open', ctx: 'trips', key: 'app:' + id, title: tapp.title } }));
      hear({ type: 'search', q }, [], ctxOf(q, lastCtx));
      deriveNext('app:' + id);
      setBurst({ id: Date.now(), keys: ['app:' + id] });
      return;
    }
    // 카리나 사진 위에서 "카리나 맛집" → 새 페이지가 아니라 작은 새 창 (− 로 바로 닫음). 내용은 사용자가 준 그대로
    if (isKarinaFood(q)) {
      const v = document.querySelector('.pane.dig .viewer')?.getBoundingClientRect();
      const x = v ? Math.min(innerWidth - 316, v.right - 150) : 80, y = v ? v.top + 30 : 80;
      setWins(ws => [...ws, { id: 'w' + Date.now(), title: '카리나 맛집', x, y }]);
      hear({ type: 'search', q }, [], ctxOf(q, lastCtx));
      return;
    }
    // 프랑스 빵집처럼 결과 페이지에 상세 조정툴이 있는 주제: 빈칸에서 고른 것이 그 툴에 미리 걸린 채로 열림
    const tp = refineTopic(q), base = apps.find(a => a.id === 'w3');
    if (tp?.tune && base && picks && Object.keys(picks).length) {
      const ts = Date.now(), id = 'w3-' + ts;
      setApps(list => [...list, { ...base, id, layers: base.layers.map(l => ({ ...l, id: l.id + '-' + ts, app: id, tune0: tp.tune(picks) })) }]);
      hear({ type: 'search', q }, [], ctxOf(q, lastCtx));
      deriveNext('app:' + id);
      setBurst({ id: ts, keys: ['app:' + id] });
      return;
    }
    // "지금 내 주변 맛있는 빵집": 빈칸에서 고른 것(구체화)대로 거르고, 어떻게 걸렀는지까지 보여 주는 페이지
    if (isNear(q)) {
      const id = 'near' + Date.now();
      setApps(list => [...list, { id, title: '내 주변 빵집', by: '내가 고른 기준대로', web: true, detail: true, mine: false, found: true, tags: q, layers: nearPage(picks || {}, view, q) }]);
      dispatchEvent(new CustomEvent('blip:act', { detail: { label: '‘내 주변 빵집’ 보기', kind: 'open', ctx: 'near', key: 'app:' + id, title: '내 주변 빵집' } }));
      hear({ type: 'search', q }, [], ctxOf(q, lastCtx));
      deriveNext('app:' + id);
      setBurst({ id: Date.now(), keys: ['app:' + id] });
      return;
    }
    const words = stem(q);
    const hits = rankBy(tiles.filter(t => (t.type === 'app' && !apps.find(x => x.id === t.id)?.onTitle) || t.type === 'web'), words, true).slice(0, PER_TURN);
    // 맞는 게 모자라면 취향에 가까운 것으로 채움 (지금 설계는 프랑스 쪽만 — 나머지 검색은 이렇게 채워짐)
    const fill = rankBy(tiles.filter(t => t.type === 'app' && !hits.includes(t) && !feed.includes(t.key) && !apps.find(x => x.id === t.id)?.web), DAIN_TASTE, false); // 웹 원문은 그 검색에서만
    const three = [...hits, ...fill].slice(0, PER_TURN);
    // 검색어에 맞는 것이 먼저, 같으면 다인 취향 쪽
    const score = t => matchScore(t.text, words) * 10 + matchScore(t.text, DAIN_TASTE);
    const ordered = three.map((t, i) => ({ t, i })).sort((a, b) => score(b.t) - score(a.t) || a.i - b.i).map(x => x.t);
    hear({ type: 'search', q }, ordered, ctxOf(q, lastCtx));
    // 파생: 가장 맞는 하나가 지금 보던 것 바로 옆에 새 장처럼 붙음 (나머지 후보는 히스토리에만)
    deriveNext(ordered[0].key);
    setBurst({ id: Date.now(), keys: [ordered[0].key] });
  };
  const recallA = t => { setHistory(false); hear({ type: 'recall', of: t.id }, t.items.map(tileByKey).filter(Boolean), t.ctx); };
  const recallMany = list => {
    setHistory(false);
    setTurns(ts => [...ts, ...list.map(t => ({ ...t, act: { type: 'recall', of: t.id }, id: 't' + ++tid, when: nowStr() }))]);
  };
  // "전세계 빵지도": 왼쪽엔 검색 결과 대신 오늘 본 것을 묶은 빨간 폴더 하나만 슬라이더 끝에 (화면은 그대로),
  //   오른쪽 첫 장엔 내 경험 8개가 아이콘으로
  // Design Buttons의 Remix: 그 요소(실제로 움직이는 컴포넌트)를 내 판으로 — 판이 있으면 지금 장의 조각, 없으면 오른쪽에 떠 있는 아이템
  const remixRef = useRef(null);
  remixRef.current = e => {
    const { item, dark } = e.detail;
    const piece = remixPiece(item, dark); // 무대 없이 그 안의 요소만
    // 판(레이어) 위에 바로 올리지 않음: 오른쪽에 컴포넌트로 떨굼 (떠 있는 아이템). 쓰고 싶으면 사람이 끌어서 판에 놓음 (2026-11-27)
    const pane = document.querySelector('.pane.edit')?.getBoundingClientRect();
    const card = document.querySelector('.pane.edit .stage .viewer-frame, .pane.edit .stage .cv')?.getBoundingClientRect();
    setFloats(fs => {
      const n = fs.length;
      const x = pane ? (card ? Math.min(pane.width - 140, card.right - pane.left + 130) : pane.width / 2) : 300; // 판 오른쪽 옆
      const y = pane ? Math.min(pane.height - 140, 170 + (n % 4) * 150) : 300;
      return [...fs, { id: 'f' + Date.now(), piece, x: card && x > pane.width - 150 ? 150 + (n % 3) * 40 : x, y }];
    });
  };
  useEffect(() => {
    const on = e => remixRef.current(e);
    addEventListener('blip:remixel', on);
    return () => removeEventListener('blip:remixel', on);
  }, []);
  // 작은 새 창은 왼쪽(디깅) 화면 안에만: 오른쪽 판을 침범하지 않게 x를 왼쪽 화면 폭 안으로 (창 폭: 경험 406 · 그 밖 300)
  const clampWin = (x, exp) => {
    const dig = document.querySelector('.pane.dig')?.getBoundingClientRect();
    const w = exp ? 406 : 300;
    if (!dig) return x;
    return Math.max(dig.left + 8, Math.min(dig.right - w - 8, x));
  };
  // 경험 폴더 열기: 왼쪽 카드가 그 폴더로 넘어감 (보던 것은 슬라이더 · 트레일에 남고 ‹ 로 돌아감). 오른쪽 판은 그대로
  const openExp = name => {
    const id = expId(name);
    if (!apps.some(a => a.id === id)) setApps(list => [...list, expApp(name)]);
    // 보던 콘텐츠 화면을 덮지 않고 작은 새 창으로 옆에 (2026-11-27). 행동은 그 경험의 카드 아래에 쌓임
    setWins(ws => {
      if (ws.some(w => w.id === 'xw-' + id)) return ws;
      const v = document.querySelector('.pane.dig .viewer')?.getBoundingClientRect();
      const n = ws.filter(w => w.exp).length;
      const x = clampWin((v ? v.right - 50 : 300) + n * 26, true), y = Math.max(60, (v ? v.top + 10 : 90) + n * 26); // 왼쪽 화면 안에서만
      return [...ws, { id: 'xw-' + id, title: name, exp: name, layer: expApp(name).layers[0], x, y }];
    });
    dispatchEvent(new CustomEvent('blip:act', { detail: { kind: 'open', ctx: 'exp', key: 'app:' + id, title: name, label: '‘' + name + '’ 열기' } }));
  };
  gotoRef.current = key => {
    if (!key) return;
    if (key.startsWith('app:exp-')) { const a = apps.find(x => 'app:' + x.id === key); if (a) openExp(a.title); return; }
    const t = tileByKey(key);
    if (t) select(0, t);
  };
  const worldMap = () => {
    // (2026-11-27) 왼쪽 슬라이더 끝에 붙던 '오늘 본 것 중에 ‘전세계 빵지도’' 히스토리 폴더는 뺌 — 사용자 요청
    setIndex(0);
    // 경험 아이콘 8개: 왼쪽 카드 위 한 줄 (2026-11-27 사용자 선택). 아이콘이 있는 동안 카드가 그만큼 내려가서
    //   카드 머리(CardHead)와 겹치지 않음 (.pane.dig.with-shelf). 떠 있는 아이템이라 잡아서 오른쪽 장에 넣으면 그 장의 조각
    const place = () => {
      const pane = document.querySelector('.pane.edit')?.getBoundingClientRect();
      const dig = document.querySelector('.pane.dig')?.getBoundingClientRect();
      const card = document.querySelector('.pane.dig .stage .viewer-frame')?.getBoundingClientRect();
      if (!pane) return;
      const base = card || dig || pane, wide = dig || base; // 줄 너비는 왼쪽 화면 기준 (이름표가 서로 겹치지 않게), 가운데는 카드에 맞춤
      const span = Math.min(wide.width - 140, 580), gap = span / 7; // 오른쪽 끝 접기 버튼(◀)과 겹치지 않게
      const x0 = base.left + base.width / 2 - pane.left - span / 2; // 플로트 좌표는 오른쪽 판 기준이라 디깅 쪽은 음수
      const y = card ? card.top - pane.top - 46 : 96; // 카드 바로 위
      const row = experiencePieces().map((p, i) => ({ id: 'fw' + i, piece: p, x: x0 + i * gap, y }));
      setFloats(fs => [...fs.filter(f => !f.id.startsWith('fw')), ...row]);
    };
    setTimeout(place, 60);   // 먼저 놓아서 카드가 내려가게 하고
    setTimeout(place, 420);  // 내려간 카드에 맞춰 다시 자리
  };
  // 제목을 선언하거나 글을 불러오면 블립이 답함 (데모: 첫 칸에 오던 것들)
  const prevRef = useRef({ title: project.title, posts: posts.length });
  useEffect(() => {
    if (!A) return;
    const prev = prevRef.current;
    prevRef.current = { title: project.title, posts: posts.length };
    const root = (columns[0]?.items || []).filter(t => t.key !== path[0]);
    if (posts.length > prev.posts) hear({ type: 'import' }, tiles.filter(t => t.type === 'bundle' || t.type === 'post'), project.title.trim() || '불러온 글');
    else if (project.title !== prev.title && isWorldMap(project.title) && !project.forkOf) worldMap();
    else if (project.title !== prev.title && project.title.trim() && !project.forkOf) {
      hear({ type: 'title', q: project.title }, root, project.title.trim());
      // 오른쪽에서 무엇을 만들지 선언하면 → 왼쪽에 그걸 만들 재료가 디깅할 수 있게 뜸 (보던 것 바로 옆)
      const m = A && apps.find(x => x.onTitle?.some(w => project.title.includes(w)));
      if (m) { deriveNext('app:' + m.id); setBurst({ id: Date.now(), keys: ['app:' + m.id] }); }
    }
  }, [project.title, posts.length]); // eslint-disable-line react-hooks/exhaustive-deps -- 제목·글 수가 바뀔 때만
  const workStyle = A ? { gridTemplateColumns: !digOpen ? '0fr 1fr' /* 디깅 접힘: 생산 영역이 100% */ : handMode && hand && paneFocus ? (paneFocus === 'dig' ? '6fr 4fr' : '4fr 6fr') : pairSrc ? '2fr 1fr' /* 나란히 보는 동안 왼쪽을 넓힘 (선은 블립이 옮김) */ : `${ratio}fr ${1 - ratio}fr` } : undefined;
  const enterPane = f => () => { if (A && handMode && hand && paneFocus !== f) setPaneFocus(f); }; // 움직일 때마다 확인 (버튼을 누른 그 자리에서도 바로)

  return (
    <div className="shell">
      {/* 히스토리: 왼쪽 위 시계 → 왼쪽 시트 (자리를 차지하지 않음) */}
      {A && <HistBar />}
      {A && !strip && handMode && (
        /* 위 띠를 숨겨도 /hand의 ✋는 남김: 오른쪽 위 구석에 */
        <button className={'hand-float' + (hand ? ' on' : '')} onClick={() => { setHand(h => !h); setPaneFocus(null); }} aria-pressed={hand}
          title={hand ? '손 따라가기 켜짐: 손이 있는 쪽 화면이 넓어져요' : '고정: 눌러서 손 따라가기'} aria-label="손 따라가기">✋</button>
      )}
      {A
        ? strip && <FlowStrip turns={turns} predicted={predicted} listening={!!heard} tileByKey={tileByKey} curKey={currentKey} onPick={pickA}
          onHistory={() => setHistory(true)} onImport={() => setImporting(true)} calm={history} showHand={handMode} hand={hand} onHand={() => { setHand(h => !h); setPaneFocus(null); }} />
        : <StoryStrip columns={columns} start={start} seen={seen} query={query}
          onSelect={select} onBack={() => setPath(p => p.slice(0, -1))} onClearQuery={() => search('')}
          post={postFns} batch={batch} perCol={PER_COL} onImport={() => setImporting(true)} />}
      {wins.map(w => <MiniWin key={w.id} win={w} peel={peel} onMove={(id, x, y) => setWins(ws => ws.map(o => (o.id === id ? { ...o, x: clampWin(x, !!o.exp), y } : o)))} onClose={id => setWins(ws => ws.filter(o => o.id !== id))} />)}
      {A && history && <BlipHistory turns={turns} tileByKey={tileByKey} onRecall={recallA} onRecallMany={recallMany} onClose={() => setHistory(false)} />}
      <main className={'work' + (A ? ' a-work' : '') + (digOpen ? '' : ' dig-closed') + (resizing ? ' resizing' : '') + (mk && v22 ? ' v22' : '') + (v22Split ? ' v22-split' : '')} style={mk && v22 ? { gridTemplateColumns: '1fr' } : workStyle} ref={workRef}>
        {/* 가운데 선의 영역 조절은 꺼 둠 (2026-11-23 사용자 요청: 선 위를 스치기만 해도 파란 선이 생겨 불편). 다시 켜려면 아래 주석을 풀기
        {A && !(handMode && hand) && (
          / * 가운데 선: 잡고 옆으로 끌면 왼쪽·오른쪽 비율이 그만큼 바뀜. 두 번 누르면 반반 * /
          <div className="divider" style={{ left: `calc(${ratio * 100}% - 6px)` }} role="separator" aria-orientation="vertical" aria-label="화면 나누는 선"
            onPointerDown={e => {
              if (e.button !== 0) return;
              e.preventDefault(); e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              setResizing(true);
            }}
            onPointerMove={e => {
              if (!resizing) return;
              const r = workRef.current.getBoundingClientRect();
              setRatio(clamp((e.clientX - r.left) / r.width, .25, .75));
            }}
            onPointerUp={() => setResizing(false)} onPointerCancel={() => setResizing(false)}
            onDoubleClick={() => setRatio(.5)} />
        )}
        */}
        <section className={'pane dig' + (gpt && gpt.side !== 'right' ? ' with-gpt' : '') + (floats.some(f => f.id.startsWith('fw')) ? ' with-shelf' : '')} aria-label="Read" onPointerMove={enterPane('dig')} onPointerDown={headTearDown}
          onDragOver={e => { if (e.dataTransfer.types.includes('text/blip-restore')) e.preventDefault(); }}
          onDrop={e => { const k = e.dataTransfer.getData('text/blip-restore'); if (!k) return; e.preventDefault(); const t = tileByKey(k); if (t) select(0, t); }}>
          {/* 디깅 접기: 화살표만 (접으면 생산 영역이 100% — 다시 여는 ▶는 오른쪽 위에) */}
          <button className="dig-arrow" onClick={() => setDigOpen(false)} title="디깅 접기" aria-label="디깅 접기">◀</button>
          {gpt && gpt.side !== 'right' && <GptPanel key={gpt.id} seed={gpt.seed} from={gpt.from} answer={gptAnswer} onOpen={openTile} onClose={() => setGpt(null)} />}
          {/* 만들기 흐름: 계획 중엔 단계 커버 슬라이더(디깅을 덮음), 작업 중엔 위에 '필요한 것 같이 찾기' */}
          {mk && <MakeLeft onSearch={q => (A ? askA(q) : search(q))} contents={tiles} />}
          {/* 왼쪽 윗줄의 Remix 드롭다운은 뺌 (2026-11-27) — 화면 머리(.ch)를 잡아 오른쪽으로 끌어 놓으면 '이 페이지만 / 콘텐츠 전체' */}
          <div className={'stage' + (split ? ' split' : '') + (pairSrc ? ' paired' : '') + (viewOver ? ' view-over' : '')}
            onDragOver={e => { if (!e.dataTransfer.types.includes('text/blip-split')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (!pairOver) setPairOver(true); }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPairOver(false); }}
            onDrop={e => { const k = e.dataTransfer.getData('text/blip-split'); setPairOver(false); if (!k) return; e.preventDefault(); if (k !== currentKey) { setPair(k); setPairIdx(0); } }}>
            {pairOver && <div className="pair-drop" aria-hidden="true"><span>여기에 놓으면 나란히 보기</span></div>}
            {/* 새 콘텐츠 · 검색 결과는 도입 애니메이션 없이 바로 (2026-11-23 사용자 요청: 결과를 보여 주기 전 시차가 생기는 느낌). 새로 생긴 건 아래 슬라이더 카드만 살짝 튀어나옴 */}
            {/* 카드 머리(CardHead): ‹ › · 이름 = 찾기/명령칸 · 저장 · 콘텐츠의 칩줄. 꾹 눌렀다 오른쪽으로 밀기 = 뒤로도 그대로 */}
            <Viewer resizable move={burst ? 'turn' : swipe && (swipe.phase + (swipe.dir > 0 ? '-up' : '-down'))} /* 새로 추가된 콘텐츠 = 책장 넘기듯 들어옴 */
              head={source && <CardHead id={currentKey} title={source.title}
                /* ‹ › = 이 콘텐츠 안에서 앞 장 · 뒷 장 (히스토리 이동이 아님). 한 단계 들어가 있으면(펼친 영상 등) ‹ 는 먼저 그걸 닫음 */
                canBack={inner || pIndex > 0} canFwd={pIndex < source.layers.length - 1}
                onBack={() => { const ev = new CustomEvent('blip:back', { cancelable: true }); dispatchEvent(ev); if (!ev.defaultPrevented) setPIndex(i => Math.max(0, i - 1)); }}
                onFwd={() => setPIndex(i => Math.min(source.layers.length - 1, i + 1))} onAsk={q => (A ? askA(q) : search(q))} />}
              overlay={source && (<>
                {/* 나란히 보는 중엔 어느 쪽이든 X로 닫을 수 있음 — 보던 화면을 닫으면 상세가 본 화면이 됨 */}
                {pairSrc && <button className="split-x" onClick={() => { const t = pairTile; setPair(null); if (t) select(0, t); }} aria-label="이 화면 닫기" title="이 화면 닫기">×</button>}
              </>)}>
              {source
                ? (
                  <TearSurface source={{ id: currentKey, title: source.title }}>
                    <Carousel key={source.id} layers={source.layers} index={pIndex} onIndex={setPIndex} editable={false} wheel tear={peel} me={meFns}
                      onSwipe={peel ? undefined : stepContent} pageKey={peel ? currentKey : undefined} onNav={d => (d < 0 ? goBack() : goNav(d))} />
                  </TearSurface>
                )
                : (
                  <div className="view-empty" />
                )}
            </Viewer>
            {pairSrc && (
              /* Split View: 옆에 나란히 연 콘텐츠 (읽기 · Cmd로 뜯기 모두 같음) */
              <div className="pair-b" key={pair}>
                <Viewer resizable overlay={<button className="split-x" onClick={() => setPair(null)} aria-label="나란히 보기 닫기" title="닫기">×</button>}>
                  <TearSurface source={{ id: pair, title: pairSrc.title }}>
                    <Carousel key={'pair-' + pairSrc.id} layers={pairSrc.layers} index={pairIdx} onIndex={setPairIdx} editable={false} wheel tear={peel} />
                  </TearSurface>
                </Viewer>
              </div>
            )}
            {split && (
              /* 잡아서 콘텐츠 밖으로 끌어 놓은 것: 아래 절반에 따로 열림 (새 창처럼). × = 닫고 다시 한 화면 */
              <div className="split-b" key={split.id}>
                <Viewer resizable overlay={<button className="split-x" onClick={() => setSplit(null)} aria-label="아래 화면 닫기" title="닫기">×</button>}>
                  <TearSurface source={{ id: 'app:' + split.app, title: tileByKey('app:' + split.app)?.title || '' }}>
                    <Carousel key={split.id} layers={[split.layer]} index={0} onIndex={() => {}} editable={false} tear={peel} />
                  </TearSurface>
                </Viewer>
              </div>
            )}
          </div>
          {A
            ? (
              /* 아래 슬라이더 = 이번 결과 3개 (콘텐츠 단위). 눌러서 위 카드뉴스로, 끌어서 던져 두기.
                 그 위 = 히스토리 트레일 (내 행동이 커밋 로그처럼 · 같은 맥락은 .blip으로 묶임) */
              <>{/* 트레일은 위 히스토리 버튼 안으로 (2026-11-27) */}<LayerSlider layers={slide.items.map(k => (k === TODAY ? todayCover : tileByKey(k)?.cover)).filter(Boolean)} index={Math.max(0, slide.index)} active fresh={burst ? burst.keys.map(k => tileByKey(k)?.cover?.id).filter(Boolean) : []}
                dragKeys={peel ? slide.items.map(k => (k === TODAY ? FIRST_FEED[0] : k)) : undefined}
                splitKeys={peel ? undefined : slide.items.map(k => (k === TODAY ? FIRST_FEED[0] : k))} /* Cmd 없이 끌면 = 왼쪽 콘텐츠 옆에 나란히 (Split View) */ cls={slide.items.map(k => (k === TODAY ? 'stack' : ''))}
                mini={slide.mini} onGo={i => slideGo(slide.items[i])} onRemove={(id, i) => dropFromFeed(slide.items[i])}
                rotary={flipbook ? 'book' : true}
                onMove={(from, to) => { // 0.2초 눌러 잡고 옮기기 = 순서 바꾸기 (묶음은 셋이 함께 옮겨짐)
                  const order = slide.items.slice();
                  const [k] = order.splice(from, 1);
                  order.splice(to, 0, k);
                  setFeed(order.flatMap(x => (x === TODAY ? slide.firsts : [x])));
                }} /></>
            )
            : (
              <LayerSlider layers={source ? source.layers : []} index={pIndex} active fresh={[]} dragKey={peel && currentTile?.type !== 'post' ? currentKey : null}
                onGo={setPIndex} />
            )}
        </section>
        <section className={'pane edit' + (locked ? ' locked' : '') + (gpt?.side === 'right' ? ' with-gpt-r' : '')} aria-label="Create" onPointerMove={enterPane('edit')}
          onPointerDownCapture={guard} onClickCapture={guard}
          onDragOver={dragOver} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDropOver(false); }} onDrop={dropPiece}>
          {/* 빈칸 선언에 'blip ai' → 오른쪽(만들기) 화면에 BlipAI 대화창 */}
          {gpt?.side === 'right' && <GptPanel key={gpt.id} seed={gpt.seed} from={gpt.from} answer={gptAnswer} onOpen={openTile} onClose={() => setGpt(null)} />}
          {floats.length > 0 && (
            /* 떠 있는 아이템: 잡아서 옮기기 · 콘텐츠 화면 위에 놓으면 그 장의 조각이 됨 · ▾/▸ 접기 */
            <div className="floats" onPointerDown={floatDown}>
              {floats.map(f => (
                <div key={f.id} style={{ display: 'contents' }}>
                  <Piece p={{ ...f.piece, id: f.id, x: f.x, y: f.y, scale: f.piece.scale || 1 }} />
                  {/* 떠 있는 아이템 지우기: 올려 두면 보이는 − (꾹 누르기 없이, 슬라이더와 같은 문법) */}
                  <button className="fl-minus" style={{ left: f.x, top: f.y }} title="지우기" aria-label="지우기"
                    onPointerDown={e => e.stopPropagation()} onClick={() => setFloats(fs => fs.filter(x => x.id !== f.id))}>×</button>
                </div>
              ))}
            </div>
          )}
          {peek && (
            /* 그 시점 보기: 가림막으로 편집을 잠그고, 배너에서 되돌아가거나 닫음 */
            <>
              <div className="peek-shield" onClick={() => setPeek(null)} />
              <div className="peek-bar" role="status">
                <b>시점 보기</b><span>{peek.label}</span>
                <button onClick={() => revertTo({ id: peek.id, label: peek.label })}>여기로 되돌아가기</button>
                <button className="pk-x" onClick={() => setPeek(null)} aria-label="닫기">×</button>
              </div>
            </>
          )}
          {saved > 0 && <div className="saved-toast" key={saved} role="status">저장됨</div>}
          {tearGhost && <div className="tear-ghost" style={{ left: tearGhost.x, top: tearGhost.y }}>📄 {tearGhost.title} — 여기 놓으면 가져오기</div>}
          {remixAsk && (
            <div className="howdrop" style={{ left: remixAsk.x, top: remixAsk.y }} role="dialog" aria-label="어떻게 가져올까요?">
              <b>어떻게 가져올까요?</b>
              <button onClick={() => { const t = source; setRemixAsk(null); if (t) { workAct('리믹스 · 이 페이지만'); tearIn(t, [t.layers[pIndex] || t.layers[0]]); } }}>이 페이지만</button>
              <button onClick={() => { const t = source; setRemixAsk(null); if (t) { workAct('리믹스 · 콘텐츠 전체'); tearIn(t); } }}>콘텐츠 전체</button>
              <button className="hd-x" onClick={() => setRemixAsk(null)} aria-label="닫기">×</button>
            </div>
          )}
          {useAsk && (
            /* 가져온 개체가 3개가 된 순간: 쓰임을 직접 적게 함 — 선택지 없음. 선언 전이면 이 답이 곧 페이지 선언 */
            <div className="howdrop useask" role="dialog" aria-label="어떻게 사용하실 건가요?">
              <b>어떻게 사용하실 건가요?</b>
              <input autoFocus placeholder="직접 적고 Enter" spellCheck="false" aria-label="쓰임 입력"
                onKeyDown={e => {
                  if (e.key === 'Escape') { setUseAsk(false); return; }
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                  const t = e.currentTarget.value.trim();
                  if (!t) return;
                  setUseAsk(false);
                  if (locked) updateProject(a => ({ ...a, title: t }));
                  dispatchEvent(new CustomEvent('blip:act', { detail: { label: '쓰임 · ' + t, kind: 'context', ctx: 'work' } }));
                  dispatchEvent(new CustomEvent('blip:toast', { detail: { text: '쓰임을 기록했어요 — 히스토리에 남아요' } }));
                }} />
              <button className="hd-x" onClick={() => setUseAsk(false)} aria-label="닫기">×</button>
            </div>
          )}
          {hint > 0 && <div className="saved-toast" key={'h' + hint} role="status">Cmd를 누른 채 놓아야 옮겨져요</div>}
          {toast && <div className="saved-toast" key={'t' + toast.id} role="status">{toast.text}</div>}
          <div className="pane-acts">
            {/* 히스토리 허브: 여정 트레일 전체가 이 버튼 안에 — 하나의 히스토리 (2026-11-27). Publish 자리는 그대로 */}
            {A && <WorkHistory rows={workRows} untitled={locked && showBoard} onTitle={name => updateProject(a => ({ ...a, title: name }))} onPeek={peekAt} onExport={exportUpTo} onRevert={revertTo} />}
          </div>
          {/* Publish: 우측 하단 독립 자리 (2026-11-27) — 메뉴는 위로 펼쳐짐. 만들기 판에서는 마지막 '저장' 단계가 대신하므로 숨김 */}
          {!mk && <div className="pub-dock">
            {/* Publish를 누르면 두 갈래: Commit = 지금 판을 그대로 저장(나만) · Publish = 확정하고 건넬 링크 복사 */}
            <div className="pub">
              <button className={'act-btn primary' + (pubOpen ? ' open' : '')} aria-haspopup="menu" aria-expanded={pubOpen}
                onClick={() => setPubOpen(o => !o)}>
                {copied ? 'Published' : 'Publish'}
                <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4.5l3 3 3-3" /></svg>
              </button>
              {pubOpen && (
                <div className="pub-menu" role="menu">
                  {/* 맨 위: 콘텐츠 틀 크기 — 아이콘만, 올려 두면 크기. 다시 누르면 기본으로 */}
                  <div className="pub-size">
                    {SIZES.map(z => (
                      <button key={z.k} className={'ps-ic' + (canvas?.k === z.k ? ' on' : '')} data-size={`${z.label} ${z.w}×${z.h}`} aria-label={`${z.label} ${z.w}×${z.h}`}
                        onClick={() => setCanvas(c => (c?.k === z.k ? null : z))} dangerouslySetInnerHTML={{ __html: z.svg }} />
                    ))}
                  </div>
                  <div className="pub-own">
                    <input inputMode="numeric" placeholder="가로" value={own.w} onChange={e => setOwn(o => ({ ...o, w: e.target.value.replace(/\D/g, '') }))}
                      onKeyDown={e => { if (e.key === 'Enter' && +own.w && +own.h) setCanvas({ k: 'own', w: +own.w, h: +own.h }); }} aria-label="가로" />
                    <span>×</span>
                    <input inputMode="numeric" placeholder="세로" value={own.h} onChange={e => setOwn(o => ({ ...o, h: e.target.value.replace(/\D/g, '') }))}
                      onKeyDown={e => { if (e.key === 'Enter' && +own.w && +own.h) setCanvas({ k: 'own', w: +own.w, h: +own.h }); }} aria-label="세로" />
                    <button className={'po-go' + (canvas?.k === 'own' ? ' on' : '')} disabled={!(+own.w && +own.h)} onClick={() => setCanvas({ k: 'own', w: +own.w, h: +own.h })}>적용</button>
                  </div>
                  <i className="pub-sep" role="separator" />
                  <button role="menuitem" onClick={() => { setPubOpen(false); commit(); }}><b>Commit</b><span>지금 판을 저장</span></button>
                  <button role="menuitem" onClick={() => { setPubOpen(false); share(); }}><b>Publish</b><span>확정하고 링크 복사</span></button>
                  <i className="pub-sep" role="separator" />
                  <button role="menuitem" onClick={() => { setPubOpen(false); createNew(); }}><b>Create New</b><span>새 판 열기</span></button>
                  <button role="menuitem" onClick={() => { setPubOpen(false); setProjectsOpen(true); }}><b>Projects</b><span>내 프로젝트 폴더</span></button>
                </div>
              )}
              {projectsOpen && <ProjectsPanel onClose={() => setProjectsOpen(false)} onOpen={openProject} onLog={openLog} />}
            </div>
          </div>}
          {/* 디깅이 접혀 있을 때만: 다시 여는 화살표 (여는 버튼은 왼쪽 화면 안에) */}
          {!digOpen && <div className="ed-bar"><button onClick={() => setDigOpen(true)} title="디깅 열기" aria-label="디깅 열기">▶</button></div>}
          <div className={'stage' + (dropOver ? ' drop-over' : '')} ref={stageRef} onAnimationEnd={e => e.currentTarget.classList.remove('shake')}>
            {/* 무엇을 만들지 선언하기 전(제목 없음)엔 콘텐츠 영역이 아예 없음. 아래 + 하나로 시작.
                단, 왼쪽에서 뜯어 온 것을 놓으면 그 자리에서 판이 생김 */}
            {/* 생산 영역 = 캔버스 하나, 처음부터 떠 있음 (선언 전엔 빈 캔버스 — 빈칸선언이 시작점).
                첫 장을 만들려는 순간 '프로젝트 의도'를 묻고, 의도가 곧 이 판의 이름이 된다 (2026-11-30) */}
            {v22Split && <div className="mk22-drawer">{mk.src ? <MakeLeft onSearch={q => (A ? askA(q) : search(q))} contents={tiles} />
              : <div className="mk22-empty"><b>디깅 화면</b><span>왼쪽 재료에서 항목을 누르면 여기서 열려요.<br />고른 것은 왼쪽 재료 칸으로 끌어 놓거나 ⌘C → ⌘V.</span></div>}</div>}
            {mk ? <MakeBoard nav={v22} contents={tiles} onOpen={k => { const t = tileByKey(k); if (t) openTile(t); }} /> : <Canvas layers={!showBoard ? [] : (peek ? peek.snap.layers : project.layers)} pos={peek ? peek.snap.pos : canvasPos} setPos={setCanvasPos} focus={canvasFocus}
              onSelectIndex={id => { const i = project.layers.findIndex(l => l.id === id); if (i >= 0) setIndex(i); }}
              onDup={dupLayer} onAdd={at => { if (locked && !showBoard) { setAskIntent({ at }); return null; } return addFrame(at); }}
              onPub={pubAt} onAct={workAct} onRemove={id => { removeLayer(id); workAct('장 · 삭제'); }} onDeclare={q => askA(q, {}, undefined)} edit={edit} editSel={sel} pieceWiggle={pieceWiggle} onPick={pick}
              pubOrder={pubOrder} onPubToggle={pubToggle}
              onRename={(id, name) => updateLayer(id, l => ({ ...l, name: name || undefined }))} />}
          </div>
          {/* 하단 발행 줄(슬라이더)과 + 시작점은 뺌 (2026-11-30): 출력 순서는 장의 ○발행 표기로, 시작은 빈칸선언으로 */}
        </section>
      </main>
      <TextThrow source={source && currentKey ? { id: currentKey, title: source.title } : null} />
      <Stash resolve={data => {
        const [key, n] = data.split('#');
        const t = tileByKey(key);
        return t && { tile: t, page: n === undefined ? undefined : sourceOf(t).layers[+n] };
      }} onOpen={a => {
        const t = tileByKey(a.tileKey || a.fromKey || '');
        if (t) openTile(t);
        else if (a.url) open(a.url, '_blank', 'noopener');
      }} />
      <BlankDeclare onSearch={A ? askA : search} demoAllowed={!locked && !query && !importing} context={locked ? 'default' : 'edit'}
        kit={{ target: kitTarget, onTool, tool, setTool, onImage: addMedia }} />
      {/* + (무엇을 만들지 아직 없을 때) · 빈칸 선언의 '콘텐츠생성': 둘 다 같은 단순한 창 — 새 폴더 만들기처럼 */}
      {importing && <AskModal onImport={importUrls} onOk={t => { setTitle(t); if (!A) setPath([]); setQuery(''); }} onClose={() => setImporting(false)} />}
      <HowTo />
      {askMake && <AskModal onImport={importUrls} onOk={makeNamed} onClose={() => setAskMake(false)} />}
      {askIntent && <AskModal title="프로젝트 의도" placeholder="이 판으로 무엇을 하려는지" ok="시작" onOk={startWithIntent} onClose={() => setAskIntent(null)} />}
    </div>
  );
}
