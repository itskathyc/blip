// 수능날 아침 옷 고르기 (무신사 앱처럼): 날짜 · 지역을 넣으면 그 아래에 LookA~D 코디 — 한 줄에 겉옷 · 기본옷 · (하의) · 신발
// 상품 사진 · 브랜드 · 이름 · 값은 사용자가 준 무신사 화면 캡처 그대로 (2026-11-24). 데모라 조합은 아무렇게나
const img = n => import.meta.env.BASE_URL + 'demo/look/' + n + '.jpg';
export const PRODUCTS = {
  p01: { brand: '스파오', name: '[산리오캐릭터즈] 라운드넥 파자마(Red)_SPPPG4VU13', price: '49,900원' },
  p02: { brand: '로라로라', name: 'HOODIE MUSTANG MINT BEIGE', sale: '30%', price: '230,300원' },
  p03: { brand: '트릴리온', name: '하이넥 빈티지 레더 무스탕 자켓_2color', sale: '31%', price: '79,800원' },
  p04: { brand: '트릴리온', name: '에이비에이터 B-3 무스탕 자켓_3color', sale: '23%', price: '99,000원' },
  p05: { brand: '로라로라', name: 'PUFFER DOWN JUMPER BLACK', sale: '28%', price: '258,480원' },
  p06: { brand: '프리즘웍스', name: 'ANDES FLEECE JACKET _ OLIVE', sale: '23%', price: '68,090원' },
  p07: { brand: '위더로드', name: 'WTRD8301 벨 사이드 지퍼 폴디드 부츠 블랙', sale: '35%', price: '116,350원' },
  p08: { brand: '뉴발란스', name: 'NBPDGF056C / U204L9G0 (CHARCOAL)', price: '159,000원' },
  p09: { brand: '뉴발란스', name: 'NBNPG4W022 / WOMEN 플라잉 셔링 세미크롭 헤비다운 (L/BLUE)', price: '329,000원' },
  p10: { brand: '틸아이다이', name: 'Wool 100 handmade quilting coat [TIWT05CT03]_Charcoal', sale: '33%', price: '299,040원' },
  p11: { brand: '엑스톤즈', name: 'XJ147 워싱 코튼 퀼팅 패디드 후드 봄버 자켓 (CHARCOAL)', sale: '46%', price: '91,260원' },
  p12: { brand: '뉴발란스', name: 'NBRJGF030A / Winter Rover / SD2520BE (BEIGE)', price: '169,000원' },
  p13: { brand: '디스커버리 익스페디션', name: '유니 에어웰 웰니스 숏패딩 (D/GREY)', price: '339,000원' },
  p14: { brand: '케이투', name: '시그니처 스노우퀸 도로시 W_Black_KWW26570Z1', sale: '12%', price: '439,000원' },
  p15: { brand: '코오롱스포츠', name: 'UL 후드 헤비 다운 재킷 JWJDW26311BLK', price: '690,000원' },
  p16: { brand: '시에라디자인', name: '문로버 코듀라 구스다운 후드자켓 BLACK', sale: '10%', price: '539,100원' },
  p17: { brand: '코닥', name: '브라우니 숏 다운 자켓 BROWN', sale: '10%', price: '341,100원' },
  p18: { brand: '아이더', name: 'POP ON UNI 롱 다운 자켓_Charcoal_DUW26595C8', sale: '58%', price: '202,300원' },
  p19: { brand: '어그', name: '[WOMEN] 클래식 울트라 미니 플랫폼 - 체스넛 / 1135092-CHE', price: '278,000원' },
  p20: { brand: '제너럴아이디어', name: '울 노르딕 더플 가디건 [RED] / GF8LKC550', sale: '70%', price: '30,080원' },
  p21: { brand: '레터프롬문', name: '시프네 더블 버튼 퍼 자켓 ( 아이보리 )', sale: '34%', price: '146,300원' },
  p22: { brand: '에스피오나지', name: 'ECWCS Level 7 Parka Grey Olive', sale: '25%', price: '210,500원' },
  p23: { brand: '아디다스', name: '와플 클래식 트랙탑 - 원더화이트 / KQ6864', sale: '16%', price: '108,990원' },
  p24: { brand: '하이스쿨디스코', name: '소프트 스모크 스커트_차콜', sale: '32%', price: '42,240원' },
  p25: { brand: '어반드레스', name: 'Accord Pleats Skirt BLACK', sale: '42%', price: '50,310원' },
  p26: { brand: '일리고', name: '보우 러플 미디 스커트 차콜', sale: '44%', price: '57,400원' }
};
Object.entries(PRODUCTS).forEach(([k, p]) => { p.id = k; p.img = img(k); });

// 내 옷장에 있다고 가정하는 것들 (데모): 가격과 함께 '내 옷장에 있음' 표시
['p01', 'p08', 'p23', 'p24', 'p12'].forEach(k => { PRODUCTS[k].owned = true; });

// 그날 날씨 · 내 몸 (데모 값): 날짜 · 지역 아래에 함께 보여 줌
export const WEATHER = { temp: '아침 -2° · 낮 7°', wind: '바람 조금 (2m/s)', cold: '추위 많이 타는 편' };

// 코디 4벌 (데모: 조합은 신경 쓰지 않음)
export const LOOKS = [
  { name: 'Look A', parts: '가디건 + 티셔츠 + 바지 + 신발', items: ['p20', 'p23', 'p01', 'p08'] },
  { name: 'Look B', parts: '코트 + 티셔츠 + 치마 + 부츠', items: ['p10', 'p23', 'p25', 'p07'] },
  { name: 'Look C', parts: '겉옷 + 기본옷 + 신발', items: ['p13', 'p26', 'p19', 'p04'] },
  { name: 'Look D', parts: '겉옷 + 기본옷 + 신발', items: ['p21', 'p24', 'p12', 'p17'] }
];
