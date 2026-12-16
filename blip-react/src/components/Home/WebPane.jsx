// '웹에서 찾기' 패널 — 버전4 레거시 웹(Glass)이 통째로 열리고, 보고 있는 화면째로 맥락에 들어감
// 홈(A′ 오른쪽 패널)과 만들기 화면 [00 맥락] 칸의 소스 폴더가 같이 씀 · 시연
import { useEffect, useRef, useState } from 'react';
import Glass from '../Glass/Glass';

const G4_PAGE = { shop: ['web', '빵마켓 — 르뺑 베이커리 바게트 키트'], yt: ['yt', 'YouTube에서 보던 화면'], gg: ['gg', 'Google 검색 화면'] };
const G4W = 1120; // 레거시 웹이 그려지는 가상 데스크톱 폭

export default function WebPane({ onPut }) {
  const [pg, setPg] = useState(null); // Glass가 blip:g4nav로 알려주는 지금 보는 곳
  const host = useRef(null);
  useEffect(() => { const f = e => setPg(e.detail.page); addEventListener('blip:g4nav', f); return () => removeEventListener('blip:g4nav', f); }, []);
  // 비율 최적화: 패널 폭에 맞춰 데스크톱 화면 전체를 축소해 담음 (잘라서 스크롤 X)
  useEffect(() => {
    const el = host.current; if (!el) return;
    const fit = () => {
      if (!el.clientWidth) return; // 폴더 최소화(display:none) 중엔 재지 않음
      const k = Math.min(1, el.clientWidth / G4W);
      el.style.setProperty('--g4w', G4W + 'px');
      el.style.setProperty('--g4k', k);
      el.style.setProperty('--g4h', Math.round(el.clientHeight / k) + 'px');
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const hit = G4_PAGE[pg];
  return (
    <div className="g5-srcpane g5-webp">
      {/* '✕ 맥락으로' 버튼 없음 (12-14) — 닫기·최소화는 폴더 탭 줄에서 */}
      <div className="g5-g4host" ref={host}><Glass /></div>
      <div className="g5-putbar">
        <span>{hit ? `보고 있는 화면 — ${hit[1]}` : ''}</span>
        <button className="g5-put" disabled={!hit} onClick={() => hit && onPut({ id: 'w' + Date.now(), s: hit[0], a: hit[1], d: '웹에서 찾음 · 레거시 웹' })}>⤵ 이 자리에 넣기</button>
      </div>
    </div>
  );
}
