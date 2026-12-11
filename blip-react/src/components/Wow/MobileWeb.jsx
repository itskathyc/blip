// 소비자 모바일 · 지구본 = 레거시 웹 (버전4 빵마켓 — 마켓컬리 상품 상세 참고 — 의 모바일 버전 · 시연)
// 생산자 화면에서 하던 액션 그대로: 아래 구매 버튼 그룹을 꾹 누르면 '컴포넌트 교체'로 내 세트로 바꿀 수 있음
import { useEffect, useRef, useState } from 'react';
import './MobileWeb.css';

const NAME = '프랑스 밀 바게트 키트';
const PRICE = 18900;
const won = n => n.toLocaleString('ko-KR') + '원';

export default function MobileWeb({ onBack, onToast }) {
  const [mine, setMine] = useState(() => { try { return localStorage.getItem('blip.mw.swap') === '1'; } catch { return false; } });
  const [sheet, setSheet] = useState(null); // 'swap' | 'gift' | 'pay'
  const [qty, setQty] = useState(1);
  useEffect(() => { try { localStorage.setItem('blip.mw.swap', mine ? '1' : '0'); } catch { /* 저장 못 해도 됨 */ } }, [mine]);
  // 꾹 누르기(0.45초) = 데스크톱의 우클릭 '컴포넌트 교체'
  const hold = useRef(null);
  const down = () => { hold.current = setTimeout(() => { hold.current = 'fired'; setSheet('swap'); }, 450); };
  const up = () => { if (hold.current !== 'fired') clearTimeout(hold.current); hold.current = null; };
  return (
    <div className="mw">
      <header className="mw-top">
        <button onClick={onBack} aria-label="피드로">‹</button>
        <span className="mw-url">bread-market.com/product/바게트-키트</span>
        <em className="mw-demo">시연용 가짜 쇼핑몰</em>
      </header>
      <div className="mw-body">
        <div className="mw-fig"><span>🥖</span><small>르뺑 베이커리 › 모든 빵의 본질을 탐구하는</small></div>
        <div className="mw-info">
          <small className="mw-brand">새벽배송 · 르뺑 베이커리 <i>후기 1,204건</i></small>
          <h2>[르뺑 베이커리] {NAME}</h2>
          <span className="mw-rate">★ 4.8 <i>잘 만들어진 바게트의 표본</i></span>
          <b className="mw-price">{won(PRICE)}</b>
          <dl className="mw-rows">
            <div><dt>배송</dt><dd>새벽배송 · 내일 아침</dd></div>
            <div><dt>배송비</dt><dd>3,000원 (4만원 이상 무료)</dd></div>
            <div><dt>포장</dt><dd>상온 (종이포장)</dd></div>
          </dl>
          <div className="mw-qty"><span>수량</span><button onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="수량 줄이기">−</button><b>{qty}</b><button onClick={() => setQty(q => q + 1)} aria-label="수량 늘리기">＋</button><em>총 {won(PRICE * qty)}</em></div>
        </div>
      </div>
      {/* 구매 버튼 그룹 — 꾹 누르면 컴포넌트 교체 (생산자 화면과 같은 액션) */}
      <div className={'mw-acts' + (mine ? ' mine' : '')} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onContextMenu={e => { e.preventDefault(); setSheet('swap'); }}
        title="꾹 누르면 이 자리를 내 컴포넌트로 바꿀 수 있어요">
        <button className="mw-sq" onClick={() => onToast?.(mine ? '찜 서랍 ‘다음에 살 빵’에 담았어요 (시연)' : '찜 목록에 담았어요 (시연)')} aria-label="찜">♡</button>
        {mine ? (
          <>
            <button className="mw-gift" onClick={() => setSheet('gift')}>🎁 선물하기</button>
            <button className="mw-buy" onClick={() => setSheet('pay')}>바로구매</button>
          </>
        ) : (
          <>
            <button className="mw-sq" onClick={() => onToast?.('레거시 버튼이에요 — 꾹 누르면 내 세트로 바꿔요')} aria-label="재입고 알림">🔔</button>
            <button className="mw-legacy" onClick={() => onToast?.('레거시 버튼이에요 — 꾹 누르면 내 세트로 바꿔요')}>🛒 장바구니 담기</button>
          </>
        )}
      </div>
      <p className="mw-hint">버튼 그룹을 <b>꾹</b> 누르면 바꿀 수 있어요 — 생산자 화면에서 만든 그 동작</p>

      {sheet === 'swap' && (
        <div className="mw-dim" onClick={e => { if (e.target === e.currentTarget) setSheet(null); }}>
          <div className="mw-sheet">
            <b>🔌 컴포넌트 교체</b><small>하트 · 알림 · 장바구니 그룹</small>
            <label className="mw-radio"><input type="radio" name="mw-swap" checked={!mine} onChange={() => { setMine(false); setSheet(null); }} />원래 버튼 그룹<small>♡ · 🔔 · 장바구니 담기</small></label>
            <label className="mw-radio"><input type="radio" name="mw-swap" checked={mine} onChange={() => { setMine(true); setSheet(null); dispatchEvent(new CustomEvent('blip:act', { detail: { label: '컴포넌트 교체 · 구매 버튼 그룹 → 내 구매버튼 세트 (모바일)', kind: 'make', ctx: 'life' } })); }} />내 구매버튼 세트<small>🎁 선물하기 · 바로구매 — 생산자 화면에서 만든 세트 (시연)</small></label>
            <button className="mw-close" onClick={() => setSheet(null)}>닫기</button>
          </div>
        </div>
      )}
      {sheet === 'gift' && (
        <div className="mw-dim" onClick={e => { if (e.target === e.currentTarget) setSheet(null); }}>
          <div className="mw-sheet">
            <b>🎁 선물하기 — {NAME}</b>
            <span className="mw-krow">받는 곳 — 내가 정한 디폴트<b>느꾸맨 집 — 서울 마포구 성미산로 12</b></span>
            <button className="mw-go" onClick={() => { onToast?.('선물 주문 완료 — 느꾸맨 집으로 (시연)'); setSheet(null); }}>선물 보내기</button>
          </div>
        </div>
      )}
      {sheet === 'pay' && (
        <div className="mw-dim" onClick={e => { if (e.target === e.currentTarget) setSheet(null); }}>
          <div className="mw-sheet">
            <b>바로구매 — {NAME}</b>
            <span className="mw-krow">상품금액<b>{won(PRICE * qty)}</b></span>
            <span className="mw-krow">결제수단 — 내가 정한 기본<b>현대카드</b></span>
            <span className="mw-limit">한도 1회 100,000원 — 넘으면 물어봐요</span>
            <button className="mw-go" onClick={() => { onToast?.('결제 완료 — 현대카드 (시연)'); setSheet(null); }}>{won(PRICE * qty)} 결제</button>
          </div>
        </div>
      )}
    </div>
  );
}
