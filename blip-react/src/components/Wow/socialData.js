// 데모용 가상 소셜 데이터 — 구글 지도 리뷰 · 해시태그 게시물 (실제 사람 · 리뷰 아님)
const USERS = [
  ['빵지우', 'bread_jiwoo', '🥖', '#f6e7d3'], ['오늘의빵', 'ppang.daily', '🍞', '#efe3cf'], ['수잇츠', 'soo_eats', '🍰', '#fbe3e6'],
  ['민지베이크', 'minji.bakes', '🧁', '#f3e6fb'], ['한빛여행', 'hanbit_trip', '🧳', '#e3effb'], ['크루아상김', 'croissant.kim', '🥐', '#fdf0d4'],
  ['연희카페', 'yeonhee_cafe', '☕', '#ece6df'], ['여행가민', 'travel.min', '✈️', '#e2f3ec'],
];
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
// 정해진 순서로 겹치지 않게 n개 고르기 (32비트 정수 곱 — 큰 수 곱셈 정밀도 손실로 무한 루프 나지 않게)
const pick = (arr, seed, n) => { const idx = arr.map((_, i) => i); let k = seed >>> 0; for (let i = idx.length - 1; i > 0; i--) { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; const j = k % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx.slice(0, n).map(i => arr[i]); };

export const tagOf = p => '#' + p.b.replace(/[\s·]/g, '');

const LINES = [
  p => `${p.b} 먹으러 ${p.n}까지 온 보람 있어요. ${p.line}`,
  p => `줄은 길었지만 회전이 빨라요. ${p.b}는 무조건 하나 더 사세요.`,
  () => `기대보다 덜 달아서 좋았어요. 다음엔 아침 일찍 와야겠어요.`,
  () => `사진보다 실물이 훨씬 예뻐요. 포장도 꼼꼼해요.`,
  p => `${p.n} 가면 꼭 들르는 곳. 직원분들이 친절해요.`,
  p => `가격은 조금 있지만 재료가 좋아요. ${p.b} 강추!`,
];
const AGO = ['1주 전', '2주 전', '3일 전', '한 달 전', '어제', '2달 전'];

// 구글 지도 장소 시트: 평점 · 리뷰 수 · 리뷰들
export function placeOf(p) {
  const h = hash(p.id);
  const rating = (4.2 + (h % 7) / 10).toFixed(1);
  const count = 300 + (h % 4200);
  const reviews = pick(USERS, h, 4).map(([name, , ava, bg], k) => ({
    name, ava, bg, stars: 5 - ((h >>> k) % 3 === 0 ? 1 : 0), ago: AGO[(h + k) % AGO.length],
    meta: `리뷰 ${3 + ((h >>> (k + 2)) % 60)}개 · 사진 ${(h >>> (k + 4)) % 30}장`,
    text: LINES[(h + k) % LINES.length](p),
  }));
  const dist = [62, 22, 9, 4, 3];
  return { rating, count, reviews, dist, kind: /케이크|롤|시루|몽블랑/.test(p.b) ? '케이크 전문점' : '베이커리', open: (h % 2) ? '영업 중 · 오후 9:00에 영업 종료' : '영업 중 · 오후 8:00에 영업 종료' };
}

// 해시태그 = 다른 사람들이 다녀온 게시물
export function postsOf(p) {
  const h = hash(p.id + 'tag');
  const total = 120 + (h % 9800);
  const posts = pick(USERS, h, 6).map(([, handle, ava, bg], k) => ({
    id: handle + k, handle, ava, bg, emo: p.emo,
    likes: 40 + ((h >>> k) % 2400), ago: AGO[(h + k * 3) % AGO.length],
    caption: `${LINES[(h + k) % LINES.length](p)} ${tagOf(p)} #${p.n.replace(/\s/g, '')}빵집 #빵스타그램`,
    tilt: ((h >>> (k + 1)) % 30) - 15,
  }));
  return { total, posts };
}
