// 필터설계 (12-15): 02 맥락설계 왼쪽 열. 위 = 필터 컴포넌트 미리보기(일정 · 시간 · 금액 · 인원) — 늘 '문장 칩' 하나 + 그 타입에 맞는 빈칸 조작.
// 아래 = LLM처럼 말로 기준을 만드는 입력창 — 말하면 맞는 카드가 그 문장으로 바뀜. 금액 필터는 웹 화면에 끌어다 놓으면 그 사이트에 계속 뜸.
// 클래스는 flt- 접두사.
import { useEffect, useRef, useState } from 'react';
import { LK, parseLens } from './WebWin';
import './FilterDesign.css';

const SK = 'blip.fdesign';
const DEF = { date: [8], time: [19, 23], money: [30000, 50000], people: [9, '이상'] };
const DAYS = [4, 5, 6, 7, 8, 9, 10]; // 2027년 1월 — 파티 주간
const WD = d => '일월화수목금토'[new Date(2027, 0, d).getDay()];
const hh = h => (h === 24 ? '자정' : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : h < 18 ? `오후 ${h - 12}시` : `저녁 ${h - 12}시`);
const man = n => (n % 10000 ? `${n.toLocaleString('ko-KR')}원` : `${n / 10000}만원`);
const dateTxt = ds => { const s = [...ds].sort((a, b) => a - b); if (!s.length) return '날짜 아무 때나'; const run = s.every((d, i) => !i || d === s[i - 1] + 1);
  return s.length === 1 ? `1월 ${s[0]}일(${WD(s[0])})` : run ? `1월 ${s[0]}일(${WD(s[0])}) ~ ${s.at(-1)}일(${WD(s.at(-1))})` : s.map(d => `1/${d}(${WD(d)})`).join(' · '); };
const TXT = {
  date: f => dateTxt(f.date),
  time: f => `${hh(f.time[0])} ~ ${hh(f.time[1])}`,
  money: f => (f.money[0] ? `${man(f.money[0])} ~ ${man(f.money[1])} 사이` : `${man(f.money[1])} 이하`),
  people: f => (f.people[1] === '딱' ? `딱 ${f.people[0]}명` : `${f.people[0]}명 ${f.people[1]}`),
};
const META = { date: ['📅', '일정'], time: ['🕖', '시간'], money: ['₩', '금액'], people: ['👥', '인원'] };

// 말 → 어느 카드를 어떻게 바꿀지 (규칙 기반 · 숫자가 있는 문장만)
const nums = t => [...t.matchAll(/\d+/g)].map(m => +m[0]);
function readSay(t, f) {
  if (/원|만\s*$|만\s|만원|예산|가격|비용/.test(t)) {
    const r = parseLens(t.replace(/\d+\s*(인|명)(당)?/g, '')); if (!r) return null; // '1인 3만원' 의 1 은 금액 아님
    const lo = r.min ?? 0, hi = r.max ?? Math.max(lo * 2, 100000);
    return { k: 'money', v: [lo, hi] };
  }
  if (/명|인원|사람/.test(t)) {
    const n = nums(t)[0]; if (!n) return null;
    return { k: 'people', v: [n, /이하|까지|미만|안/.test(t) ? '이하' : /딱|정확/.test(t) ? '딱' : '이상'] };
  }
  if (/시|오전|오후|저녁|밤|새벽|낮/.test(t) && !/요일|일\b/.test(t.replace(/\d+시/g, ''))) {
    const pm = /오후|저녁|밤/.test(t), ns = nums(t).map(n => (pm && n < 12 ? n + 12 : n));
    if (!ns.length) return pm ? { k: 'time', v: [18, 24] } : null;
    const a = ns[0], b = ns[1] ?? (/이후|부터|넘/.test(t) ? 24 : Math.min(24, a + 3));
    return { k: 'time', v: [Math.min(a, b), Math.max(a, b)] };
  }
  if (/월|일|요일|주말|평일/.test(t)) {
    if (/주말/.test(t)) return { k: 'date', v: DAYS.filter(d => /[토일]/.test(WD(d))) };
    if (/평일/.test(t)) return { k: 'date', v: DAYS.filter(d => !/[토일]/.test(WD(d))) };
    const wd = [...t.matchAll(/([월화수목금토일])요일/g)].map(m => m[1]);
    if (wd.length) return { k: 'date', v: DAYS.filter(d => wd.includes(WD(d))) };
    const ds = nums(t.replace(/\d+\s*월/g, '')).filter(d => DAYS.includes(d));
    if (ds.length) return { k: 'date', v: ds.length === 2 && ds[1] > ds[0] ? DAYS.filter(d => d >= ds[0] && d <= ds[1]) : ds };
  }
  return null;
}

function Card({ k, f, set, hot, onSave, saved }) {
  const [ic, nm] = META[k], txt = TXT[k](f);
  const drag = k === 'money' ? { draggable: true, onDragStart: e => e.dataTransfer.setData('text/blip-lens', 'new:' + txt), title: '웹 화면에 끌어다 놓으면 그 사이트에서 계속 떠요' } : {};
  return (
    <div className={`flt-card${hot ? ' hot' : ''}`}>
      <header><i>{ic}</i><b>{nm}</b></header>
      <span className={`flt-chip${k === 'money' ? ' drag' : ''}`} {...drag}><i>◐</i>{txt}</span>
      {k === 'date' && (
        <div className="flt-week">{DAYS.map(d => (
          <button key={d} className={f.date.includes(d) ? 'on' : ''} onClick={() => set({ date: f.date.includes(d) ? f.date.filter(x => x !== d) : [...f.date, d] })}>
            <small>{WD(d)}</small><b>{d}</b>
          </button>))}
        </div>
      )}
      {k === 'time' && (
        <div className="flt-range">
          <div className="flt-track"><span style={{ left: `${f.time[0] / 24 * 100}%`, right: `${100 - f.time[1] / 24 * 100}%` }} /></div>
          <input type="range" min="0" max="24" value={f.time[0]} onChange={e => set({ time: [Math.min(+e.target.value, f.time[1] - 1), f.time[1]] })} aria-label="시작 시간" />
          <input type="range" min="0" max="24" value={f.time[1]} onChange={e => set({ time: [f.time[0], Math.max(+e.target.value, f.time[0] + 1)] })} aria-label="끝 시간" />
          <div className="flt-ticks"><small>0시</small><small>12시</small><small>24시</small></div>
        </div>
      )}
      {k === 'money' && (<>
        <p className="flt-money">
          <input inputMode="numeric" value={f.money[0].toLocaleString('ko-KR')} onChange={e => set({ money: [+e.target.value.replace(/\D/g, '') || 0, f.money[1]] })} aria-label="최소 금액" /><span>원 ~</span>
          <input inputMode="numeric" value={f.money[1].toLocaleString('ko-KR')} onChange={e => set({ money: [f.money[0], +e.target.value.replace(/\D/g, '') || 0] })} aria-label="최대 금액" /><span>원</span>
        </p>
        <button className="flt-save" onClick={onSave} disabled={saved}>{saved ? '✓ 내 필터에 있어요' : '＋ 내 필터에 저장'}</button>
      </>)}
      {k === 'people' && (
        <div className="flt-ppl">
          <button onClick={() => set({ people: [Math.max(1, f.people[0] - 1), f.people[1]] })} aria-label="한 명 빼기">−</button>
          <b>{f.people[0]}<small>명</small></b>
          <button onClick={() => set({ people: [f.people[0] + 1, f.people[1]] })} aria-label="한 명 더">＋</button>
          <span className="flt-seg">{['이상', '딱', '이하'].map(o => <button key={o} className={f.people[1] === o ? 'on' : ''} onClick={() => set({ people: [f.people[0], o] })}>{o}</button>)}</span>
        </div>
      )}
    </div>
  );
}

export default function FilterDesign({ bottom }) { // bottom (12-15): 있으면 아래 '기준을 말해주세요' 대화 대신 그걸 — 맥락설계의 필터 만들기
  const [f, setF] = useState(() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(SK)) }; } catch { return DEF; } });
  const [hot, setHot] = useState(null);
  const [saved, setSaved] = useState([]);
  const [msgs, setMsgs] = useState([{ b: 1, t: '어떤 기준으로 걸러 볼까요? 말로 하면 위 필터가 그 문장으로 바뀌어요.', ex: ['금요일 토요일만', '저녁 7시 이후', '1인 3만원 이하', '8명 이상'] }]);
  const [q, setQ] = useState('');
  const log = useRef(null);
  useEffect(() => { localStorage.setItem(SK, JSON.stringify(f)); }, [f]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }); }, [msgs]);
  useEffect(() => { if (!hot) return; const t = setTimeout(() => setHot(null), 1400); return () => clearTimeout(t); }, [hot]);
  const set = p => setF(x => ({ ...x, ...p }));
  const moneyTxt = TXT.money(f);
  const saveMoney = () => {
    let ls = []; try { ls = JSON.parse(localStorage.getItem(LK)) || []; } catch { /* 비어 있음 */ }
    if (!ls.some(l => l.text === moneyTxt)) localStorage.setItem(LK, JSON.stringify([...ls, { id: 'l' + Date.now(), text: moneyTxt, min: f.money[0], max: f.money[1], unk: true }]));
    setSaved(s => [...s, moneyTxt]);
  };
  const say = raw => {
    const t = raw.trim(); if (!t) return;
    const r = readSay(t, f), me = { t };
    if (!r) { setMsgs(m => [...m, me, { b: 1, t: '일정 · 시간 · 금액 · 인원 중 하나로 읽지 못했어요. 숫자나 요일을 넣어 다시 말해 주세요.' }]); setQ(''); return; }
    const nf = { ...f, [r.k]: r.v };
    setF(nf); setHot(r.k);
    setMsgs(m => [...m, me, { b: 1, t: `${META[r.k][1]} 필터로 읽었어요`, chip: TXT[r.k](nf), tail: r.k === 'money' ? '위 카드에서 숫자를 바로 고치거나, 칩을 웹 화면에 끌어다 놓아요.' : '위 카드에서 바로 고칠 수 있어요.' }]);
    setQ('');
  };
  return (
    <aside className="ap-filt flt" aria-label="필터설계">
      <header className="flt-h"><b>필터설계</b><small>내 기준을 만들고, 웹 화면에 끌어다 놓아요</small></header>
      <div className="flt-grid">
        {['date', 'time', 'money', 'people'].map(k => <Card key={k} k={k} f={f} set={set} hot={hot === k} onSave={saveMoney} saved={saved.includes(moneyTxt)} />)}
      </div>
      {bottom || <div className="flt-chat">
        <div className="flt-log" ref={log}>
          {msgs.map((m, i) => (
            <div key={i} className={m.b ? 'flt-b' : 'flt-me'}>
              <p>{m.t}{m.chip && <span className="flt-chip sm"><i>◐</i>{m.chip}</span>}</p>
              {m.tail && <small>{m.tail}</small>}
              {m.ex && <div className="flt-ex">{m.ex.map(x => <button key={x} onClick={() => say(x)}>{x}</button>)}</div>}
            </div>
          ))}
        </div>
        <form className="flt-in" onSubmit={e => { e.preventDefault(); say(q); }}>
          <textarea rows="1" value={q} onChange={e => setQ(e.target.value)} placeholder="기준을 말해 주세요 — 예: 주말 저녁, 1인 5만원 이하"
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); say(q); } }} aria-label="필터 기준 말하기" />
          <button type="submit" disabled={!q.trim()} aria-label="보내기">↑</button>
        </form>
      </div>}
    </aside>
  );
}
