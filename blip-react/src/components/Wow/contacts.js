// 보낼 사람 — 블립은 '담긴 맥락'을 보고 누구에게 보낼지 먼저 제안한다
// 같은 기사라도 옷 얘기를 담았으면 친구·가족·인스타, 젠슨황 의혹을 담았으면 업무 쪽
export const CONTACTS = [
  { name: '지민', ava: '🙋‍♀️', bg: '#ffe1d3', topic: 'fashion', seed: [] },
  { name: '엄마', ava: '👩', bg: '#ffe9f0', topic: 'fashion', seed: [{ me: false, text: '오늘 저녁 먹고 오니?' }],
    reply: [{ text: '어머 원피스 색 예쁘다~ 너한테도 잘 어울리겠네 😊' }] },
  { name: '인스타그램', ava: '📸', bg: 'linear-gradient(45deg, #feda75, #fa7e1e, #d62976, #962fbf)', topic: 'fashion', insta: true, seed: [] },
  { name: '김실장님', ava: '👔', bg: '#e3ecff', topic: 'issue', seed: [{ me: false, text: '내일 오전 회의 자료 준비됐나요?' }],
    reply: [{ text: '확인했습니다. 법무 리스크 쪽은 오후에 따로 정리해서 공유드릴게요.' }] },
  { name: '거래처A', ava: '🏢', bg: '#e6f4ea', topic: 'issue', seed: [{ me: true, text: '다음 주 미팅 일정 확인 부탁드립니다.' }, { me: false, text: '네, 수요일 2시 괜찮습니다.' }],
    reply: [{ text: '자료 감사합니다. 저희 쪽 공급 일정에 영향이 있는지 검토해보겠습니다.' }] },
];
export const contactOf = name => CONTACTS.find(c => c.name === name);

const FASHION = /원피스|재킷|자켓|후드|부츠|옷|의상|패션|코디|사이즈|구매|가격|상품|쇼핑|예쁘|레이스|블루종/;
const ISSUE = /의혹|스파이|청문회|법무|규정|위반|정부|엔비디아|젠슨|메가스피드|트럼프|중국|요구|일자리|리스크/;

// 담긴 맥락으로 주제 판단 → 추천 받는 사람
export function suggestFor(doc) {
  let f = 0, i = 0;
  for (const a of doc?.anchors || []) {
    if (!a.contexts.length) continue;
    const words = [a.label, a.quote, a.desc, ...a.contexts.flatMap(c => [c.text, c.linkTitle, c.linkText])].filter(Boolean).join(' ');
    if (a.type === 'image' && a.label) f += 2; // 옷을 잘라 태그함
    if (FASHION.test(words)) f += 1;
    if (ISSUE.test(words)) i += 1;
    if (a.type === 'text') i += 1; // 기사 본문 구절에 단 맥락
  }
  if (!f && !i) return { topic: null, reason: '담긴 맥락이 아직 없어요', names: CONTACTS.map(c => c.name) };
  // 옷에 대한 맥락이 하나라도 있으면 옷 쪽이 먼저
  return f > 0
    ? { topic: 'fashion', reason: '옷에 대한 맥락을 담았어요 → 같이 옷 보는 사람', names: CONTACTS.filter(c => c.topic === 'fashion').map(c => c.name) }
    : { topic: 'issue', reason: '젠슨황 의혹에 대한 맥락을 담았어요 → 업무로 공유할 사람', names: CONTACTS.filter(c => c.topic === 'issue').map(c => c.name) };
}
