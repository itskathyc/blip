// 피드 글 세 개 — jimin_home이 여러 출처를 한 주제로 모은 콘텐츠 (18평 신혼집 가구쇼핑과 같은 형식)
// 한 장 = 한 주제 · 그 안에 여러 사이트 · 매장 · 영상의 것들이 섞여 있음 → 보는 사람이 자기 기준(필터)으로 고름
// 상품 · 장소는 데모용 가상 데이터 (출처 이름만 실제 서비스). 잡스의 말은 실제 출처가 있는 문장만.

const won = n => n.toLocaleString('ko-KR');
const P = (lo, hi) => it => it.price >= lo && it.price < hi;
const has = t => it => it.tags.includes(t);

/* ─────────── 1 · 크리스마스 느낌나게 집 꾸미는 방법 ─────────── */
const XMAS_SRC = {
  ohou: { n: '오늘의집', kind: 'web', c: '#35c5f0', at: 'ohou.se' },
  ikea: { n: 'IKEA', kind: 'web', c: '#0058a3', at: 'ikea.com/kr' },
  noel: { n: '노엘트리', kind: 'web', c: '#1f6b45', at: '트리 전문몰' },
  gt: { n: '고속터미널 꽃상가', kind: 'shop', c: '#c0392b', at: '경부선 3층 · 23시~13시' },
  cm29: { n: '29CM', kind: 'web', c: '#111', at: '29cm.co.kr' },
  daiso: { n: '다이소', kind: 'shop', c: '#e60012', at: '가까운 매장' },
};
const xmas = {
  id: 'xmas', post: 3, ava: '🎄', title: '크리스마스 느낌나게 집 꾸미는 방법', sub: '트리 · 오너먼트 · 조명 · 향 — 18평 거실 기준',
  cover: [['🎄', '#e8efe6'], ['✨', '#f7f0de'], ['🕯️', '#f3e6dc'], ['🔴', '#f6e3e1'], ['🌿', '#e4ede4']],
  src: XMAS_SRC,
  topics: [
    {
      key: 'tree', t: '크리스마스 트리',
      note: '거실이 18평이라 180cm를 넘으면 답답해요. 생나무는 고터에서 직접 보고, 조화는 가지 수(팁)부터 보세요.',
      filters: [
        { t: '높이', opts: [['~120cm', it => it.h <= 120], ['150cm', it => it.h > 120 && it.h <= 160], ['180cm+', it => it.h > 160]] },
        { t: '종류', opts: [['생나무', has('생나무')], ['조화', has('조화')], ['미니', has('미니')]] },
        { t: '가격', opts: [['~5만', P(0, 50000)], ['5~15만', P(50000, 150000)], ['15만~', P(150000, 1e9)]] },
      ],
      items: [
        { id: 't1', src: 'gt', name: '노르만 전나무 생트리', meta: '150cm · 화분 포함 · 당일 배송 가능', price: 85000, h: 150, tags: ['생나무'], emo: '🌲', bg: '#dfeadb', pick: 1, why: '향이 진짜 달라요. 3층 안쪽 가게들이 2~3만 원 더 싸요.' },
        { id: 't2', src: 'noel', name: '프리미엄 PE 스프루스 트리', meta: '180cm · 팁 1,450개 · 조명 일체형', price: 239000, h: 180, tags: ['조화'], emo: '🎄', bg: '#e3ece0', pick: 1, why: '조화 중에 제일 생나무 같아요. 5년 쓸 거면 이거.' },
        { id: 't3', src: 'ohou', name: '내추럴 화이트팁 트리 세트', meta: '150cm · 오너먼트 40종 포함', price: 69900, h: 150, tags: ['조화'], emo: '🎄', bg: '#eef1ec', why: '처음 꾸민다면 세트가 편해요. 리뷰 사진 많음.' },
        { id: 't4', src: 'ikea', name: 'VINTERFINT 인조트리', meta: '120cm · 실내외 겸용', price: 29900, h: 120, tags: ['조화'], emo: '🎄', bg: '#e6ebf2', why: '가성비. 가지가 성글어서 오너먼트로 채워야 해요.' },
        { id: 't5', src: 'gt', name: '구상나무 미니 화분', meta: '60cm · 테이블용', price: 25000, h: 60, tags: ['생나무', '미니'], emo: '🌱', bg: '#e1ecdf', why: '식탁이나 현관에. 겨울 지나도 키울 수 있어요.' },
        { id: 't6', src: 'cm29', name: '페이퍼 트리 오브제', meta: '45cm · 접이식', price: 38000, h: 45, tags: ['미니'], emo: '📐', bg: '#f1eee8', why: '공간이 정말 없으면. 사진발이 좋아요.' },
        { id: 't7', src: 'noel', name: '슬림 펜슬 트리', meta: '210cm · 폭 70cm', price: 189000, h: 210, tags: ['조화'], emo: '🎄', bg: '#e0e9e2', why: '층고 높은 집이면. 폭이 좁아 거실 구석에 딱.' },
      ],
    },
    {
      key: 'orn', t: '오너먼트 · 가랜드',
      note: '색은 두 가지만 정하세요. 저는 레드 + 골드. 많이 사는 것보다 크기 3종을 섞는 게 중요해요.',
      filters: [
        { t: '색', opts: [['레드', has('레드')], ['골드', has('골드')], ['화이트', has('화이트')], ['우드', has('우드')]] },
        { t: '가격', opts: [['~1만', P(0, 10000)], ['1~3만', P(10000, 30000)], ['3만~', P(30000, 1e9)]] },
      ],
      items: [
        { id: 'o1', src: 'gt', name: '글라스 볼 오너먼트 24p', meta: '6 · 8 · 10cm 혼합', price: 18000, tags: ['레드', '골드'], emo: '🔴', bg: '#f6e3e1', pick: 1, why: '고터 2층 소품가게. 크기 섞인 세트라 이것만 걸어도 돼요.' },
        { id: 'o2', src: 'daiso', name: '골드 별 탑 장식', meta: '20cm', price: 3000, tags: ['골드'], emo: '⭐', bg: '#f7f0de', pick: 1, why: '트리 꼭대기는 다이소로 충분해요.' },
        { id: 'o3', src: 'ohou', name: '유칼립투스 가랜드', meta: '180cm · 조화', price: 22900, tags: ['우드'], emo: '🌿', bg: '#e4ede4', why: '창가나 선반에 늘어뜨리면 트리 없이도 분위기.' },
        { id: 'o4', src: 'cm29', name: '우드 오너먼트 12p', meta: '수작업 · 원목', price: 32000, tags: ['우드'], emo: '🪵', bg: '#efe6da', why: '내추럴 톤 집이라면.' },
        { id: 'o5', src: 'ikea', name: 'VINTERFINT 장식 볼 32p', meta: '화이트 · 실버', price: 9900, tags: ['화이트'], emo: '⚪', bg: '#eef0f3', why: '화이트 트리에 맞춰 쓰기 좋아요.' },
        { id: 'o6', src: 'gt', name: '벨벳 리본 롤', meta: '5m · 레드', price: 7000, tags: ['레드'], emo: '🎀', bg: '#f3dfe0', why: '가지 끝에 리본만 묶어도 완성도가 확 올라가요.' },
      ],
    },
    {
      key: 'light', t: '조명',
      note: '천장 등은 끄고 전구색(2700K)만 켜세요. 그게 크리스마스 느낌의 80%예요.',
      filters: [
        { t: '종류', opts: [['줄조명', has('줄조명')], ['무드등', has('무드등')], ['캔들', has('캔들')]] },
        { t: '전원', opts: [['콘센트', has('콘센트')], ['건전지', has('건전지')]] },
      ],
      items: [
        { id: 'l1', src: 'ohou', name: '전구색 와이어 줄조명 10m', meta: '100구 · 8가지 모드', price: 12900, tags: ['줄조명', '콘센트'], emo: '✨', bg: '#f7f0de', pick: 1, why: '트리에 감기 전에 꼭 전구색인지 확인. 이건 2700K.' },
        { id: 'l2', src: 'ikea', name: 'STRÅLA 별 조명', meta: '창문용 · 지름 40cm', price: 19900, tags: ['무드등', '콘센트'], emo: '🌟', bg: '#f3eee0', pick: 1, why: '밖에서 보이는 창에 하나. 동네가 다 알아봐요.' },
        { id: 'l3', src: 'daiso', name: 'LED 캔들 3p', meta: '타이머 · 건전지', price: 5000, tags: ['캔들', '건전지'], emo: '🕯️', bg: '#f3e6dc', why: '불 걱정 없이 선반에 줄지어 두기.' },
        { id: 'l4', src: 'cm29', name: '머쉬룸 무드등', meta: '무선 충전 · 3단 밝기', price: 59000, tags: ['무드등', '건전지'], emo: '🍄', bg: '#f1ebe4', why: '크리스마스 끝나도 계속 쓰는 거.' },
        { id: 'l5', src: 'gt', name: '솔방울 줄조명', meta: '3m · 건전지', price: 15000, tags: ['줄조명', '건전지'], emo: '🌰', bg: '#ece4d8', why: '콘센트 없는 현관이나 액자 위에.' },
      ],
    },
    {
      key: 'scent', t: '테이블 · 향',
      note: '마지막은 냄새예요. 문 열었을 때 나는 향이 기억에 제일 오래 남아요.',
      filters: [
        { t: '종류', opts: [['리스', has('리스')], ['향', has('향')], ['테이블', has('테이블')]] },
        { t: '가격', opts: [['~2만', P(0, 20000)], ['2만~', P(20000, 1e9)]] },
      ],
      items: [
        { id: 's1', src: 'gt', name: '생화 리스 (편백 · 솔방울)', meta: '지름 35cm · 주문 제작', price: 45000, tags: ['리스'], emo: '🌿', bg: '#e1ecdf', pick: 1, why: '현관문에. 2주 지나면 드라이로 그대로 말라요.' },
        { id: 's2', src: 'cm29', name: '시더우드 · 오렌지 캔들', meta: '220g · 45시간', price: 38000, tags: ['향'], emo: '🍊', bg: '#f6e8da', pick: 1, why: '뱅쇼 같은 향. 손님 오기 30분 전에 켜 두세요.' },
        { id: 's3', src: 'ohou', name: '체크 테이블 러너', meta: '레드 · 180cm', price: 16900, tags: ['테이블'], emo: '🟥', bg: '#f3dfe0', why: '식탁 하나로 파티 테이블이 돼요.' },
        { id: 's4', src: 'ikea', name: 'VINTERFINT 향초 세트', meta: '시나몬 · 3p', price: 7900, tags: ['향'], emo: '🕯️', bg: '#efe3d6', why: '부담 없이 여러 곳에.' },
      ],
    },
  ],
};

/* ─────────── 2 · <계속 업데이트 됨> 판교 모임장소 ─────────── */
const PG_SRC = {
  naver: { n: '네이버 지도', kind: 'map', c: '#03c75a', at: 'map.naver.com' },
  kakao: { n: '카카오맵', kind: 'map', c: '#f7d600', at: 'map.kakao.com' },
  catch: { n: '캐치테이블', kind: 'web', c: '#ff5a1f', at: '예약' },
  space: { n: '스페이스클라우드', kind: 'web', c: '#704de4', at: '공간 대여' },
  insta: { n: '인스타그램', kind: 'web', c: '#d62976', at: '#판교맛집' },
};
const ppl = (lo, hi) => it => it.max >= lo && it.min <= hi;
const pangyo = {
  id: 'pangyo', post: 4, ava: '📍', title: '<계속 업데이트 됨> 판교 모임장소', sub: '회사 사람들 · 친구 · 외부 미팅 — 판교역 도보 10분 안',
  updated: '12월 6일 업데이트 · 새로 3곳', live: true,
  cover: [['🍶', '#efe7dc'], ['☕', '#ece4d8'], ['🥂', '#f1e4e6'], ['🧑‍💻', '#e4e8f0'], ['🍳', '#f5eedb']],
  src: PG_SRC,
  topics: [
    {
      key: 'dinner', t: '회식 · 단체 저녁',
      note: '8명 넘으면 룸 예약이 먼저예요. 금요일은 2주 전에 다 차요.',
      filters: [
        { t: '인원', opts: [['4~6명', ppl(4, 6)], ['8~12명', ppl(8, 12)], ['20명+', ppl(20, 99)]] },
        { t: '조건', opts: [['룸', has('룸')], ['주차', has('주차')], ['예약', has('예약')]] },
        { t: '1인', opts: [['~3만', P(0, 30000)], ['3~5만', P(30000, 50000)], ['5만~', P(50000, 1e9)]] },
      ],
      items: [
        { id: 'd1', src: 'catch', name: '화로상회 판교점', meta: '숯불 한우 · 판교역 3번 출구 4분', price: 55000, min: 4, max: 16, tags: ['룸', '예약', '주차'], emo: '🔥', bg: '#efe1d6', pick: 1, why: '룸 3개. 임원 있는 회식은 여기가 안전해요.' },
        { id: 'd2', src: 'naver', name: '판교 이자카야 하루', meta: '이자카야 · 알파돔 B1', price: 35000, min: 4, max: 10, tags: ['예약'], emo: '🍶', bg: '#efe7dc', pick: 1, why: '2차로 좋아요. 사케 리스트가 길어요.', new: 1 },
        { id: 'd3', src: 'kakao', name: '삼평동 대패집', meta: '삼겹살 · 테크노밸리 중앙', price: 22000, min: 6, max: 30, tags: ['주차'], emo: '🥓', bg: '#f3e3dc', why: '20명 넘는 팀 회식이 되는 몇 안 되는 곳.' },
        { id: 'd4', src: 'catch', name: '트라토리아 판교', meta: '이탈리안 · 현대백화점 판교 10층', price: 48000, min: 2, max: 8, tags: ['예약', '주차'], emo: '🍝', bg: '#f5eedb', why: '송년회인데 고기 말고 싶을 때.' },
        { id: 'd5', src: 'naver', name: '판교 중식당 홍', meta: '중식 코스 · 판교역 1번 출구', price: 60000, min: 6, max: 24, tags: ['룸', '예약', '주차'], emo: '🥟', bg: '#f1e2dc', why: '원형 테이블 룸. 상견례 같은 자리도 돼요.', new: 1 },
      ],
    },
    {
      key: 'meet', t: '1:1 · 외부 미팅',
      note: '시끄럽지 않고, 콘센트 있고, 오래 있어도 눈치 안 보이는 곳만 골랐어요.',
      filters: [
        { t: '조건', opts: [['조용함', has('조용')], ['콘센트', has('콘센트')], ['주차', has('주차')]] },
        { t: '종류', opts: [['카페', has('카페')], ['라운지', has('라운지')]] },
      ],
      items: [
        { id: 'm1', src: 'naver', name: '카페 무이 판교', meta: '카페 · 판교역 4번 출구 2분', price: 7000, tags: ['카페', '조용', '콘센트'], emo: '☕', bg: '#ece4d8', pick: 1, why: '2층 안쪽 자리. 노트북 펴고 2시간 이야기해도 괜찮아요.' },
        { id: 'm2', src: 'kakao', name: '알파돔 루프 라운지', meta: '라운지 · 알파돔시티 6층', price: 9000, tags: ['라운지', '주차', '조용'], emo: '🛋️', bg: '#e6e8ee', pick: 1, why: '외부 손님 모실 때. 주차 2시간 무료.' },
        { id: 'm3', src: 'insta', name: '그린하우스 커피', meta: '카페 · 운중천 산책로', price: 6500, tags: ['카페'], emo: '🌿', bg: '#e4ede4', why: '날 좋은 날 걷다가 들어가는 미팅.' },
        { id: 'm4', src: 'naver', name: '판교 북카페 서가', meta: '북카페 · 판교도서관 옆', price: 6000, tags: ['카페', '조용', '콘센트'], emo: '📚', bg: '#efe9de', why: '진짜 조용해요. 큰 소리 통화는 안 돼요.', new: 1 },
      ],
    },
    {
      key: 'room', t: '워크숍 · 스터디룸',
      note: '시간 단위로 빌리는 곳들이에요. 화이트보드랑 모니터 있는지 꼭 보세요.',
      filters: [
        { t: '인원', opts: [['~6명', ppl(1, 6)], ['8~12명', ppl(8, 12)], ['20명+', ppl(20, 99)]] },
        { t: '장비', opts: [['모니터', has('모니터')], ['화이트보드', has('화이트보드')]] },
        { t: '시간당', opts: [['~2만', P(0, 20000)], ['2만~', P(20000, 1e9)]] },
      ],
      items: [
        { id: 'r1', src: 'space', name: '판교 스페이스 A룸', meta: '세미나실 · 판교역 5분', price: 25000, min: 8, max: 14, tags: ['모니터', '화이트보드'], emo: '🧑‍💻', bg: '#e4e8f0', pick: 1, why: '75인치 모니터. 반나절 워크숍에 딱.' },
        { id: 'r2', src: 'space', name: '삼평 스터디룸 4인실', meta: '스터디룸 · 24시간', price: 12000, min: 2, max: 4, tags: ['화이트보드'], emo: '📝', bg: '#eceef2', why: '사이드 프로젝트 회의용.' },
        { id: 'r3', src: 'space', name: '테크노밸리 라운지홀', meta: '행사장 · 최대 40명', price: 80000, min: 20, max: 40, tags: ['모니터'], emo: '🎤', bg: '#e8e4ee', pick: 1, why: '밋업이나 팀 전체 킥오프.' },
      ],
    },
    {
      key: 'brunch', t: '주말 브런치',
      note: '판교 주말은 한산해서 웨이팅이 짧아요. 동네 친구 만날 때.',
      filters: [
        { t: '조건', opts: [['웨이팅 짧음', has('빠름')], ['아이 동반', has('아이')], ['주차', has('주차')]] },
      ],
      items: [
        { id: 'b1', src: 'insta', name: '서판교 선데이 브런치', meta: '브런치 · 운중동', price: 24000, tags: ['아이', '주차'], emo: '🍳', bg: '#f5eedb', pick: 1, why: '아이 의자 있어요. 프렌치토스트.' },
        { id: 'b2', src: 'kakao', name: '백현동 베이글 키친', meta: '베이글 · 카페거리', price: 14000, tags: ['빠름'], emo: '🥯', bg: '#f1e9dc', why: '11시 전이면 바로 앉아요.' },
        { id: 'b3', src: 'naver', name: '판교 팬케이크 하우스', meta: '팬케이크 · 판교역 2번 출구', price: 19000, tags: ['빠름', '아이'], emo: '🥞', bg: '#f6ecd8', why: '두툼한 수플레 팬케이크.', new: 1 },
      ],
    },
  ],
};

/* ─────────── 3 · 스티브 잡스가 지금 나에게 해줄 수 있는 조언 혹은 잔소리 ─────────── */
const JOBS_SRC = {
  stan: { n: '스탠퍼드 졸업 연설 (2005)', kind: 'video', c: '#8c1515', at: 'YouTube · 15분' },
  wwdc: { n: 'WWDC 1997 Q&A', kind: 'video', c: '#555', at: 'YouTube · 70분' },
  bw: { n: 'BusinessWeek 인터뷰 (1998)', kind: 'article', c: '#c0392b', at: '잡지 인터뷰' },
  nyt: { n: 'NYT 매거진 (2003)', kind: 'article', c: '#111', at: '“The Guts of a New Machine”' },
  bio: { n: '월터 아이작슨 《스티브 잡스》', kind: 'book', c: '#3a3a3a', at: '전기 · 2011' },
  pb: { n: 'Playboy 인터뷰 (1985)', kind: 'article', c: '#111', at: '데이비드 셰프 인터뷰 · 1985년 2월호' },
  bw04: { n: 'BusinessWeek 인터뷰 (2004)', kind: 'article', c: '#c0392b', at: '“The Seed of Apple’s Innovation”' },
  folk: { n: 'folklore.org (1983 맥 팀)', kind: 'web', c: '#6b6b6b', at: '앤디 허츠펠드의 기록' },
};
// 실제 유튜브 영상 (2026-12-07 oEmbed로 확인) · 썸네일은 public/wow-demo/yt/에 받아 둠
const YT = {
  stanford: { id: 'UF8uR6Z6KLc', n: 'Steve Jobs’ 2005 Stanford Commencement Address', by: 'Stanford', len: '15:04' },
  focus: { id: 'H8eP99neOVs', n: '“Focusing is about saying no” — Steve Jobs (WWDC’97)', by: 'Erin Casali', len: '' },
  insult: { id: 'FF-tKLISfPE', n: 'Steve Jobs Insult Response (WWDC’97)', by: 'Mike Cane', len: '' },
};
const jobs = {
  id: 'jobs', post: 5, ava: '🍎', title: '스티브 잡스가 지금 나에게 해줄 수 있는 조언 혹은 잔소리', sub: '연설 · 인터뷰 · 전기에서 모은 말 — 지금 고민에 맞춰 골라 듣기',
  cover: [['“', '#f2f2f2'], ['🍎', '#ececec'], ['🎓', '#efe6e6'], ['💡', '#f3f0e6'], ['🔧', '#e9ecef']],
  src: JOBS_SRC, quotes: true,
  topics: [
    {
      key: 'simple', t: '단순하게 해', video: YT.insult, vnote: '“고객 경험에서 시작해서 기술로 거꾸로 가야 한다” — 무례한 질문에 답하는 장면',
      note: '뭔가 복잡해졌다고 느껴질 때 이 장을 열어요. 빼는 게 더하는 것보다 어렵다는 말.',
      filters: [
        { t: '톤', opts: [['조언', has('조언')], ['잔소리', has('잔소리')]] },
        { t: '지금 고민', opts: [['일', has('일')], ['만들기', has('만들기')], ['삶', has('삶')]] },
      ],
      items: [
        { id: 'j1', src: 'bw', name: '단순한 게 복잡한 것보다 어려울 수 있다. 생각을 정리해서 단순하게 만들려면 엄청 노력해야 한다.', meta: 'Simple can be harder than complex: you have to work hard to get your thinking clean to make it simple.', orig: { lead: 'BusinessWeek, 1998년 5월 25일 인터뷰 중', text: 'That’s been one of my mantras — focus and simplicity. Simple can be harder than complex: You have to work hard to get your thinking clean to make it simple. But it’s worth it in the end because once you get there, you can move mountains.' }, tags: ['조언', '만들기', '일'], emo: '“', bg: '#f2f2f2', pick: 1, why: '기획서가 길어지면 이 말부터 봐요.' },
        { id: 'j2', src: 'nyt', name: '디자인은 보이는 게 아니라, 어떻게 작동하느냐다.', meta: 'Design is not just what it looks like and feels like. Design is how it works.', orig: { lead: 'The New York Times Magazine, 2003년 11월 30일 · Rob Walker, “The Guts of a New Machine” 중', text: 'Most people make the mistake of thinking design is what it looks like. People think it’s this veneer — that the designers are handed this box and told, ‘Make it look good!’ That’s not what we think design is. It’s not just what it looks like and feels like. Design is how it works.' }, tags: ['잔소리', '만들기'], emo: '“', bg: '#eef0f2', pick: 1, why: '예쁘게만 만들고 있을 때 듣는 잔소리.' },
        { id: 'j3', src: 'bio', name: '고객은 자기가 뭘 원하는지 보여주기 전까지 모른다.', meta: 'People don’t know what they want until you show it to them.', tags: ['조언', '일', '만들기'], emo: '“', bg: '#f1efea', why: '설문 결과만 붙잡고 있을 때.' },
      ],
    },
    {
      key: 'focus', t: '아니라고 말해', video: YT.focus, vnote: '“집중은 아니라고 말하는 것” — 1997년 애플로 돌아온 직후',
      note: '할 일이 너무 많은 주에 봐요. 하나만 남기라는 말.',
      filters: [
        { t: '톤', opts: [['조언', has('조언')], ['잔소리', has('잔소리')]] },
        { t: '지금 고민', opts: [['일', has('일')], ['만들기', has('만들기')], ['삶', has('삶')]] },
      ],
      items: [
        { id: 'j4', src: 'wwdc', name: '집중한다는 건 아니라고 말하는 것이다.', meta: 'Focusing is about saying no.', tags: ['잔소리', '일'], emo: '“', bg: '#ececec', pick: 1, why: '회의에서 다 하겠다고 했을 때 정확히 이 얼굴을 할 것 같아요.' },
        { id: 'j5', src: 'bw04', name: '우리가 하지 않은 것들도, 우리가 한 것만큼 자랑스럽다.', meta: 'I’m actually as proud of the things we haven’t done as the things I have done.', tags: ['조언', '일', '만들기'], emo: '“', bg: '#f0eeea', pick: 1, why: '포기한 기능 목록도 결과물이라는 말.' },
        { id: 'j6', src: 'folk', name: '진짜 예술가는 출시한다.', meta: 'Real artists ship.', tags: ['잔소리', '만들기'], emo: '“', bg: '#eceef0', why: '완벽해질 때까지 미루고 있다면.' },
      ],
    },
    {
      key: 'dots', t: '점은 나중에 이어진다', video: YT.stanford, vnote: '세 가지 이야기 중 첫 번째 — 점을 잇는 이야기',
      note: '진로 고민할 때. 스탠퍼드 연설 15분, 전체를 한 번은 꼭 보세요.',
      filters: [
        { t: '톤', opts: [['조언', has('조언')], ['잔소리', has('잔소리')]] },
        { t: '지금 고민', opts: [['진로', has('진로')], ['삶', has('삶')]] },
      ],
      items: [
        { id: 'j7', src: 'stan', name: '앞을 보면서 점을 이을 수는 없다. 뒤돌아볼 때만 이을 수 있다.', meta: 'You can’t connect the dots looking forward; you can only connect them looking backwards.', tags: ['조언', '진로'], emo: '“', bg: '#f3eaea', pick: 1, why: '지금 하는 게 쓸모없어 보일 때.' },
        { id: 'j8', src: 'stan', name: '아직 찾지 못했다면 계속 찾아라. 안주하지 마라.', meta: 'If you haven’t found it yet, keep looking. Don’t settle.', tags: ['잔소리', '진로'], emo: '“', bg: '#efe6e6', pick: 1, why: '“그냥 다니지 뭐” 할 때 듣는 말.' },
        { id: 'j9', src: 'stan', name: '계속 갈망하라, 계속 우직하라.', meta: 'Stay hungry. Stay foolish.', tags: ['조언', '삶', '진로'], emo: '“', bg: '#f2ecec', why: '너무 유명해서 오히려 안 듣게 되는 말.' },
        { id: 'j9p', src: 'pb', name: '애플과는 늘 이어져 있을 거예요. 내 삶의 실과 애플의 실이 태피스트리처럼 엮였다 풀렸다 하길 바라요.', meta: 'I’ll always stay connected with Apple. I hope that throughout my life I’ll sort of have the thread of my life and the thread of Apple weave in and out of each other, like a tapestry.', orig: { lead: 'Playboy, 1985년 2월호 · 데이비드 셰프 인터뷰 중 (애플을 떠나기 몇 달 전)', text: 'I’ll always stay connected with Apple. I hope that throughout my life I’ll sort of have the thread of my life and the thread of Apple weave in and out of each other, like a tapestry. There may be a few years when I’m not there, but I’ll always come back.' }, tags: ['조언', '삶', '진로'], emo: '“', bg: '#efeae4', why: '떠나도 다시 이어질 수 있다는 말. 그리고 정말 돌아왔어요.' },
      ],
    },
    {
      key: 'time', t: '시간이 없어', video: YT.stanford, vnote: '세 번째 이야기 — 죽음에 대해',
      note: '제일 따끔한 장. 오늘 하루를 어디에 썼는지 돌아볼 때.',
      filters: [
        { t: '톤', opts: [['조언', has('조언')], ['잔소리', has('잔소리')]] },
        { t: '지금 고민', opts: [['진로', has('진로')], ['삶', has('삶')]] },
      ],
      items: [
        { id: 'j10', src: 'stan', name: '시간은 한정돼 있다. 다른 사람의 삶을 사느라 낭비하지 마라.', meta: 'Your time is limited, so don’t waste it living someone else’s life.', tags: ['잔소리', '삶'], emo: '“', bg: '#eeeae6', pick: 1, why: '남들 기준으로 고르고 있을 때.' },
        { id: 'j11', src: 'stan', name: '오늘이 생의 마지막 날이라면, 오늘 하려는 일을 하고 싶을까?', meta: 'If today were the last day of my life, would I want to do what I am about to do today?', tags: ['조언', '삶', '진로'], emo: '“', bg: '#ecebe8', pick: 1, why: '잡스가 33년 동안 매일 아침 거울 앞에서 했다는 질문.' },
      ],
    },
  ],
};

export const CURATED = [xmas, pangyo, jobs];
export { won };
