import { makeLayer } from './apps';

// "전세계 빵지도": 오른쪽 + 로 새 판을 만들고 제목을 이렇게 적으면
//   왼쪽  검색 결과를 띄우지 않음. 아래 슬라이더 끝에 빨간 폴더(60%) 하나 — 오늘 본 것을 '전세계 빵지도'로 묶은 히스토리
//   오른쪽 첫 장에 내 경험 8개가 아이콘으로 (이름표 붙은 앱 아이콘처럼)
export const isWorldMap = title => /전\s*세계\s*빵\s*(집\s*)?지도/.test(title || ''); // 빵지도 · 빵집지도 둘 다

const ICON = (emoji, bg) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${bg}"/><text x="50" y="54" font-size="54" text-anchor="middle" dominant-baseline="central">${emoji}</text></svg>`);

export const EXPERIENCES = [
  ['포르투갈 여행기록', '🇵🇹', '#fde7e4'],
  ['서울인생빵집', '🥐', '#fff1db'],
  ['오사카 빵 디깅', '🍞', '#ffe9d6'],
  ['제빵사 영상들', '🎬', '#f1e6ff'],
  ['카리나 프랑스 빵집', '🥖', '#e6efff'],
  ['먹방유튜버 최애', '📺', '#ffe3ea'],
  ['미국 간식쇼핑해온것들', '🛍️', '#e3f4ea'],
  ['내가 5점준곳들', '⭐', '#fff7cc']
];

// 오른쪽 첫 장 (390×488)에 4개씩 두 줄
// 디깅 선반에 올라가는 조각: 색 타일 대신 흰 타일 — 디깅의 모래빛 분위기에 맞춤 (2026-11-27)
export const experiencePieces = () => EXPERIENCES.map(([name, emoji], i) => ({
  id: 'pcw' + i, kind: 'item', text: name, name, min: true, shelf: true, scale: 1, src: ICON(emoji, '#ffffff'),
  x: 62 + (i % 4) * 89, y: 178 + Math.floor(i / 4) * 128
}));

// 왼쪽 슬라이더에 붙는 히스토리 폴더 (이 앱의 장 하나 = 폴더 겉모습 + 오늘 본 것 목록)
export const HIST_ID = 'hist-world';
export const histApp = seen => ({
  id: HIST_ID, title: '오늘 본 것 중에 ‘전세계 빵지도’', by: '오늘 본 것', mine: false, hist: true,
  tags: '히스토리 오늘 본 것 전세계 빵지도',
  layers: [makeLayer('histfolder', { app: HIST_ID, label: '전세계 빵지도', seen })]
});
