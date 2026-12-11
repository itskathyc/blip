// 재료 생성 패널 (A′ 오른쪽) — 프롬프트 한 줄 → 블립이 구조화 → 요소마다 3개 중 고르고
// → [이대로 진행 / 내 의도 좀 더 담기]를 반복하며 의도를 명확하게 → 결과 4안 → ⤵ 넣기
// 고른 질문/답이 그대로 결정 흔적으로 남음 · 전부 시연 · 클래스는 g5g- 접두사 (전역 CSS 충돌 방지)
import { useState } from 'react';

// 프롬프트를 구조화 (시연 수준의 분해: 대상 + 배경)
const shapeOf = t => {
  const subj = t.split(/[이가은는을를]?\s/)[0] || t; // 첫 덩어리 = 대상
  return [
    { k: 'subj', q: subj, opts: ['포장되어 있는 모습', '단면이 보이는 모습', '포장을 벗긴 모습'], val: null },
    { k: 'bg', q: '배경', opts: ['눈밭 — 가운데 자리를 점선으로 (1980년대 뉴욕 감성)', '눈사람 옆', '사실적인 눈'], val: null },
  ];
};
// '내 의도 좀 더 담기' — 지금 고른 답을 세분화하는 다음 질문 (시연)
const DEEPEN = {
  '단면이 보이는 모습': { q: '단면에 보일 과일 — 한정선의 과일 10개 중 5개를 골라요', multi: 5, opts: ['딸기', '무화과', '샤인머스캣', '황도', '라즈베리', '블루베리', '키위', '유자', '밤', '살구'] },
  '눈밭 — ': { q: '점선의 느낌', opts: ['분필로 그린 선', '네온 사인', '필름 자막 느낌'] },
  '포장되어 있는 모습': { q: '포장의 결', opts: ['유산지 + 끈', '반투명 비닐', '선물 상자'] },
  '포장을 벗긴 모습': { q: '벗긴 포장은', opts: ['옆에 구겨 놓기', '화면 밖으로', '아예 없이'] },
};
const OUTS = [
  ['🫐', 'linear-gradient(160deg,#eef0f6,#d9dff0)'],
  ['❄️', 'linear-gradient(160deg,#f0f4f8,#dce6ee)'],
  ['🥮', 'linear-gradient(160deg,#f3ece2,#e7dccb)'],
  ['🪧', 'linear-gradient(160deg,#ece4f6,#d8cef0)'],
];

export default function GenPane({ onPut, onClose }) {
  const [prompt, setPrompt] = useState('');
  const [rows, setRows] = useState(null); // 구조화된 질문들 [{k,q,opts,multi?,val}]
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const [pick, setPick] = useState(0);
  const fresh = () => { setMade(false); setBusy(false); setNote(''); };
  const okOf = r => (r.multi ? (r.val?.length || 0) === r.multi : !!r.val); // 이 줄 답 끝났나
  const allDone = !!rows && rows.every(okOf);
  const setVal = (i, v) => { setRows(rs => rs.map((r, j) => (j === i ? { ...r, val: v } : r))); fresh(); };
  const toggle = (i, o) => { // 여러 개 고르기 (정해진 개수까지)
    setRows(rs => rs.map((r, j) => {
      if (j !== i) return r;
      const cur = r.val || [], has = cur.includes(o);
      if (!has && cur.length >= r.multi) return r;
      return { ...r, val: has ? cur.filter(x => x !== o) : [...cur, o] };
    })); fresh();
  };
  const deepen = () => { // 고른 답 중 세분화할 수 있는 첫 번째를 다음 질문으로
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.multi || !r.val) continue;
      const key = Object.keys(DEEPEN).find(k => r.val.startsWith(k));
      if (key && !rows.some(x => x.k === 'dp' + key)) {
        setRows(rs => { const n = [...rs]; n.splice(i + 1, 0, { k: 'dp' + key, ...DEEPEN[key], val: DEEPEN[key].multi ? [] : null }); return n; });
        fresh(); return;
      }
    }
    setNote('지금 답에서 더 세분화할 게 없어요 — 이대로 진행해요');
  };
  const put = () => onPut({
    id: 'gen' + Date.now(), s: 'bl', a: `만든 재료 — ${prompt}`, d: '재료 생성 · Canva (MCP)',
    v: { k: 'bl', title: `만든 재료 — ${prompt}`, note: 'Canva (MCP) · 시연 — 질문과 고른 답이 그대로 결정 흔적', items: rows.map(r => `${r.q} · ${Array.isArray(r.val) ? r.val.join(' · ') : r.val}`) },
  });
  return (
    <div className="g5-srcpane g5-gen">
      <div className="g5g-top">
        <b>✦ 재료 생성</b>
        <div className="g5g-mcp" title="연결된 MCP 툴 — 시연">
          <i className="on">Canva ✓</i><i>Veo 3 ✓</i><i className="add">＋ MCP</i>
        </div>
        <button className="g5g-x" onClick={onClose} aria-label="닫기">✕</button>
      </div>
      <div className="g5g-qa">
        {!rows ? (
          <div className="g5g-row cur">
            <span className="g5g-q">만들 걸 한 줄로 적어요 <em>— 구조화는 블립이 해요</em></span>
            <input className="g5x-add" autoFocus defaultValue={prompt} placeholder="예: 한정선5알이 눈 위에 있는 이미지 · Enter" spellCheck="false" aria-label="재료 프롬프트"
              onKeyDown={e => { if (e.key !== 'Enter' || e.nativeEvent.isComposing || !e.currentTarget.value.trim()) return; const t = e.currentTarget.value.trim(); setPrompt(t); setRows(shapeOf(t)); fresh(); }} />
          </div>
        ) : (
          <>
            <button className="g5g-row done" onClick={() => { setRows(null); fresh(); }} title="누르면 프롬프트부터 다시">
              <span>프롬프트</span><b>{prompt}</b>
            </button>
            {rows.map((r, i) => okOf(r)
              ? <button key={r.k} className="g5g-row done" onClick={() => setVal(i, r.multi ? [] : null)} title="누르면 다시 골라요">
                  <span>{r.q}</span><b>{Array.isArray(r.val) ? r.val.join(' · ') : r.val}</b>
                </button>
              : <div key={r.k} className="g5g-row cur">
                  <span className="g5g-q">{r.q} {r.multi && <em>— {(r.val?.length || 0)}/{r.multi} 골랐어요</em>}</span>
                  <div className="g5g-chips">
                    {r.opts.map(o => r.multi
                      ? <button key={o} className={'g5g-chip' + ((r.val || []).includes(o) ? ' on' : '')} onClick={() => toggle(i, o)}>{o}</button>
                      : <button key={o} className="g5g-chip" onClick={() => setVal(i, o)}>{o}</button>)}
                  </div>
                </div>)}
            {allDone && !busy && !made && (
              <div className="g5g-deci">
                <button className="g5g-go" onClick={() => { setBusy(true); setNote(''); setTimeout(() => { setBusy(false); setMade(true); }, 1100); }}>이대로 진행</button>
                <button className="g5g-more" onClick={deepen}>＋ 내 의도 좀 더 담기</button>
              </div>
            )}
            {note && <small className="g5g-note">{note}</small>}
            {busy && <div className="g5g-busy">✦ Canva가 만드는 중… <em>MCP · 시연</em></div>}
            {made && (
              <div className="g5g-row cur">
                <span className="g5g-q">마음에 드는 걸 골라요 <em>— 4안 · 시연</em></span>
                <div className="g5g-thumbs">
                  {OUTS.map(([ic, bg], i) => (
                    <button key={i} className={'g5g-th' + (pick === i ? ' on' : '')} style={{ background: bg }} onClick={() => setPick(i)} aria-label={(i + 1) + '안'}>{ic}</button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <div className="g5-putbar">
        <span>{made ? `${prompt} — ${pick + 1}안` : !rows ? '한 줄이면 돼요 — 다듬는 건 같이' : allDone ? '이대로 가도, 의도를 더 담아도 돼요' : '각 줄에서 골라요 — 타이핑 없이'}</span>
        <button className="g5-put" disabled={!made} onClick={put}>⤵ 이 자리에 넣기</button>
      </div>
    </div>
  );
}
