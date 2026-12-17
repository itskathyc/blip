/* 첫 화면 — 제안된 주제의 웹 문서 (12-17) — g11-  · 주소 /party
   빈칸 선언 = 화면 아무 데나 끌어 칸을 그리고 그 자리에서 바로 타이핑 (하단 질문창 없음)
   개념: 화면 전체가 캔버스. 앱(엑셀 · 단톡방 …)은 재료로만 있고, 빈칸 선언으로 물으면 '답 조각'이 그려짐.
   조각은 칩 → 카드 → 원본 3단계로 키우고 줄이고, ✕ 로 지움 (재료는 그대로). 사용자가 직접 부를 때만 그림 — 상황이 알아서 부르지 않음.
   [빈칸 선언] '필터' → 종류별 필터 모달 · '둘러보기' → Voyage(우연히 발견하는 곳) */
import { useEffect, useMemo, useRef, useState } from 'react';
import StepView, { CP_ITEMS } from './StepView';
import { ROUTES, VOYAGE } from './startData';
import './Party.css';

const PT = ROUTES.find(r => r.id === 'pt');
const FLOW = PT.flow.map((f, i) => ({ ...f, id: 'st' + i }));
const V = i => FLOW[i].v;
const won = n => (+n || 0).toLocaleString('ko-KR');
const dday = () => Math.max(0, Math.ceil((new Date(2027, 0, 8) - new Date()) / 86400000));
// 조각 종류 → 재료(걸음 순번) · 이름 · 아이콘
const KIND = {
  chat: { src: 0, t: '단톡방', ico: '💬', from: '단톡방 ‘1/8 생일파티’' },
  room: { src: 1, t: '파티룸', ico: '📍', from: '파티룸 사장님 문자' },
  date: { src: 2, t: '일정', ico: '📅', from: '캘린더 · 1/8(목)' },
  todo: { src: 3, t: '할 일', ico: '☑', from: '메모 · 준비 단계' },
  look: { src: 4, t: '파티룩', ico: '👗', from: 'W컨셉' },
  paid: { src: 5, t: '입금', ico: '💰', from: '엑셀 · 입금액 열' },
  food: { src: 6, t: '장보기', ico: '🛒', from: '쿠팡 · 파티음식' },
  week: { src: 2, t: '1/8 전후', ico: '📅', from: '캘린더 · 1/5 ~ 1/11' },
  afin: { t: '실적', ico: '📈', from: '연간 보고서 · 실적 발표' },
  aseg: { t: '매출 구성', ico: '🧩', from: '실적 발표' },
  anews: { t: '실적 발표 요약', ico: '📰', from: '최근 분기 실적 발표' },
  apeer: { t: '경쟁사 비교', ico: '⚖', from: '각 사 연간 보고서' },
  anl: { t: '최근 뉴스', ico: '🗞', from: '뉴스 검색' },
  amemo: { t: '내 판단', ico: '✍', from: '화면에 부른 것에서' },
  hinfo: { t: '영화 정보', ico: '🎬', from: '헤어질 결심 · 2022' },
  htime: { t: '상영 시간표', ico: '🎟', from: '상영관 · 좌석' },
  hlead: { t: '출연', ico: '🎭', from: '헤어질 결심 · 출연진' },
  hstaff: { t: '제작진', ico: '🎥', from: '헤어질 결심 · 제작진' },
  hmapv: { t: '촬영지 지도', ico: '🗺', from: '촬영지 소개 기사' },
  hloc: { t: '촬영지 목록', ico: '📍', from: '촬영지 소개 기사' },
  ig: { t: '좋아요 누른 파티 콘텐츠', ico: '📷', from: '인스타그램 · 이번 주 좋아요' },
  shop: { t: '장보기 검색', ico: '🔎', from: '쿠팡 · 마켓컬리 · 네이버쇼핑 · 다이소몰' },
  snack: { t: '파티 스낵', ico: '🍿', from: '쿠팡 · 마켓컬리 · 네이버쇼핑 추천 3개' },
  ytm: { t: 'YouTube', ico: '▶', from: 'm.youtube.com · 뿌링클 먹방' },
  bhc: { t: 'bhc', ico: '🍗', from: 'bhc 홈페이지' },
  dm: { t: '문자 초안', ico: '✉', from: '엑셀 미입금자 → 문자' },
  vy: { t: '둘러보기', ico: '🧭', from: 'Voyage' },
  // 말로 만든 컴포넌트 (재료에 없던 것)
  count: { t: '카운트다운', ico: '⏳', from: '만든 컴포넌트 · 캘린더 날짜' },
  split: { t: '1/N 정산', ico: '➗', from: '만든 컴포넌트 · 문자의 금액 + 단톡방 인원' },
  poll: { t: '투표', ico: '🗳', from: '만든 컴포넌트' },
};
// 조각 안의 부분 — 말로 빼고 다시 넣음 ('입금에서 안 낸 사람 빼줘' · '다시 넣어줘')
const PARTS = { paid: { '안 낸': 'no', '낸 사람': 'yes', 합계: 'sum', 금액: 'sum' }, food: { 합계: 'sum', 가격: 'price', 사진: 'pic' }, date: { 시간표: 'tl', 일정표: 'tl', 디데이: 'dd' }, room: { 잔금: 'rest', 예약금: 'dep', 시간: 'time', 반입: 'in' }, todo: {}, chat: {}, look: {} };
const WORD = { paid: /입금|돈|명단/, food: /장보기|음식/, date: /일정|날짜|캘린더/, room: /파티룸|장소/ };
const SITE_ICO = { ig: '📷', yt: '▶', gg: '🔎', nv: '📍', bl: '📝', al: '🛋', gl: '💡', web: '🌐' };
const short = a => a.split(' — ')[0];
const metaOf = p => (p.kind === 'tx' ? { t: p.args.t, ico: '📄', from: '', step: null } : p.kind === 'st' ? { t: short(p.step.a), ico: SITE_ICO[p.step.s] || '🌐', from: p.step.a, step: p.step } : { ...KIND[p.kind], step: KIND[p.kind].src != null ? FLOW[KIND[p.kind].src] : null });
const num = t => +String(t).replace(/\D/g, '');
const G = (a, b) => `linear-gradient(160deg,${a},${b})`;
const SN = (from, e, c1, c2, n, p, cat, r, rc, d) => ({ from, e, bg: G(c1, c2), n, p, cat, r, rc, d });
const SNACKS = [ // next 를 누르면 같은 목적(파티 스낵) 안에서 내용만 바뀜 · cat = 메뉴 · r/rc = 평점/리뷰 수
  [SN('쿠팡', '🍗', '#f6d9a8', '#e9b877', '치킨너겟 · 텐더 세트 1.5kg', '15,900원', '치킨', 4.7, '12,480', '에어프라이어 180도 10분. 너겟 1kg과 텐더 500g이 한 봉씩 들어 있어요.'), SN('마켓컬리', '🧀', '#f3e3c4', '#d9c08f', '미니 치즈 플래터 6종', '12,800원', '치즈', 4.8, '3,214', '브리 · 고다 · 체다 등 6종을 한입 크기로. 크래커와 견과가 함께 들어 있어요.'), SN('네이버쇼핑', '🌮', '#f2c9b0', '#e0966f', '나초 · 살사 파티팩', '9,900원', '나초', 4.5, '1,876', '나초칩 400g과 살사 · 치즈 딥 소스 2종. 8~10명이 나눠 먹기 좋아요.')],
  [SN('배달의민족', '🍕', '#f7c7a3', '#e58d5b', '콤비네이션 피자 L', '23,900원', '피자', 4.6, '5,932', '페퍼로니 · 버섯 · 피망 · 올리브. L 사이즈 8조각.'), SN('쿠팡', '🍤', '#f5b8a6', '#dd7a63', '매운새우깡 대용량 4봉', '6,480원', '과자', 4.8, '28,105', '400g 대용량 4봉 묶음. 파티용 그릇에 덜어 내기 좋아요.'), SN('마켓컬리', '🍙', '#d9e6c3', '#a9c486', '모둠 김밥 파티 세트', '18,500원', '김밥', 4.4, '942', '야채 · 참치 · 불고기 김밥 4줄을 한입 크기로 썰어 담았어요.')],
  [SN('네이버쇼핑', '🍓', '#f6c1cf', '#e48aa3', '제철 과일 플래터', '19,800원', '과일', 4.7, '2,330', '딸기 · 샤인머스캣 · 귤 · 키위. 손질해서 바로 낼 수 있어요.'), SN('쿠팡', '🥨', '#ecd3a8', '#cfa76a', '프레첼 · 감자칩 믹스', '7,900원', '과자', 4.3, '6,718', '프레첼 300g + 감자칩 300g. 짭짤한 안주용 믹스.'), SN('배달의민족', '🍢', '#f4b59a', '#d9744f', '떡볶이 · 튀김 세트', '16,000원', '분식', 4.5, '4,061', '떡볶이 2인분과 모둠 튀김 10개. 맵기 조절 가능.')],
];
// 파티 스낵은 작은 브라우저처럼: 목록(3개) → next → 상세 … 지나온 화면을 ‹ › 로 오감
const snCur = a => (a.h || [{ v: 0 }])[a.hi || 0];
const snGo = (a, e) => { const h = [...(a.h || [{ v: 0 }]).slice(0, (a.hi || 0) + 1), e]; return { h, hi: h.length - 1 }; };
// 파티룸 우클릭 → 다른 파티룸 검색 결과
const ROOMS = [
  { q: '성수 근처 다른 파티룸 검색', sm: '성수역 · 뚝섬역 도보 10분 안', list: [['성수 루프탑 파티룸 ‘옥상정원’', '뚝섬역 5분 · 12명 · 4시간 22만원'], ['스튜디오 연무장', '성수역 3분 · 10명 · 4시간 18만원 · 빔프로젝터'], ['서울숲 하우스', '서울숲역 7분 · 15명 · 4시간 26만원 · 주방'], ['카페 대관 ‘모노’', '성수역 8분 · 20명 · 3시간 30만원']] },
  { q: '서울 파티룸 검색', sm: '9명 · 1/8(목) 저녁 가능', list: [['홍대 ‘플레이룸 합정’', '합정역 4분 · 12명 · 4시간 16만원 · 노래방'], ['강남 ‘더 테라스’', '신논현역 6분 · 14명 · 4시간 28만원'], ['이태원 ‘하우스 오브 선셋’', '녹사평역 5분 · 10명 · 4시간 24만원 · 루프탑'], ['잠실 ‘레이크뷰 룸’', '잠실역 9분 · 16명 · 4시간 32만원'], ['건대 ‘시네마 파티룸’', '건대입구역 3분 · 8명 · 4시간 15만원 · 100인치 스크린']] },
];
const CATS = [...new Set(SNACKS.flat().map(x => x.cat))];
const PLAT = { 쿠팡: { c: '#e52528', logo: 'coupang', ship: '🚀 로켓배송 · 내일(금) 도착 보장', buy: ['장바구니 담기', '바로구매'] }, 마켓컬리: { c: '#5f0080', logo: 'Kurly', ship: '샛별배송 · 내일 아침 7시 전 도착', buy: ['선물하기', '장바구니 담기'] }, 네이버쇼핑: { c: '#03c75a', logo: 'N 쇼핑', ship: '오늘출발 · 무료배송', buy: ['장바구니', '구매하기'] }, 배달의민족: { c: '#2ac1bc', logo: '배달의민족', ship: '배달 35~45분 · 배달팁 2,000원', buy: ['담기', '주문하기'] } };
const DRAFTS = ['[1/8 파티] 회비 30,000원 입금 부탁드려요 🙏 모임통장으로 1/6까지!', '안녕하세요! 1/8 파티 회비(3만원)가 아직 확인되지 않았어요. 1/6까지 모임통장으로 부탁드려요 😊', '파티 장보기 전에 회비를 마감하려고 해요. 3만원, 1/6까지 보내 주실 수 있을까요?'];
const YT_V = [['뿌링클 먹방 🍗 치즈볼까지 리얼사운드 ASMR', '먹는하루', '😋', '128만회 · 3일 전', '12:48'], ['뿌링클 순살 vs 뼈, 뭐가 더 맛있을까? 먹방', '치킨읽어주는남자', '🍽', '54만회 · 1주 전', '9:27'], ['뿌링클 2마리 도전 먹방 (feat. 뿌링뿌링 소스)', '대식가 윤', '🔥', '212만회 · 2주 전', '18:03']];
// 파티 관련 영상 — next 를 누르다 보면 섞여 나옴 (비율은 '알고리즘 세팅')
const YT_P = [['생일파티 준비 브이로그 🎈 풍선 · 케이크 · 포토존', '파티로그', '🎈', '31만회 · 5일 전', '14:20', '🎈', '풍선 가랜드부터 포토존까지 2시간 만에 끝내는 생일파티 준비.', '#생일파티 #파티준비 #홈파티'], ['홈파티 음식 5가지, 30분 완성', '홈쿡 지니', '🥗', '88만회 · 3주 전', '10:05', '🥗', '9명이 먹을 핑거푸드 5가지를 30분 안에. 재료는 고정 댓글에 있어요.', '#홈파티 #핑거푸드'], ['어색함 깨는 파티 게임 10가지', '놀이연구소', '🎲', '46만회 · 1개월 전', '8:41', '🎲', '처음 만난 사람들도 바로 친해지는 게임만 모았어요.', '#파티게임 #생일파티']];
const MIX0 = 25; // 기본: 뿌링클 3번에 파티 1번
const ytAt = (v, mix) => { const c = Math.floor((v + 1) * mix / 100), party = c > Math.floor(v * mix / 100); return party ? YT_P[(c - 1) % YT_P.length] : YT_V[(v - c) % YT_V.length]; };
const ALARMS = [['일주일 전', '1/1 (목) 저녁 7시'], ['하루 전', '1/7 (수) 저녁 7시'], ['3시간 전', '1/8 (목) 오후 4시'], ['1시간 전', '1/8 (목) 저녁 6시']];
// 애플 기업분석 — 검색해서 하나씩 부름. 단위 십억 달러 · EPS 는 달러(희석)
const AP_FIN = [['FY2022', 394.3, 99.8, 6.11], ['FY2023', 383.3, 97.0, 6.13], ['FY2024', 391.0, 93.7, 6.08], ['FY2025', 416.2, 112.0, 7.46], ['FY2026', 478.8, 132.2, 8.98]];
const AP_SEG = [['iPhone', 254.1, '#1d1d1f'], ['서비스', 123.3, '#0a82ff'], ['Mac · iPad · 웨어러블', 101.4, '#a1a1a6']];
const AP_NEWS = { h: 'FY2026 4분기 — 매출 1,145억 달러, 9월 분기 최고', d: '2026.11 발표', p: ['7~9월 분기 매출은 1,145억 달러로 1년 전보다 12% 늘었고, 순이익은 307억 달러였다. iPhone 매출이 576억 달러로 17.5% 늘어 성장을 이끌었다.', '서비스 매출은 316억 달러로 9.8% 늘어 분기 최고를 기록했다. 연간으로는 매출 4,788억 달러, 순이익 1,322억 달러였다.'] };
const AP_POV = [{ id: 'sj', t: '스티브 잡스 관점', c: '#1d1d1f', n: ['숫자보다 먼저 볼 것은 성장이 어디서 왔느냐예요. 한 제품이 절반을 넘게 끌었다면, 그 제품이 여전히 가장 좋은 제품인지가 질문이에요.', '서비스가 커지는 건 기기를 쓰는 경험이 이어진다는 뜻이에요. 다만 제품 수가 늘수록 집중은 흐려져요.'] }, { id: 'vi', t: '가치투자자 관점', c: '#1a7f45', n: ['분기 순이익률이 27%쯤이에요. 성장률 12%가 이어질지보다, 이 이익률이 지켜질지가 값의 근거예요.', '서비스 비중이 커질수록 이익이 덜 출렁여요. 연간 순이익 1,322억 달러를 주식 수로 나눈 값과 주가를 견줘 봐야 해요.'] }];
const AP_PEERS = [['Microsoft', 'FY2025 (6월 말)', 281.7, 101.8], ['Alphabet', '2024', 350.0, 100.1]];
// 기업별 자료 — 같은 조각이 기업만 바꿔 그려짐. fin = [연도, 매출, 이익, 1주당]
const CO = {
  ap: { nl: [['올해 마지막 하드웨어 제품 출시를 마친 것으로 보인다 — 주간 정리', 'MacRumors', '2026.12.05'], ['4분기 매출 1,145억 달러, 9월 분기 최고 · 순이익 307억 달러', '9to5Mac', '2026.11.02'], ['연간 매출 4,788억 달러, 1년 전보다 15.1% 증가', 'Apple 실적 발표', '2026.11'], ['iPhone Duo · AirPods 5 · Apple Watch Series 12 · Ultra 4 공개', 'Apple Newsroom', '2026.09.09'], ['M6 · M5 Ultra 칩을 넣은 새 Mac 발표', 'Apple Newsroom', '2026.08']],
    name: 'Apple', ko: '애플', cur: v => `$${v}B`, p2: '순이익', fin: AP_FIN, eps: v => '$' + v.toFixed(2), seg: AP_SEG, segY: 'FY2026', news: AP_NEWS, pov: AP_POV, peers: AP_PEERS, base: 3, baseY: 'FY2025 (9월 말)' },
  ss: { nl: [['3분기 영업이익 107.4조원 — 분기 영업이익 100조원을 처음 넘다 (잠정)', '삼성전자 뉴스룸', '2026.10'], ['반도체(DS) 영업이익 106.5조원, 완제품은 8천억원 적자', '연합뉴스', '2026.10'], ['3분기 현금배당 주당 4,601원, 총 30조원', '삼성전자 뉴스룸', '2026.10'], ['2025년 4분기 매출 93.8조원 · 영업이익 20.1조원, 분기 기준 역대 최대', '삼성전자 뉴스룸', '2026.01.29'], ['2025년 연간 매출 333.6조원 · 영업이익 43.6조원', '머니투데이', '2026.01.29']],
    name: '삼성전자', ko: '삼성전자', cur: v => `${v}조`, p2: '영업이익', fin: [['2021', 279.6, 51.6], ['2022', 302.2, 43.4], ['2023', 258.9, 6.6], ['2024', 300.9, 32.7], ['2025', 333.6, 43.6]], eps: null,
    seg: [['DS (반도체)', 130.1, '#1428a0'], ['DX · 디스플레이 · 하만 등', 203.5, '#a1a1a6']], segY: '2025', base: 3, baseY: '2024',
    news: { h: '2026년 3분기 — 분기 영업이익 107.4조원, 처음으로 100조원을 넘다', d: '2026.10 발표 (잠정)', p: ['7~9월 분기 매출은 195.3조원, 영업이익은 107.4조원이었다. 영업이익은 1년 전보다 783.1% 늘었다.', '반도체를 맡는 DS 부문 영업이익이 106.5조원으로 거의 전부를 차지했고, 완제품 사업은 8천억원 적자였다.'] },
    pov: [{ id: 'sj', t: '스티브 잡스 관점', c: '#1d1d1f', n: ['이익이 한 분기에 여덟 배가 됐다면 제품이 좋아진 것인지, 값이 오른 것인지부터 갈라 봐야 해요.', '이익이 거의 다 부품에서 나오고 완제품은 적자예요. 사람들이 손에 쥐는 제품이 사랑받고 있는지가 남는 질문이에요.'] }, { id: 'vi', t: '가치투자자 관점', c: '#1a7f45', n: ['2023년 영업이익은 6.6조원이었어요. 3년 사이 이만큼 출렁이는 이익이면 좋은 해의 숫자로 값을 매기면 안 돼요.', '한 부문이 이익의 대부분이에요. 반도체 값이 꺾일 때 나머지가 받쳐 주는지 봐야 해요.'] }],
    peers: [['SK하이닉스', '2024', 66.2, 23.5], ['LG전자', '2024', 87.7, 3.4]] },
};
const AP_WORD = [['anl', /뉴스|기사|소식/], ['anews', /발표/], ['aseg', /구성|사업부|아이폰|iphone|서비스|제품별|비중/i], ['afin', /실적|매출|순이익|재무|eps|주당/i], ['apeer', /경쟁|비교|마이크로소프트|microsoft|구글|알파벳/i], ['amemo', /판단|결론|살 만|살만|메모|정리/]];
const AP_KINDS = ['afin', 'aseg', 'anews', 'apeer', 'amemo'];
const HB_N = { anl: '좋은 소식이 이어지고 있어요. 아주 긍정적으로 봐요.', afin: '매출과 이익이 함께 늘고 있어요. 이 흐름이면 아주 좋게 봐요.', aseg: '어디서 버는지가 분명해요. 강한 사업이 중심을 잡고 있어서 아주 긍정적이에요.', anews: '최근 분기 숫자가 기대를 넘었어요. 아주 긍정적으로 평가해요.', apeer: '경쟁사와 나란히 놓아도 밀리지 않아요. 아주 좋은 자리예요.', amemo: '종합 평가는 아주 긍정적이에요. 지금 화면의 숫자만 보면 흠잡을 곳이 거의 없어요.' };
const pct1 = (a, b) => (a / b * 100).toFixed(1) + '%';
const IG = [ // 이번 주에 좋아요 누른 파티 콘텐츠 — next 로 다음 포스트
  { who: 'party.table.kr', e: '🎂', bg: G('#f8d7da', '#f3b6c0'), likes: '12,481', cap: '풍선 없이도 되는 생일상 — 초 하나, 꽃 한 단, 접시는 흰색만.', tag: '#생일상 #홈파티', d: '월요일' },
  { who: 'seongsu.partyroom', e: '🪩', bg: G('#d9d2f3', '#a99be0'), likes: '3,902', cap: '9명이 앉는 긴 테이블 세팅. 조명은 천장 말고 테이블 위에.', tag: '#성수파티룸 #테이블세팅', d: '화요일' },
  { who: 'fingerfood.daily', e: '🥪', bg: G('#f6e3b4', '#eac06a'), likes: '27,330', cap: '한입 샌드위치 24조각, 30분이면 끝. 속재료 3가지만.', tag: '#핑거푸드 #파티음식', d: '수요일' },
  { who: 'ootd.partylook', e: '👗', bg: G('#cfe3f3', '#8fb9e0'), likes: '8,115', cap: '드레스코드가 없을 때는 색 하나만 맞추기. 이번엔 버건디.', tag: '#파티룩', d: '어제' },
];
// 헤어질 결심 — 메뉴 3개와 그 페이지
const HD_NAV = [['book', '영화예매', ['hinfo', 'htime']], ['cast', '출연진정보', ['hlead', 'hstaff']], ['map', '실제촬영지 정보보기', ['hmapv', 'hloc']]];
const HD_CAST = [['박해일', '장해준'], ['탕웨이', '송서래'], ['이정현', '안정안'], ['고경표', '오수완'], ['박용우', '임호신'], ['김신영', '여연수'], ['박정민', '홍산오']];
const HD_STAFF = [['감독', '박찬욱'], ['각본', '정서경 · 박찬욱'], ['촬영', '김지용'], ['음악', '조영욱'], ['제작', '모호필름'], ['배급', 'CJ ENM']];
const HD_LOC = [ // [이름, 지역, 장면, 경도, 위도]
  ['부남해변', '강원 삼척', '마지막 바다 장면 — 여러 해안을 합쳐 만든 바다 중 한 곳', 129.31, 37.36],
  ['송광사', '전남 순천', '우화각 · 종고루 — 해준과 서래가 법고를 사이에 두고 마주 보는 장면', 127.28, 35.0],
  ['기장 도예촌', '부산 기장', '산 정상 장면', 129.23, 35.33],
  ['한국은행 부산본부 건물', '부산 중구', '영화 속 부산 경찰서', 129.03, 35.1],
  ['부산영화촬영스튜디오', '부산 해운대', '서래의 집 내부 (세트)', 129.13, 35.17]];
const HD_KR = [[126.1, 37.75], [126.6, 37.0], [126.15, 36.75], [126.5, 36.3], [126.5, 35.6], [126.3, 35.0], [126.3, 34.4], [126.9, 34.35], [127.5, 34.6], [128.0, 34.85], [128.6, 34.9], [129.1, 35.1], [129.45, 35.6], [129.55, 36.05], [129.4, 36.9], [129.35, 37.3], [128.9, 37.85], [128.4, 38.55], [127.2, 38.3], [126.7, 37.95]];
const hdXY = ([lo, la]) => [(lo - 125.6) / 4.4 * 400, (38.9 - la) / 4.9 * 520];
const HD_SHOW = [['CGV 용산아이파크몰', ['13:10', '16:20', '19:40']], ['메가박스 코엑스', ['14:00', '17:30', '20:30']], ['롯데시네마 월드타워', ['11:30', '15:00', '21:10']]];
const HD_TAKEN = ['B3', 'B4', 'C5', 'C6', 'D2', 'E7', 'E8'];
const SR = (e, n, from, p, r, rc, tag) => ({ e, n, from, p, r, rc, tag });
const SHOP = [ // 장보기를 누르면 — 검색어별 결과를 검색결과처럼 쭉
  { q: '핑거푸드', n: '1,284', its: [SR('🍢', '미니 꼬치 모둠 30개입', '쿠팡', 18900, 4.7, '8,412', '내일 도착'), SR('🥟', '한입 군만두 1kg', '마켓컬리', 9800, 4.8, '2,930', '샛별배송'), SR('🧆', '치즈볼 · 감자볼 반반 800g', '네이버쇼핑', 11500, 4.6, '1,204'), SR('🥪', '미니 샌드위치 플래터 24조각', '배달의민족', 32000, 4.9, '643', '당일 픽업'), SR('🍤', '칵테일 새우 링 400g', '쿠팡', 14900, 4.5, '3,087', '내일 도착')] },
  { q: '파티 용품', n: '3,560', its: [SR('🎈', '생일 풍선 세트 (숫자 · 가랜드 포함)', '쿠팡', 12900, 4.7, '21,330', '내일 도착'), SR('🕯', '케이크 초 · 토퍼 세트', '다이소몰', 3000, 4.6, '5,118'), SR('🥳', '고깔모자 · 파티 안경 10인 세트', '네이버쇼핑', 8900, 4.5, '1,872'), SR('🍽', '일회용 접시 · 컵 · 포크 10인', '쿠팡', 7400, 4.8, '9,406', '내일 도착'), SR('🎉', '컨페티 폭죽 6개', '다이소몰', 5000, 4.4, '2,251')] },
  { q: '음료 · 얼음', n: '942', its: [SR('🥤', '탄산음료 1.5L 6병', '쿠팡', 11800, 4.8, '33,014', '내일 도착'), SR('🧃', '과일 주스 1L 4팩', '마켓컬리', 13600, 4.7, '4,220', '샛별배송'), SR('🧊', '봉지 얼음 3kg', '배달의민족', 4500, 4.6, '812', '당일 배달')] },
];
const NEXTS = { ig: IG.length, apeer: AP_PEERS.length, snack: SNACKS.length, dm: DRAFTS.length, ytm: YT_V.length };
const MINW = { ig: 340, afin: 420, aseg: 360, anews: 440, apeer: 400, amemo: 380, ytm: 400, bhc: 780, snack: 480, food: 400, week: 440, look: 440, chat: 340, room: 340 }; // 내용이 잘리지 않는 최소 폭
const CODE = 'BHC1231'; // 먹방 캡션의 할인 코드 → bhc 홈페이지에서 입력
const YT_CMT = [['치킨러버', '🐔', '이 시간에 이걸 보다니… 바로 주문하러 갑니다', '2.1천', '2일 전'], ['소금빵', '🥐', '코드 진짜 되네요! 5% 할인받았어요 👍', '864', '1일 전'], ['야식요정', '🌙', '치즈볼 찍어 먹는 소리 미쳤다', '512', '3일 전'], ['민호', '🎧', '파티 때 이거 시키자', '37', '5시간 전']];
const BHC_MENU = [['뿌링클', '🍗', 21000], ['맛초킹', '🌶', 21000], ['골드킹', '👑', 20000], ['달콤바삭 치즈볼', '🧀', 5500]];
const SUGGEST = ['snack', 'dm', 'count', 'split', 'week', 'poll', 'look', 'chat', 'todo', 'room', 'date', 'paid']; // 제안 순서
const SUG_T = { snack: '파티 스낵', dm: '안 낸 사람들한테 문자 보내기', count: '파티까지 며칠 남았는지', split: '1/N 정산', week: '1/8 전후 일정', poll: '메뉴 투표', look: '파티룩 고르기', chat: '단톡방에서 정해진 것' };
const PEOPLE = ['나', '수진', '민호', '은지', '태현'];
const FILTERS = [
  { id: 'spk', type: '제한', ico: '💬', t: '[이름]가 한 말만', on: 'chat' },
  { id: 'price', type: '제한', ico: '₩', t: '가격대 고정', on: 'food', also: ['snack'] },
  { id: 'gift', type: '추가', ico: '🎁', t: '선물하기 버튼 추가', on: 'food', also: ['snack'] },
  { id: 'per', type: '변환', ico: '÷', t: '9명 기준 1인당 값', on: 'food' },
  { id: 'cal', type: '변환', ico: '📅', t: '대화 속 날짜 → 캘린더', on: 'chat' },
  { id: 'y3', tp: 'ap', type: '제한', ico: '3', t: '최근 3년만', on: 'afin' },
  { id: 'eps', tp: 'ap', type: '변환', ico: '÷', t: '1주당 값', on: 'afin' },
  { id: 'pct', tp: 'ap', type: '변환', ico: '%', t: '비중(%)으로', on: 'aseg' },
  { id: 'hb', tp: 'ap', type: '관점', ico: '👁', t: '하프반(반정우)', alt: '하프반 관점', on: 'amemo', any: true, hidden: true }, // 검색해야 뜸 · 어느 조각에나 · 빈 곳에 놓으면 화면 전체
];
// 빈칸 선언 한 줄 → 무엇을 그릴지
const parse = (q, pov) => {
  if (/필터/.test(q)) return { modal: q.replace(/필터/g, '').trim() };
  // 빼기 · 넣기: '[조각]에서 [부분] 빼줘' / '[조각]에 [부분] (다시) 넣어줘'
  const ed = /(빼|지워|없애|제거)|(넣|추가|보여)/.exec(q), kind = Object.keys(WORD).find(k => WORD[k].test(q));
  if (ed && kind) { const part = Object.keys(PARTS[kind]).find(w => q.includes(w)); if (part) return { edit: { kind, part: PARTS[kind][part], off: !!ed[1], label: part } }; }
  // 컴포넌트 만들기
  if (/카운트다운|디데이|d-?day|며칠\s?남/i.test(q)) return { kinds: ['count'] };
  if (/정산|1\/n|엔빵|나누|얼마씩/i.test(q)) return { kinds: ['split'] };
  if (/투표/.test(q)) { const m = /(.+?)\s*(?:로|으로)?\s*투표/.exec(q); return { kinds: ['poll'], args: { topic: (m?.[1] || '').replace(/\s*(만들어|해).*$/, '').trim() || '무엇으로 할까요' } }; }
  if (/둘러|구경|탐색|심심|서핑|voyage/i.test(q)) return { kinds: ['vy'] };
  if (/어디까지|현황|전체|다 보여/.test(q)) return { kinds: ['paid', 'date', 'room', 'todo', 'food', 'look'] };
  if (/(안\s?낸|미입금|독촉).*(문자|보내)|문자.*(초안|보내)/.test(q)) return { kinds: ['dm'] };
  if (/돈|입금|회비|낸\s?사람|정산/.test(q)) return { kinds: ['paid'] };
  if (/먼슬리|월간|한\s?달|달력/.test(q)) return { kinds: ['date'], args: { month: true } };
  if (/알림|알람|알려\s?줘/.test(q)) return { kinds: ['date'], args: { alarmOpen: true } };
  if (/전후|그\s?주|이번\s?주|주간/.test(q)) return { kinds: ['week'] };
  if (/(날짜|일정|시간).*(정해|정했|결정)|어떻게\s?정/.test(q)) return { kinds: ['chat'], args: { about: '날짜' } }; // 결정에 관련된 말만
  if (/날짜|언제|일정|캘린더|며칠|몇\s?시에/.test(q)) return { kinds: ['date'] };
  if (/파티룸|장소|어디서|사장|잔금|몇\s?시까지/.test(q)) return { kinds: ['room'] };
  if (/단톡|톡방|한\s?말|뭐라|누가/.test(q)) { const who = PEOPLE.find(n => n !== '나' && q.replace(/[[\]]/g, '').includes(n)) || (pov !== '나' ? pov : null); return { kinds: ['chat'], args: who ? { only: who } : {} }; }
  if (/남았|할\s?일|메모|준비물|체크/.test(q)) return { kinds: ['todo'] };
  if (/룩|옷|원피스|입을/.test(q)) return { kinds: ['look'] };
  if (/스낵|간식|안주/.test(q)) return { kinds: ['snack'] };
  if (/음식|장보기|먹을|메뉴|쿠팡/.test(q)) { const mx = /(\d+)\s?만\s?원?\s*(이하|까지|안)/.exec(q), n = /(\d+)\s?명/.exec(q); return { kinds: ['food'], args: { ...(mx ? { max: +mx[1] * 10000 } : {}), ...(n ? { per: +n[1] } : {}) } }; }
  return null;
};

// 그 스낵을 파는 곳의 상세페이지
function Detail({ x, gift }) {
  const P = PLAT[x.from];
  return (
        <div className="g11-pd" style={{ '--c': P.c }}>
      <div className="top"><b>{P.logo}</b><span>⌕</span><span>🛒</span></div>
      <div className="igp" style={{ background: x.bg }}>{x.e}</div>
      <div className="in">
        <h3>{x.n}</h3>
        <div className="rt">★★★★★ <b>{x.r}</b> <u>리뷰 {x.rc}개</u></div>
        <strong>{x.p}</strong>
        <p className="ship">{P.ship}</p>
        <div className={'buy' + (gift ? ' g3' : '')}>{gift}<button>{P.buy[0]}</button><button className="ok">{P.buy[1]}</button></div>
        <h4>상품 정보</h4><p>{x.d}</p>
        <h4>리뷰 <small>{x.rc}</small></h4>
        <p className="rv"><b>★★★★★</b> 파티 때 시켰는데 금방 동났어요. 다음에도 살 거예요.</p>
        <p className="rv"><b>★★★★☆</b> 양이 넉넉해요. 9명이서 충분했습니다.</p>
      </div>
    </div>
  );
}
/* ── 조각 내용: 칩(한 줄) · 카드(답) ── */
function Body({ p, size, patch }) {
  const a = p.args || {}, hid = x => (a.hide || []).includes(x);
  switch (p.kind) {
    case 'st': { // 다른 주제의 걸음 — 화면 종류에 맞춰 답만
      const v = p.step.v;
      if (size === 'chip') return <span>{short(p.step.a)}</span>;
      if (v.k === 'gg') return <><b className="g11-q">{v.q}</b><ul className="g11-res">{v.res.slice(0, 3).map(([t, d]) => <li key={t}><b>{t}</b><small>{d}</small></li>)}</ul></>;
      if (v.k === 'yt') return <div className="g11-vid"><div style={{ background: v.bg }}>{v.img}<em>{v.dur}</em></div><b>{v.title}</b><small>{v.ch} · {v.views}</small></div>;
      if (v.k === 'ig') return <div className="g11-vid"><div style={{ background: v.bg }}>{v.img}</div><b>{v.cap}</b><small>{v.who} · ♥ {v.likes}</small></div>;
      if (v.k === 'nv') return <><b className="g11-q">{v.place}</b><ul className="g11-res">{v.pins.map(([t, d]) => <li key={t}><b>📍 {t}</b><small>{d}</small></li>)}</ul></>;
      if (v.k === 'web') return <><b className="g11-q">{v.brand}</b><ul className="g11-kv2">{v.items.slice(0, 4).map(([t, d]) => <li key={t}><span>{t}</span><em>{d}</em></li>)}</ul></>;
      if (v.k === 'bl') return <><b className="g11-q">{v.title}</b><ul className="g11-res">{v.items.slice(0, 5).map(t => <li key={t}>{t}</li>)}</ul></>;
      return <p>{p.step.r || p.step.a}</p>;
    }
    case 'count': return size === 'chip' ? <span>파티까지 <b>{dday()}일</b></span> : <div className="g11-count"><b>{dday()}</b><span>일 남음</span><small>1/8 (목) 저녁 7시</small></div>;
    case 'split': {
      const total = a.total ?? 200000, n = a.n ?? 9, each = Math.ceil(total / n / 100) * 100;
      if (size === 'chip') return <span>1인 <b>{won(each)}원</b> · {n}명</span>;
      return <div className="g11-split"><label>총액<input value={total} inputMode="numeric" onChange={e => patch({ total: +e.target.value.replace(/\D/g, '') || 0 })} />원</label><label>인원<input value={n} inputMode="numeric" onChange={e => patch({ n: Math.max(1, +e.target.value.replace(/\D/g, '') || 1) })} />명</label><div className="g11-big">{won(each)}원 <small>1인당</small></div></div>;
    }
    case 'poll': {
      const ops = a.ops || ['치킨', '피자', '둘 다'], my = a.my;
      if (size === 'chip') return <span>투표 · {a.topic}</span>;
      return <div className="g11-poll"><b>{a.topic}</b>{ops.map((o, i) => <button key={o} className={my === i ? 'on' : ''} onClick={() => patch({ my: i })}>{o}<em>{[3, 2, 1][i] + (my === i ? 1 : 0)}</em></button>)}</div>;
    }
    case 'paid': {
      const rows = V(5).rows;
      const yes = rows.filter(r => r[1]), no = rows.filter(r => !r[1]);
      if (size === 'chip') return <span>입금 <b>{yes.length}/{rows.length}</b> · {won(yes.length * 30000)}원</span>;
      if (a.table) return <table className="g11-tb"><thead><tr>{V(5).cols.map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r[0]} className={r[1] ? '' : 'no'}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table>;
      return <>{!hid('sum') && <div className="g11-big">{won(yes.length * 30000)}원 <small>{yes.length}명 냄 · {no.length}명 남음</small></div>}
        <div className="g11-names">{!hid('yes') && yes.map(r => <i key={r[0]} className="ok">{r[0]}</i>)}{!hid('no') && no.map(r => <i key={r[0]} title={r[3]}>{r[0]}</i>)}</div></>;
    }
    case 'dm': {
      const no = V(5).rows.filter(r => !r[1]).map(r => r[0]);
      if (size === 'chip') return <span>문자 초안 · {no.join(' · ')}</span>;
      return <><small className="g11-to">받는 사람 · {no.join(', ')}</small><p className="g11-draft">{DRAFTS[(a.v || 0) % DRAFTS.length]}</p>
        <button className="g11-act" disabled={a.sent} onClick={() => patch({ sent: true })}>{a.sent ? '✓ 보냈어요' : `${no.length}명에게 보내기`}</button></>;
    }
    case 'date': {
      const al = a.alarms || [], bell = al.length ? ` · 🔔 ${al.join(' · ')}` : '';
      if (size === 'chip') return <span><b>1/8(목)</b> 저녁 7시 · D-{dday()}{bell}</span>;
      // 알림 설정: 언제 알릴지 고름 (여러 개 가능) — 고른 건 날짜 옆과 달력에 🔔
      const alarm = a.alarmOpen && <div className="g11-al"><span>🔔 알림</span>{ALARMS.map(([t]) => <button key={t} className={al.includes(t) ? 'on' : ''} onClick={() => patch({ alarms: al.includes(t) ? al.filter(x => x !== t) : ALARMS.map(x => x[0]).filter(x => x === t || al.includes(x)) })}>{t}</button>)}<button className="x" onClick={() => patch({ alarmOpen: false })} aria-label="알림 설정 닫기">✕</button></div>;
      const note = al.length > 0 && <small className="g11-aln">🔔 {al.map(t => ALARMS.find(x => x[0] === t)[1]).join(' · ')}에 알려드려요</small>;
      if (a.month) { // 먼슬리 캘린더 형태 — 2027년 1월 (1일 = 목요일: 재료의 '1/8(목)' 기준)
        const bellDay = { 1: al.includes('일주일 전'), 7: al.includes('하루 전'), 8: al.includes('3시간 전') || al.includes('1시간 전') };
        return <><div className="g11-mo"><b>2027년 1월</b>{['일', '월', '화', '수', '목', '금', '토'].map(d => <em key={d}>{d}</em>)}{Array.from({ length: 4 }, (_, i) => <i key={'e' + i} />)}
          {Array.from({ length: 31 }, (_, i) => i + 1).map(n => <i key={n} className={n === 8 ? 'on' : ''}>{n}{bellDay[n] && <u>🔔</u>}{n === 6 && <span>회비 마감</span>}{n === 8 && <span>파티 19:00</span>}</i>)}</div>{alarm}{note}</>;
      }
      return <><div className="g11-big">1/8 (목) {!hid('dd') && <small>D-{dday()}</small>}</div>{!hid('tl') && <ul className="g11-tl">{V(2).items.map(([t, x]) => <li key={t}><em>{t}</em>{x}</li>)}</ul>}{alarm}{note}</>;
    }
    case 'ytm': { const mix = a.mix ?? MIX0, yv = ytAt(a.v || 0, mix), party = yv.length > 5; // 모바일 유튜브 페이지 — 영상 · 제목 · 채널 · 캡션(할인 코드) · 댓글
      if (size === 'chip') return <span>▶ {yv[0]}</span>;
      return (
        <div className="g11-yt">
          <div className="top"><b><i>▶</i>YouTube</b><span>⌕</span><span>⋮</span></div>
          {a.algoOpen && <div className="g11-algo"><b>알고리즘 세팅</b><button className="x" onClick={() => patch({ algoOpen: false })} aria-label="알고리즘 세팅 닫기">✕</button>
            <label><span>뿌링클</span><input type="range" min="0" max="100" step="5" value={mix} onChange={e => patch({ mix: +e.target.value })} aria-label="파티 영상 비율" /><span>파티</span></label>
            <small>{mix === 0 ? 'next 에 뿌링클 영상만 나와요' : mix === 100 ? 'next 에 파티 영상만 나와요' : `next ${Math.round(100 / Math.min(mix, 100 - mix))}번 중 1번은 ${mix <= 50 ? '파티' : '뿌링클'} 영상 (파티 ${mix}%)`}</small></div>}
          <div className="pl">{party ? yv[5] : '🍗'}<u>▶</u><em>{yv[4]}</em><s /></div>
          <h3>{yv[0]}</h3>
          <small>조회수 {yv[3]}</small>
          <div className="ch"><i>{yv[2]}</i><b>{yv[1]}</b><small>42.1만</small><button>구독</button></div>
          <div className="act"><span>👍 3.2만</span><span>👎</span><span>↗ 공유</span><span>⤓ 저장</span></div>
          {party ? <div className="cap"><p>{yv[6]}</p><small>{yv[7]}</small></div>
            : <div className="cap"><b>12월 31일까지 <mark>{CODE}</mark> 를 치면 뿌링클 5% 할인!</b><p>오늘은 뿌링클 한 마리에 치즈볼, 뿌링뿌링 소스까지 준비했어요. 바삭한 소리 끝까지 들어 주세요 🎧</p><small>#뿌링클 #먹방 #ASMR #치킨</small></div>}
          {!a.noCm && <div className="cm"><b>댓글 <small>1,284</small></b>{YT_CMT.map(([w, a2, t, l, d]) => <p key={w}><i>{a2}</i><span><small>@{w} · {d}</small>{t}<small>👍 {l} · 👎 · 💬</small></span></p>)}</div>}
        </div>
      );
    }
    case 'bhc': { // bhc 홈페이지 — 먹방 캡션의 코드를 치면 뿌링클 5% 할인
      const ok = (a.code || '').trim().toUpperCase() === CODE;
      if (size === 'chip') return <span>bhc · 뿌링클 {ok ? <b>5% 할인 적용</b> : '21,000원'}</span>;
      return (
        <div className="g11-bhc">
          <div className="top"><b>bhc</b><nav><a>메뉴</a><a>매장찾기</a><a>이벤트</a><a>멤버십</a></nav><button>주문하기</button></div>
          <div className="hero"><div><small>BEST</small><h3>뿌링클</h3><p>바삭한 치킨 위에 뿌려 먹는 치즈 시즈닝</p>
            <label>할인 코드<input value={a.code || ''} onChange={e => patch({ code: e.target.value })} placeholder="코드 입력" spellCheck="false" aria-label="할인 코드" /></label>
            <strong>{ok ? <><s>21,000원</s> 19,950원 <em>5% 할인 적용</em></> : '21,000원'}</strong></div><i>🍗</i></div>
          <ul>{BHC_MENU.map(([n, e2, pr]) => <li key={n}><i>{e2}</i><b>{n}</b><span>{n === '뿌링클' && ok ? <><s>{won(pr)}</s> {won(pr * .95)}원</> : `${won(pr)}원`}</span></li>)}</ul>
          <footer>고객센터 · 가맹문의 · 이용약관 · 개인정보처리방침</footer>
        </div>
      );
    }
    case 'tx': return size === 'chip' ? <span>{a.t} · <b>{a.big}</b></span> : <>{a.big && <div className="g11-big">{a.big} {a.sm && <small>{a.sm}</small>}</div>}<ul className="g11-res">{(a.list || []).map(([t, d]) => <li key={t}><b>{t}</b>{d && <small>{d}</small>}</li>)}</ul></>;
    case 'snack': { // 서로 다른 곳에서 추천받은 3개 — 인스타 사진처럼. 하나를 누르면 그곳의 상세페이지
      if (size === 'chip') return <span>파티 스낵 <b>3개</b></span>;
      const ms = a.menus || [], all = SNACKS.flat().filter(x => (!a.pr || (num(x.p) >= a.pr[0] && num(x.p) <= a.pr[1])) && (!ms.length || ms.includes(x.cat)));
      const cur = snCur(a), pages = Math.max(1, Math.ceil(all.length / 3)), v = cur.v % pages, its = all.slice(v * 3, v * 3 + 3);
      const gd = a.gifted || [], gift = x => a.gift && <button className={'g11-gift' + (gd.includes(x.n) ? ' on' : '')} onClick={e => { e.preventDefault(); e.stopPropagation(); patch({ gifted: gd.includes(x.n) ? gd.filter(n => n !== x.n) : [...gd, x.n] }); }}>{gd.includes(x.n) ? '✓ 선물함' : '🎁 선물하기'}</button>;
      if (cur.item) return <Detail x={cur.item} gift={gift(cur.item)} />;
      return <>
        {a.menuOpen && <div className="g11-al g11-cat"><span>메뉴</span>{CATS.map(c => <button key={c} className={ms.includes(c) ? 'on' : ''} onClick={() => patch({ menus: ms.includes(c) ? ms.filter(x => x !== c) : [...ms, c], h: null, hi: 0 })}>{c}</button>)}<button className="x" onClick={() => patch({ menuOpen: false })} aria-label="메뉴 고르기 닫기">✕</button></div>}
        <div className="g11-snk">{its.map(x => <a key={x.n} href={'#' + x.n} title={`${x.from} 상세페이지 열기`} onClick={e => { e.preventDefault(); patch(snGo(a, { v: cur.v, item: x })); }}><i style={{ background: x.bg }}>{x.e}<em>{x.from}</em></i><b>{x.n}</b><small>{x.p}</small>{a.rate && <span className="rt">★ {x.r} <u>({x.rc})</u></span>}{gift(x)}</a>)}{!its.length && <p className="dim">조건에 맞는 스낵이 없어요</p>}</div></>;
    }
    case 'week': {
      const days = [['월', 5], ['화', 6, '회비 마감'], ['수', 7], ['목', 8, '파티 19:00'], ['금', 9], ['토', 10], ['일', 11]];
      if (size === 'chip') return <span>1/5 ~ 1/11 · <b>목 8</b> 파티</span>;
      return <ol className="g11-week">{days.map(([d, n, t]) => <li key={n} className={n === 8 ? 'on' : ''}><em>{d}</em><b>{n}</b>{t && <span>{t}</span>}</li>)}</ol>;
    }
    case 'room': {
      if (size === 'chip') return <span>성수 파티룸 · 잔금 <b>15만</b> 당일</span>;
      return <><div className="g11-big">성수 파티룸 <small>성수역 3번 출구</small></div>
        <ul className="g11-kv">{!hid('dep') && <li><em>예약금</em>5만원 <b className="ok">입금함</b></li>}{!hid('rest') && <li><em>잔금</em>15만원 · 당일 현장</li>}{!hid('time') && <li><em>시간</em>19:00 – 23:00 (4시간)</li>}{!hid('in') && <li><em>반입</em>외부 음식 가능 · 케이크 냉장고</li>}</ul></>;
    }
    case 'chat': {
      const ms = V(0).msgs.map(([w, t]) => [w === 'me' ? '나' : w, t]).filter(m => !a.only || m[0] === a.only).filter(m => !a.about || /\d\/\d|\d시|투표|참석|미정/.test(m[1]));
      if (size === 'chip') { const l = ms[ms.length - 1]; return <span><b>{l[0]}</b> {l[1]}</span>; }
      return <div className="g11-chat">{ms.slice(-4).map((m, i) => <p key={i} className={m[0] === '나' ? 'me' : ''}><em>{m[0]}</em><span>{m[1]}</span></p>)}{a.cal && <div className="g11-ins">📅 1/8 저녁 7시 → 캘린더에 있음</div>}</div>;
    }
    case 'todo': {
      const done = a.done || [], items = V(3).items.map(([d, t], i) => [d || done.includes(i), t, i]), left = items.filter(x => !x[0]);
      if (size === 'chip') return <span>할 일 <b>{left.length}개</b> 남음</span>;
      return <ul className="g11-todo">{left.map(([, t, i]) => <li key={i}><button onClick={() => patch({ done: [...done, i] })} aria-label="끝냄" />{t}</li>)}{!left.length && <li className="dim">다 끝났어요 🎉</li>}</ul>;
    }
    case 'look': {
      const imgs = a.pov && a.pov !== '나' ? V(4).pages[2] : V(4).pages[0].concat(V(4).pages[1]).slice(0, 3);
      if (size === 'chip') return <span>파티룩 · W컨셉 {imgs.length}장</span>;
      return <div className="g11-imgs">{imgs.map(s => <img key={s} src={s} alt="" />)}</div>;
    }
    case 'food': {
      let its = V(6).picks.map(id => CP_ITEMS.find(x => x.id === id)).filter(Boolean);
      if (a.pr) its = its.filter(x => x.p >= a.pr[0] && x.p <= a.pr[1]);
      if (a.max) its = its.filter(x => x.p <= a.max);
      const pn = a.per === true ? 9 : a.per;
      const sum = its.reduce((s, x) => s + x.p, 0);
      if (size === 'chip') return <span>장보기 <b>{its.length}개</b> · {won(sum)}원</span>;
      return <>{a.max && <small className="g11-to">{won(a.max)}원 이하</small>}<ul className="g11-food">{its.map(x => <li key={x.id}>{hid('pic') ? <span /> : <span style={{ background: x.bg }}>{x.e}</span>}<b>{x.n}</b><em>{hid('price') ? '' : a.per ? `1인 ${won(Math.round(x.p / pn / 10) * 10)}원` : `${won(x.p)}원`}</em>{a.gift && <button className="g11-gift">🎁 선물하기</button>}</li>)}</ul>
        {!hid('sum') && <div className="g11-sum">합계 {won(sum)}원{a.per && ` · ${pn}명 · 1인 ${won(Math.round(sum / pn / 10) * 10)}원`}</div>}</>;
    }
    case 'hinfo':
      if (size === 'chip') return <span>헤어질 결심 · 138분</span>;
      return <div className="g11-hinfo"><div className="g11-hpo">🌊<b>헤어질 결심</b></div><ul className="g11-kv">{[['개봉', '2022년 6월'], ['상영 시간', '138분'], ['등급', '15세 관람가'], ['감독', '박찬욱'], ['수상', '칸 영화제 감독상']].map(([k, v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)}</ul></div>;
    case 'htime': {
      const day = a.day || 0, pick = a.pick, seats = a.seats || [];
      if (size === 'chip') return <span>{a.done ? `예매 완료 · ${seats.join(' ')}` : '상영 시간표'}</span>;
      return <div className="g11-htime"><div className="g11-htd">{['오늘', '내일', '모레'].map((d, i) => <button key={d} className={day === i ? 'on' : ''} onClick={() => patch({ day: i, pick: null, seats: [], done: false })}>{d}</button>)}</div>
        {HD_SHOW.map(([th, ts]) => <div key={th} className="g11-hth"><b>{th}</b><span>{ts.map(t => <button key={t} className={pick === th + ' ' + t ? 'on' : ''} onClick={() => patch({ pick: th + ' ' + t, seats: [], done: false })}>{t}</button>)}</span></div>)}
        {pick && <div className="g11-hts"><small>{['오늘', '내일', '모레'][day]} · {pick} — 좌석을 고르세요</small><i className="g11-htscr">SCREEN</i>
          <div className="g11-htg">{'ABCDE'.split('').flatMap(r => Array.from({ length: 8 }, (_, i) => r + (i + 1))).map(id => <button key={id} disabled={HD_TAKEN.includes(id) || a.done} className={seats.includes(id) ? 'on' : ''} onClick={() => patch({ seats: seats.includes(id) ? seats.filter(x => x !== id) : [...seats, id] })} aria-label={'좌석 ' + id}>{id}</button>)}</div>
          <button className="g11-act" disabled={!seats.length || a.done} onClick={() => patch({ done: true })}>{a.done ? `✓ 예매 완료 · ${seats.length}매 · ${seats.join(' ')}` : seats.length ? `${seats.length}매 예매하기 · ${seats.join(' ')}` : '좌석을 고르세요'}</button></div>}</div>;
    }
    case 'hlead':
      if (size === 'chip') return <span>출연 <b>{HD_CAST.length}명</b></span>;
      return <ul className="g11-hcast">{HD_CAST.map(([n, r]) => <li key={n}><i>{n[0]}</i><b>{n}</b><small>{r} 역</small></li>)}</ul>;
    case 'hstaff':
      if (size === 'chip') return <span>감독 <b>박찬욱</b></span>;
      return <ul className="g11-kv">{HD_STAFF.map(([k, v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)}</ul>;
    case 'hmapv': {
      const sel = a.sel ?? 0, L = HD_LOC[sel];
      if (size === 'chip') return <span>촬영지 <b>{HD_LOC.length}곳</b></span>;
      return <div className="g11-hmap"><svg viewBox="0 0 400 520" role="img" aria-label="촬영지 지도"><path d={'M' + HD_KR.map(c => hdXY(c).map(n => n.toFixed(1)).join(',')).join(' L') + ' Z'} />
        {HD_LOC.map((x, i) => { const [cx, cy] = hdXY([x[3], x[4]]); return <g key={x[0]} className={'pin' + (i === sel ? ' on' : '')} onClick={() => patch({ sel: i })} role="button" aria-label={x[0]}><circle cx={cx} cy={cy} r={i === sel ? 11 : 8} /><text x={cx} y={cy + 3.5}>{i + 1}</text></g>; })}</svg>
        <div className="g11-hmi"><em>{sel + 1}</em><b>{L[0]}</b><small>{L[1]}</small><p>{L[2]}</p></div></div>;
    }
    case 'hloc':
      if (size === 'chip') return <span>촬영지 <b>{HD_LOC.length}곳</b></span>;
      return <ol className="g11-hloc">{HD_LOC.map((x, i) => <li key={x[0]}><em>{i + 1}</em><div><b>{x[0]}</b><small>{x[1]}</small><p>{x[2]}</p></div></li>)}</ol>;
    case 'ig': {
      const x = IG[(a.v || 0) % IG.length];
      if (size === 'chip') return <span>좋아요 누른 포스트 <b>{IG.length}개</b></span>;
      return <div className="g11-ig"><div className="igh"><i>{x.who[0].toUpperCase()}</i><b>{x.who}</b><em>{(a.v || 0) % IG.length + 1} / {IG.length}</em></div><div className="igp" style={{ background: x.bg }}>{x.e}</div><div className="iga"><span>♥</span><span>💬</span><span>➤</span></div><p className="igl">좋아요 {x.likes}개</p><p><b>{x.who}</b> {x.cap} <u>{x.tag}</u></p><small>{x.d}에 좋아요 누름</small></div>;
    }
    case 'afin': {
      const C = CO[a.co || 'ap'], F = C.fin, eps = a.eps && C.eps, rows = a.y3 ? F.slice(-3) : F, last = F[F.length - 1], prev = F[F.length - 2], val = r => (eps ? r[3] : r[1]), mx = Math.max(...rows.map(val));
      if (size === 'chip') return <span>{last[0]} 매출 <b>{C.cur(last[1])}</b> · {C.p2} {C.cur(last[2])}</span>;
      return <><div className="g11-big">{eps ? C.eps(last[3]) : C.cur(last[1])} <small>{last[0]} {eps ? '1주당 ' + C.p2 : '매출'} · 전년 대비 +{pct1(val(last) / val(prev) - 1, 1)}</small></div>
        {a.eps && !C.eps && <small className="g11-to">이 기업은 1주당 값 자료가 아직 없어요</small>}
        {a.chart ? <div className="g11-abar">{rows.map(r => <div key={r[0]}><i style={{ height: val(r) / mx * 100 + '%' }}><em>{eps ? r[3].toFixed(2) : r[1]}</em></i><span>{r[0]}</span></div>)}</div>
          : <table className="g11-atb"><thead><tr><th>연도</th>{eps ? <th>1주당 {C.p2}</th> : <><th>매출</th><th>{C.p2}</th><th>{C.p2}률</th></>}</tr></thead><tbody>{rows.map(r => <tr key={r[0]}><td>{r[0]}</td>{eps ? <td>{C.eps(r[3])}</td> : <><td>{C.cur(r[1])}</td><td>{C.cur(r[2])}</td><td>{pct1(r[2], r[1])}</td></>}</tr>)}</tbody></table>}</>;
    }
    case 'aseg': {
      const C = CO[a.co || 'ap'], S = C.seg, tot = S.reduce((x, y) => x + y[1], 0);
      if (size === 'chip') return <span>{S[0][0]} <b>{pct1(S[0][1], tot)}</b></span>;
      return <><div className="g11-aseg">{S.map(x => <i key={x[0]} style={{ flex: x[1], background: x[2] }} />)}</div><ul className="g11-kv">{S.map(x => <li key={x[0]}><span><i className="g11-dot" style={{ background: x[2] }} />{x[0]}</span><b>{a.pct ? pct1(x[1], tot) : C.cur(x[1])}</b></li>)}</ul><small className="g11-to">{C.segY} · 합계 {C.cur(+tot.toFixed(1))}</small></>;
    }
    case 'anews': {
      const C = CO[a.co || 'ap'], N = C.news;
      if (size === 'chip') return <span>{N.h}</span>;
      return <div className="g11-fpn g11-anews"><div className="tg">{C.pov.map(v => <button key={v.id} className={a[v.id] ? 'on' : ''} aria-pressed={!!a[v.id]} onClick={() => patch({ [v.id]: !a[v.id] })}><i />{v.t}</button>)}</div><small>{N.d}</small><h4>{N.h}</h4>{N.p.map((x, i) => <div key={i}><p>{x}</p>{C.pov.filter(v => a[v.id]).map(v => <blockquote key={v.id} style={{ '--c': v.c }}><b>{v.t}</b>{v.n[i]}</blockquote>)}</div>)}</div>;
    }
    case 'apeer': {
      const C = CO[a.co || 'ap'], pr = C.peers[(a.v || 0) % C.peers.length], me = C.fin[C.base], two = [[C.name, C.baseY, me[1], me[2]], pr], mx = Math.max(two[0][2], two[1][2]);
      if (size === 'chip') return <span>{C.name} vs <b>{pr[0]}</b></span>;
      return <div className="g11-apeer">{two.map(x => <div key={x[0]}><b>{x[0]}</b><small>{x[1]}</small><i style={{ width: x[2] / mx * 100 + '%' }} /><p>매출 {C.cur(x[2])} · {C.p2} {C.cur(x[3])}</p><em>{C.p2}률 {pct1(x[3], x[2])}</em></div>)}</div>;
    }
    case 'anl': {
      const C = CO[a.co || 'ap'];
      if (size === 'chip') return <span>최근 뉴스 <b>{C.nl.length}건</b></span>;
      return <ol className="g11-anl">{C.nl.map(([t, src, d]) => <li key={t}><b>{t}</b><small>{src} · {d}</small></li>)}</ol>;
    }
    case 'amemo': {
      const C = CO[a.co || 'ap'], f = C.fin, L = f[f.length - 1], S = C.seg, tot = S.reduce((x, y) => x + y[1], 0);
      if (size === 'chip') return <span>내 판단 {a.memo ? <b>{a.memo.slice(0, 14)}</b> : '· 아직 비어 있음'}</span>;
      return <div className="g11-amemo"><ul><li>매출 4년 사이 <b>{f[0][1] < L[1] ? '+' : ''}{pct1(L[1] / f[0][1] - 1, 1)}</b> ({f[0][0]} → {L[0]})</li><li>{L[0]} {C.p2}률 <b>{pct1(L[2], L[1])}</b></li><li>{S[0][0]} 비중 <b>{pct1(S[0][1], tot)}</b>{S[2] ? <> · {S[1][0]} <b>{pct1(S[1][1], tot)}</b></> : null}</li></ul><textarea value={a.memo || ''} onChange={e => patch({ memo: e.target.value })} rows="3" spellCheck="false" aria-label="내 판단" /></div>;
    }
    case 'shop': {
      if (size === 'chip') return <span>장보기 검색 <b>{SHOP.map(g => g.q).join(' · ')}</b></span>;
      return <div className="g11-shop">{SHOP.map(g => <section key={g.q}><h4><b>{g.q}</b> 검색결과 <small>{g.n}개</small></h4>
        <ol>{g.its.map(x => <li key={x.n}><span>{x.e}</span><div><b>{x.n}</b><small>{x.from} · ★ {x.r} ({x.rc}){x.tag && <u>{x.tag}</u>}</small></div><em>{won(x.p)}원</em></li>)}</ol></section>)}</div>;
    }
    case 'vy': return <Explore onPick={a.onPick} small />;
    default: return null;
  }
}
// Voyage — 아무 생각 없이 둘러보다 우연히 발견하는 곳 (인스타 돋보기처럼 크고 작은 타일)
const TILES = [
  ...VOYAGE.map(v => ({ id: v.id, t: v.t, who: v.who, ava: v.ava })),
  { id: 'x1', t: '풍선 가랜드 5분 만에 달기', who: '파티로그', ava: '🎈' }, { id: 'x2', t: '2호 케이크 9명이 먹을 수 있을까', who: '베이킹노트', ava: '🎂' },
  { id: 'x3', t: '성수 꽃집 당일 픽업', who: '성수산책', ava: '💐' }, { id: 'x4', t: '어색함 깨는 파티 게임 10', who: '놀이연구소', ava: '🎲' },
  { id: 'x5', t: '폴라로이드 포토존 만들기', who: '필름데이', ava: '📸' }, { id: 'x6', t: '무알콜 칵테일 3가지', who: '홈바', ava: '🍹' },
];
const BG = ['#5a4a6b,#2e2538', '#6b4a4a,#382525', '#3f5a4a,#22362c', '#4a566b,#252d38', '#6b5f4a,#383025', '#5a3f5a,#362236'];
function Explore({ onPick, small }) {
  return (
    <div className={'g11-ex' + (small ? ' small' : '')}>
      {TILES.map((x, i) => (
        <button key={x.id} className={i % 5 === 0 ? 'big' : ''} style={{ background: `linear-gradient(160deg,${BG[i % BG.length]})` }} onClick={() => onPick?.(x)} title="캔버스에 담기">
          <span>{x.ava}</span><b>{x.t}</b><small>{x.who}</small>
        </button>
      ))}
    </div>
  );
}

/* ── 조각 틀: 크기 3단계 · 지우기 · 출처 한 줄 ── */
const SIZES = ['chip', 'card', 'full'];
// 항목에 걸린 필터 — 항목 오른쪽 위에 보임
const tagsOf = p => { const a = p.args || {}; return [a.pr && ['pr', `₩ ${won(a.pr[0])} ~ ${won(a.pr[1])}원`], a.rate && ['rate', '★ 평점'], a.menus?.length > 0 && ['menus', `${a.menus.join(' · ')}만`], a.only && ['only', `${a.only}가 한 말만`], a.gift && ['gift', '🎁 선물하기 버튼'], a.per && ['per', '÷ 1인당 값'], a.cal && ['cal', '📅 날짜 → 캘린더'], a.y3 && ['y3', '최근 3년만'], a.eps && ['eps', '÷ 1주당 값'], a.pct && ['pct', '% 비중'], a.chart && ['chart', '차트'], a.hb && ['hb', '👁 하프반 관점']].filter(Boolean); };
function Piece({ p, set, remove, onCtx, over, onPrice }) {
  const k = metaOf(p), i = SIZES.indexOf(p.size), canFull = !!k.step;
  return (
    <section data-pid={p.id} className={`g11-p ${p.size} k-${p.kind}` + (p.flash ? ' flash' : '') + (over ? ' over' : '') + (p.ui ? ' ui' : '') + (p.box ? (p.box.free ? ' fr' + (p.box.card ? ' cd' : '') : ' pl') : '')} style={{ ...(p.box ? { left: p.box.x, top: p.box.y, width: p.box.w, height: p.box.h } : null), ...uiStyle(p.ui) }}
      onContextMenu={e => { if (e.target.closest('.g11-orig')) return; e.preventDefault(); onCtx(e, e.target.closest('.g11-yt .cm') ? 'cm' : null); }}>
      {p.box?.load && <div className="g11-ld" />}
      <header>{p.kind === 'snack' && p.size !== 'chip' && <span className="g11-nav"><button disabled={!(p.args.hi > 0)} onClick={() => set({ args: { ...p.args, hi: p.args.hi - 1 } })} aria-label="뒤로 가기" title="뒤로">‹</button><button disabled={!p.args.h || (p.args.hi || 0) >= p.args.h.length - 1} onClick={() => set({ args: { ...p.args, hi: (p.args.hi || 0) + 1 } })} aria-label="앞으로 가기" title="앞으로">›</button></span>}<h2>{p.vt ? '발견' : k.t}</h2>
        {p.size !== 'chip' && <span className="g11-tags">{tagsOf(p).map(([key, t]) => <em key={key}><button onClick={() => (key === 'pr' ? onPrice() : null)} title={key === 'pr' ? '가격 조절' : undefined}>{t}</button><button onClick={() => { const n = { ...p.args }; delete n[key]; set({ args: n }); }} aria-label="필터 빼기">✕</button></em>)}</span>}
        <i>
          <button disabled={i === 0} onClick={() => set({ size: SIZES[i - 1] })} title="줄이기" aria-label="줄이기">－</button>
          <button disabled={i === 2 || (i === 1 && !canFull)} onClick={() => set({ size: SIZES[i + 1] })} title="키우기" aria-label="키우기">＋</button>
          <button onClick={remove} title="캔버스에서 지우기" aria-label="지우기">✕</button>
        </i>
        {NEXTS[p.kind] && p.size !== 'chip' && <button className="nx" onClick={() => set({ args: p.kind === 'snack' ? { ...p.args, ...snGo(p.args, { v: snCur(p.args).v + 1 }) } : { ...p.args, v: ((p.args.v || 0) + 1) % (p.kind === 'ytm' ? 9999 : NEXTS[p.kind]), sent: false } })} title="같은 목적 안에서 내용만 바꾸기">next</button>}
      </header>
      {p.vt ? <div className="g11-found"><b>{p.vt}</b><small>{p.vwho}</small></div>
        : p.size === 'full' ? <div className="g11-orig"><div className="g6-vscr"><StepView step={k.step} /></div></div>
        : <div className="g11-body"><Body p={p} size={p.size} patch={x => set({ args: { ...p.args, ...x } })} />{p.args.hb && p.size !== 'chip' && HB_N[p.kind] && <div className="g11-hb"><b>하프반(반정우) 관점 <em>아주 긍정적 ★★★★★</em></b>{HB_N[p.kind]}</div>}</div>}
    </section>
  );
}

/* ── 빈칸 선언: 화면 아무 데나 끌어서 칸을 그리면 그 자리에서 바로 타이핑 — [관점]의 관점에서 [무엇] ── */
function Blank({ r, sug, onGo, onClose, onUi }) {
  const [q, setQ] = useState('');
  const inp = useRef(null);
  useEffect(() => { inp.current?.focus(); }, []);
  const { w: W, h: H, x, y } = r;
  const small = W < 260 || H < 110; // 작은 칸이면 제안은 칸 바깥(아래)에, 아니면 칸 안에
  return (
    <div className={'g11-bk' + (small ? ' small' : '')} style={{ left: x, top: y, width: W, height: H }}>
      <textarea ref={inp} value={q} onChange={e => setQ(e.target.value)} spellCheck="false" aria-label="빈칸 선언"
        onKeyDown={e => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (q.trim()) onGo(q.trim(), '나'); } }} />
      {/* 제안 2개 — 이 맥락에서 지금 화면에 없는데 넣어도 좋은 것 */}
      {!q && <div className="g11-sug">{sug.map(x => <button key={x.t} onClick={x.go}>{x.t}</button>)}{onUi && <button className="ui" onClick={onUi}>UI 변경</button>}</div>}
    </div>
  );
}
// 빈칸(화면 좌표) → 문서 좌표의 자리. 조각은 그 자리 · 그 크기로 놓이고, 좁으면 안에서 스크롤
const ZM = { v: 1 }; // 전체 화면 배율 — 화면 좌표 ↔ 문서 좌표
const boxOf = r => { const b = document.querySelector('.g11-page').getBoundingClientRect(), z = ZM.v; return { x: (r.x - b.left) / z, y: (r.y - b.top) / z, w: r.w / z, h: r.h / z }; };
const fit = r => { const w = Math.max(r.w, 120), h = Math.max(r.h, 36); return { w, h, x: Math.max(56, Math.min(innerWidth - w - 8, r.x)), y: Math.max(44, Math.min(innerHeight - h - 8, r.y)) }; };
const NODRAW = 'button, input, textarea, a, .g11-orig, .g11-bk, .g11-mb, .g11-mkr, .g11-bar';

/* ── [빈칸 선언] 필터 → 종류별 · 검색 모달 ── */
function FilterModal({ q0, onPick, onClose }) {
  const [q, setQ] = useState(q0 || '');
  const [type, setType] = useState('전체');
  const list = FILTERS.filter(f => (type === '전체' || f.type === type) && f.t.includes(q.trim()));
  return (
    <div className="g11-mb" onClick={onClose}>
      <div className="g11-m" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="필터 찾기" spellCheck="false" aria-label="필터 찾기" />
        <div className="g11-mt">{['전체', '제한', '추가', '변환'].map(t => <button key={t} className={`${t === type ? 'on' : ''} t-${t}`} onClick={() => setType(t)}>{t !== '전체' && <i />}{t}</button>)}</div>
        <div className="g11-ml">{list.map(f => <button key={f.id} onClick={() => onPick(f)}><span>{f.ico}</span><b>{f.t}</b><em className={'t-' + f.type}>{f.type}</em><small>{KIND[f.on].t}에 적용</small></button>)}{!list.length && <p>맞는 필터가 없어요</p>}</div>
      </div>
    </div>
  );
}

/* ── 가격대 필터를 걸면: 가격 조절 모달 ── */
// UI 변경 — 레퍼런스 사이트 + 조절할 수 있는 스타일(색 · 글꼴 · 모서리) + 직접 입력
const UI_FONT = [['', '그대로'], ['-apple-system, "Apple SD Gothic Neo", sans-serif', '고딕'], ['"Nanum Myeongjo", "AppleMyungjo", Georgia, serif', '명조'], ['"Arial Rounded MT Bold", "Apple SD Gothic Neo", sans-serif', '둥근 고딕'], ['ui-monospace, Menlo, monospace', '고정폭']];
const UI_RAD = [['', '그대로'], ['0', '각지게'], ['8', '조금 둥글게'], ['20', '많이 둥글게']];
const hexOk = v => /^#[0-9a-f]{6}$/i.test(v || '');
const inkOn = bg => { const n = parseInt(bg.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)); return l < 140 ? '#f5f5f7' : '#1d1d1f'; };
const refSkin = u => (/melissi/i.test(u) ? 'ml' : /watcha/i.test(u) ? 'wa' : /airbnb/i.test(u) ? 'ab' : null);
// 직접 입력한 말에서 읽는 것 — 칸을 비워 둔 항목만 채움
const uiRead = u => { const m = u.memo || '', o = { ...u };
  if (!hexOk(o.bg)) { if (/다크|어둡|검정|블랙/.test(m)) o.bg = '#111113'; else if (/밝게|화이트|하얗|흰/.test(m)) o.bg = '#ffffff'; }
  if (!o.rad) { if (/둥글/.test(m)) o.rad = '20'; else if (/각지|각진|네모/.test(m)) o.rad = '0'; }
  if (!o.font) { if (/명조|세리프/.test(m)) o.font = UI_FONT[2][0]; else if (/고딕/.test(m)) o.font = UI_FONT[1][0]; }
  return o; };
const uiStyle = u0 => { if (!u0) return null; const u = uiRead(u0), st = {};
  if (hexOk(u.ac)) st['--ui-ac'] = u.ac; if (hexOk(u.bg)) { st['--ui-bg'] = u.bg; st['--ui-ink'] = inkOn(u.bg); } if (u.rad) st['--ui-r'] = u.rad + 'px'; if (u.font) st.fontFamily = u.font;
  return st; };
function UiModal({ name, ui, topic, onOk, onClose }) {
  const [u, setU] = useState({ ref: '', ac: '', bg: '', font: '', rad: '', memo: '', ...ui }), up = (k, v) => setU(o => ({ ...o, [k]: v }));
  const Hex = ({ k, label }) => <label>{label}<input type="color" value={hexOk(u[k]) ? u[k] : '#ffffff'} onChange={e => up(k, e.target.value)} aria-label={label + ' 고르기'} /><input className="hx" value={u[k]} onChange={e => up(k, e.target.value.trim())} placeholder="#RRGGBB" spellCheck="false" aria-label={label + ' Hex'} /></label>;
  return (
    <div className="g11-mb" onClick={onClose}>
      <div className="g11-m g11-um" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
        <h3>UI 변경 <small>{name}</small></h3>
        <label className="col">레퍼런스 사이트<input value={u.ref} onChange={e => up('ref', e.target.value)} placeholder="https://" spellCheck="false" aria-label="레퍼런스 사이트" autoFocus /></label>
        {u.ref.trim() && <p className="hint">{topic ? (refSkin(u.ref) ? `${UI_T[refSkin(u.ref)]}을 가져와요` : '이 사이트의 구성은 아직 준비돼 있지 않아요 · 아래 스타일만 적용돼요') : '조각에는 아래 스타일만 적용돼요'}</p>}
        <div className="row">{Hex({ k: 'ac', label: '강조 색' })}{Hex({ k: 'bg', label: '배경 색' })}</div>
        <div className="row">
          <label>글꼴<select value={u.font} onChange={e => up('font', e.target.value)} aria-label="글꼴">{UI_FONT.map(([v, t]) => <option key={t} value={v}>{t}</option>)}</select></label>
          <label>모서리<select value={u.rad} onChange={e => up('rad', e.target.value)} aria-label="모서리">{UI_RAD.map(([v, t]) => <option key={t} value={v}>{t}</option>)}</select></label>
        </div>
        <label className="col">원하는 스타일 직접 입력<textarea value={u.memo} onChange={e => up('memo', e.target.value)} rows="2" spellCheck="false" aria-label="원하는 스타일 직접 입력" /></label>
        <footer><button onClick={() => onOk(null)}>처음으로</button><i /><button onClick={onClose}>취소</button><button className="ok" onClick={() => onOk(u)}>적용</button></footer>
      </div>
    </div>
  );
}
function PriceModal({ pr, name, onOk, onClose }) {
  const [lo, setLo] = useState(pr?.[0] ?? 10000), [hi, setHi] = useState(pr?.[1] ?? 20000);
  return (
    <div className="g11-mb" onClick={onClose}>
      <div className="g11-m g11-pm" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter') onOk([lo, hi]); }}>
        <h3>가격 조절 <small>{name}</small></h3>
        <div className="v">{won(lo)}원 ~ {won(hi)}원</div>
        <label>최저<input type="range" min="0" max="30000" step="1000" value={lo} onChange={e => { const n = +e.target.value; setLo(Math.min(n, hi)); }} aria-label="최저 가격" /></label>
        <label>최고<input type="range" min="0" max="30000" step="1000" value={hi} onChange={e => { const n = +e.target.value; setHi(Math.max(n, lo)); }} aria-label="최고 가격" autoFocus /></label>
        <footer><button onClick={onClose}>취소</button><button className="ok" onClick={() => onOk([lo, hi])}>적용</button></footer>
      </div>
    </div>
  );
}

/* 주제 — 첫 화면은 '제안된 주제 화면'. 마음에 안 들면 next 로 다른 주제, 주제는 좋은데 안이 별로면 내용 · 구성을 계속 바꿈 */
const routeTopic = (id, t, sub, sets) => { const r = ROUTES.find(x => x.id === id), steps = r.flow.map((f, i) => ({ ...f, id: 'st' + i })); return { id, t, sub, guess: r.intent, steps, sets: sets.map(set => set.map(([i, size]) => ({ kind: 'st', size, step: steps[i] }))) }; };
// 글로만 된 주제 (재료 걸음이 없는 주제) — 섹션 = [제목, 큰 값, 작은 값, [[줄, 덧붙임]…]]
const txTopic = (id, t, sub, guess, secs) => ({ id, t, sub, guess, steps: [], sets: [secs.map(([st, big, sm, list], i) => ({ kind: 'tx', size: i < 3 ? 'card' : 'card', args: { t: st, big, sm, list } }))] });
// 사이트 모습 (구성만 참고: 둥근 모노그램 로고 + 메뉴 줄 · 넓은 배너와 흰 캡션 · 이탤릭 세리프 제목 · 3단 바닥글)
const SITE = { pt: ['P', 'Birthday Party', '#f3d9d4,#f6ead9', '🎈 🕯 🎂'], hd: ['H', 'Decision to Leave', '#c9d3d8,#e9edee', '🌊 ⛰ 🌫'], nl: ['N', 'Netherlands in April', '#f9e2bd,#f4c9c9', '🌷 🚲 🧀'], bb: ['B', 'Bread Library', '#f0dfc5,#e6cda5', '🥐 🥖 📚'], ap: ['A', 'Apple', '#e8e8ed,#f5f5f7', '📈'], ss: ['S', 'Samsung Electronics', '#e8e8ed,#f5f5f7', '📊'], fu: ['F', 'Newlywed Home', '#dfe3d6,#efe9df', '🛋 💡 🪴'] };
// 주제마다 참고한 사이트 구성: ml = 파티 연출 사이트 · wa = 영화 정보 사이트(어두운 톤) · ab = 숙소 찾기 사이트 (구성만, 내용은 내 것)
const SKIN = { hd: 'wa', nl: 'ab', ap: 'fi', ss: 'fi' };
const UI_T = { fi: '기업 정보 사이트 구성', ml: '파티 연출 사이트 구성', wa: '영화 정보 사이트 구성', ab: '숙소 찾기 사이트 구성' };
const Logo = ({ c, name }) => <div className="g11-logo"><i>{c}</i><b>{name}</b></div>;
const HICO = { ap: '📈', ss: '📊', pt: '🎉', hd: '🎬', nl: '🇳🇱', bb: '🥐' };
const BADGE = { kakao: ['K', '#fae100', '#000'], sms: ['✉', '#34c759'], cal: ['8', '#ff3b30'], memo: ['≡', '#ffcc00', '#000'], web: ['W', '#6b2fa0'], xls: ['X', '#1d7a45'], cp: ['C', '#e52528'], ig: ['◎', '#d6249f'], yt: ['▶', '#ff0000'], gg: ['G', '#4285f4'], nv: ['N', '#03c75a'], bl: ['b', '#03c75a'] };
const FP_CHAT = [['수진', '1/8 저녁 7시 어때?'], ['민호', '난 좋아'], ['수진', '성수 파티룸 예약할게'], ['지우', '회비는 얼마야?'], ['수진', '1인 2만원!']];
const FP_FOOD = [['🍗', '치킨너겟 세트', 15900], ['🧀', '미니 치즈 플래터', 12800], ['🍕', '콤비네이션 피자 L', 23900], ['🍤', '매운새우깡 4봉', 6480]];
const fwon = n => n.toLocaleString() + '원';
// 관점 = 필터와 같은 자리에 놓이는 또 하나의 틀: 기사 하나에 관점을 켜고 끔
const HTPL = [{ id: 'sj', pov: true, type: '관점', ico: '👁', t: '스티브 잡스 관점' }, { id: 'nk', pov: true, type: '관점', ico: '👁', t: '느꾸맨 관점' }, ...FILTERS.filter(f => !f.tp)];
const POVS = [{ id: 'sj', t: '스티브 잡스 관점', c: '#1d1d1f', n: ['화면 두 개와 앱 40개는 기능 목록이지 제품이 아니에요. 냉장고에서 사람이 하는 일은 문을 여는 것 하나예요.', '절반만 쓴다면 나머지 절반은 빼야 했어요. 무엇을 넣지 않을지 정하는 게 설계예요.'] }, { id: 'nk', t: '느꾸맨 관점', c: '#b4532a', n: ['앱 40개 중에 내가 진짜 누를 건 몇 개일까. 출시가보다 1년 뒤 중고가가 궁금해요.', '기능을 다 쓰는 사람이 절반이면, 싼 모델을 따로 내주는 게 먼저 아닐까요.'] }];
const NEWS = { k: '테크', h: '새 스마트 냉장고, 화면 2개 · 앱 40개 싣고 출시', d: '2026.12.17', p: ['한 가전 업체가 문에 화면 두 개를 달고 앱 40개를 기본으로 실은 냉장고를 내놨다. 출시가는 489만원이다.', '업체는 “주방의 모든 일을 한곳에서”라고 설명했다. 사전 체험단 조사에서는 기능을 절반 이상 써 본 사람이 18%였다.'] };
const PovPrev = ({ on }) => <div className="g11-fpn"><small>{NEWS.k} · {NEWS.d}</small><h4>{NEWS.h}</h4>{NEWS.p.map((x, i) => <div key={i}><p>{x}</p>{POVS.filter(v => on[v.id]).map(v => <blockquote key={v.id} style={{ '--c': v.c }}><b>{v.t}</b>{v.n[i]}</blockquote>)}</div>)}</div>;
// 필터 미리보기 — 같은 내용이 적용 전/후에 어떻게 달라지는지
const FPrev = ({ id, on }) => {
  if (id === 'spk') return <div className="g11-fpc">{FP_CHAT.filter(c => !on || c[0] === '수진').map((c, i) => <p key={i}><b>{c[0]}</b><span>{c[1]}</span></p>)}</div>;
  if (id === 'cal') return <div className="g11-fpc">{FP_CHAT.slice(0, 3).map((c, i) => <p key={i}><b>{c[0]}</b><span>{on && i === 0 ? <><mark>1/8 저녁 7시</mark> 어때?</> : c[1]}</span></p>)}{on && <div className="cal"><i>8</i><span><b>1월 8일 · 저녁 7시</b>생일파티</span></div>}</div>;
  return <div className="g11-fpf">{id === 'price' && on && <small>10,000원 ~ 16,000원</small>}{FP_FOOD.filter(x => id !== 'price' || !on || (x[2] >= 10000 && x[2] <= 16000)).map(x => <p key={x[1]}><i>{x[0]}</i><span>{x[1]}</span><b>{id === 'per' && on ? '1인 ' + fwon(Math.round(x[2] / 9)) : fwon(x[2])}</b>{id === 'gift' && on && <u>🎁 선물하기</u>}</p>)}</div>;
};
const HOME = ['pt', 'hd', 'nl', 'bb']; // 홈: 생일파티 / 헤어질 결심 / 검색창 / 네덜란드 여행 / 빵서관
const TOPICS = [
  { id: 'pt', t: '1/8 생일파티', sub: `D-${dday()} · 성수 파티룸 · 9명`, guess: PT.intent,
    sets: [[['paid', 'card'], ['date', 'card'], ['room', 'card'], ['todo', 'card'], ['food', 'chip'], ['look', 'chip'], ['chat', 'chip']],
      [['food', 'card'], ['look', 'card'], ['split', 'card'], ['date', 'chip'], ['paid', 'chip'], ['todo', 'chip']],
      [['chat', 'card'], ['count', 'card'], ['todo', 'card'], ['room', 'chip'], ['paid', 'chip']]].map(set => set.map(([kind, size]) => ({ kind, size }))) },
  txTopic('hd', '헤어질 결심', '박찬욱 · 2022', '다시 보기 전에 장면 · 대사 · 음악을 한 화면에서', [
    ['영화', '138분', '박해일 · 탕웨이', [['감독', '박찬욱'], ['개봉', '2022년 6월'], ['수상', '칸 영화제 감독상']]],
    ['대사', '“마침내.”', '', [['“나는요, 완전히 붕괴됐어요.”', '해준'], ['“내가 그렇게 만만합니까?”', '해준'], ['“당신 목소리요.”', '서래']]],
    ['음악', '안개', '정훈희', [['정훈희 · 송창식 ‘안개’', '엔딩 크레디트'], ['말러 교향곡 5번 4악장', '산 장면']]],
    ['다시 보기', '2번 봄', '', [['처음', '2022년 여름 · 극장'], ['두 번째', '지난달 · 집']]],
    ['남겨 둔 것', '3개', '', [['바다 장면의 의미', '메모'], ['서래의 한국어 번역 앱', '메모'], ['각본집 읽기', '할 일']]]]),
  { id: 'ap', co: 'ap', t: '애플 기업분석', sub: 'AAPL · 회계연도 9월 말', guess: '이 회사, 살 만한가', steps: [], search: true, sets: [AP_KINDS.map(kind => ({ kind, size: 'card', args: { co: 'ap' } }))] },
  { id: 'ss', co: 'ss', t: '삼성전자 기업분석', sub: '005930 · 12월 결산', guess: '이 회사, 살 만한가', steps: [], search: true, sets: [AP_KINDS.map(kind => ({ kind, size: 'card', args: { co: 'ss' } }))] },
  routeTopic('nl', '네덜란드 4월 여행', '튤립 개장 기간에 맞춰', [[[2, 'card'], [4, 'card'], [1, 'card'], [0, 'chip'], [3, 'chip']]]),
  txTopic('bb', '빵서관', '빵 하나에 글 하나', '먹어 본 빵을 한 권씩 꽂아 두는 서가', [
    ['최근에 꽂은 빵', '소금빵', '12/15', [['소금빵', '겉은 바삭, 안은 버터 구멍'], ['잠봉뵈르', '바게트와 버터의 비율'], ['크루아상', '결이 27겹']]],
    ['다음에 쓸 빵', '3개', '', [['깜빠뉴', '사워도우 산미 정리'], ['까눌레', '틀 온도 메모'], ['브리오슈', '버터 함량 비교']]],
    ['프랑스 빵 둘러보기', '바게트 트라디시옹', '', [['바게트 트라디시옹', '밀가루 · 물 · 소금 · 효모만'], ['팽 오 쇼콜라', '초콜릿 바통 2개'], ['파리 브레스트', '헤이즐넛 프랄린 크림']]],
    ['쟁여 둔 것', '5개', '', [['성수 빵집 지도', '링크'], ['버터 브랜드 비교 글', '링크'], ['르방 키우기 영상', '영상']]],
    ['서가', '42권', '올해 31권', [['식사빵', '14권'], ['비에누아즈리', '17권'], ['구움과자', '11권']]]]),
  routeTopic('fu', '18평 신혼집 가구', '소파 · 조명부터', [[[0, 'card'], [1, 'card'], [2, 'card'], [3, 'chip']], [[2, 'card'], [1, 'card'], [0, 'chip']]]),
];

export default function Party() {
  const [ti, setTi] = useState(0);
  const [home, setHome] = useState(false); // 홈 화면
  const [hq, setHq] = useState(''); // 홈 검색어
  const [skins, setSkins] = useState(SKIN), [hmenu, setHmenu] = useState(null), [tui, setTui] = useState({}), [made, setMade] = useState([]), [coq, setCoq] = useState(null), [lmenu, setLmenu] = useState(null), [gen, setGen] = useState(null), [hpg, setHpg] = useState(null), [tq, setTq] = useState(''), [cq, setCq] = useState(''), [intent, setIntent] = useState({}), [uim, setUim] = useState(null); // 주제별 UI · 홈 아이콘 우클릭 메뉴
  const [hfi, setHfi] = useState(0), [hfon, setHfon] = useState(true); // 홈에서 고른 폴더
  const T = TOPICS[ti];
  const mk = (x, size = 'card', args = {}) => ({ id: 'p' + Date.now() + Math.random(), size, args: T.co ? { co: T.co, ...args } : args, ...(typeof x === 'string' ? { kind: x } : x) });
  const build = (t, set) => t.sets[set % t.sets.length].map(x => mk(x, x.size));
  const [ps, setPs] = useState(() => build(TOPICS[0], 0));
  const [modal, setModal] = useState(null);
  const [note, setNote] = useState(null);
  const [pin, setPin] = useState(false); // 레일: 무언가를 누르면 열린 채로 — 닫기 버튼으로만 닫힘
  const [fopen, setFopen] = useState(false); // 레일의 필터 목록
  const [fq, setFq] = useState(''); // 레일 검색어
  const [zoom, setZoom] = useState(100); // 전체 화면 배율 (%)
  ZM.v = zoom / 100;
  const [pm, setPm] = useState(null); // 가격 조절 모달 { id }
  const [rg, setRg] = useState(null); // 끌어서 그리는 중인 칸
  const [blank, setBlank] = useState(null); // 놓은 칸 (여기에 바로 타이핑)
  const drag = useRef(null);
  const [fg, setFg] = useState(null); // 끌고 있는 필터 { x, y, f, over }
  const psRef = useRef(null);
  useEffect(() => {
    const box = (d, e) => ({ x: Math.min(d.x, e.clientX), y: Math.min(d.y, e.clientY), w: Math.abs(e.clientX - d.x), h: Math.abs(e.clientY - d.y) });
    const pg = () => document.querySelector('.g11-page').getBoundingClientRect();
    const down = e => {
      if (e.button !== 0 || !e.target.closest) return;
      const t = e.target, pe = t.closest('.g11-p'), fb = t.closest('.g11-subs button.f');
      if (fb) { drag.current = { x: e.clientX, y: e.clientY, on: false, f: FILTERS.find(f => f.id === fb.dataset.f) }; return; } // 필터를 잡아 항목에 끌어다 놓기
      if (pe && !t.closest('button, input, textarea, a, .g11-orig')) { setBlank(null); drag.current = { x: e.clientX, y: e.clientY, on: false, id: pe.dataset.pid }; return; } // 조각을 잡으면 옮기기
      if (t.closest(NODRAW)) { if (!t.closest('.g11-bk')) setBlank(null); return; }
      setBlank(null); drag.current = { x: e.clientX, y: e.clientY, on: false };
    };
    const move = e => {
      const d = drag.current; if (!d) return;
      if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
      getSelection()?.removeAllRanges();
      if (d.f) { d.on = true; d.over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.g11-p')?.dataset.pid || null; setFg({ x: e.clientX, y: e.clientY, f: d.f, over: d.over }); return; }
      if (!d.id) { d.on = true; setRg(box(d, e)); return; }
      if (!d.on) { // 처음 움직일 때: 문서 흐름에 있던 조각들을 지금 자리 그대로 풀어 놓음 (그림판처럼)
        d.on = true; const P = pg(), at = {};
        document.querySelectorAll('.g11-page [data-pid]').forEach(el => { const b = el.getBoundingClientRect(); at[el.dataset.pid] = { x: (b.left - P.left) / ZM.v, y: (b.top - P.top) / ZM.v, w: b.width / ZM.v, free: true }; });
        d.o = at[d.id];
        setPs(o => { const n = o.map(p => (p.box ? p : { ...p, box: at[p.id] })); return [...n.filter(p => p.id !== d.id), ...n.filter(p => p.id === d.id)]; });
      }
      const x = Math.max(0, d.o.x + (e.clientX - d.x) / ZM.v), y = Math.max(0, d.o.y + (e.clientY - d.y) / ZM.v);
      setPs(o => o.map(p => (p.id === d.id ? { ...p, box: { ...p.box, x, y } } : p)));
    };
    const up = e => {
      const d = drag.current; drag.current = null; if (!d?.on || d.id) return;
      if (d.f) { // 놓은 항목에 필터 적용 — 맞는 종류일 때만
        setFg(null); const tp = psRef.current.find(p => p.id === d.over);
        if (d.f.any) { const hit = tp ? [tp] : psRef.current.filter(p => HB_N[p.kind]); if (!hit.length || (tp && !HB_N[tp.kind])) { setNote(`‘${d.f.t}’ 관점은 기업분석 화면에 쓸 수 있어요`); return; } // 조각에 놓으면 그 조각 · 빈 곳에 놓으면 화면 전체
          setPs(o => o.map(p => (hit.some(h => h.id === p.id) ? { ...p, size: p.size === 'chip' ? 'card' : p.size, args: { ...p.args, [d.f.id]: true } } : p))); setNote(`${tp ? KIND[tp.kind].t : '화면 전체'}에 ‘${d.f.alt}’ 적용`); return; }
        if (!tp) return;
        if (![d.f.on, ...(d.f.also || [])].includes(tp.kind)) { setNote(`‘${d.f.t}’ 필터는 ${KIND[d.f.on].t}에 쓸 수 있어요`); return; }
        if (d.f.id === 'price') { setPm({ id: tp.id }); return; } // 가격대는 놓으면 가격 조절부터
        setPs(o => o.map(p => (p.id === tp.id ? { ...p, size: p.size === 'chip' ? 'card' : p.size, args: { ...p.args, ...(d.f.id === 'spk' ? { only: '수진' } : { [d.f.id]: true }) } } : p)));
        setNote(`${KIND[tp.kind].t}에 ‘${d.f.t}’ 적용`); return;
      } setRg(null); setBlank(fit(box(d, e))); };
    addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
    return () => { removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  }, []);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 3500); return () => clearTimeout(t); }, [note]);
  const step = d => { let n = ti; do { n = (n + d + TOPICS.length) % TOPICS.length; } while (TOPICS[n].co && !made.includes(TOPICS[n].id)); return n; }; // 아직 만들지 않은 주제는 건너뜀
  const coOf = w => (/삼성|samsung|005930/i.test(w) ? 'ss' : /애플|apple|aapl/i.test(w) ? 'ap' : null);
  const generate = id => { setCoq(null); [0, 1, 2].forEach(i => setTimeout(() => setGen({ i, id }), i * 1100)); setTimeout(() => { setGen(null); goTopic(TOPICS.findIndex(t => t.id === id)); }, 3300); }; // 새 기업 화면 만들기 — 세 단계를 거쳐 이동
  const other = () => { setHmenu(null); setLmenu(null); setCoq(''); }; // 다른 기업 분석하기 → 기업명 입력 창
  const goTopic = i => { const n = (i + TOPICS.length) % TOPICS.length; if (TOPICS[n].co) setMade(o => (o.includes(TOPICS[n].id) ? o : [...o, TOPICS[n].id])); setHpg(null); setTi(n); setHome(false); setPs(build(TOPICS[n], 0)); };
  const flash = id => { requestAnimationFrame(() => document.querySelector(`[data-pid="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); setPs(o => o.map(x => (x.id === id ? { ...x, flash: true } : x))); setTimeout(() => setPs(o => o.map(x => (x.id === id ? { ...x, flash: false } : x))), 1200); };
  const same = (a, b) => a.kind === b.kind && (a.kind !== 'st' || a.step.id === b.step.id) && !a.vt;
  // 조각 부르기: 이미 있으면 그 조각을 깜빡이고(인자 갱신), 없으면 맨 앞에 그림
  // 조각 부르기. 빈칸에서 불렀으면(box) 그 자리 · 그 크기로 놓음 — orig 면 원래 화면(쿠팡 등)이 그대로 로딩됨
  const summon = (x, args = {}, box, orig) => setPs(o => {
    const want = typeof x === 'string' ? { kind: x } : x;
    if (box) { // 스크롤을 만들지 않음 — 내용이 다 보이게 크기를 다시 맞춤 (그린 칸보다 작아지지는 않고, 화면 폭을 넘지 않게)
      const full = !!(orig && metaOf(want).step), pw = document.querySelector('.g11-page').getBoundingClientRect().width / ZM.v - 56;
      const w = Math.min(pw, Math.max(box.w, full ? 760 : MINW[want.kind] || 320)), x = Math.max(28, Math.min(box.x, pw + 28 - w));
      return [...o, { ...mk(want, full ? 'full' : 'card', args), box: { x, y: box.y, w, free: true, card: true, load: !box.free } }];
    }
    const has = o.find(y => same(y, want) && !y.box);
    if (has) { setTimeout(() => flash(has.id), 0); return o.map(y => (y === has ? { ...y, size: y.size === 'chip' ? 'card' : y.size, args: { ...y.args, ...args } } : y)); }
    const n = mk(want, 'card', args); setTimeout(() => flash(n.id), 0); return [n, ...o];
  });
  const declare = (q0, pov0, box, ctx) => {
    const pm = /\[?([^\s[\]]+?)\]?의 관점에서/.exec(q0), pov = pm && PEOPLE.includes(pm[1]) ? pm[1] : pov0, q = pm ? q0.replace(pm[0], '').trim() || q0 : q0;
    if (/^\s*(next|넥스트|다음)\s*$|다른\s?주제|주제\s?(바꿔|말고)/i.test(q)) { goTopic(step(1)); return; }
    if (/뿌링클|먹방/.test(q) && !/bhc/i.test(q)) { summon('ytm', {}, box); return; } // 모바일 유튜브 페이지
    if (/bhc|비에이치씨/i.test(q)) { summon('bhc', {}, box); return; } // bhc 홈페이지
    if (/필터/.test(q)) { setModal({ q: q.replace(/필터/g, '').trim() }); return; }
    if (/둘러|구경|탐색|심심|서핑/.test(q)) { summon('vy', {}, box); return; }
    if (/인스타|좋아요/.test(q)) { summon('ig', {}, box); return; } // 내가 좋아요 누른 인스타그램 포스트
    if (T.co) { const hit = AP_WORD.find(([, re]) => re.test(q)); if (hit) summon(hit[0], {}, box); else setNote('아직 그릴 수 없는 말이에요'); return; }
    if (T.id !== 'pt') { // 다른 주제: 말에 든 낱말로 그 주제의 재료를 찾아 그림
      const st = T.steps.find(x => q.split(/\s+/).some(w => w.length > 1 && x.a.includes(w)));
      if (st) summon({ kind: 'st', step: st }, {}, box, true); else setNote('아직 그릴 수 없는 말이에요');
      return;
    }
    const cr = ctx && KIND[ctx.kind] ? parse(KIND[ctx.kind].t + ' ' + q, pov) : null; // 조각 위에서 부른 말은 그 조각에 대한 말
    const r = cr?.edit ? cr : parse(q, pov);
    if (!r) { setNote('아직 그릴 수 없는 말이에요'); return; }
    if (r.edit) { // 말로 빼고 넣기 — 원본을 따로 두지 않음: 뺀 건 다시 말하면 돌아옴
      const { kind, part, off, label } = r.edit;
      setPs(o => { const has = o.find(x => x.kind === kind); const base = has || mk(kind); const hide = (base.args.hide || []).filter(h => h !== part); const n = { ...base, size: base.size === 'chip' ? 'card' : base.size, args: { ...base.args, hide: off ? [...hide, part] : hide } }; setTimeout(() => flash(n.id), 0); return has ? o.map(x => (x === has ? n : x)) : [n, ...o]; });
      setNote(`${KIND[kind].t}에서 ‘${label}’ ${off ? '뺐어요' : '다시 넣었어요'}`); return;
    }
    const one = r.kinds.length === 1, plain = !Object.keys(r.args || {}).length && pov === '나'; // 여러 조각이면 문서 흐름에 · 조건 없이 화면을 부른 말이면 원래 화면
    r.kinds.forEach((k, i) => summon(k, { ...(r.args || {}), ...(pov !== '나' ? { pov } : {}) }, one || !box ? box : { x: box.x + (i % 3) * 336, y: box.y + Math.floor(i / 3) * 250, w: 320, free: true, card: true }, plain && /쿠팡|W컨셉|화면|사이트|열어/.test(q)));
  };
  const applyFilter = f => { setModal(null); if ((f.tp || 'pt') !== (T.co ? 'ap' : T.id)) { setNote('이 주제에는 아직 맞는 조각이 없어요'); return; }
    if (f.any) { setPs(o => o.map(p => (HB_N[p.kind] ? { ...p, size: p.size === 'chip' ? 'card' : p.size, args: { ...p.args, [f.id]: true } } : p))); setNote(`화면 전체에 ‘${f.alt}’ 적용`); return; }
    if (f.tp) { const tp = ps.find(p => p.kind === f.on); if (tp) { set(tp.id, { size: tp.size === 'chip' ? 'card' : tp.size, args: { ...tp.args, [f.id]: true } }); flash(tp.id); } else summon(f.on, { [f.id]: true }); setNote(`${KIND[f.on].t}에 ‘${f.t}’ 적용`); return; }
    if (f.id === 'price') { const tp = ps.find(p => p.kind === 'snack') || ps.find(p => p.kind === 'food'); if (tp) setPm({ id: tp.id }); return; }
    const alt = ps.find(p => (f.also || []).includes(p.kind)); // 화면에 파티 스낵이 있으면 거기에
    if (alt) { set(alt.id, { size: alt.size === 'chip' ? 'card' : alt.size, args: { ...alt.args, [f.id]: true } }); flash(alt.id); setNote(`${KIND[alt.kind].t}에 ‘${f.t}’ 적용`); return; } summon(f.on, f.id === 'spk' ? { only: '수진' } : { [f.id]: true }); setNote(`${KIND[f.on].t}에 ‘${f.t}’ 적용`); };
  const found = x => setPs(o => [{ id: 'v' + Date.now(), kind: 'vy', size: 'card', vt: x.t, vwho: `${x.ava} ${x.who}` }, ...o]);
  const sugOf = box => (T.co ? AP_KINDS.filter(k => !ps.some(p => p.kind === k)).slice(0, 2).map(k => ({ t: KIND[k].t, go: () => { setBlank(null); summon(k, {}, box); } })) : T.id === 'pt'
    ? SUGGEST.filter(k => !ps.some(p => p.kind === k && p.size !== 'chip')).slice(0, 2).map(k => ({ t: SUG_T[k] || KIND[k].t, go: () => { setBlank(null); summon(k, k === 'poll' ? { topic: '무엇으로 할까요' } : {}, box, true); } }))
    : T.steps.filter(st => !ps.some(p => p.step?.id === st.id)).slice(0, 2).map(st => ({ t: short(st.a), go: () => { setBlank(null); summon({ kind: 'st', step: st }, {}, box, true); } })));
  psRef.current = ps;
  // 레일 검색 — 이름에 글자가 그대로 든 것: 부를 수 있는 항목 + 필터
  const fword = fq.trim();
  const call = x => { const want = typeof x === 'string' ? { kind: x } : x, has = ps.find(p => same(p, want)); if (has) { flash(has.id); return; } const m = document.querySelector('.g11-main'); summon(want, {}, { x: 40, y: (m.scrollTop + 60) / ZM.v, w: 0 }, want.kind === 'st'); };
  const hits = !fword ? [] : [
    ...(T.co ? AP_KINDS.map(k => ({ key: k, ico: KIND[k].ico, t: KIND[k].t, alt: '', go: () => call(k) })) : T.id === 'pt' ? Object.keys(KIND).filter(k => k !== 'vy' && !AP_KINDS.includes(k)).map(k => ({ key: k, ico: KIND[k].ico, t: KIND[k].t, alt: SUG_T[k] || '', go: () => call(k) })) : T.steps.map(st => ({ key: st.id, ico: SITE_ICO[st.s] || '🌐', t: short(st.a), alt: '', go: () => call({ kind: 'st', step: st }) }))),
    ...FILTERS.filter(f => (f.tp || 'pt') === (T.co ? 'ap' : 'pt')).map(f => ({ key: 'f-' + f.id, ico: f.ico, t: f.t, alt: f.alt || '', f, go: () => applyFilter(f) })),
  ].filter(h => (h.t + ' ' + h.alt).includes(fword));
  const [minH, setMinH] = useState(0);
  useEffect(() => { const P = document.querySelector('.g11-page'), t = P.getBoundingClientRect().top; const h = Math.max(0, ...[...P.querySelectorAll('.g11-p.pl, .g11-p.fr')].map(el => (el.getBoundingClientRect().bottom - t) / ZM.v)) + 80; setMinH(v => (Math.abs(v - h) > 1 ? h : v)); }, [ps, zoom]);
  const set = (id, x) => setPs(o => o.map(p => (p.id === id ? { ...p, ...x } : p)));
  const pieces = useMemo(() => ps.map(p => (p.kind === 'vy' && !p.vt ? { ...p, args: { ...p.args, onPick: found } } : p)), [ps]);
  return (
    <div className={'g11' + (pin ? ' pin' : '')}>
      {/* 왼쪽 레일 (기존 그대로): 홈 · I intention · 01 화면설계 · 02 맥락설계 ⊃ 필터 · 흔적 — 화면은 하나의 맥락만 */}
      <nav className={'mkr g11-mkr' + (pin ? ' pin' : '')} aria-label="생성 단계" onClick={e => { if (e.target.closest('button') && !e.target.closest('.mkr-home, .g11-x')) setPin(true); }}>
        {pin && <button className="g11-x" onClick={() => { setPin(false); setFopen(false); }} title="닫기" aria-label="레일 닫기">‹</button>}
        <button className="mkr-home on" aria-current="page" title="홈" onClick={() => { setHome(true); setBlank(null); }}>
          <span className="n"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M2.5 7.2 8 2.6l5.5 4.6V13a.8.8 0 0 1-.8.8H9.6V10H6.4v3.8H3.3a.8.8 0 0 1-.8-.8V7.2z" /></svg></span>
          <span className="tx"><b>홈</b></span>
        </button>
        {!home && <button className="mkr-brand"><span className="n">I</span><span className="tx"><b>intention</b><small>{intent[T.id] || `${T.t} — ${T.guess}`}</small></span></button>}
        <button><span className="n">01</span><span className="tx"><b>화면설계</b></span></button>
        <button><span className="n">02</span><span className="tx"><b>맥락설계</b></span></button>
        <div className="g11-subs">
          <div className="g11-frow">
            <button onClick={() => setFopen(v => !v)} aria-expanded={fopen}><i>🧩</i>필터</button>
            <input value={fq} onChange={e => setFq(e.target.value)} onFocus={() => setPin(true)} placeholder="검색 생성" spellCheck="false" aria-label="검색"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && hits[0]) { hits[0].go(); setFq(''); } if (e.key === 'Escape') setFq(''); }} />
          </div>
          {/* 검색: 글자가 일치하는 것을 화면에 불러옴 (Enter = 맨 위) · 필터는 끌어다 놓을 수도 있음 */}
          {fword && hits.map(h => <button key={h.key} className="f" data-f={h.f?.id} onClick={() => { h.go(); if (!h.f?.any) setFq(''); }}><i>{h.ico}</i><span>{h.t}</span>{h.f && <em>{h.f.type}</em>}</button>)}
          {fword && !hits.length && <p className="none">일치하는 것이 없어요</p>}
          {!fword && fopen && FILTERS.filter(f => !f.hidden && (f.tp || 'pt') === (T.co ? 'ap' : 'pt')).map(f => <button key={f.id} className="f" data-f={f.id} onClick={() => applyFilter(f)} title={`${KIND[f.on].t}에 적용`}><i>{f.ico}</i><span>{f.t}</span><em className={'t-' + f.type}>{f.type}</em></button>)}
        </div>
      </nav>
      <main className={'g11-main l-grid' + (rg ? ' drawing' : '') + (home ? '' : ' sk-' + (skins[T.id] || 'ml') + (tui[T.id] ? ' ui' : ''))} style={home ? undefined : uiStyle(tui[T.id]) || undefined}>
        {/* 첫 화면도 브라우저 — 주소 줄 + 흰 웹 문서 */}
        <div className="g11-bar">
          <button onClick={() => goTopic(step(-1))} aria-label="이전 주제">‹</button><button onClick={() => goTopic(step(1))} aria-label="다음 주제">›</button>
          <div className="g11-addr"><span>https://blip.me/</span><b>{home ? '' : T.t.replace(/[/\s]+/g, '-')}</b></div>
          <span className="g11-zm"><button onClick={() => setZoom(z => Math.max(50, z - 10))} disabled={zoom <= 50} aria-label="화면 축소" title="축소">−</button><button className="g11-pc" onClick={() => setZoom(100)} title="100%로">{zoom}%</button><button onClick={() => setZoom(z => Math.min(200, z + 10))} disabled={zoom >= 200} aria-label="화면 확대" title="확대">+</button></span>
          <button className="t nx" onClick={() => goTopic(step(1))} title="다른 주제 제안받기">next</button>
        </div>
        <div className={'g11-page' + (home ? ' g11-athome' : '')} style={home ? undefined : { minHeight: minH, zoom: zoom / 100 }}>
          {home ? (() => { // 홈 — 12-14 '폴더 자유 배치' 모양: 위에 검색창 · 캔버스에 폴더 카드 · 오른쪽에 필터 제안(미리보기 · 적용 전/후 · next)
            const word = hq.trim(), list = [...HOME, ...made].map(id => TOPICS.find(t => t.id === id)).filter(t => !word || (t.t + ' ' + t.sub + ' ' + t.guess).includes(word));
            const open = t => goTopic(TOPICS.indexOf(t)), f = HTPL[hfi % HTPL.length];
            return (
              <div className="g11-hm">
                <span className="g11-blob a" /><span className="g11-blob b" />
                <label className="g11-hs"><span>⌕</span><input value={hq} onChange={e => setHq(e.target.value)} spellCheck="false" aria-label="홈 검색" autoFocus
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { if (list[0]) { open(list[0]); setHq(''); } else if (coOf(word)) { setHq(''); e.target.blur(); generate(coOf(word)); } else setNote('일치하는 폴더가 없어요'); } }} /></label>
                <div className="g11-hc">
                  {list.map(t => <button key={t.id} className="g11-app" onClick={() => open(t)} onContextMenu={e => { e.preventDefault(); setHmenu({ id: t.id, x: e.clientX, y: e.clientY }); }}><i style={{ background: `linear-gradient(160deg,${SITE[t.id][2]})` }}>{HICO[t.id]}</i><span>{t.t}</span></button>)}
                  {!list.length && !gen && <p>일치하는 폴더가 없어요</p>}
                  {hmenu && <><div className="g11-hmbg" onPointerDown={() => setHmenu(null)} onContextMenu={e => { e.preventDefault(); setHmenu(null); }} />
                    <div className="g11-hmenu" style={{ left: hmenu.x, top: hmenu.y }}><input className="g11-cmi" value={cq} onChange={e => setCq(e.target.value)} autoFocus spellCheck="false" aria-label="직접 입력" placeholder="직접 입력" onKeyDown={e => { if (e.key === 'Escape') setHmenu(null); if (e.key === 'Enter' && !e.nativeEvent.isComposing && cq.trim()) { const tt = TOPICS.find(x => x.id === hmenu.id), q = cq.trim(); setCq(''); setHmenu(null); setIntent(o => ({ ...o, [tt.id]: `${tt.t} — ${q}` })); open(tt); setNote(`의도 선언 · ${q}`); } }} /><hr />{TOPICS.find(x => x.id === hmenu.id).co && <><button onClick={other}>다른 기업 분석하기</button><hr /></>}<button onClick={() => { setUim({ topic: hmenu.id }); setHmenu(null); }}>UI 변경</button><button onClick={() => { const tt = TOPICS.find(x => x.id === hmenu.id); setHmenu(null); open(tt); setNote(`의도 선언 · ${tt.t}`); }}>의도 선언</button></div></>}
                </div>
                <aside className="g11-hfl">
                  <div className="hd"><small>{f.pov ? 'FILTER · 관점' : 'FILTER'}</small><span className="bt"><button className="shr" onClick={() => { const u = 'https://blip.me/filter/' + f.id; navigator.clipboard?.writeText(u).catch(() => {}); setNote(`‘${f.t}’ 링크를 복사했어요 · ${u}`); }}>share</button><button className="nx" onClick={() => { setHfi(i => i + 1); setHfon(true); }}>next</button></span></div>
                  <h3><i>{f.ico}</i>{f.t}{<button className={'onoff' + (hfon ? ' on' : '')} role="switch" aria-checked={hfon} aria-label={f.t + ' 켜기'} onClick={() => setHfon(v => !v)} />}</h3>
                  <div className="pv" key={f.id + hfon}>{f.pov ? <PovPrev on={{ [f.id]: hfon }} /> : <FPrev id={f.id} on={hfon} />}</div>
                </aside>
              </div>
            );
          })() : <>
            <header className="g11-sh">
              {T.search ? <label className="g11-tsr"><span>⌕</span><input value={tq} onChange={e => setTq(e.target.value)} spellCheck="false" aria-label="이 화면에서 검색" autoFocus onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && tq.trim()) { declare(tq.trim(), '나'); setTq(''); } }} /></label>
                : <div className="g11-pill"><b>{T.t}</b><span>{T.sub}</span><span>{T.guess}</span><i>⌕</i></div>}
              <span className="g11-lg" onContextMenu={T.co ? e => { e.preventDefault(); e.stopPropagation(); setLmenu({ x: e.clientX, y: e.clientY }); } : undefined} onClick={() => { if (hpg) { setHpg(null); setPs(build(T, 0)); } }} style={hpg ? { cursor: 'pointer' } : undefined}><Logo c={SITE[T.id][0]} name={T.t} /></span>
              {!T.co && <nav>{T.id === 'hd' ? HD_NAV.map(([k, t, kinds]) => <a key={k} href={'#' + k} className={hpg === k ? 'on' : ''} onClick={e => { e.preventDefault(); setHpg(k); setPs(kinds.map(x => mk(x, 'card'))); document.querySelector('.g11-main').scrollTop = 0; }}>{t}</a>) : pieces.filter(p => !p.vt && p.kind !== 'vy').slice(0, 6).map(p => <a key={p.id} href={'#' + p.id} onClick={e => { e.preventDefault(); if (p.kind === 'food') summon('shop'); else flash(p.id); }}>{metaOf(p).t}</a>)}</nav>}
            </header>
            {!hpg && <><div className="g11-bn" style={{ '--bn': `linear-gradient(120deg,${SITE[T.id][2]})` }}>
              <span>{SITE[T.id][3]}</span>
              {(skins[T.id] || 'ml') !== 'ml' && <div><h1>{SITE[T.id][1]}</h1><i /><p>{T.t}</p><small>{T.sub}</small></div>}
            </div>
            </>}
            <p className="g11-intro">{hpg ? HD_NAV.find(x => x[0] === hpg)[1] : T.guess}</p>
            <div className="g11-cols">
              <div className="g11-cv">{pieces.filter(p => !p.box).map(p => <Piece key={p.id} p={p} set={x => set(p.id, x)} remove={() => setPs(o => o.filter(y => y.id !== p.id))} over={fg?.over === p.id} onPrice={() => setPm({ id: p.id })} onCtx={(e, part) => setBlank({ ...fit({ x: e.clientX, y: e.clientY, w: 240, h: 36 }), ctx: p.id, part })} />)}</div>
            </div>
            <footer className="g11-ft"><span>{T.t}</span><span>{SITE[T.id][1]}</span><span>{T.sub}</span></footer>
            {pieces.filter(p => p.box).map(p => <Piece key={p.id} p={p} set={x => set(p.id, x)} remove={() => setPs(o => o.filter(y => y.id !== p.id))} over={fg?.over === p.id} onPrice={() => setPm({ id: p.id })} onCtx={(e, part) => setBlank({ ...fit({ x: e.clientX, y: e.clientY, w: 240, h: 36 }), ctx: p.id, part })} />)}
          </>}
        </div>
      </main>
      {fg && <div className="g11-fg" style={{ left: fg.x, top: fg.y }}>{fg.f.ico} {fg.f.t}</div>}
      {rg && <div className="g11-rg" style={{ left: rg.x, top: rg.y, width: rg.w, height: rg.h }} />}
      {blank && (() => {
        const cp = blank.ctx && ps.find(p => p.id === blank.ctx), b0 = boxOf(blank), b = cp ? { x: b0.x + 24, y: b0.y + 48, w: 320, free: true, card: true } : b0; // 조각 위(우클릭)에서 부른 것은 그 옆에 풀어 놓음
        const sug = cp?.kind === 'paid' ? [
          { t: cp.args.table ? '이름으로 보기' : '표로 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, table: !cp.args.table } }); } },
          { t: '안 낸 사람들한테 연락하기', go: () => { setBlank(null); summon('dm', {}, b); } }]
          : cp?.kind === 'ytm' ? (() => { // 댓글 위에서 우클릭하면 '댓글 영역 제거'가 먼저
            const cm = { t: cp.args.noCm ? '댓글 영역 다시 넣기' : '댓글 영역 제거', go: () => { setBlank(null); set(cp.id, { args: { ...cp.args, noCm: !cp.args.noCm } }); } };
            const al = { t: '알고리즘 세팅', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, algoOpen: true } }); } };
            return blank.part === 'cm' ? [cm, al] : [al, cm]; })()
          : cp?.kind === 'afin' ? [
            { t: cp.args.chart ? '표로 보기' : '차트로 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, chart: !cp.args.chart } }); } },
            { t: cp.args.y3 ? '전체 기간 보기' : '최근 3년만 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, y3: !cp.args.y3 } }); } }]
          : cp?.kind === 'aseg' ? [{ t: cp.args.pct ? '금액으로 보기' : '비중(%)으로 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, pct: !cp.args.pct } }); } }]
          : cp?.kind === 'anews' ? AP_POV.map(v => ({ t: `${v.t} ${cp.args[v.id] ? '끄기' : '켜기'}`, go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, [v.id]: !cp.args[v.id] } }); } }))
          : cp?.kind === 'apeer' ? [{ t: '다른 경쟁사와 비교', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, v: ((cp.args.v || 0) + 1) % CO[cp.args.co || 'ap'].peers.length } }); } }]
          : cp?.kind === 'ig' ? [{ t: '다음 포스트', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, v: ((cp.args.v || 0) + 1) % IG.length } }); } }]
          : cp?.kind === 'amemo' ? []
          : cp?.kind === 'room' ? ROOMS.map(r => ({ t: r.q, go: () => { setBlank(null); summon({ kind: 'tx' }, { t: r.q, big: `${r.list.length}곳`, sm: r.sm, list: r.list }, { ...b, w: 360 }); } }))
          : cp?.kind === 'snack' ? [
            { t: cp.args.rate ? '평점 숨기기' : '평점 같이 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, rate: !cp.args.rate } }); } },
            { t: '특정 메뉴만 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, menuOpen: true } }); } }]
          : cp?.kind === 'date' ? [
            { t: cp.args.month ? '시간표로 보기' : '먼슬리 캘린더 형태로 보기', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, month: !cp.args.month } }); } },
            { t: '알림 설정', go: () => { setBlank(null); set(cp.id, { size: 'card', args: { ...cp.args, alarmOpen: true } }); } }]
          : sugOf(b);
        if (cp) { const nm = metaOf(cp).t, close = () => setBlank(null); return <><div className="g11-hmbg" onPointerDown={close} onContextMenu={e => { e.preventDefault(); close(); }} />
          <div className="g11-hmenu" role="menu" style={{ left: Math.min(blank.x, innerWidth - 250), top: Math.min(blank.y, innerHeight - 40 - 30 * (sug.length + 2)) }}>
            <input className="g11-cmi" value={cq} onChange={e => setCq(e.target.value)} autoFocus spellCheck="false" aria-label="직접 입력" placeholder="직접 입력" onKeyDown={e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && !e.nativeEvent.isComposing && cq.trim()) { const q = cq.trim(); setCq(''); close(); declare(q, '나', b, cp); } }} /><hr />
            {sug.map(x => <button key={x.t} role="menuitem" onClick={x.go}>{x.t}</button>)}{sug.length > 0 && <hr />}
            <button role="menuitem" onClick={() => { close(); setUim({ pid: cp.id }); }}>UI 변경</button>
            <button role="menuitem" onClick={() => { close(); setIntent(o => ({ ...o, [T.id]: `${T.t} — ${nm}` })); flash(cp.id); setNote(`의도 선언 · ${nm}`); }}>의도 선언</button>
          </div></>; }
        return <Blank key={blank.x + ',' + blank.y} r={blank} sug={sug} onClose={() => setBlank(null)} onGo={(q, pov) => { setBlank(null); declare(q, pov, b, cp); }} onUi={cp ? () => { setBlank(null); setUim({ pid: cp.id }); } : undefined} />;
      })()}
      {pm && (() => { const tp = ps.find(p => p.id === pm.id); return tp && <PriceModal pr={tp.args.pr} name={KIND[tp.kind].t} onClose={() => setPm(null)} onOk={pr => { setPm(null); set(tp.id, { size: tp.size === 'chip' ? 'card' : tp.size, args: { ...tp.args, pr, h: null, hi: 0 } }); }} />; })()}
      {gen && (() => { const C = CO[TOPICS.find(t => t.id === gen.id).co]; return <div className="g11-gen" role="status"><b>{C.ko} 기업분석</b>{['내 히스토리 불러오는 중', `${C.ko} 기업에 대해 정보 가져오는 중`, '페르소나 파악 중'].map((t, i) => <p key={t} className={i < gen.i ? 'ok' : i === gen.i ? 'on' : ''}><i>{i < gen.i ? '✓' : ''}</i>{t}</p>)}</div>; })()}
      {coq != null && <div className="g11-mb" onClick={() => setCoq(null)}><div className="g11-m g11-um g11-com" onClick={e => e.stopPropagation()}>
        <h3>기업명 입력</h3>
        <input value={coq} onChange={e => setCoq(e.target.value)} autoFocus spellCheck="false" aria-label="기업명" onKeyDown={e => { if (e.key === 'Escape') setCoq(null); if (e.key === 'Enter' && !e.nativeEvent.isComposing && coq.trim()) { const id = coOf(coq); if (id) generate(id); else setNote('아직 준비되지 않은 기업이에요'); } }} />
        <footer><i /><button onClick={() => setCoq(null)}>취소</button><button className="ok" disabled={!coq.trim()} onClick={() => { const id = coOf(coq); if (id) generate(id); else setNote('아직 준비되지 않은 기업이에요'); }}>분석하기</button></footer>
      </div></div>}
      {lmenu && <><div className="g11-hmbg" onPointerDown={() => setLmenu(null)} onContextMenu={e => { e.preventDefault(); setLmenu(null); }} />
        <div className="g11-hmenu" role="menu" style={{ left: lmenu.x, top: lmenu.y }}>
          <input className="g11-cmi" value={cq} onChange={e => setCq(e.target.value)} autoFocus spellCheck="false" aria-label="직접 입력" placeholder="직접 입력" onKeyDown={e => { if (e.key === 'Escape') setLmenu(null); if (e.key === 'Enter' && !e.nativeEvent.isComposing && cq.trim()) { const q = cq.trim(); setCq(''); setLmenu(null); declare(q, '나'); } }} /><hr />
          <button role="menuitem" onClick={other}>다른 기업 분석하기</button><hr />
          <button role="menuitem" onClick={() => { setLmenu(null); setUim({ topic: T.id }); }}>UI 변경</button>
        </div></>}
      {uim && (() => {
        if (uim.topic) { const tt = TOPICS.find(x => x.id === uim.topic); return <UiModal topic name={tt.t} ui={tui[tt.id]} onClose={() => setUim(null)} onOk={u => { setUim(null); setTui(o => ({ ...o, [tt.id]: u || undefined })); const sk = u ? refSkin(u.ref) : SKIN[tt.id] || 'ml'; if (sk) setSkins(o => ({ ...o, [tt.id]: sk })); goTopic(TOPICS.indexOf(tt)); setNote(u ? `${tt.t} · UI를 바꿨어요` : `${tt.t} · UI를 처음으로 돌렸어요`); }} />; }
        const tp = ps.find(p => p.id === uim.pid); return tp && <UiModal name={metaOf(tp).t} ui={tp.ui} onClose={() => setUim(null)} onOk={u => { setUim(null); set(tp.id, { ui: u || undefined }); flash(tp.id); }} />;
      })()}
      {modal && <FilterModal q0={modal.q} onPick={applyFilter} onClose={() => setModal(null)} />}
      {note && <div className="g11-note">{note}</div>}
    </div>
  );
}
