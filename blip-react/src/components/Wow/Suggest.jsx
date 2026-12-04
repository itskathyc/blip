// 오른쪽 제안 카드 — 글 드래그(검색) · 사물 선택(정보 + 구매처). 붙이기 전에 요약을 고치고 내 의견을 덧붙임
import { useState } from 'react';

export default function Suggest({ s, canAttach, onAttach, onClose, onName }) {
  const [open, setOpen] = useState(null); // 펼친 항목 key
  const [form, setForm] = useState({ opinion: '', linkText: '' });
  const [name, setName] = useState('');
  const start = it => { setOpen(it.key); setForm({ opinion: '', linkText: it.text || '' }); };
  return (
    <section className="wow-search">
      <header>
        {s.thumb ? <img className="wow-search-thumb" src={s.thumb} alt="" /> : <i className={`wow-search-dot${s.busy ? ' busy' : ''}`} />}
        <b>{s.title}</b>
        <button onClick={onClose} aria-label="닫기">×</button>
      </header>
      {s.needName && (
        <form className="wow-name" onSubmit={e => { e.preventDefault(); if (name.trim()) onName(name.trim()); }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="이 사물은 뭐라고 부를까요? 예: 가죽 재킷" />
          <button disabled={!name.trim()}>찾기</button>
        </form>
      )}
      {s.err && <p className="wow-search-none">검색하지 못했어요. 연결을 확인해 주세요.</p>}
      {s.items && !s.items.length && !s.busy && <p className="wow-search-none">결과가 없어요.</p>}
      {s.note && <p className="wow-search-note">{s.note}</p>}
      {s.items?.map(it => {
        const used = s.used?.includes(it.key);
        return (
          <div key={it.key} className={`wow-sr${it.top ? ' top' : ''}${it.badge ? ' shop' : ''}${open === it.key ? ' open' : ''}`}>
            {it.thumb && <img src={it.thumb} alt="" />}
            {it.badge && <span className="wow-badge" style={{ background: it.color }}>{it.badge}</span>}
            {it.url ? <a href={it.url} target="_blank" rel="noreferrer">{it.title}</a> : <b className="wow-sr-t">{it.title}</b>}
            {canAttach && open !== it.key && <button disabled={used} onClick={() => start(it)}>{used ? '붙임' : '붙이기'}</button>}
            {it.text && open !== it.key && <p>{it.text}</p>}
            {open === it.key && (
              <div className="wow-att">
                <textarea value={form.opinion} onChange={e => setForm({ ...form, opinion: e.target.value })} placeholder="내 의견 덧붙이기 (선택)" rows={2} autoFocus />
                {it.text != null && <textarea className="sub" value={form.linkText} onChange={e => setForm({ ...form, linkText: e.target.value })} placeholder={it.url ? '설명 (비우면 링크만 붙어요)' : '설명'} rows={3} />}
                <div className="wow-ed-row">
                  <button type="button" onClick={() => setOpen(null)}>취소</button>
                  <button type="button" className="on" onClick={() => { onAttach(it, { opinion: form.opinion.trim(), linkText: form.linkText.trim() }); setOpen(null); }}>{it.url ? '링크 붙이기' : '붙이기'}</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {s.more && !s.busy && <div className="wow-search-more">{s.more.map(m => <a key={m.label} href={m.url} target="_blank" rel="noreferrer">{m.label}에서 더 보기 ↗</a>)}</div>}
    </section>
  );
}
