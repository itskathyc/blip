// 만들기 흐름 데이터 (2026-12-01) — 선언 → 작업 계획(왼쪽 앨범커버 · 오른쪽 세로판) → 작업 진행
// 데모용: 실제 AI 대신 규칙으로 짐작·추천·점검한다. 빵지도 페르소나(다인) 기준.

export const BREAD = { baguette: '/demo/bread/baguette.png', croissant: '/demo/bread/croissant.png', galette: '/demo/bread/galette.png' };

/* 목적: 블립이 히스토리로 짐작하고, 다인은 고르거나 직접 적는다 */
export const Q = {
  who: { n: '①', t: '누구에게 보여줄까요', o: { reader: '빵서관 독자', me: '나', friend: '여행 갈 친구' }, guess: 'reader', why: '지난 글 48편이 모두 공개 글이었어요' },
  why: { n: '②', t: '무엇을 위한 콘텐츠인가요', o: { travel: '다음 여행지 고르기', archive: '먹은 빵 정리', study: '나라별 빵 공부' }, guess: 'travel', why: '최근 저장 32개 중 21개가 해외 빵이에요' },
  scope: { n: '③', t: '어디까지 담을까요', o: { ate: '먹어 본 곳만', mix: '가 보고 싶은 곳까지', any: '블립이 찾은 곳까지' }, guess: 'mix', why: '가 보고 싶다고 저장한 곳이 5곳 있어요' },
  count: { n: '④', t: '몇 곳 정도요', o: { 5: '5곳', 8: '8곳', 12: '12곳' }, guess: '8', why: '지난 지도 글이 평균 7~9곳이었어요' },
  care: { n: '⑤', t: '무엇을 기준으로 고를까요', multi: true, o: { morning: '아침 빵', queue: '줄 서는 곳', source: '출처 확실', photo: '사진' },
    qs: { morning: '아침 일찍 여는 빵집 위주로 고를까요?', queue: '줄 서는 유명한 곳도 넣을까요?', source: '출처가 두 곳 이상 확인된 곳만 넣을까요?', photo: '내가 찍은 사진이 있는 곳을 먼저 넣을까요?' }, guess: ['morning', 'source'], why: '빵집 방문 평균 오전 9시 · 출처 없는 글은 저장하지 않았어요' },
};
export const WHO = { reader: '빵서관 독자에게', me: '나에게', friend: '여행 갈 친구에게' };
export const WHYT = { travel: '다음 여행지를 고르게 돕는', archive: '내가 먹은 빵을 정리한', study: '나라별 빵을 공부하는' };
export const SCOPET = { ate: '직접 먹어 본 곳만', mix: '먹어 본 곳과 가 보고 싶은 곳으로', any: '블립이 찾은 곳까지 넓게' };

export const CANDS = [
  { id: 'paris', n: '파리', b: '바게트', lon: 2.3, lat: 48.9, ate: 1, morning: 1, queue: 1, srcN: 3, img: 'baguette', line: '파리에선 바게트가 아침이에요.', alts: ['파리, 아침 8시 바게트 줄.', '바게트는 걸으면서 먹는 빵.', '겉이 노래하는 파리 바게트.'], l: 'up' },
  { id: 'tokyo', n: '도쿄', b: '멜론빵', lon: 139.7, lat: 35.7, ate: 1, srcN: 2, line: '도쿄 멜론빵은 멜론 맛이 안 나요.', alts: ['멜론빵, 이름만 멜론.', '편의점 멜론빵이 제일.', '겉은 쿠키, 속은 구름.'] },
  { id: 'seoul', n: '서울', b: '소금빵', lon: 127, lat: 37.5, ate: 1, queue: 1, srcN: 2, line: '서울 소금빵은 줄이 길어요.', alts: ['소금빵 줄 40분, 먹는 건 4분.', '버터가 바닥에 고이는 빵.', '서울은 지금 소금빵.'], l: 'left' },
  { id: 'cph', n: '코펜하겐', b: '시나몬롤', lon: 12.6, lat: 55.7, ate: 1, morning: 1, srcN: 2, img: 'galette', line: '코펜하겐 시나몬롤은 겨울 맛이에요.', alts: ['영하 5도의 시나몬롤.', '카르다몸 향이 먼저.', '덴마크는 빵이 디저트.'], l: 'up' },
  { id: 'lisbon', n: '리스본', b: '나타', lon: -9.1, lat: 38.7, want: 1, morning: 1, queue: 1, srcN: 3, line: '리스본 나타는 따뜻할 때 먹어야 해요.', alts: ['나타는 시나몬 한 번.', '리스본 나타, 6개는 기본.', '오전 10시, 갓 구운 나타.'], l: 'left' },
  { id: 'vienna', n: '빈', b: '킵펄', lon: 16.4, lat: 48.2, want: 1, morning: 1, srcN: 2, img: 'croissant', line: '빈의 킵펄은 크루아상의 할머니예요.', alts: ['크루아상보다 먼저, 킵펄.', '초승달 빵의 원조.', '빈 카페엔 늘 킵펄.'], l: 'down' },
  { id: 'hanoi', n: '하노이', b: '반미', lon: 105.8, lat: 21, want: 1, morning: 1, srcN: 2, line: '하노이 반미는 바게트의 다른 삶이에요.', alts: ['바삭한 반미 한 줄.', '고수 듬뿍, 반미.', '아침 6시 길거리 반미.'] },
  { id: 'istanbul', n: '이스탄불', b: '시미트', lon: 29, lat: 41, want: 1, morning: 1, srcN: 1, line: '이스탄불 아침은 시미트 한 고리.', alts: ['깨 한가득, 시미트.', '보스포루스엔 시미트 수레.', '1리라짜리 아침.'] },
  { id: 'ny', n: '뉴욕', b: '베이글', lon: -74, lat: 40.7, morning: 1, queue: 1, srcN: 3, line: '뉴욕 베이글은 삶아서 구워요.', alts: ['삶고 굽는 두 번의 빵.', '크림치즈 두껍게, 뉴욕식.', '새벽 5시 베이글 가게.'] },
  { id: 'mexico', n: '멕시코시티', b: '콘차', lon: -99, lat: 19.4, morning: 1, srcN: 2, line: '멕시코시티 콘차는 조개껍데기 무늬예요.', alts: ['조개 모양 설탕 모자.', '아침 커피엔 콘차 하나.', '분홍 콘차가 제일 달아요.'], l: 'left' },
  { id: 'berlin', n: '베를린', b: '브레첼', lon: 13.4, lat: 52.5, srcN: 2, line: '베를린 브레첼은 소금이 굵어요.', alts: ['매듭 모양 독일 빵.', '맥주 옆엔 브레첼.', '굵은 소금 한 줌.'], l: 'up' },
  { id: 'sp', n: '상파울루', b: '팡 지 케이주', lon: -46.6, lat: -23.5, morning: 1, srcN: 2, line: '상파울루 팡 지 케이주는 쫀득해요.', alts: ['치즈가 늘어나는 빵.', '한 입 크기 브라질.', '아침 7시, 치즈 빵 한 봉지.'] },
];
export const BG = ['#a7763d', '#8d6c48', '#c39a52', '#b9853e', '#9c7a51', '#6b5a45', '#7d6a50', '#b07f45', '#8a6a3c', '#94704a', '#a5804f', '#7a5f40'];

/* 단계. 목적(plan)은 늘 첫 칸 · 뺄 수 없음. 썸네일 · 저장 · 규칙 단계는 없앰 (12-07 · 규칙은 재료 · 결과 안의 기능). 형태는 결과 창으로, 대본은 빵 지도엔 필요 없어서 뺌. opt = 처음엔 빠져 있고 커버 +로 넣을 수 있는 단계 */
export const STAGES = [
  { id: 'gather', t: '재료', ag: '재료 에이전트', c: '#f2b35a', uses: '③④⑤', logs: ['사진첩에서 위치가 찍힌 빵 사진 찾는 중', '예약 기록에서 다녀온 빵집 찾는 중', '내 글 48편에서 빵집 이름 찾는 중', '같은 빵집끼리 합치는 중', '사진으로 빵 알아보는 중', '후보 12곳을 기준에 비춰 봤어요'] },
  { id: 'check', t: '화면설계', ag: '화면설계 에이전트', c: '#e79bb8', uses: '④⑤', logs: ['완성본을 장면별로 보는 중', '기준 ④⑤와 맞춰 보는 중', '확인할 것을 찾았어요'] },
  { id: 'music', t: '음악', ag: '음악 에이전트', c: '#8fd3c7', uses: '①②', opt: true, logs: ['분위기에 맞는 곡 찾는 중', '15초 길이로 다듬는 중', '후보 3곡을 골랐어요'],
    choose: { t: '배경 음악', o: ['잔잔한 피아노', '파리 아코디언', '음악 없음'], hint: '예: 비 오는 아침 같은 재즈' } },
  { id: 'trans', t: '번역', ag: '번역 에이전트', c: '#b5b0e8', uses: '①', opt: true, logs: ['문장 길이 맞추는 중', '빵 이름 표기 확인 중', '번역을 준비했어요'],
    choose: { t: '언어', o: ['영어', '일본어', '번역 안 함'], hint: '예: 프랑스어도 같이' } },
];

export const FORM = {
  type: { t: '보여주는 방식', o: [['map', '지도', '위치가 한눈에'], ['cards', '사진 카드', '한 장씩 넘기기'], ['list', '목록', '한눈에 정리']] },
  stars: { t: '별점', o: [['yes', '넣기', '곳마다 별 5개'], ['no', '빼기', '이야기만']] },
  len: { t: '글 길이', o: [['1', '한 줄', '짧게'], ['3', '세 줄', '조금 더 설명']] },
};
export const REASONS = { '밋밋해': '구체적으로', '너무 길어': '짧게', '내 말투 아냐': '내 말투로', '틀렸어': '사실 바로잡기' };
export const TEND = {
  'who:reader': '독자를 생각하며 만들어요', 'who:me': '나를 위한 기록을 만들어요', 'who:friend': '가까운 사람과 나누려고 만들어요',
  'why:travel': '다음 여행을 위해 모아요', 'why:archive': '먹은 걸 정리하는 걸 좋아해요', 'why:study': '배우는 데 관심이 많아요',
  'scope:ate': '직접 먹어 본 것만 믿어요', 'scope:mix': '먹은 곳과 가고 싶은 곳을 섞어요', 'scope:any': '새로운 발견에 열려 있어요',
  'count:5': '적게, 확실하게 담아요', 'count:8': '적당히 담아요', 'count:12': '많이 모아요', 'count-fit': '기준보다 실제 고른 것을 따라가요',
  'care:morning': '아침 빵을 챙겨요', 'care:queue': '줄 서는 맛집을 좋아해요', 'care:source': '출처를 따져요', 'care:photo': '사진이 중요해요',
  'own-words': '블립 보기 대신 자기 말로 적어요', 'guess-ok': '블립의 짐작을 대체로 믿어요',
  'not-rec': '기준 밖이어도 마음이 가면 넣어요', 'cut-rec': '기준에 맞아도 안 끌리면 빼요', 'add-own': '블립이 못 찾은 곳을 직접 더해요', 'memo': '곳마다 자기 메모를 붙여요',
  'type-map': '장소는 지도로 보여줘요', 'type-cards': '사진으로 보여주는 걸 좋아해요', 'type-list': '정리된 목록을 좋아해요',
  'stars-yes': '평가를 분명히 해요', 'stars-no': '점수보다 이야기', 'len-1': '짧은 문장을 좋아해요', 'len-3': '설명을 충분히 해요', 'form-own': '블립 추천과 다른 형태를 골라요',
  '너무 길어': '짧은 문장을 좋아해요', '밋밋해': '구체적인 시간·숫자를 좋아해요', '내 말투 아냐': '“~요”보다 짧게 끊는 말투', '틀렸어': '사실 확인에 엄격해요',
  'fix-do': '기준에 맞게 다듬어요', 'fix-raw': '기준보다 마음을 따라가요', 'accept': '블립 초안도 괜찮으면 그대로 둬요', 'title-own': '제목은 직접 지어요',
  'star-high': '좋은 건 확실히 좋다고 말해요', 'star-low': '아쉬운 것도 솔직하게 매겨요', 'stage-cut': '필요 없는 단계는 과감히 빼요', 'stage-add': '단계를 더해서 공을 들여요',
  rewire: '블립이 엮은 순서를 자기 방식으로 다시 이어요', 'add-step': '자기만의 일을 끼워 넣어요', 'cut-step': '필요 없는 일은 빼요',
  'cut-web': '웹보다 내 기록을 믿어요', 'cut-photos': '사진첩보다 다른 데서 찾아요', 'cut-saved': '저장해 둔 것보다 새로 찾아요',
};

/* 왼쪽 작업용 디깅: 단계마다 히스토리에서 꺼낼 수 있는 것 */
export const HIST = {
  gather: [
    { k: 'place', id: 'kyoto', t: '교토 · 앙팡', s: '2023 사진 6장 · “줄 20분”', add: { id: 'kyoto', n: '교토', b: '앙팡', lon: 135.8, lat: 35, ate: 1, morning: 1, queue: 1, srcN: 2, line: '교토 앙팡은 아침에 줄이 짧아요.', alts: ['교토, 아침 7시 앙팡.', '단팥이 가득한 앙팡.', '절 옆 빵집의 앙팡.'] } },
    { k: 'place', id: 'porto', t: '포르투 · 볼라 드 베르린', s: '저장 1번 · 가 보고 싶음', add: { id: 'porto', n: '포르투', b: '볼라 드 베르린', lon: -8.6, lat: 41.2, want: 1, srcN: 2, line: '포르투 바닷가엔 볼라 드 베르린.', alts: ['크림 가득 포르투 도넛.', '해변에서 먹는 빵.', '여름에만 파는 맛.'], l: 'down' } },
    { k: 'memo', t: '“파리 바게트 줄 10분”', s: '2019 메모', to: 'paris' },
  ],
  form: [
    { k: 'ref', t: '@필름한조각의 지도 콘텐츠', s: '저장 3번 · 지도형', set: 'map' },
    { k: 'ref', t: '@버터한스푼의 빵 카드', s: '좋아요 · 사진 카드형', set: 'cards' },
  ],
  script: [
    { k: 'phrase', t: '겉바속촉', s: '내 글에 14번' },
    { k: 'phrase', t: '줄 10분', s: '내 메모에 3번' },
    { k: 'phrase', t: '산미 은은함', s: '내 글에 6번' },
  ],
  check: [{ k: 'memo', t: '“출처 없는 건 안 믿어”', s: '2022 메모' }],
};

/* 지도 (점 지도) */
const LAND = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 70], [-62, 60], [-55, 50], [-70, 43], [-76, 38], [-81, 25], [-97, 18], [-87, 14], [-78, 8], [-92, 15], [-105, 20], [-117, 32], [-125, 42], [-125, 50], [-140, 60], [-165, 60]],
  [[-55, 60], [-22, 70], [-22, 82], [-60, 82], [-72, 77]],
  [[-78, 8], [-60, 10], [-35, -5], [-40, -22], [-55, -35], [-68, -55], [-75, -45], [-71, -18], [-81, -5]],
  [[-10, 36], [-9, 44], [-2, 48], [5, 52], [8, 58], [5, 62], [20, 70], [40, 68], [60, 70], [80, 73], [110, 77], [140, 72], [180, 68], [170, 60], [160, 55], [140, 50], [130, 42], [122, 30], [120, 22], [108, 18], [105, 10], [100, 2], [98, 12], [92, 22], [80, 8], [72, 20], [60, 25], [50, 30], [44, 13], [35, 30], [28, 37], [20, 40], [12, 38], [5, 43], [-5, 36]],
  [[-17, 15], [-10, 30], [-5, 36], [10, 37], [32, 31], [35, 28], [43, 12], [51, 11], [40, -15], [33, -27], [20, -35], [15, -25], [12, -5], [8, 4], [-8, 4]],
  [[114, -22], [130, -12], [142, -11], [153, -26], [147, -38], [135, -34], [115, -34]],
  [[130, 31], [140, 35], [142, 42], [139, 40], [132, 34]],
  [[-6, 50], [2, 51], [-2, 58], [-6, 57]],
];
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
export const MW = 720, MH = 300;
export const px = lon => (lon + 180) / 360 * MW;
export const py = lat => (80 - lat) / 140 * MH;
export const DOTS = [];
for (let lat = 78; lat > -60; lat -= 3.6) for (let lon = -178; lon < 180; lon += 3.6) if (LAND.some(P => inPoly(lon, lat, P))) DOTS.push([+px(lon).toFixed(1), +py(lat).toFixed(1)]);

/* 단계 안의 작은 일 (노드) — 블립이 처음 엮은 방식. in/out은 단계의 입구·출구 */
const chain = ids => ids.slice(1).map((b, i) => [ids[i], b]);
export const SUB = {
  // 내가 다녀온 전세계 빵 지도: ① 내 기록 4곳에서 '다녀온 흔적'을 모으고 ② 같은 빵집끼리 합치고 ③ 사진으로 빵을 알아보고 ④ 기준에 비춰 정리하고 ⑤ 폐업한 곳은 뺌
  gather: { nodes: [['photos', '사진첩 · 위치 있는 빵 사진'], ['saved', '저장 기록'], ['resv', '예약 · 방문 기록'], ['blog', '내 글 48편'], ['web', '웹 찾기'],
      ['merge', '같은 빵집끼리 합치기'], ['recog', '사진으로 빵 알아보기'], ['match', '기준 대조'], ['list', '후보 정리'], ['closed', '폐업한 곳 제거하기']],
    edges: [['in', 'photos'], ['in', 'saved'], ['in', 'resv'], ['in', 'blog'], ['in', 'web'], ['photos', 'merge'], ['saved', 'merge'], ['resv', 'merge'], ['blog', 'merge'], ['web', 'merge'],
      ['merge', 'recog'], ['recog', 'match'], ['match', 'list'], ['list', 'closed'], ['closed', 'out']] },
  form: { nodes: [['read', '곳 성격 보기'], ['compare', '비슷한 콘텐츠'], ['propose', '형태 후보']], edges: chain(['in', 'read', 'compare', 'propose', 'out']) },
  script: { nodes: [['tone', '내 말투 읽기'], ['write', '곳마다 한 줄'], ['draft', '초안']], edges: chain(['in', 'tone', 'write', 'draft', 'out']) },
  check: { nodes: [['scan', '장면 보기'], ['rules', '기준 ④⑤ 대조'], ['flags', '어긋난 곳']], edges: chain(['in', 'scan', 'rules', 'flags', 'out']) },
  music: { nodes: [['mood', '분위기'], ['cut', '15초 다듬기'], ['pick3', '후보 3곡']], edges: chain(['in', 'mood', 'cut', 'pick3', 'out']) },
  trans: { nodes: [['len', '문장 길이'], ['names', '빵 이름 표기'], ['done', '번역본']], edges: chain(['in', 'len', 'names', 'done', 'out']) },
};
// 끊으면 실제로 결과가 달라지는 노드 (수집: 어디서 후보를 가져올지)
export const SOURCE_OF = { photos: p => p.ate, saved: p => !p.ate && p.want, web: p => !p.ate && !p.want };

/* 수집 칸의 '콘텐츠 디깅': 다인이 그동안 본·만든 콘텐츠에서 쓸 것을 꺼냄 (key = 앱의 타일 key) */
export const DIGS = [
  { key: 'app:w3', from: '블립이 모아 둔 콘텐츠', picks: ['paris', { id: 'lyon', n: '리옹', b: '프랄린 브리오슈', lon: 4.8, lat: 45.8, want: 1, morning: 1, srcN: 2, line: '리옹 브리오슈는 분홍색이에요.', alts: ['분홍 설탕 브리오슈.', '리옹의 아침은 분홍.', '프랄린이 박힌 빵.'], l: 'down' }] },
  { key: 'app:w4', from: '블립이 모아 둔 콘텐츠', picks: ['lisbon', 'vienna', 'istanbul', 'ny'] },
  { key: 'app:w2', from: '다인이 본 콘텐츠', picks: ['paris'] },
  { key: 'app:o1', from: '다인이 본 콘텐츠', picks: ['seoul'] },
  { key: 'app:f3', from: '다인이 본 콘텐츠', picks: [{ id: 'yongsan', n: '서울 용산', b: '크루아상', lon: 126.97, lat: 37.53, want: 1, morning: 1, queue: 1, srcN: 3, line: '용산 크루아상은 파리 유학생이 골랐어요.', alts: ['파리 3년 산 사람의 픽.', '결이 34겹, 용산 크루아상.', '아침 9시 오픈런.'], nomap: 1 }] },
];

/* 다인이 직접 추가한 과정: 이름을 보고 블립이 그 과정을 작은 일로 풀어 줌 (규칙 기반 데모) */
export const STAGE_TPL = [
  { re: /시뮬|페르소나/, kind: 'sim', ag: '시뮬레이션 에이전트', c: '#a7d3a0',
    nodes: ['페르소나 고르기', '새 페르소나 만들기', '시뮬레이션 돌리기', '일치율 기록하기', '하네스 걸기'],
    choose: { t: '시뮬레이션', o: [], hint: '', why: '친구들의 특성으로 만든 페르소나가 앱을 써 보게 해요. 예상한 반응과 얼마나 맞는지 기록하고, 하네스로 꼭 통과해야 할 조건을 걸어요.' } },
  { re: /타겟|오디언스|독자|대상|누구/, first: true, ag: '독자 에이전트', c: '#9fc3e8',
    nodes: ['내 글 독자 보기', '비슷한 콘텐츠 독자', '페르소나 3개', '하나 고르기'],
    choose: { t: '이 콘텐츠의 타겟', o: ['빵 여행 준비하는 20대', '주말 빵지순례 직장인', '해외 빵이 궁금한 홈베이커'], hint: '예: 빵 좋아하는 회사 동료', why: '블립이 다인의 글 독자와 비슷한 콘텐츠 독자를 보고 페르소나 3개를 만들어요. 고른 타겟은 목적 ①에 반영돼요.', apply: 'who' } },
  { re: /전화|확인|영업|휴무/, ag: '확인 에이전트', c: '#b8d6a6',
    nodes: ['넣은 빵집 목록', '영업시간 찾기', '휴무일 대조', '바뀐 곳 표시'],
    choose: { t: '확인 결과 처리', o: ['바뀐 곳 빼기', '메모만 붙이기', '그대로 두기'], hint: '예: 월요일 휴무는 표시만', why: '넣은 빵집의 영업시간과 휴무일을 찾아 바뀐 곳을 표시해요.' } },
  { re: /사진|촬영|이미지/, ag: '사진 에이전트', c: '#e8b9a0',
    nodes: ['내 사진첩 고르기', '구도 맞추기', '보정 3안'],
    choose: { t: '사진 보정', o: ['필름 감성', '밝고 선명하게', '원본 그대로'], hint: '예: 아침 햇빛 느낌', why: '넣은 곳마다 내 사진을 골라 같은 톤으로 맞춰요.' } },
];
export const STAGE_DEFAULT = { ag: '다인', c: '#d8c3a0', nodes: ['자료 모으기', '정리', '결과'], choose: { t: '', o: [], hint: '결과를 직접 적기', why: '다인이 직접 넣은 과정이에요. 블립이 멈추면 결과를 직접 적어요.' } };

/* 수집 · 내 사진첩: 다인의 사진 (방문 · 평점 · 인스타에서 본 뒤 저장한 횟수) */
const NEWP = {
  bordeaux: { id: 'bordeaux', n: '보르도', b: '까늘레', lon: -0.6, lat: 44.8, ate: 1, morning: 1, srcN: 2, line: '보르도 까늘레는 겉이 거의 타야 맛있어요.', alts: ['겉은 캐러멜, 속은 커스터드.', '보르도의 작은 종 모양 빵.', '럼 향 까늘레.'], l: 'left' },
  lyon: DIGS[0].picks[1],
  kyoto: HIST.gather[0].add,
};
export const PHOTOS = [
  { id: 'ph1', img: BREAD.baguette, bg: '#eadbc3', city: '파리', country: '프랑스', rating: 5, visited: 1, saves: 0, date: '2019.04', place: 'paris' },
  { id: 'ph2', img: BREAD.croissant, bg: '#f1e2c8', city: '파리', country: '프랑스', rating: 4, visited: 1, saves: 0, date: '2019.04', place: 'paris' },
  { id: 'ph3', img: '/demo/menu/canele.png', bg: '#e8d3c0', city: '보르도', country: '프랑스', rating: 5, visited: 1, saves: 0, date: '2022.09', place: 'bordeaux', add: NEWP.bordeaux },
  { id: 'ph4', img: '/demo/menu/melon.png', bg: '#efe6c8', city: '도쿄', country: '일본', rating: 4, visited: 1, saves: 0, date: '2023.03', place: 'tokyo' },
  { id: 'ph5', img: BREAD.galette, bg: '#e6dccb', city: '코펜하겐', country: '덴마크', rating: 3, visited: 1, saves: 0, date: '2023.12', place: 'cph' },
  { id: 'ph6', img: '/demo/menu/salt.png', bg: '#eee4d2', city: '서울', country: '한국', rating: 5, visited: 1, saves: 0, date: '2024.05', place: 'seoul' },
  { id: 'ph7', img: '/demo/bread/mousse.png', bg: '#f2dfe0', city: '교토', country: '일본', rating: 4, visited: 1, saves: 0, date: '2023.03', place: 'kyoto', add: NEWP.kyoto },
  { id: 'ph8', img: '/demo/menu/flan.png', bg: '#f3e6cc', city: '리스본', country: '포르투갈', rating: 0, visited: 0, saves: 4, date: '인스타 캡처', place: 'lisbon' },
  { id: 'ph9', img: '/demo/menu/campagne.png', bg: '#e4dccf', city: '빈', country: '오스트리아', rating: 0, visited: 0, saves: 3, date: '인스타 캡처', place: 'vienna' },
  { id: 'ph10', img: '/demo/menu/jambon.png', bg: '#efe1d3', city: '리옹', country: '프랑스', rating: 0, visited: 0, saves: 5, date: '인스타 캡처', place: 'lyon', add: NEWP.lyon },
  { id: 'ph11', img: '/demo/bread/opera.png', bg: '#e7dcd2', city: '파리', country: '프랑스', rating: 4, visited: 1, saves: 0, date: '2019.04', place: 'paris' },
];
// 블립이 이 목적에 맞춰 미리 띄우는 '맥락 필터'
export const PHOTO_FILTERS = [
  { id: 'country', t: '나라별', group: p => p.country },
  { id: 'rating', t: '평점순', sort: (a, b) => b.rating - a.rating },
  { id: 'wish', t: '아직 안 가봤는데 인스타에서 보이면 계속 저장하는 곳', test: p => !p.visited && p.saves >= 3 },
];

/* 수집 · 웹 찾기 */
export const WEB_HITS = q => (/프랑스|빵집\s*10|10\s*곳/.test(q)
  ? [
    { key: 'app:w3', t: '프랑스 빵집 10곳 — 바게트 대회 우승집부터 동네 빵집까지', d: 'sapiensmag.com', s: '2016–2025 파리 최고의 바게트 우승집, 리옹의 분홍 브리오슈까지…', picks: ['paris', 'lyon'] },
    { key: 'app:w2', t: '사람으로 보는 파리 빵', d: 'esquire.kr', s: '셀럽들의 오프 듀티 동선에서 포착된 파리 빵집', picks: ['paris'] },
    { key: 'app:w4', t: '나라별 빵 맛집', d: 'blog · 빵순례', s: '리스본 나타, 빈 킵펄, 이스탄불 시미트, 뉴욕 베이글', picks: ['lisbon', 'vienna', 'istanbul', 'ny'] },
  ]
  : [{ t: `${q} — 검색 결과`, d: 'search', s: `‘${q}’에 대한 웹 문서`, picks: [] }]);

/* ================= 릴스 만들기 (선언에 '릴스'가 들어가면) — 주제 = 블립이라는 제품 ================= */
export const isReel = t => /릴스|reels?/i.test(t || '');
export const Q_REEL = {
  who: { n: '①', t: '누구에게 보여줄까요', o: { creator: '크리에이터', designer: '디자이너', new: '처음 보는 사람' }, guess: 'creator', why: '블립을 쓰는 사람 대부분이 콘텐츠를 만드는 사람이에요' },
  why: { n: '②', t: '무엇을 위한 릴스인가요', o: { feature: '기능 하나 소개', demo: '써 보는 데모', teaser: '출시 티저' }, guess: 'feature', why: '짧은 릴스는 기능 하나일 때 끝까지 봐요' },
  len: { n: '③', t: '길이는요', o: { 15: '15초', 30: '30초', 60: '60초' }, guess: '30', why: '소개 릴스는 30초 안팎일 때 끝까지 보는 비율이 높아요' },
  voice: { n: '④', t: '목소리는요', o: { ai: '자막 + AI 목소리', mine: '내 목소리', sub: '자막만' }, guess: 'ai', why: '얼굴 없는 소개 영상 형식이에요' },
  care: { n: '⑤', t: '꼭 지킬 것', multi: true, o: { real: '실제 화면 먼저', src: '공식 출처만', first: '첫 1초에 결과', every: '매초 새 장면' },
    qs: { real: '아이콘 대신 실제 화면을 먼저 보여줄까요?', src: '공식 자료에 있는 내용만 쓸까요?', first: '첫 1초 안에 결과물을 보여줄까요?', every: '장면을 매초 바꿀까요?' }, guess: ['real', 'every'], why: '아이콘 말고 실제 제품이 돌아가는 화면이 믿음을 줘요' },
};
export const REEL_PLAN_LOGS = ['블립 소개 문서 읽는 중', '비슷한 제품 소개 릴스 32개 보는 중', '릴스의 목적을 짐작하는 중', '목적에 맞춰 작업 단계를 짰어요'];
export const STAGES_REEL = [
  { id: 'research', t: '리서치', ag: '리서치 에이전트', c: '#f2b35a', uses: '②⑤' },
  { id: 'source', t: '재료', ag: '재료 에이전트', c: '#e8b9a0', uses: '⑤' },
  { id: 'rscript', t: '대본', ag: '글 에이전트', c: '#9bd48a', uses: '①②③' },
  { id: 'voice', t: '목소리', ag: '목소리 에이전트', c: '#9fc3e8', uses: '④',
    choose: { t: '목소리', o: ['자막 + AI 목소리', '내 목소리 클론', '자막만'], hint: '예: 조금 느리고 낮은 목소리' } },
  { id: 'music', t: '음악', ag: '음악 에이전트', c: '#8fd3c7', uses: '①',
    choose: { t: '음악 테이크', o: ['테이크 A · 유리 같은 신스, 20초에 올라감', '테이크 B · 가벼운 비트', '음악 없음'], hint: '예: 맑고 경쾌하게, 첫 15초만' } },
  { id: 'scenes', t: '장면', ag: '편집 에이전트', c: '#7fb8f0', uses: '③⑤' },
  { id: 'rcheck', t: '점검', ag: '점검 에이전트', c: '#e79bb8', uses: '⑤' },
  { id: 'render', t: '마무리', ag: '렌더 에이전트', c: '#c4a3f0', uses: '①②' },
  { id: 'rtrans', t: '자막 번역', ag: '번역 에이전트', c: '#b5b0e8', uses: '①', opt: true,
    choose: { t: '자막 언어', o: ['영어', '일본어', '번역 안 함'], hint: '예: 스페인어도' } },
];
const ch = ids => ids.slice(1).map((b, i) => [ids[i], b]);
export const SUB_REEL = {
  research: { nodes: [['official', '공식 소개 · 문서'], ['link', '사실마다 링크'], ['rfile', '리서치 파일']], edges: ch(['in', 'official', 'link', 'rfile', 'out']) },
  source: { nodes: [['record', '실제 화면 녹화'], ['shots', '스크린샷'], ['democlip', '데모 클립'], ['cands', '장면 후보']],
    edges: [['in', 'record'], ['in', 'shots'], ['in', 'democlip'], ['record', 'cands'], ['shots', 'cands'], ['democlip', 'cands'], ['cands', 'out']] },
  rscript: { nodes: [['hook', "첫 줄에 '블립'"], ['flow', '기능마다 실제 동작'], ['short', '한 줄에 한 생각']], edges: ch(['in', 'hook', 'flow', 'short', 'out']) },
  voice: { nodes: [['send', '대본 보내기'], ['tts', '목소리'], ['timing', '단어별 타이밍']], edges: ch(['in', 'send', 'tts', 'timing', 'out']) },
  music: { nodes: [['mood', '분위기 적기'], ['takes', '2테이크'], ['fade', '앞부분에만 깔기']], edges: ch(['in', 'mood', 'takes', 'fade', 'out']) },
  scenes: { nodes: [['cut', '단어에 맞춘 컷'], ['zoom', '실제 화면 확대'], ['callout', '버튼 가리키기']], edges: ch(['in', 'cut', 'zoom', 'callout', 'out']) },
  rcheck: { nodes: [['frames', '2초마다 프레임'], ['sheet', '콘택트 시트'], ['issues', '겹침 · 오타 · 빈 화면']], edges: ch(['in', 'frames', 'sheet', 'issues', 'out']) },
  render: { nodes: [['rec60', '60fps 녹화'], ['loud', '음량 맞추기'], ['thumbs', '썸네일 · 제목']], edges: ch(['in', 'rec60', 'loud', 'thumbs', 'out']) },
  rtrans: { nodes: [['tr', '자막 옮기기'], ['fit', '길이 맞추기']], edges: ch(['in', 'tr', 'fit', 'out']) },
};
export const FACTS = [
  { id: 'f1', t: '빈칸을 그리면 무엇이든 시작돼요', src: '블립 소개 문서' },
  { id: 'f2', t: '블립이 목적을 짐작해서 작업 단계를 나눠요', src: '블립 데모' },
  { id: 'f3', t: '노드를 이어 블립이 일하는 순서를 바꿔요', src: '블립 데모' },
  { id: 'f4', t: '사진첩 · 저장 기록 · 웹에서 직접 골라 모아요', src: '블립 데모' },
  { id: 'f5', t: '모든 결정은 .blip에 남아요', src: '블립 소개 문서' },
  { id: 'f6', t: '이미 사용자가 10만 명이에요', src: null },
];
export const CLIPS = [
  { id: 'c1', img: '/demo/reel/c1.jpg', t: '홈 화면 · 내 앱들' },
  { id: 'c2', img: '/demo/reel/c2.jpg', t: '단계 커버 슬라이더' },
  { id: 'c3', img: '/demo/reel/c3.jpg', t: '목적 카드 · 직접 적기' },
  { id: 'c4', img: '/demo/reel/c4.jpg', t: '내 사진첩 · 맥락 필터' },
  { id: 'c5', img: '/demo/reel/c5.jpg', t: '노드 잇기 · 웹 찾기' },
  { id: 'c6', img: '/demo/reel/c6.jpg', t: '모은 것 · 끌어다 놓기' },
  { id: 'c7', img: '/demo/reel/c7.jpg', t: '노드 건너뛰기 연결' },
  { id: 'c8', img: '/demo/reel/c8.jpg', t: '내 이미지로 앱 실행' },
];
// 대본 줄 (흐름상 '곳' 자리를 대본 줄이 씀: n = 시작 시각)
export const REEL_LINES = [
  { id: 'r1', n: '0:00', b: '훅', line: '블립, 빈칸 하나로 시작해요.', alts: ['빈칸을 그리면, 블립이 시작해요.', '블립 — 그리면 만들어져요.', '3초면 알아요, 블립.'] },
  { id: 'r2', n: '0:04', b: '목적', line: '무엇을 만들지 적으면 블립이 목적을 짐작해요.', alts: ['적으면, 블립이 먼저 짐작해요.', '목적은 블립이 먼저 물어봐요.', '한 줄이면 계획이 나와요.'] },
  { id: 'r3', n: '0:09', b: '단계', line: '단계를 넘겨 보며 빼고 더해요.', alts: ['단계는 앨범처럼 넘겨요.', '필요 없는 단계는 빼요.', '내 단계를 직접 더해요.'] },
  { id: 'r4', n: '0:15', b: '연결', line: '노드를 끌어 블립의 일 순서를 바꿔요.', alts: ['순서는 선 하나로 바꿔요.', '블립의 일을 내가 엮어요.', '끌어서 이으면 끝.'] },
  { id: 'r5', n: '0:21', b: '모으기', line: '내 사진첩에서 끌어다 놓으면 모여요.', alts: ['고르고, 끌고, 놓으면 끝.', '내 것에서 직접 골라요.', '사진첩이 재료가 돼요.'] },
  { id: 'r6', n: '0:26', b: '마무리', line: '내가 고친 건 전부 .blip에 남아요.', alts: ['고친 이유까지 남아요.', '블립은 내 손을 기억해요.', '만든 사람이 보이는 콘텐츠.'] },
];

/* 목적 · 누구를 위해: 메시지 연락처처럼 고르는 사람들. pin = 한 줄에 보이는 얼굴, 나머지는 내 연락처(＋로 불러옴). who = 기존 목적 질문의 답과 이어짐 */
export const PEOPLE = {
  map: [
    { id: 'all', n: '모든 사람', e: ['🌏'], bg: '#dbeafe', all: true, who: 'reader', pin: 1 },
    { id: 'readers', n: '빵서관 독자', e: ['👩🏻', '🧑🏽', '👨🏼'], bg: '#fde68a', who: 'reader', pin: 1 },
    { id: 'me', n: '나', e: ['🙋🏻‍♀️'], bg: '#fbcfe8', who: 'me', pin: 1 },
    { id: 'sua', n: '수아', e: ['👩🏻‍🦱'], bg: '#c7f0d8', who: 'friend', pin: 1 },
    { id: 'daegro', n: '대그로', e: ['😎'], bg: '#e5e7eb', pin: 1 },
    { id: 'mom', n: '엄마', e: ['👩🏻‍🦳'], bg: '#e9d5ff' },
    { id: 'dad', n: '아빠', e: ['👨🏻‍🦳'], bg: '#fed7aa' },
    { id: 'jimin', n: '지민', e: ['🧑🏻'], bg: '#e0e7ff' },
    { id: 'hajun', n: '하준', e: ['👦🏻'], bg: '#fef3c7' },
    { id: 'breadclub', n: '빵 친구들', e: ['👩🏻‍🦰', '🧔🏻', '👩🏽'], bg: '#ffe4e6' },
    { id: 'seoyeon', n: '서연', e: ['👱🏻‍♀️'], bg: '#ccfbf1' },
    { id: 'minho', n: '민호 선배', e: ['👨🏻‍💼'], bg: '#e5e7eb' },
  ],
  reel: [
    { id: 'all', n: '모든 사람', e: ['🌏'], bg: '#dbeafe', all: true, who: 'new', pin: 1 },
    { id: 'creators', n: '크리에이터', e: ['👩🏻‍🎤', '🧑🏽‍💻', '👨🏻‍🎨'], bg: '#fde68a', who: 'creator', pin: 1 },
    { id: 'designers', n: '디자이너', e: ['👩🏻‍🎨', '🧑🏻‍🎨'], bg: '#fbcfe8', who: 'designer', pin: 1 },
    { id: 'me', n: '나', e: ['🙋🏻‍♀️'], bg: '#c7f0d8', pin: 1 },
    { id: 'daegro', n: '대그로', e: ['😎'], bg: '#e5e7eb', pin: 1 },
    { id: 'team', n: '블립 팀', e: ['👩🏻‍💻', '🧑🏻‍💻', '👨🏻‍💻'], bg: '#e9d5ff' },
    { id: 'investor', n: '투자자 미팅', e: ['👨🏻‍💼'], bg: '#fed7aa' },
    { id: 'yuna', n: '유나', e: ['👩🏻'], bg: '#e0e7ff' },
    { id: 'dohyun', n: '도현', e: ['🧑🏻'], bg: '#fef3c7' },
    { id: 'beta', n: '베타 테스터', e: ['👩🏽', '👨🏼', '🧑🏻'], bg: '#ffe4e6' },
  ],
};
export const AUD_GUESS = { map: ['readers'], reel: ['creators'] };
/* 새 사람 만들 때 고르는 얼굴 */
export const FACES = ['🧑🏻', '👩🏻', '👨🏻', '👧🏻', '👦🏻', '👵🏻', '👴🏻', '😎', '🧔🏻', '👩🏻‍🦱'];
export const FACE_BG = ['#dbeafe', '#fde68a', '#fbcfe8', '#c7f0d8', '#e9d5ff', '#fed7aa', '#e0e7ff', '#ffe4e6', '#ccfbf1'];

/* 조건에 맞는 타겟: 말로 적은 조건을 칸으로 나눔 (데모용 사전) */
export const TGT_DICT = [
  { re: /블랙\s?프라이데이|블프/i, k: '언제', v: '블랙프라이데이', e: '🛍️' },
  { re: /크리스마스|연말/, k: '언제', v: '크리스마스', e: '🎄' },
  { re: /뷰티|화장품|메이크업/, k: '무엇', v: '뷰티', e: '💄' },
  { re: /빵|베이커리/, k: '무엇', v: '빵', e: '🥐' },
  { re: /돈을?\s?많이|많이\s?쓰|큰손/, k: '얼마나', v: '돈을 많이 씀', e: '💳' },
  { re: /2030|20\s?[~·-]?\s?30대|이삼십/, k: '나이', v: '20–30대', e: '🧑🏻' },
  { re: /미국/, k: '어디', v: '미국', e: '🇺🇸' },
  { re: /일본/, k: '어디', v: '일본', e: '🇯🇵' },
];
export const TGT_KEYS = ['언제', '무엇', '얼마나', '나이', '어디'];
export const TGT_EXAMPLE = '블랙프라이데이에 뷰티에 돈을 많이 쓰는 2030 미국인';
/* 블립이 찾은 것. to = 이 발견을 남기면 흐름에서 바뀌는 것 (node: 수집·리서치 방식에 일 하나 더함 · trans: 번역 · edit: 단계 내용 바꿈) */
export const TGT_FINDS = [
  { id: 'size', t: '약 1,900만 명', s: '미국 20–30대 중 지난 블프에 뷰티를 $150 넘게 산 사람 (추정)', src: '블립 추정' },
  { id: 'where', t: '틱톡 #BlackFridayHaul', s: '블프 2주 전부터 하울 영상이 몰려요', src: '웹', to: { kind: 'node', node: '#BlackFridayHaul 영상 보기' } },
  { id: 'tone', t: '영어 · 짧고 솔직한 리뷰 말투', s: '"Is it worth it?"을 가장 많이 물어요', src: '웹', to: { kind: 'trans' } },
  { id: 'when', t: '추수감사절 밤 ~ 금요일 새벽', s: '장바구니는 미리, 결제는 0시 (미국 동부)', src: '웹', to: { kind: 'edit', sid: 'check', after: '미국 동부 금요일 0시에 맞춰 발행' } },
  { id: 'what', t: '세트 · 기프트 박스', s: '단품보다 묶음 할인을 찾아요', src: '웹' },
  { id: 'mine', t: '내 연락처 중 2명', s: '유나 · 서연이 비슷한 조건이에요', src: '나 데이터' },
];
/* 사람 특성 (블립이 기록으로 짐작). 고르면 아래에 펼쳐지고 고치고 더할 수 있음 */
export const TRAITS = {
  all: ['누구나 볼 수 있어요', '처음 보는 사람이 대부분'],
  readers: ['20–30대가 70%', '주말에 빵지순례', '사진부터 보고 글은 나중', '저장을 많이 해요', '해외 빵에 관심'],
  me: ['아침 빵을 챙겨요', '출처 없는 글은 저장 안 해요', '짧게 끊는 말투'],
  sua: ['다음 달 파리 같이 감', '단 빵을 좋아해요', '줄 서는 건 싫어해요'],
  daegro: ['선글라스 낀 남자', '빵보다 커피', '사진을 잘 찍어요'],
  creators: ['매일 올릴 거리를 찾아요', '편집이 제일 귀찮아요', '첫 1초에 넘길지 정해요'],
  designers: ['화면 디테일을 봐요', '레퍼런스를 모아요'],
};

/* 수집 · 연결 (MCP): 다녀온 여행 일정을 다른 앱에서 읽어 옴. 연결하면 수집 흐름에 출처 노드로 들어감 · 데모라 실제 연결은 안 함 */
export const CONNS = [
  { id: 'gcal', n: '캘린더', what: '여행 일정', e: '📅', mcp: 'google-calendar' },
  { id: 'insta', n: '인스타그램', what: '좋아요 누른 게시물', e: '📸', mcp: 'instagram' },
];

/* 수집 흐름을 네 묶음으로 보여줌: 내 데이터 → 추가정보 찾기 → MCP 연결 → 비교분석. 누르면 그 아래로 일이 뻗어 나옴 */
export const GATHER_GROUPS = [
  { id: 'mine', t: '내 데이터', e: '🗂️', of: ['photos', 'saved', 'resv', 'blog'] }, // 카드 결제는 뺌 · 예약을 새로 (12-04)
  { id: 'map', t: '지도 서비스', e: '🗺️', maps: true }, // 하나 고름: 주소 · 길찾기 · 리뷰를 여기서
  { id: 'browse', t: '웹 서핑', e: '✦', of: ['web'], ask: true },
  { id: 'make', t: '만들기', e: '✎', make: true }, // 내가 직접 만든 재료 (12-07) // 누르면 왼쪽에 블립(LLM) 대화 · 찾은 곳을 오른쪽 '모은 것'으로 끌어 옴 (12-04)
  { id: 'mcp', t: 'MCP 연결', e: '🔌', mcp: true },
  { id: 'analyze', t: '비교분석', e: '🔍', of: ['merge', 'recog', 'match', 'list'] },
  { id: 'closed', t: '폐업한 곳 제거하기', e: '🚫', one: 'closed' }, // 일 하나짜리: 펼치지 않음
];

/* 재료 · 지도 서비스: 하나를 고르면 결과의 주소 · 길찾기 · 리뷰가 그 지도 문법으로 */
export const MAP_APPS = [
  { id: 'google', n: '구글맵', e: '🗺️', what: '해외 · 대중교통 · 리뷰' },
  { id: 'kakao', n: '카카오맵', e: '🟡', what: '국내 길찾기 · 장소 정보' },
  { id: 'baidu', n: '바이두지도', e: '🐾', what: '중국 · 중화권 여행' },
  { id: 'naver', n: '네이버맵', e: '🟢', what: '국내 · 방문자 리뷰 · 예약' },
];

/* 규칙 = 단계가 아니라 기능 (12-07): 재료에서도 결과에서도 '고른 것 + 한 줄' 로 붙임.
   재료 규칙은 거르고(제외된 건 흐리게), 결과 규칙은 고른 화면의 글을 바꿈. 데이터가 바뀌어도 다시 적용됨 */
export const RULE_HINTS = {
  gather: ['먹어 본 곳만', '줄 서는 곳 빼기', '아침 일찍 여는 곳', '유럽만', '출처 두 곳 이상', '사진 있는 곳만'],
  check: ['존댓말 적용', '반말 · 짧게', '다인 말투'],
};

/* 결과 · 다른 사람이 자기 데이터로 볼 때 바뀌는 칸 */
export const SLOTS = [['place', '장소'], ['bread', '빵 이름'], ['visits', '간 횟수'], ['stars', '별점'], ['memo', '한 줄 메모'], ['addr', '주소']];

/* 시뮬레이션 단계: 기본 하네스 (모든 페르소나가 통과해야 할 조건) */
export const SIM_HARNESS = ['첫 화면에서 지도를 바로 알아봐요', '빵 평가를 30초 안에 저장해요', '공유 버튼을 스스로 찾아요'];

/* 재료 · 추가정보 찾기: 블립(LLM)에게 물어 찾은 곳. 데모용 가상 목록 — 실제 입점 정보와 다를 수 있음 */
const HYUNDAI = { n: '서울 여의도', lon: 126.928, lat: 37.526, at: '더현대 서울' };
export const ASK_HITS = [
  { re: /더현대|현대백화점|여의도/, say: '더현대 서울에 들어와 있는 빵집 6곳을 찾았어요. 층과 대표 빵을 같이 적었어요.', rows: [
    { shop: '태극당', b: '모나카 아이스크림', fl: 'B1 테이스티 서울', line: '1946년부터 이어온 옛날 빵집.', emo: '🍨' },
    { shop: '밀도', b: '담백식빵', fl: 'B1 테이스티 서울', line: '결대로 찢어지는 식빵.', emo: '🍞' },
    { shop: '런던베이글뮤지엄', b: '포테이토 치즈 베이글', fl: 'B1 팝업', line: '오픈 전부터 줄이 길어요.', emo: '🥯' },
    { shop: '노티드', b: '우유 생크림 도넛', fl: 'B1 테이스티 서울', line: '크림이 넘칠 만큼.', emo: '🍩' },
    { shop: '마얘', b: '크루아상', fl: 'B1 테이스티 서울', line: '버터 향이 진한 결.', emo: '🥐' },
    { shop: '아우어베이커리', b: '더티초코', fl: 'B1 테이스티 서울', line: '초코 가루가 손에 묻는 빵.', emo: '🍫' },
  ].map(r => ({ ...r, ...HYUNDAI, id: 'ask-' + r.shop })) },
];

/* 영어 공부 주제일 때 '저장 기록' (빵 대신) — 데모용 가상 계정 · 실제 강연 · 팟캐스트는 이름만 (12-07) */
export const ENG_SAVED = [
  { id: 'eng-meet', ava: '💼', by: 'english_daily_jay', kind: '릴스', title: '출근길 3분 영어 · 회의에서 바로 쓰는 표현', items: [
    { en: 'Let’s circle back to this.', ko: '이건 나중에 다시 얘기해요.' }, { en: 'Can we take this offline?', ko: '이건 따로 얘기할까요?' }, { en: 'I’ll keep you posted.', ko: '진행되는 대로 알려 드릴게요.' }] },
  { id: 'eng-ted', ava: '🎤', by: 'TED', kind: '영상', title: 'Simon Sinek — How great leaders inspire action', items: [
    { en: 'People don’t buy what you do; they buy why you do it.', ko: '사람들은 당신이 하는 일을 사는 게 아니라, 그 일을 하는 이유를 산다.' }] },
  { id: 'eng-shadow', ava: '🗣️', by: 'shadowing.30', kind: '게시물', title: '쉐도잉 30일 챌린지 · 하루 한 문장 따라 말하기', items: [
    { en: 'Day 1 — Listen once, read once, say it three times.', ko: '1일차 — 한 번 듣고, 한 번 읽고, 세 번 말하기' }] },
  { id: 'eng-6min', ava: '🎧', by: 'BBC Learning English', kind: '팟캐스트', title: '6 Minute English · 출퇴근 길에 듣기', items: [
    { en: 'Six minutes, one topic, six new words.', ko: '6분, 주제 하나, 새 단어 여섯 개' }] },
];

/* 영어 공부 결과 화면 (잡스 · 스탠퍼드 졸업 연설 2005): 영상 → 대본 → 핵심 표현 (12-07) */
export const STUDY = {
  video: { t: 'Steve Jobs · 스탠퍼드 졸업 연설 (2005)', s: 'YouTube · 15분', at: '“Stay hungry. Stay foolish.”' },
  lines: [
    { t: '09:12', en: 'You can’t connect the dots looking forward; you can only connect them looking backwards.', ko: '앞을 보면서 점을 이을 수는 없다. 뒤돌아볼 때만 이을 수 있다.' },
    { t: '11:43', en: 'If you haven’t found it yet, keep looking. Don’t settle.', ko: '아직 찾지 못했다면 계속 찾아라. 안주하지 마라.' },
    { t: '14:40', en: 'Stay hungry. Stay foolish.', ko: '계속 갈망하라, 계속 우직하라.' },
  ],
  expr: [
    { e: 'connect the dots', m: '흩어진 경험을 이어 의미를 찾다', ex: 'Looking back, I can finally connect the dots.' },
    { e: 'keep looking', m: '포기하지 않고 계속 찾다', ex: 'We haven’t found the right person yet, so keep looking.' },
    { e: 'don’t settle', m: '적당한 데서 멈추지 마라', ex: 'It’s a good offer, but don’t settle.' },
    { e: 'stay hungry', m: '계속 더 원하고 배우다', ex: 'Even after the launch, the team stayed hungry.' },
  ],
};
