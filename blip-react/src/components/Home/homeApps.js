// 버전 2 첫 화면의 앱들 (다인이 만든 것) — 블립 3의 dain_bread 계정에서도 씀
import { EXPERIENCES } from '../../data/worldmap';

export const MINE = [
  { t: '빵메뉴추천', art: 'bread' },
  { t: '내 위치기반 BEST 빵 찾기', art: 'map' },
  ...EXPERIENCES.map(([t, e, bg]) => ({ t, e, bg })),
  // 플레이어블은 폴더로 묶지 않고 하나씩 (2026-12-01)
  { t: '빵 사진 필름 감성', e: '🎞️', bg: '#efe9df' }, { t: '블로거 글투로 리뷰 쓰기', e: '✍️', bg: '#f4efe6' },
  { t: '냉장고 재료로 요리', e: '🧊', bg: '#e6f1f6' }, { t: '내 빵으로 스티커', e: '🌟', bg: '#fff4d6' },
];
export const FOLDERS = [
  { t: '빵 앱 도감', items: [['가슴속 3천원', '🐟', '#fde9d7'], ['붕어빵 지도', '🗺️', '#e7f2ea'], ['빵모닝', '☀️', '#fff3cf'], ['빵글', '📝', '#eef0fb'], ['건빵', '🍪', '#f3ead8']] },
];

