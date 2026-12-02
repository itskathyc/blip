import { makeLayer } from './apps';
import { BAKERY_POOL } from './trip';

// 플레이어블 콘텐츠: [크리에이터 원본] + [레시피(프롬프트)] + [결과] 를 캐러셀로 — 내 것을 원본 자리에 놓으면 '내 결과'가 한 장 더 생김
//   스크립트를 DM으로 받아 GPT에 붙여 넣는 과정 없이, 놓는 순간 실행
//   레시피는 긴 스크립트 대신 바꿀 수 있는 단어만 칩으로 (3 · 4번은 글 없이 물건으로)
//   크리에이터는 데모용 가상 인물 (실존 계정 아님)
const B = import.meta.env.BASE_URL + 'demo/';
export const IMG = {
  campagne: B + 'menu/campagne.png', canele: B + 'menu/canele.png', flan: B + 'menu/flan.png', melon: B + 'menu/melon.png', salt: B + 'menu/salt.png', jambon: B + 'menu/jambon.png',
  croissant: B + 'bread/croissant.png', baguette: B + 'bread/baguette.png', opera: B + 'bread/opera.png', galette: B + 'bread/galette.png', mousse: B + 'bread/mousse.png'
};

// ---------- 1. 빵 사진 감성 보정 ----------
export const FILM = {
  by: '@필름한조각', creator: { look: 'film', light: 'pm' }, src: IMG.campagne,
  mine: [IMG.croissant, IMG.baguette, IMG.opera, IMG.galette],
  looks: [['film', '필름'], ['polaroid', '폴라로이드'], ['magazine', '잡지']],
  lights: [['pm', '오후 4시 창가'], ['am', '아침 햇살'], ['night', '밤 조명']]
};

// ---------- 2. 블로거 글투로 리뷰 ----------
export const VOICE = {
  by: '@버터한스푼', creator: { open: 'smell', len: 'long', end: 'again' },
  memo: '캄파뉴, 겉바속촉, 산미 은은함, 줄 10분',
  mine: ['크루아상, 겉바속촉, 버터 진함, 줄 20분', '바게트, 껍질 바삭, 속 쫀득, 사장님 친절', '오페라 케이크, 커피 향 진함, 많이 안 달아'],
  opens: [['smell', '냄새로 시작'], ['sound', '소리로 시작'], ['line', '줄 서기로 시작']],
  lens: [['long', '3문단'], ['short', '짧게'], ['one', '한 줄']],
  ends: [['again', '재방문 의사'], ['star', '별점'], ['tip', '추천 메뉴']]
};
const FACT = [
  [/겉바속촉/, '겉은 바삭하고 속은 촉촉했다'],
  [/버터\s*(향)?\s*진함/, '버터 향이 입안에 오래 남았다'],
  [/산미/, '은은한 산미가 끝에서 올라왔다'],
  [/껍질\s*바삭/, '껍질이 얇게 바스러졌다'],
  [/속\s*쫀득/, '속은 쫀득하게 씹혔다'],
  [/친절/, '사장님이 빵 하나하나를 설명해 주셨다'],
  [/커피\s*향/, '커피 향이 층마다 진하게 배어 있었다'],
  [/안\s*달/, '생각보다 달지 않아 끝까지 가볍게 먹었다'],
  [/줄\s*(\d+)\s*분/, m => `줄은 ${m[1]}분쯤 기다렸는데, 기다린 값을 했다`]
];
const sent = f => { for (const [re, s] of FACT) { const m = f.match(re); if (m) return typeof s === 'function' ? s(m) : s; } return f + '도 기억에 남는다'; };
export const writeVoice = (memo, p) => {
  const [name = '빵', ...facts] = memo.split(/[,，\n]/).map(s => s.trim()).filter(Boolean);
  const open = { smell: `문을 여는 순간 ${name} 굽는 냄새가 먼저 마중 나왔다.`, sound: `${name}에 칼을 대자 바사삭, 소리부터 합격이었다.`, line: `도착했을 때 이미 ${name}을 사려는 줄이 가게 밖까지 이어져 있었다.` }[p.open];
  const end = { again: '다음엔 다른 빵도 먹으러 다시 올 거다.', star: '빵서관 별점 ★★★★☆', tip: `처음 간다면 ${name}부터 고르길.` }[p.end];
  const body = facts.map(sent);
  if (p.len === 'one') return [`${name} — ${body.slice(0, 2).join(', ') || '좋았다'}. ${end}`];
  if (p.len === 'short') return [`${open} ${body.join('. ')}.`, end, `#빵서관 #${name.replace(/\s/g, '')}`];
  return [open, body.map(s => s + '.').join(' '), end];
};

// ---------- 3. 빵지순례 루트 (글 없이: 지도가 곧 레시피) ----------
// 파리를 단순화한 지도 좌표 (390×300 안). k = 한국인이 좋아하는 정도 (trip.js 그대로), type = 식사빵 · 디저트
const SPOT = [[196, 150], [150, 120], [252, 96], [232, 150], [262, 118], [214, 92], [118, 172], [300, 176], [176, 206], [92, 110], [282, 228], [210, 250], [140, 240], [326, 120]];
export const ROUTE_PINS = BAKERY_POOL.filter(b => b.city === '파리').slice(0, SPOT.length).map((b, i) => ({ ...b, x: SPOT[i][0], y: SPOT[i][1], img: IMG[b.img] || IMG.croissant }));
export const ROUTE = {
  by: '@빵지도그리는사람', creator: { days: 3, per: 3, hotel: { x: 200, y: 160 }, r: 110, kor: .8, amMeal: true },
  myHotel: { x: 150, y: 200 }
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const planRoute = p => {
  const inR = ROUTE_PINS.filter(b => dist(b, p.hotel) <= p.r);
  const pick = [...inR].sort((a, b) => Math.abs(a.k - p.kor) - Math.abs(b.k - p.kor)).slice(0, p.days * p.per);
  const meal = pick.filter(b => b.type !== 'dessert'), des = pick.filter(b => b.type === 'dessert');
  const days = [];
  for (let d = 0; d < p.days; d++) {
    const am = (p.amMeal ? meal : des), pm = (p.amMeal ? des : meal);
    const day = [];
    for (let s = 0; s < p.per; s++) {
      const pool = s < Math.ceil(p.per / 2) ? (am.length ? am : pm) : (pm.length ? pm : am);
      if (!pool.length) break;
      const from = day.at(-1) || p.hotel;
      pool.sort((a, b) => dist(a, from) - dist(b, from));
      day.push(pool.shift());
    }
    if (day.length) days.push(day);
  }
  return { days, inR };
};
export const DAY_COLORS = ['#ff5a36', '#2f7bff', '#16a36b', '#b04ad8'];

// ---------- 4. 냉장고 재료 → 홈베이킹 (글 없이: 조리대) ----------
export const ING = {
  flour: '🌾', butter: '🧈', milk: '🥛', egg: '🥚', sugar: '🍬', lemon: '🍋', choco: '🍫', oil: '🫒',
  berry: '🫐', straw: '🍓', cheese: '🧀', yogurt: '🥣', mix: '🥞'
};
export const SHAPES = {
  scone: { need: ['flour', 'butter', 'milk', 'egg', 'sugar'], time: { oven: 20, fryer: 16, pan: 14 } },
  muffin: { need: ['flour', 'egg', 'milk', 'sugar', 'oil'], time: { oven: 25, fryer: 20, pan: 0 } },
  cookie: { need: ['flour', 'butter', 'sugar', 'egg', 'choco'], time: { oven: 12, fryer: 10, pan: 8 } }
};
// 크리에이터 냉장고 · 다인 냉장고 (사진 대신 칸칸이 그린 냉장고)
export const FRIDGE = {
  by: '@남은재료베이킹', creator: { shape: 'scone', tool: 'oven', time: 20 },
  theirs: ['flour', 'butter', 'milk', 'egg', 'sugar', 'lemon'],
  mine: ['egg', 'milk', 'butter', 'sugar', 'straw', 'cheese', 'yogurt', 'mix']
};
// 없는 재료를 대신할 수 있는 것 (이 짝이면 초록 테두리)
export const SUBS = { flour: ['mix'], oil: ['butter'], milk: ['yogurt'], choco: ['straw', 'berry'] };

// ---------- 4b. 냉장고 remix (2026-11-30): 내 냉장고에 재료를 담고 → 시간 · 누구와 → 결과 ----------
// 이모지만으론 못 알아본다는 피드백 → 항상 이름과 함께 보여 준다
export const MY_ING = { 계란: '🥚', 우유: '🥛', 김치: '🌶️', 양배추: '🥬', 양파: '🧅', 버터: '🧈', 쌀: '🍚', 스팸: '🥫', 라면사리: '🍜' };
export const COOK_TIMES = ['10분 안에', '30분', '1시간 넉넉히'];
export const COOK_WHOS = ['나 혼자', '파티 · 이벤트'];
const DISHES = [
  { name: '부대찌개', emo: '🍲', need: ['김치', '스팸', '라면사리'], best: { time: '30분', who: '파티 · 이벤트' }, line: '김치와 스팸을 먼저 끓이고, 라면사리는 마지막 3분에 넣어요.' },
  { name: '스팸 김치볶음밥', emo: '🍳', need: ['쌀', '김치', '스팸'], best: { time: '10분 안에' }, line: '스팸을 바삭하게 굽고 김치와 밥을 센 불에 볶아요.' },
  { name: '김치전', emo: '🥞', need: ['김치', '계란'], best: { who: '파티 · 이벤트' }, line: '김치를 쫑쫑 썰어 계란 반죽에 — 버터에 부치면 더 고소해요.' },
  { name: '양배추전', emo: '🥬', need: ['양배추', '계란'], best: { who: '파티 · 이벤트' }, line: '얇게 썬 양배추를 계란물에 — 겉은 바삭, 속은 달큰해요.' },
  { name: '김치 라면', emo: '🍜', need: ['라면사리', '김치'], best: { time: '10분 안에', who: '나 혼자' }, line: '사리에 김치를 넣고 끓여요 — 계란이 있으면 마지막에.' },
  { name: '버터 간장 계란밥', emo: '🧈', need: ['쌀', '계란', '버터'], best: { time: '10분 안에', who: '나 혼자' }, line: '뜨거운 밥에 버터와 계란 프라이, 간장 반 스푼.' },
  { name: '양파 계란 볶음', emo: '🧅', need: ['양파', '계란'], best: { time: '10분 안에' }, line: '양파를 달큰하게 볶다가 계란을 풀어 넣어요.' },
  { name: '스크램블 에그', emo: '🥚', need: ['계란', '우유'], best: { time: '10분 안에' }, line: '우유 한 스푼을 섞으면 더 부드러워요.' },
];
// 담은 재료로 할 수 있는 요리 중, 고른 시간 · 자리에 맞고 재료를 가장 많이 쓰는 것
export const pickDish = (picked, time, who) => {
  const ok = DISHES.filter(d => d.need.every(k => picked.includes(k)));
  if (!ok.length) return { name: '재료가 아직 단출해요', emo: '🧺', need: [], line: '계란이나 쌀, 김치를 담으면 할 수 있는 요리가 생겨요.' };
  const score = d => (d.best?.time === time ? 2 : 0) + (d.best?.who === who ? 2 : 0) + d.need.length;
  return [...ok].sort((a, b) => score(b) - score(a))[0];
};

// ---------- 5. 내 빵으로 스티커 ----------
export const STICKER = {
  by: '@빵그리는밤', creator: { line: 'bold', face: 'sleepy', bg: 'clear' },
  theirs: [IMG.canele, IMG.flan, IMG.melon],
  mine: [IMG.croissant, IMG.baguette, IMG.opera, IMG.galette, IMG.mousse],
  lines: [['bold', '굵은 선'], ['water', '수채화'], ['dot', '도트']],
  faces: [['sleepy', '졸린'], ['smile', '웃는'], ['wow', '놀란']],
  bgs: [['clear', '투명'], ['pink', '분홍'], ['check', '체크']]
};

const P = (id, title, pk, tags) => () => ({
  id, title, by: { film: FILM, voice: VOICE, route: ROUTE, fridge: FRIDGE, sticker: STICKER }[pk].by, mine: false, color: '#fff', tags,
  layers: [makeLayer('playable', { app: id, pk, title })]
});
export const PLAY_APPS = [
  P('pl-film', '빵 사진 필름 감성', 'film', '사진 보정 필름 폴라로이드 감성 프롬프트 플레이어블'),
  P('pl-voice', '블로거 글투로 리뷰 쓰기', 'voice', '블로그 글투 리뷰 글쓰기 프롬프트 플레이어블'),
  P('pl-fridge', '냉장고 재료로 요리', 'fridge', '냉장고 재료 레시피 요리 김치볶음밥 부대찌개 플레이어블'),
  P('pl-sticker', '내 빵으로 스티커', 'sticker', '스티커 일러스트 굿즈 캐릭터 플레이어블')
];
export const PLAY_KEYS = PLAY_APPS.map(f => 'app:' + f().id);
