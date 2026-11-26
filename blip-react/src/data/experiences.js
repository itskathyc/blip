import { makeLayer } from './apps';
import { BLOG } from './blog';

// '전세계 빵지도' 위에 뜬 경험 아이콘을 누르면 왼쪽에 열리는 폴더 (예시 데이터 — 사용자에게 실제 자료가 아직 없어서 만든 것, 2026-11-24)
//   사진 · 체크인 장소 · 인스타 스토리 · 가려다 못 간 곳 — 네 묶음을 한 화면에 (묶음마다 몇 개만 보이고 '더 보기')
const PORTUGAL = {
  emoji: '🇵🇹', when: '2026년 5월 · 9일', where: '리스본 · 포르투 · 신트라',
  // 사진: 빵 · 카페 사진만 (데모 사진 — 빵 누끼 · 메뉴 사진 · 스토리의 카페 사진)
  photos: [
    ['크루아상', 'bread/croissant.png'], ['바게트', 'bread/baguette.png'], ['카페 B.B.B.', 'story/s3.jpg'], ['소금빵', 'menu/salt.png'],
    ['까눌레', 'menu/canele.png'], ['카페 안', 'story/s4.jpg'], ['갈레트', 'bread/galette.png'], ['시골빵', 'menu/campagne.png'],
    ['오페라', 'bread/opera.png'], ['무스', 'bread/mousse.png'], ['메론빵', 'menu/melon.png'], ['플랑', 'menu/flan.png']
  ],
  photoTotal: 12,
  // 체크인 장소: 날짜 + 시간
  checkins: [
    ['파스테이스 드 벨렝', '리스본 벨렝', '5.12 14시'], ['만테이가리아', '리스본 시아두', '5.12 18시'], ['타임아웃 마켓', '리스본 카이스 두 소드레', '5.13 12시'],
    ['콘페이타리아 나시오날', '리스본 바이샤', '5.14 10시'], ['피리키타', '신트라', '5.15 15시'], ['카페 마제스틱', '포르투', '5.16 11시'],
    ['렐루 서점', '포르투', '5.16 16시'], ['볼량 시장', '포르투', '5.17 9시'], ['히베이라', '포르투', '5.17 19시'],
    ['세뇨라 두 몬트 전망대', '리스본', '5.18 18시'], ['알파마', '리스본', '5.18 20시'], ['LX 팩토리', '리스본', '5.19 13시']
  ],
  // 인스타 스토리: 사용자가 준 스토리 화면 4장 (화면 하나에 위 bar로 넘김 · 설명 없음)
  stories: ['story/s1.jpg', 'story/s2.jpg', 'story/s3.jpg', 'story/s4.jpg'],
  missed: [
    ['파브리카 다 나타 (포르투)', '줄이 너무 길어서 다음에'], ['코임브라 수도원 빵', '기차 시간이 안 맞았어요'], ['아베이루 오보스 몰레스', '일정에서 빠짐'],
    ['에보라 시장', '하루가 모자랐어요'], ['라구스 바닷가 빵집', '남쪽까지 못 내려감']
  ]
};

// ---------- 나머지 일곱: 아이콘마다 어울리는 화면 (type) ----------
// 다인의 기록이라 예시 (카리나 프랑스 빵집만 에스콰이어 기사 그대로). 실제 가게 이름은 쓰지 않음
const BREAD = n => ({ 소금빵: 'menu/salt.png', 베이글: 'menu/campagne.png', 크루아상: 'bread/croissant.png', 마늘바게트: 'bread/baguette.png', 식빵: 'menu/campagne.png' }[n] || 'bread/croissant.png');

// 서울인생빵집: 다인 블로그 글로 만든 순위 (왜 인생빵집인지 한 줄)
const SEOUL = {
  type: 'rank', emoji: '🥐', when: '블로그 글 6편에서', where: '망원 · 연남 · 성수 · 북촌 · 합정',
  items: BLOG.map(b => ({ name: b.shop, where: b.area, img: BREAD(b.bread || b.candidates?.[0]), line: b.title.replace(/^\[[^\]]+\]\s*/, '') }))
};

// 오사카 빵 디깅: 네이버 지도에 핀 꽂아 둔 느낌 — 핀을 누르면 '~해서 좋아함' 사족
const OSAKA = {
  type: 'map', emoji: '🍞', when: '2026년 3월 · 4일', where: '오사카',
  center: { lat: 34.6865, lon: 135.5015 },
  pins: [
    { name: '난바 크림빵집', area: '난바', lat: 34.6659, lon: 135.5013, note: '크림이 다른 곳보다 많다고 함', bread: '크림빵' },
    { name: '텐마 100년 빵집', area: '텐진바시스지', lat: 34.7026, lon: 135.5122, note: '100년 된 맛집임', bread: '앙팡' },
    { name: '신사이바시 치즈타르트', area: '신사이바시', lat: 34.6740, lon: 135.5010, note: '반숙 치즈가 흘러내려서 좋아함', bread: '치즈타르트' },
    { name: '우메다 아침 멜론빵', area: '우메다', lat: 34.7025, lon: 135.4959, note: '아침 8시에 가야 남아 있음', bread: '멜론빵' },
    { name: '나카자키초 골목 베이커리', area: '나카자키초', lat: 34.7088, lon: 135.5054, note: '골목 안이라 조용해서 좋아함', bread: '캄파뉴' },
    { name: '호리에 소금빵', area: '호리에', lat: 34.6733, lon: 135.4930, note: '버터가 바닥에 고일 만큼 들어감', bread: '소금빵' }
  ]
};

// 제빵사 영상들: 전부 제빵사 이야기 — 제목 옆에 아주 작게 어디 영상인지 (릴스 · 유튜브 · 넷플릭스)
const BAKERS = {
  type: 'videos', emoji: '🎬', when: '저장한 영상 8개', where: '릴스 · 유튜브 · 넷플릭스',
  videos: [
    { t: '새벽 3시, 동네 제빵사의 첫 반죽', by: '제빵사 브이로그', src: 'youtube', dur: '18:24', color: '#3b2a1f', emo: '🌙' },
    { t: '바게트 쿠프 한 번에 넣는 손', by: '@bake.hands', src: 'reels', dur: '0:32', color: '#c98a4b', emo: '🥖' },
    { t: '제빵사들의 경연: 크루아상 라운드', by: '제빵 경연 시리즈', src: 'netflix', dur: '52분', color: '#1d1d1f', emo: '🥐' },
    { t: '20년차 제빵사가 알려주는 르뱅 관리', by: '빵 만드는 남자', src: 'youtube', dur: '24:10', color: '#6b5a3a', emo: '🫙' },
    { t: '버터 접기 3절 4번, 반죽이 숨 쉬는 소리', by: '@laminate.lab', src: 'reels', dur: '0:45', color: '#e9c46a', emo: '🧈' },
    { t: '파리의 제빵사, 마지막 바게트', by: '빵 다큐멘터리', src: 'netflix', dur: '1시간 34분', color: '#2c3e50', emo: '🎞️' },
    { t: '제빵사 하루 따라가기: 빵 300개 굽는 날', by: '오븐 앞에서', src: 'youtube', dur: '31:02', color: '#8c5a3c', emo: '🔥' },
    { t: '식빵 결 찢기, 제빵사 시점', by: '@bread.pov', src: 'reels', dur: '0:21', color: '#f4e1c1', emo: '🍞' }
  ]
};

// 카리나 프랑스 빵집: 에스콰이어 코리아 기사(2026.03.13) 그대로 — 빵집만
const KARINA_FR = {
  type: 'article', emoji: '🥖', when: '에스콰이어 코리아 · 2026.03.13', where: '파리',
  imgs: ['esq-karina-1.jpg', 'esq-karina-2.jpg'],
  items: [
    { name: '라 파리지엥', who: '카리나', line: '카리나가 파리에 갈 때마다 방문하는 바게트 맛집. 2016년과 2025년 ‘파리 최고의 바게트’ 콘테스트 우승.' },
    { name: '밀레앙', who: '리사', line: '리사 픽! 프렌치 베이커리와 한국식 디저트 문화가 자연스럽게 공존하는 카페.' }
  ]
};

// 먹방유튜버 최애: 빵 먹방만
const MUKBANG = {
  type: 'videos', emoji: '📺', when: '좋아요 누른 영상 6개', where: '유튜브',
  videos: [
    { t: '소금빵 20개 한 번에 먹기', by: '빵먹는언니', src: 'youtube', dur: '14:05', color: '#f2c879', emo: '🥐' },
    { t: '편의점 신상 빵 전부 사 왔어요', by: '오늘도빵', src: 'youtube', dur: '21:47', color: '#ffd6a5', emo: '🏪' },
    { t: '성수 베이커리 5곳 투어 먹방', by: '빵지순례러', src: 'youtube', dur: '28:13', color: '#cdb4db', emo: '🗺️' },
    { t: '크림빵 단면 ASMR', by: '사각사각', src: 'reels', dur: '0:40', color: '#fff1e6', emo: '🎧' },
    { t: '1m 바게트 샌드위치 도전', by: '대왕먹방', src: 'youtube', dur: '17:32', color: '#e5989b', emo: '🥖' },
    { t: '도넛 12종 맛 순위 매기기', by: '빵먹는언니', src: 'youtube', dur: '19:20', color: '#ffb4a2', emo: '🍩' }
  ]
};

// 미국 간식쇼핑해온것들: 사 온 것 진열 (어디서 · 값)
const USA = {
  type: 'haul', emoji: '🛍️', when: '2025년 10월 · LA', where: '마트 3곳',
  items: [
    { name: '시나몬 베이글 6개입', store: '마트 A', price: '$4.99', emo: '🥯', color: '#f6e1c3' },
    { name: '초코칩 쿠키 반죽', store: '마트 B', price: '$3.49', emo: '🍪', color: '#e7c8a0' },
    { name: '사워도우 한 덩이', store: '마트 C', price: '$5.99', emo: '🍞', color: '#ead7b7' },
    { name: '프레첼 대용량', store: '마트 A', price: '$6.79', emo: '🥨', color: '#f1d0a5' },
    { name: '피넛버터 컵', store: '마트 B', price: '$2.99', emo: '🥜', color: '#f5c38b' },
    { name: '팝타르트 딸기맛', store: '마트 C', price: '$3.29', emo: '🍓', color: '#ffc6d0' },
    { name: '메이플 시럽', store: '마트 A', price: '$8.99', emo: '🍁', color: '#f4b183' },
    { name: '도넛 믹스', store: '마트 B', price: '$2.49', emo: '🍩', color: '#ffd1dc' }
  ]
};

// 내가 5점준곳들: ★5만, 한 줄 평
const FIVE = {
  type: 'rank', emoji: '⭐', when: '별 다섯 개 6곳', where: '서울 · 오사카 · 포르투갈',
  stars: true,
  items: [
    { name: '바삭공방', where: '망원', img: 'menu/salt.png', line: '식어도 바삭한 소금빵. 세 번 가도 같은 맛' },
    { name: '결제과', where: '성수', img: 'bread/croissant.png', line: '버터 향이 먼저 오는 크루아상' },
    { name: '파스테이스 드 벨렝', where: '리스본', img: 'menu/flan.png', line: '줄이 길어도 기다릴 만한 나타' },
    { name: '텐마 100년 빵집', where: '오사카', img: 'menu/campagne.png', line: '오래된 집다운 담백한 맛' },
    { name: '구름식빵', where: '합정', img: 'menu/campagne.png', line: '결대로 찢기는 우유식빵' },
    { name: '호리에 소금빵', where: '오사카', img: 'menu/salt.png', line: '버터가 바닥에 고일 만큼' }
  ]
};

export const EXP_DATA = {
  '포르투갈 여행기록': PORTUGAL, '서울인생빵집': SEOUL, '오사카 빵 디깅': OSAKA, '제빵사 영상들': BAKERS,
  '카리나 프랑스 빵집': KARINA_FR, '먹방유튜버 최애': MUKBANG, '미국 간식쇼핑해온것들': USA, '내가 5점준곳들': FIVE
};
export const expId = name => 'exp-' + encodeURIComponent(name).replace(/%/g, '').slice(0, 24);
export const expApp = name => ({
  id: expId(name), title: name, by: '내 기록', mine: true, exp: true, tags: '내 기록 경험 ' + name,
  layers: [makeLayer('expfolder', { app: expId(name), name, data: EXP_DATA[name] || null })]
});
