// 버전 4 · 가짜 쇼핑몰 '빵마켓' (시연 — 실제 상품 · 가격 아님, 레이아웃은 마켓컬리 상품 상세 참고)
// 하단 ♡ · 🔔 · 장바구니 담기 그룹이 레거시 자리. 우클릭 → '컴포넌트 교체' → 라디오로 내 세트를 고르면
// 그 자리가 통째로 교체되고, 설계값(선물 디폴트 주소 · 주소 불러오기 · 카드 · 한도 · 찜 서랍)이 그대로 작동한다.
import { useState } from 'react';

const NAME = '프랑스 밀 바게트 키트';
const PRICE = 18900;
const won = n => n.toLocaleString('ko-KR') + '원';

/* 내가 만들어 새로 넣은 버튼이 '불러오는' 내용 (시연 데이터) */
const FEAT_INFO = {
  '할인가능한 방법 알아보기': [['쿠폰', '첫구매 쿠폰 10% → 17,010원'], ['앱', '앱 전용가 — 오늘 15% → 16,065원'], ['배송', '40,000원 이상 담으면 배송비 무료']],
  '브랜드 대표 인터뷰 보러가기': [['영상', '르뺑 베이커리 대표 — ‘72시간 저온 발효 이야기’'], ['글', '이 바게트 키트를 만든 이유']],
  '리뷰 사진만 모아보기': [['사진', '사진 후기 128장 — 글 없이 사진만 한눈에']],
  '원재료 · 알레르기 한눈에': [['정보', '프랑스산 밀가루 · 천일염 · 르방'], ['주의', '밀 함유 — 견과류 시설 공유']],
  '재구매 주기 알림 받기': [['알림', '지난 주문 간격 평균 12일'], ['버튼', '12일마다 알림 받기']],
};

export default function Shop(props) {
  const { set, applied, feats = [], mySearch, say } = props;
  const Slot = props.Slot;
  const [sheet, setSheet] = useState(null); // null | 'gift' | 'pay'
  const [feat, setFeat] = useState(null); // 눌러서 불러온 내 버튼
  const [addr, setAddr] = useState(set?.g?.addr || '');
  const [qty, setQty] = useState(1);
  const fake = () => say('시연용 가짜 쇼핑몰이에요 — 아래 버튼 그룹을 봐 주세요');
  const legacy = () => say('레거시 버튼 그룹이에요 — 우클릭 → 컴포넌트 교체로 내 세트로 바꿔 보세요');
  const heart = () => {
    if (applied && set?.h?.mode === 'custom') say('찜 서랍 ‘다음에 살 빵’에 담았어요 — 내가 정한 찜 동작 (시연)');
    else say('찜 목록에 담았어요 (시연)');
  };

  return (
    <div className="g4s">
      <div className="g4s-head">
        <b className="g4s-logo">빵마켓</b>
        <nav className="g4s-nav" aria-label="카테고리">
          {['카테고리', '베스트', '세일', '식빵·모닝빵', '간식빵', '특가/혜택'].map(t => <button key={t} onClick={fake}>{t}</button>)}
        </nav>
        <div className={'g4s-search' + (mySearch ? ' mine' : '')}>
          {mySearch && <span className="g4-sbm"><i>🔍</i>{mySearch.name}</span>}
          <input placeholder="검색어를 입력해주세요" spellCheck="false" aria-label="빵마켓 검색"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) fake(); }} />
        </div>
        <span className="g4s-ico" title="찜">♡</span>
        <span className="g4s-ico" title="장바구니">🛒</span>
      </div>

      <div className="g4s-body">
        <div className="g4s-fig">
          <span className="g4s-ph" aria-hidden="true">🥖</span>
          <span className="g4s-seller">르뺑 베이커리 › <i>모든 빵의 본질을 탐구하는</i></span>
        </div>
        <div className="g4s-info">
          <small className="g4s-brand">새벽배송 · 르뺑 베이커리 <i className="g4s-rev">후기 1,204건</i></small>
          <h1>[르뺑 베이커리] {NAME}</h1>
          <Slot id="shop-rate" label="별점 줄"><span className="g4s-rate">★ 4.8 <i>잘 만들어진 바게트의 표본</i></span></Slot>
          <b className="g4s-price">{won(PRICE)}</b>
          {feats.length > 0 && (
            <div className="g4s-feats">
              {feats.map(f => <button key={f.id} className="g4s-featb" onClick={() => setFeat(f.name)}>✦ {f.name}</button>)}
            </div>
          )}
          <dl className="g4s-rows">
            <div><dt>배송</dt><dd>새벽배송 · 내일 아침<small>23시 전 주문 시 내일 아침 7시 전 도착</small></dd></div>
            <Slot id="shop-ship" label="배송비"><div><dt>배송비</dt><dd>3,000원 (4만원 이상 무료)</dd></div></Slot>
            <div><dt>포장타입</dt><dd>상온 (종이포장)</dd></div>
          </dl>
          <div className="g4s-pick">
            <span>[르뺑 베이커리] {NAME}</span>
            <span className="g4s-qty"><button aria-label="수량 줄이기" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button><b>{qty}</b><button aria-label="수량 늘리기" onClick={() => setQty(q => q + 1)}>＋</button></span>
          </div>
          <span className="g4s-total">총 상품금액 <b>{won(PRICE * qty)}</b></span>

          {applied && set ? (
            /* 내 구매버튼 세트 — 자리 · 기능은 그대로, 껍데기와 흐름만 내 것 */
            <Slot id="shop-buy" label="하트 · 알림 · 장바구니 그룹">
              <div className="g4s-acts mine">
                <button className="g4s-sq" onClick={heart} aria-label="찜">♡</button>
                <button className="g4f-btn ol" style={{ borderColor: set.gift.c, color: set.gift.c, borderRadius: set.gift.r }} onClick={() => setSheet('gift')}>🎁 {set.gift.t}</button>
                <button className="g4f-btn" style={{ background: set.buy.c, borderRadius: set.buy.r }} onClick={() => setSheet('pay')}>{set.buy.t}</button>
              </div>
            </Slot>
          ) : (
            /* 레거시 그룹: ♡ · 🔔 · 장바구니 담기 — 우클릭하면 맨 아래 '컴포넌트 교체' */
            <Slot id="shop-buy" label="하트 · 알림 · 장바구니 그룹">
              <div className="g4s-acts">
                <button className="g4s-sq" onClick={heart} aria-label="찜">♡</button>
                <button className="g4s-sq" onClick={legacy} aria-label="재입고 알림">🔔</button>
                <button className="g4s-legacy dark" onClick={legacy}>🛒 장바구니 담기</button>
              </div>
            </Slot>
          )}
        </div>
      </div>

      {feat && (
        <div className="g4s-dim" onClick={e => { if (e.target === e.currentTarget) setFeat(null); }}>
          <div className="g4s-sheet">
            <b>✦ {feat}</b>
            <span className="g4f-ui">
              {(FEAT_INFO[feat] || [['정보', '내가 정의한 내용이 여기 불려와요']]).map(([k, v]) => (
                <span key={v} className="g4f-part"><i>{k}</i>{v}</span>
              ))}
            </span>
            <small className="g4c-demo">내가 만들어 새로 넣은 버튼 — 시연 데이터</small>
            <button className="g4c-make sm" onClick={() => setFeat(null)}>닫기</button>
          </div>
        </div>
      )}
      {sheet === 'gift' && set && (
        <div className="g4s-dim" onClick={e => { if (e.target === e.currentTarget) setSheet(null); }}>
          <div className="g4s-sheet">
            <b>🎁 {set.gift.t} — {NAME}</b>
            {set.g.mode === 'custom' ? (
              <>
                <span className="g4c-k">받는 곳 — 내가 정한 디폴트</span>
                <input value={addr} spellCheck="false" aria-label="받는 곳 주소" onChange={e => setAddr(e.target.value)} placeholder="주소를 적어 주세요" />
                {set.g.loadBtn && <button className="g4-ch sm" onClick={() => { setAddr(set.g.addr || '느꾸맨 집 — 서울 마포구 성미산로 12'); say('주소록에서 불러왔어요 (시연)'); }}>주소 불러오기</button>}
              </>
            ) : (
              <>
                <span className="g4c-k">기본 설정 — 받는 사람 고르기</span>
                <span className="g4f-ui"><span className="g4f-part"><i>목록</i>받는 사람 고르기</span><span className="g4f-part"><i>버튼</i>대화방 멤버 중 선택</span></span>
              </>
            )}
            <button className="g4c-make sm" onClick={() => { say(`선물 주문 완료 — ${set.g.mode === 'custom' ? (addr.trim() || '주소 미입력') : '고른 친구'}에게 (시연)`); setSheet(null); }}>선물 보내기</button>
          </div>
        </div>
      )}
      {sheet === 'pay' && set && (
        <div className="g4s-dim" onClick={e => { if (e.target === e.currentTarget) setSheet(null); }}>
          <div className="g4s-sheet">
            <b>{set.buy.t} — {NAME}</b>
            <span className="g4s-row">상품금액<b>{won(PRICE * qty)}</b></span>
            <span className="g4s-row">배송비<b>{PRICE * qty >= 40000 ? '무료' : '3,000원'}</b></span>
            {set.p.mode === 'custom' ? (
              <>
                <span className="g4s-row">결제수단<b>{set.p.card || '기본 결제'}</b><i>내가 정한 기본</i></span>
                {set.p.limit && <span className="g4s-limit">한도 {set.p.limit} — 넘으면 물어봐요</span>}
              </>
            ) : (
              <>
                <span className="g4c-k">기본 결제 설정</span>
                <span className="g4f-ui"><span className="g4f-part"><i>결제</i>간편결제</span><span className="g4f-part"><i>결제</i>일반결제</span><span className="g4f-part"><i>금액</i>총 결제 금액 {won(PRICE * qty)}</span></span>
              </>
            )}
            <button className="g4c-make sm" onClick={() => { say(`${won(PRICE * qty)} 결제 완료 — ${set.p.mode === 'custom' ? (set.p.card || '기본 결제') : '기본 결제'} (시연)`); setSheet(null); }}>{won(PRICE * qty)} 결제</button>
          </div>
        </div>
      )}
    </div>
  );
}
