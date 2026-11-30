import { makeLayer } from './apps';

// Design Buttons: DesignBookmark의 Motion 페이지(designbookmark.com/motion) 앞쪽 20개를 그대로 가져온 것 (2026-11-27)
//   각 요소는 원본 소스(motion-src/<id>/) 파일을 public/demo/db/에 받아 두고 iframe으로 실제로 움직이게 띄움
//   15번째 'Command button'만 React 컴포넌트라 파일로 못 받아서, 그다음 순서인 'Springy input'으로 대신함
//   cat = DesignBookmark가 붙인 분류, play = 그쪽에서 쓰는 움직임 종류, ko = 블립 검색용 한 줄 설명
const D = (id, name, cat, play, ko) => ({ id, name, cat, play, ko, src: 'demo/db/' + id + '/index.html', url: 'https://designbookmark.com/motion#db-' + id });
export const DB_ITEMS = [
  D('date-range', 'Date range', 'Inputs', 'loop', '체크인 · 체크아웃 날짜 고르기 달력'),
  D('dust-delete', 'Dust delete', 'Cards', 'loop', '지우면 먼지처럼 흩어지고 되돌리기'),
  D('thinking-sphere', 'Thinking sphere', 'AI', 'loop', 'AI가 생각하는 동안 도는 점 구름'),
  D('cookie-bite', 'Cookie bite', 'Cards', 'loop', '쿠키 동의 토스트'),
  D('storage-meter', 'Storage meter', 'Cards', 'loop', '저장 공간 사용량 막대'),
  D('mention-picker', 'Mention picker', 'Inputs', 'loop', '@로 사람 언급하기'),
  D('invite-people', 'Invite people', 'Inputs', 'loop', '사람 초대 입력'),
  D('focus-mode', 'Focus mode', 'Cards', 'loop', '집중 모드 타이머'),
  D('plan-switch', 'Plan switch', 'Cards', 'loop', '요금제 바꾸기'),
  D('letter-limit', 'Letter limit', 'Inputs', 'loop', '글자 수 제한 입력'),
  D('pull-cord', 'Pull cord', 'Buttons', 'loop', '줄을 당겨 다크 · 라이트 바꾸기'),
  D('morph-tooltip', 'Morph tooltip', 'Navigation', 'loop', '모양이 바뀌며 따라오는 툴팁'),
  D('spring-dropdown', 'Spring dropdown', 'Inputs', 'loop', '튕기듯 열리는 드롭다운'),
  D('file-drop', 'File drop', 'Inputs', 'loop', '파일 끌어다 놓기'),
  D('springy-input', 'Springy input', 'Inputs', 'loop', '커서가 늘어나는 입력칸'),
  D('morph-island', 'Morph island', 'Cards', 'loop', '다이내믹 아일랜드처럼 바뀌는 알림'),
  D('goo-menu', 'Goo menu', 'Buttons', 'tap', '+에서 물방울처럼 퍼지는 메뉴'),
  D('jelly-slider', 'Jelly slider', 'Inputs', 'drag', '젤리처럼 늘어나는 슬라이더'),
  D('hold-button', 'Hold to publish', 'Buttons', 'hold', '꾹 눌러서 발행하기'),
  D('swipe-deck', 'Swipe deck', 'Cards', 'drag', '넘겨서 고르는 카드 더미')
];
export const DB_CATS = ['Inputs', 'Cards', 'Buttons', 'AI', 'Navigation'];
export const DB_PLAYS = [['loop', '자동 재생'], ['tap', '탭'], ['drag', '드래그'], ['hold', '길게 누르기']];

export const DBTN_APP = () => ({
  id: 'dbtn', title: 'Design Buttons', by: 'DesignBookmark', mine: false, color: '#ffffff', web: true,
  tags: '디자인 버튼 모션 컴포넌트 인터랙션 designbookmark motion button',
  layers: [makeLayer('dbook', { app: 'dbtn', title: 'Design Buttons' })]
});

// 내 판에 놓이는 모양 (Remix · ⌘로 찢어 오기): 무대(카드 배경)는 빼고 그 안의 요소만, 그리고 '진짜로 동작하는' 컴포넌트
//   #bare = 배경 투명 · #live = 혼자 도는 데모를 끄고 내가 누르고 쓰는 그대로 반응
//   위에 투명한 덮개(rx-cover): 누른 채 움직이면 = 재배치(움켜쥔 손), 그냥 누르기 · 쓰기는 안의 컴포넌트로 그대로 전달 (DBook.jsx)
export const remixHtml = (item, dark) => `<div class="rx" data-how="${item.id}" style="position:relative"><div class="rx-box" style="width:240px;height:240px;position:relative"><iframe src="${import.meta.env.BASE_URL + item.src}#bare-${dark ? 'dark' : 'light'}-live" title="${item.name}" allowtransparency="true" style="position:absolute;left:50%;top:50%;width:400px;height:400px;border:0;background:transparent;transform:translate(-50%,-50%) scale(.6)"></iframe><div class="rx-cover"></div></div></div>`;
export const remixPiece = (item, dark) => ({ kind: 'comp', html: remixHtml(item, dark), text: item.name, bare: true, scale: 1 }); // 이름 · 출처 점 없이
