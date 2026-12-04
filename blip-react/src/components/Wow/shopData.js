// 피드 두 번째 글 '가구 쇼핑' — 실제 쇼핑몰 모바일 화면을 본떠 블립 안에서 그대로 보기 (로컬 데모 전용)
// 상품 이름 · 가격은 2026-12-04에 각 사이트에서 가져온 값, 사진은 public/wow-demo/shop/
const img = f => `${import.meta.env.BASE_URL}wow-demo/shop/${f}`;

export const ALLOSO = {
  host: 'alloso.co.kr', url: 'https://www.alloso.co.kr/product/list?categoryNo=1', hero: img('hero.jpg'),
  items: [
    ['a0', 'DIDIM 디딤 4모듈 라운지 프리미엄 패브릭ㅣ스칼렛', 6130000],
    ['a1', 'SATI 사티 베베 1인 에센셜 레더ㅣ클레아', 310000],
    ['a2', 'CARPONE 카포네 슬림 4인 에센셜 패브릭ㅣ노르딕', 2870000],
    ['a3', 'CARPONE 카포네 슬림 4인 프리미엄 패브릭ㅣ루소', 3490000],
    ['a4', 'DIDIM 디딤 4인 디자인 패브릭ㅣ릴레이트', 5680000],
    ['a5', 'DIDIM 디딤 3인 디자인 패브릭ㅣ릴레이트', 3990000],
    ['a6', 'SATI 사티 큐브 1인 스위블 프리미엄 패브릭ㅣ스칼렛', 2160000],
    ['a7', 'SATI 사티 큐브 1인 스위블 디자인 패브릭ㅣ부클레', 1900000],
    ['a8', 'MOUVE 모브 푸프 에센셜 패브릭ㅣ노르딕', 250000],
    ['a9', 'BONUM 보눔 오픈베이스 3인 디자인 패브릭ㅣ릴레이트', 3570000],
    ['a10', 'BONUM 보눔 3인 디자인 패브릭ㅣ릴레이트', 3320000],
    ['a11', 'SATI 사티 오토만 디자인 패브릭ㅣ릴레이트', 670000],
  ].map(([id, name, price]) => ({ id, shop: 'Alloso', name, price, img: img(id + '.png') })),
};

export const GLOBIAN = {
  host: 'globian.co.kr', url: 'https://globian.co.kr/category/louispoulsen/609/',
  cats: ['펜던트', '테이블램프', '플로어램프', '벽등', '포터블램프', '샹들리에', '실외등'],
  prices: [['~ 500,000원', 0, 500000], ['500,000원 ~ 1,000,000원', 500000, 1000000], ['1,000,000원 ~', 1000000, Infinity]],
  // 처음부터 골라져 있는 조건
  pre: { cat: '샹들리에', price: 1 },
  items: [
    ['g0', '루이스폴센 PH 1-1 샹들리에 3등 Centenary Edition', 'Ø 52.7x H 34.4cm', 6147000, 5840000],
    ['g1', '루이스폴센 PH 1-1 샹들리에 6등 Centenary Edition', 'Ø 60.6x H 34.4cm', 11064000, 10511000],
    ['g2', '루이스폴센 PH 1-1 샹들리에 9등 Centenary Edition', 'Ø 71.6x H 44.1cm', 15982000, 15183000],
  ].map(([id, name, size, was, price]) => ({ id, shop: 'GLOBIAN', cat: '샹들리에', name, size, was, price, img: img(id + '.jpg') })),
};

export const ALL = [...ALLOSO.items, ...GLOBIAN.items];
export const won = n => n.toLocaleString('ko-KR');
// 표지 짜깁기에 쓸 쇼파 5개
export const COVER = ['a0', 'a2', 'a6', 'a9', 'a7'].map(id => ALLOSO.items.find(x => x.id === id).img);
