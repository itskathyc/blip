// 아래 히스토리(트레일)에 내 행동 한 줄을 남김 — 왼쪽 디깅이든 오른쪽 제작이든 같은 트리로그로
//   label은 '무엇 · 값' 꼴이면 카드 안에서 [무엇 | 값] 줄로 보임
export const track = (label, kind = 'act', extra = {}) =>
  dispatchEvent(new CustomEvent('blip:act', { detail: { label, kind, ...extra } }));
