import { makeLayer } from './apps';

// '지도'라고만 빈칸 선언하면 왼쪽에 열리는 콘텐츠: 지도 컴포넌트 진열대 (무신사 앱처럼)
//   세 갈래 — 지도 삽입 API(실제로 움직이는 지도) · 지도 이미지(실제 경계선 SVG) · [지역명] 지도(빈칸에 지역을 쓰면 그 지도)
//   모든 상품 = 오른쪽 판으로 '담기'하면 진짜로 동작하는 컴포넌트 (Design Buttons와 같은 방식: blip:remixel)
//   값 자리엔 지어낸 가격 대신 실제로 쓰는 조건만 (키 없이 · 무료 · 블립)
const P = (id, cat, brand, name, src, note) => ({ id, cat, brand, name, src: 'demo/maps/' + src, note });
export const MAP_ITEMS = [
  P('osm', 'api', 'OpenStreetMap', '기본 지도 임베드', 'osm.html?l=mapnik', '키 없이 · 무료'),
  P('google', 'api', 'Google 지도', '장소 이름으로 찾는 지도', 'google.html?q=' + encodeURIComponent('연남동'), '키 없이'),
  P('osm-cycle', 'api', 'OpenStreetMap', '자전거 길 지도', 'osm.html?l=cyclemap', '키 없이 · 무료'),
  P('osm-transport', 'api', 'OpenStreetMap', '대중교통 지도', 'osm.html?l=transportmap', '키 없이 · 무료'),
  P('france', 'img', '블립', '프랑스 지도', 'france.html', '실제 경계선'),
  P('paris', 'img', '블립', '파리 20구 지도', 'paris.html', '실제 경계선'),
  P('france-ink', 'img', '블립', '프랑스 지도 · 실루엣', 'france-ink.html', '실제 경계선'),
  P('region', 'tpl', '블립', '[지역명] 지도', 'region.html', '빈칸에 지역을 쓰면')
];
export const MAP_TABS = [['all', '전체'], ['api', '지도 삽입 API'], ['img', '지도 이미지'], ['tpl', '[지역명] 지도']];
export const isMapShop = q => /^\s*지도\s*$/.test(q || '');
export const MAPSHOP_APP = id => ({
  id, title: '지도', by: '블립', mine: false, color: '#ffffff', web: true, tags: '지도 지도 삽입 API 지도 이미지 지역 지도 컴포넌트',
  layers: [makeLayer('mapshop', { app: id })]
});
