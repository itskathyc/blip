// 블립 3 · wow — 읽으며 맥락을 숨기고, 다시 퍼뜨린다 (휴대폰 프레임 시연)
import { useEffect, useRef, useState } from 'react';
import PdfScreen, { ImgScreen } from './PdfScreen';
import ImageEditor from './ImageEditor';
import { Contexts } from './Composer';
import { WowCtx } from './ctx';
import Suggest from './Suggest';
import { CONTACTS, contactOf, suggestFor } from './contacts';
import ProductPage from './ProductPage';
import { Feed, RemixIc } from './BreadFeed';
import Profile from './Profile';
import { search, more, objectSuggest } from './search';
import { colorOf, authorsOf, loadInsta, DEMO, fetchDemo, uid, saveWow, loadWow, countWow } from './lib';
import './Wow.css';

const FRIEND = '지민';
const clock = () => new Date().toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

/* 사파리 아이콘 */
const sv = (d, w = 22, extra = {}) => <svg viewBox="0 0 24 24" width={w} height={w} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...extra}>{d}</svg>;
const Sig = () => <svg viewBox="0 0 18 12" width="17" height="11" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".7" /><rect x="5" y="5.5" width="3" height="6.5" rx=".7" /><rect x="10" y="3" width="3" height="9" rx=".7" /><rect x="15" y="0" width="3" height="12" rx=".7" /></svg>;
const Wifi = () => <svg viewBox="0 0 16 12" width="15" height="11" fill="currentColor"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.5 6.9a6.4 6.4 0 0 1 9 0l-1.4 1.4a4.4 4.4 0 0 0-6.2 0zM1.3 4.7a9.5 9.5 0 0 1 13.4 0l-1.4 1.4a7.5 7.5 0 0 0-10.6 0z" /></svg>;
const Batt = () => <svg viewBox="0 0 27 12" width="25" height="11"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity=".45" /><rect x="2" y="2" width="19" height="8" rx="1.8" fill="currentColor" /><path d="M24 4v4a2 2 0 0 0 0-4z" fill="currentColor" opacity=".45" /></svg>;
const Lock = () => <svg viewBox="0 0 12 14" width="11" height="13" fill="currentColor"><path d="M3 6V4.3a3 3 0 0 1 6 0V6h.6c.8 0 1.4.6 1.4 1.4v5.2c0 .8-.6 1.4-1.4 1.4H2.4C1.6 14 1 13.4 1 12.6V7.4C1 6.6 1.6 6 2.4 6zm1.4 0h3.2V4.3a1.6 1.6 0 0 0-3.2 0z" /></svg>;
const Reload = () => sv(<><path d="M19 12a7 7 0 1 1-2.05-4.95" /><path d="M19 4v4h-4" /></>, 20);
const Chev = ({ r }) => sv(<path d={r ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7'} />, 24, { strokeWidth: 2 });
const ShareIc = () => sv(<path d="M12 14.5V3M7.5 7 12 2.5 16.5 7M7 10H5.5v11h13V10H17" />, 24);
const Tabs = () => sv(<><rect x="3.5" y="7.5" width="12" height="12" rx="2" /><path d="M8 4.5h10.5a2 2 0 0 1 2 2V17" /></>, 24);
const EyeOn = () => sv(<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>, 13, { strokeWidth: 2.2 });
const EyeOff = () => sv(<path d="M2 12s3.6-7 10-7c2 0 3.7.7 5.1 1.6M22 12s-3.6 7-10 7c-2 0-3.7-.7-5.1-1.6M3 3l18 18" />, 13, { strokeWidth: 2.2 });

export default function Wow() {
  // 사파리 탭: 원문도, 받은 파일도 각자 탭 — 원문은 덮이지 않음
  const [tabs, setTabs] = useState([]);
  const [tabId, setTabId] = useState(null);
  const tabRef = useRef(null);
  tabRef.current = tabId;
  const tab = tabs.find(t => t.id === tabId);
  const doc = tab?.doc ?? null, mode = tab?.mode ?? 'make', author = tab?.author ?? '나', from = tab?.from ?? null;
  const found = tab?.found ?? [], traces = !!tab?.traces;
  const patch = f => setTabs(ts => ts.map(t => t.id === tabRef.current ? { ...t, ...(typeof f === 'function' ? f(t) : f) } : t));
  const setDoc = f => patch(t => ({ doc: typeof f === 'function' ? f(t.doc) : f }));
  const setMode = m => patch({ mode: m });
  const setFound = f => patch(t => ({ found: typeof f === 'function' ? f(t.found) : f }));
  const setTraces = f => patch(t => ({ traces: typeof f === 'function' ? f(t.traces) : f }));
  const [img, setImg] = useState(null); // 이미지 편집창
  const [screen, setScreen] = useState('feed'); // home | feed | bapp | doc | tabs | list | chat | remix
  const [rmxBack, setRmxBack] = useState('doc'); // 리믹스 앱에서 ‹ 누르면 돌아갈 화면
  const [backTo, setBackTo] = useState(null); // 공유하고 메시지로 왔을 때 '◀ Safari' 로 돌아갈 탭
  const [fileMenu, setFileMenu] = useState(null); // 메시지 속 파일 우클릭 { x, y, f, mine }
  const [sheet, setSheet] = useState(false);
  const [who2, setWho2] = useState(''); // 공유 시트의 사람 검색
  // 사람마다 다른 대화방
  const [chats, setChats] = useState(() => Object.fromEntries(CONTACTS.map(c => [c.name, c.seed])));
  const [chatWith, setChatWith] = useState(null);
  const push = (name, m) => setChats(cs => ({ ...cs, [name]: [...cs[name], m] }));
  const [toast, setToast] = useState('');
  const [page, setPage] = useState(null); // 오른쪽에 띄운 상품 페이지 { anchorId }
  const reveal = id => {
    setFound(f => [id, ...f.filter(x => x !== id)]);
    // 상품이 걸린 사물(예: 지민이의 후드)을 누르면 오른쪽이 그 페이지로 넘어감
    setDoc(d => { if (d?.anchors.find(a => a.id === id)?.contexts.some(c => c.product)) setPage({ anchorId: id }); return d; });
  };
  // 뒤로가기 기록: 탭을 옮길 때마다 직전 탭을 쌓음
  const [hist, setHist] = useState([]);
  const switchTab = (id, back) => {
    const prev = tabRef.current;
    if (!back && prev && prev !== id) setHist(h => [...h, prev]);
    tabRef.current = id; setTabId(id); setSug(null); setPage(null); setImg(null); setScreen('doc');
  };
  // 리믹스: 시작할 때의 원본을 기억 → 리믹스 버튼을 다시 누르면 원본 ↔ 내 리믹스
  const remix = tab?.remix; // { base, draft, paused }
  const startRemix = () => patch(t => ({ mode: 'make', remix: t.remix || { base: t.doc, paused: false } }));
  const toggleOriginal = () => patch(t => {
    if (!t.remix) return {};
    return t.remix.paused
      ? { doc: t.remix.draft, mode: 'make', remix: { ...t.remix, paused: false, draft: null } }
      : { doc: t.remix.base, mode: 'view', remix: { ...t.remix, paused: true, draft: t.doc } };
  });
  const goBack = () => {
    if (remix && !remix.paused) { toggleOriginal(); setToast('원본으로 돌아왔어요 · 리믹스 버튼을 누르면 이어서'); return; }
    if (hist.length) { const prev = hist.at(-1); setHist(h => h.slice(0, -1)); if (tabs.some(t => t.id === prev)) { switchTab(prev, true); return; } }
    if (from) { setChatWith(from); setScreen('chat'); return; }
    setScreen('feed'); // 더 돌아갈 데가 없으면 블립 첫 화면
  };
  const canBack = true;
  // 리믹스 버튼: 리믹스 중엔 탭 = 원본 ↔ 리믹스, 0.4초 누르기 = 리믹스 앱. 아니면 탭 = 리믹스 앱
  const rxHold = useRef(null);
  const rxDown = () => { rxHold.current = setTimeout(() => { rxHold.current = 'fired'; setScreen('remix'); }, 400); };
  const rxUp = () => {
    if (rxHold.current === 'fired') { rxHold.current = null; return; }
    clearTimeout(rxHold.current); rxHold.current = null;
    if (remix) { const wasPaused = remix.paused; toggleOriginal(); setToast(wasPaused ? '내 리믹스로 돌아왔어요' : '원본 보는 중 · 다시 누르면 리믹스로'); }
    else setScreen('remix');
  };
  const openTab = (d, o) => {
    const ex = o.key && tabs.find(t => t.key === o.key);
    if (ex) { if (o.mode === 'make') setTabs(ts => ts.map(t => t.id === ex.id ? { ...t, mode: 'make', remix: t.remix || { base: t.doc, paused: false } } : t)); switchTab(ex.id); return; }
    const id = uid();
    setTabs(ts => ts.some(t => o.key && t.key === o.key) ? ts : [...ts, { id, key: o.key, title: o.title, doc: d, mode: o.mode, author: o.author, from: o.from || null, found: [], traces: false, remix: o.mode === 'make' && o.from ? { base: d, paused: false } : null }]);
    switchTab(id);
  };
  const closeTab = id => setTabs(ts => { const rest = ts.filter(t => t.id !== id); if (id === tabRef.current && rest[0]) { tabRef.current = rest[0].id; setTabId(rest[0].id); } return rest; });

  // 오른쪽 제안: 글 드래그 = 검색 / 사물 선택 = 정보 + 구매처
  const [sug, setSug] = useState(null); // { kind, key, title, target, busy, items, more, used, ... }
  const [closeKey, setCloseKey] = useState(0);
  const ctl = useRef(null);
  const onSearch = (text, target) => {
    if (text.length > 60) return;
    if (sug?.kind === 'text' && sug.key === text && !sug.err) { setSug(s => ({ ...s, target })); return; }
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setSug({ kind: 'text', key: text, title: `“${text}” 검색`, target, busy: true });
    search(text, c.signal)
      .then(({ top, hits }) => setSug(s => s?.key === text ? {
        ...s, busy: false, more: more(text),
        items: [top && { ...top, key: top.url, top: true }, ...hits.map(h => ({ ...h, key: h.url }))].filter(Boolean),
      } : s))
      .catch(e => { if (e.name !== 'AbortError') setSug(s => s?.key === text ? { ...s, busy: false, err: true } : s); });
  };
  const onPick = p => {
    if (!p) { setSug(s => (s?.kind === 'object' ? null : s)); return; }
    const key = typeof p.target === 'string' ? p.target : 'draft';
    setSug(s => {
      const keepUsed = s?.kind === 'object' && (s.key === key || s.key === 'draft') ? s.used : [];
      const named = p.label || (s?.kind === 'object' && s.key === key ? s.named : null);
      return {
        kind: 'object', key, target: p.target, thumb: p.thumb, used: keepUsed, named,
        title: named ? `${named}` : '이 사물',
        needName: !named,
        note: named ? '똑같은 제품이 아니라 비슷한 상품을 찾아드려요' : null,
        items: named ? objectSuggest({ label: named, query: p.query || named, desc: p.desc, thumb: p.thumb }) : null,
      };
    });
  };
  const nameObject = name => setSug(s => ({ ...s, named: name, title: name, needName: false, note: '똑같은 제품이 아니라 비슷한 상품을 찾아드려요', items: objectSuggest({ label: name, query: name }) }));
  const attach = (it, { opinion, linkText }) => {
    const id = add(sug.target, { text: opinion, url: it.url, linkTitle: it.title, linkText });
    setSug(s => ({ ...s, target: id, key: s.kind === 'object' ? id : s.key, used: [...(s.used || []), it.key] }));
    if (sug.kind === 'text') { window.getSelection()?.removeAllRanges(); setCloseKey(k => k + 1); }
    reveal(id);
  };
  // 댓글: 같은 자리에 맥락 하나 더, 부모를 가리킴
  const reply = (anchorId, parentId, { text, url, audio, video }) => { add(anchorId, { text, url, audio, video, replyTo: parentId }); reveal(anchorId); };
  // 내 맥락 고치기
  const edit = (anchorId, ctxId, patch) => setDoc(d => ({
    ...d, anchors: d.anchors.map(a => a.id !== anchorId ? a : { ...a, contexts: a.contexts.map(c => c.id !== ctxId ? c : { ...c, ...patch, edited: true }) }),
  }));

  const openDemo = async () => {
    const bytes = await fetchDemo();
    openTab(await loadWow(bytes, DEMO.name), { key: 'demo', title: '원문 · 젠슨황 기사', mode: 'make', author: '나' });
    setScreen('feed'); // 기사는 뒤에서 탭으로만 열어 두고, 첫 화면은 블립 피드
  };
  const booted = useRef(false);
  useEffect(() => { if (booted.current) return; booted.current = true; openDemo(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 1800); return () => clearTimeout(t); }, [toast]);

  // 맥락 달기: 기존 위치(id)에 하나 더, 아니면 새 위치 + 첫 맥락
  const add = (target, { text, url, linkTitle, linkText, audio, video, replyTo }) => {
    const blobs = [];
    const keep = b => { if (!b) return undefined; const k = uid(); blobs.push([k, b]); return k; };
    const ctx = { id: uid(), author, at: Date.now(), text, url, linkTitle, linkText, replyTo, audio: keep(audio), video: keep(video) };
    const id = typeof target === 'string' ? target : uid();
    setDoc(d => ({
      ...d,
      media: blobs.length ? new Map([...d.media, ...blobs]) : d.media,
      anchors: typeof target === 'string'
        ? d.anchors.map(a => a.id === target ? { ...a, contexts: [...a.contexts, ctx] } : a)
        : [...d.anchors, { ...target, id, contexts: [ctx] }],
    }));
    return id;
  };

  const isImg = doc?.kind === 'img';
  const fileName = `${doc?.name}.wow.${isImg ? 'img' : 'pdf'}`;

  const sendTo = async name => {
    const file = isImg
      ? { kind: 'img', name: fileName, snap: { ...doc, anchors: structuredClone(doc.anchors), media: new Map(doc.media) }, n: countWow(doc), thumb: doc.src }
      : { kind: 'pdf', name: fileName, bytes: await saveWow(doc), n: countWow(doc) };
    file.id = uid();
    file.who = [...new Set(doc.anchors.flatMap(authorsOf))];
    file.at = Date.now();
    file.title = doc.kind === 'img' ? '인스타그램 릴스' : '젠슨황 기사';
    setSheet(false);
    setBackTo(tabId);
    const c = contactOf(name);
    const first = !chats[name].some(m => m.me && m.file);
    push(name, { me: author === '나', file });
    setChatWith(name); setScreen('chat');
    setToast('공유하면서 리믹스에 저장했어요');
    if (!first || author !== '나') return;
    // 처음 보냈을 때 각자의 답장
    if (name === FRIEND && !isImg) {
      const ig = await loadInsta(FRIEND);
      setTimeout(() => push(name, { me: false, text: '고마워ㅋㅋ 대신 나도 이거 봐봐 👀 옷 눌러봐' }), 1100);
      setTimeout(() => push(name, { me: false, file: { id: uid(), kind: 'img', name: 'insta.wow.img', snap: ig, n: countWow(ig), thumb: ig.src, who: [FRIEND], title: '인스타그램 릴스', at: Date.now() } }), 1900);
    } else if (c.insta) {
      setTimeout(() => push(name, { me: false, sys: true, text: '내 스토리에 올라갔어요 · 친구들이 눌러서 숨은 맥락을 찾을 수 있어요' }), 700);
    } else c.reply?.forEach((r, i) => setTimeout(() => push(name, { me: false, ...r }), 1200 + i * 900));
  };
  // 받은 사람 입장에서 열기: 내가 보낸 건 그 사람이, 받은 건 내가 연다
  // remix = 열자마자 내 맥락을 얹는 모드
  const openFromChat = async (f, mine, remix) => {
    const d = f.kind === 'img'
      ? { ...f.snap, anchors: structuredClone(f.snap.anchors), media: new Map(f.snap.media) }
      : await loadWow(f.bytes, f.name.replace(/\.wow\.pdf$/, ''));
    const reader = mine ? (contactOf(chatWith)?.insta ? '팔로워' : chatWith) : '나';
    openTab(d, { key: f.id, title: mine ? `${chatWith}에게 보낸 것` : `${chatWith}이 보낸 것`, mode: remix ? 'make' : 'view', author: reader, from: chatWith });
  };


  const eff = mode;
  const who = [...new Set(found.map(id => doc?.anchors.find(a => a.id === id)).filter(Boolean).flatMap(authorsOf))];
  const n = countWow(doc);

  return (
    <WowCtx.Provider value={{ me: author, edit: eff === 'make' ? edit : null, reply }}>
    <div className="wow-desk">
      <div className={`wow-phone${screen === 'home' ? ' home' : ''}`}>
        <div className="wow-status">
          {screen === 'chat' && backTo && tabs.some(t => t.id === backTo)
            ? <button className="wow-st-back" onClick={() => { switchTab(backTo); setBackTo(null); }}>◀ Blip</button>
            : <span className="wow-st-l"><Sig />SKT<Wifi /></span>}
          <b>{clock()}</b>
          <span className="wow-st-r">99%<Batt /></span>
        </div>
        <div className="wow-screen">
          {screen === 'doc' && doc && (
            <>
              {/* 사파리처럼: 주소창 — 왼쪽 자리는 wow(👁 발자취), 가운데 자물쇠 + 주소 */}
              <header className="wow-url">
                {remix && !remix.paused
                  ? <span className="wow-rxchip on"><RemixIc s={12} />리믹스 중</span>
                  : remix?.paused ? <span className="wow-rxchip">원본</span>
                  : mode === 'view' && n > 0
                  ? <button className={`wow-n${traces ? ' on' : ''}`} onClick={() => setTraces(t => !t)} aria-pressed={traces} title={traces ? '발자취 숨기기' : '발자취 보기'}>
                      {traces ? <EyeOn /> : <EyeOff />}wow {n}
                    </button>
                  : <span className="wow-aa"><small>가</small>가</span>}
                <span className="wow-addr"><Lock />{doc.host || DEMO.host}</span>
                <Reload />
              </header>
              {isImg
                ? <ImgScreen doc={doc} mode={eff} onAdd={add} onEditImage={setImg} onReveal={reveal} closeKey={closeKey} traces={eff === 'view' && traces} />
                : <PdfScreen doc={doc} mode={eff} onAdd={add} onEditImage={setImg} onReveal={reveal} onSearch={onSearch} closeKey={closeKey} traces={eff === 'view' && traces} />}
              <nav className="wow-tool">
                <button disabled={!canBack} onClick={goBack} aria-label="뒤로"><Chev /></button>
                <button disabled aria-label="앞으로"><Chev r /></button>
                <button onClick={() => { setWho2(''); setSheet(true); }} aria-label="공유"><ShareIc /></button>
                <button className={`wow-rxbtn${remix ? (remix.paused ? ' paused' : ' on') : ''}`} onPointerDown={rxDown} onPointerUp={rxUp} onPointerLeave={() => { if (rxHold.current && rxHold.current !== 'fired') { clearTimeout(rxHold.current); rxHold.current = null; } }} onContextMenu={e => e.preventDefault()} aria-label="리믹스" title={remix ? '누르면 원본 ↔ 리믹스 · 길게 누르면 리믹스 앱' : '리믹스 앱'}><RemixIc s={24} /></button>
                <button onClick={() => setScreen('tabs')} aria-label="탭" className="wow-tabbtn"><Tabs />{tabs.length > 1 && <i>{tabs.length}</i>}</button>
              </nav>
            </>
          )}

          {screen === 'home' && (
            <div className="wow-home">
              <div className="wow-home-grid">
                {[['B', 'Blip', () => setScreen('feed'), '#111'], ['💬', '메시지', () => setScreen('list'), '#34c759'], ['📷', '카메라', null, '#d9d9de'], ['🖼️', '사진', null, '#fff'], ['⚙️', '설정', null, '#8e8e93'], ['🗓️', '캘린더', null, '#fff']].map(([ic, t, go, bg]) => (
                  <button key={t} className="wow-app-ic" onClick={go || undefined} disabled={!go}><span className={t === 'Blip' ? 'wow-blip-ic' : ''} style={{ background: bg }}>{ic}</span>{t}</button>
                ))}
              </div>
              <div className="wow-dock">
                <button className="wow-app-ic" onClick={() => setScreen('feed')} aria-label="Blip"><span className="wow-blip-ic">B</span></button>
                <button className="wow-app-ic" onClick={() => setScreen('list')}><span style={{ background: '#34c759' }}>💬</span></button>
              </div>
            </div>
          )}

          {screen === 'feed' && (
            <Feed
              onMessages={() => setScreen('list')}
              onRemix={() => { setRmxBack('feed'); setScreen('remix'); }}
              onToast={setToast}
              onProfile={() => setScreen('profile')}
            />
          )}

          {screen === 'profile' && <Profile onBack={() => setScreen('feed')} onOpenPost={() => setScreen('feed')} />}
          {screen === 'remix' && (() => {
            // 리믹스 앱 = 공유하는 순간 저장된 것들 (보낸 것 · 받은 것), 최신이 먼저
            const list = Object.entries(chats).flatMap(([name, ms]) => ms.filter(m => m.file).map(m => ({
              key: m.file.id, at: m.file.at || 0, title: m.file.title || m.file.name,
              sub: `${m.me ? `${contactOf(name)?.insta ? '내 스토리' : name}에게 보냄` : `${name}에게서 받음`}${m.file.at ? ` · ${new Date(m.file.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}` : ''}`,
              thumb: m.file.kind === 'img' ? m.file.thumb : null, n: m.file.n, who: m.file.who || [],
              open: () => { setChatWith(name); openFromChat(m.file, m.me); },
            }))).sort((x, y) => y.at - x.at);
            return (
              <div className="wow-rmx">
                <header className="wow-bar"><button onClick={() => { setScreen(rmxBack); setRmxBack('doc'); }} aria-label="닫기">‹</button><div className="wow-title"><RemixIc s={18} /><b>리믹스</b></div><span style={{ width: 32 }} /></header>
                <div className="wow-rmx-grid">
                  <button className="wow-rmx-card new" onClick={() => { if (tab?.key === 'demo') setMode('make'); else startRemix(); setScreen('doc'); }}>
                    <span className="wow-rmx-plus">+</span>
                    <b>지금 창 리믹스</b>
                    <small>{tab?.title}</small>
                  </button>
                  {!list.length && <p className="wow-rmx-empty">아직 저장된 리믹스가 없어요.<br />누군가에게 공유하는 순간 여기에 저장돼요.</p>}
                  {list.map(r => (
                    <button key={r.key} className="wow-rmx-card" onClick={r.open}>
                      <span className="wow-rmx-thumb">{r.thumb ? <img src={r.thumb} alt="" /> : <span className="wow-file-ic">PDF</span>}<em>wow {r.n}</em></span>
                      <b>{r.title}</b>
                      <small className="wow-rmx-sub">{r.sub}</small>
                      <span className="wow-rmx-who">
                        {r.who.length ? r.who.map(a => <i key={a} style={{ background: colorOf(a) }} title={a}>{a[0]}</i>) : <small>아직 참여자 없음</small>}
                        {r.who.length > 0 && <small>{r.who.join(' · ')}</small>}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {screen === 'tabs' && (
            <div className="wow-tabs">
              <div className="wow-tabs-grid">
                {tabs.map(t => (
                  <div key={t.id} className={`wow-tabcard${t.id === tabId ? ' on' : ''}`} onClick={() => switchTab(t.id)}>
                    <div className="wow-tabcard-h"><b>{t.title}</b>{tabs.length > 1 && t.key !== 'demo' && <button onClick={e => { e.stopPropagation(); closeTab(t.id); }} aria-label="탭 닫기">×</button>}</div>
                    <div className="wow-tabcard-body">
                      {t.doc.kind === 'img' ? <img src={t.doc.src} alt="" /> : <span className="wow-file-ic">PDF</span>}
                      <small>{t.doc.host || DEMO.host}</small>
                      <small>wow {countWow(t.doc)} · {t.author} · {t.mode === 'make' ? '만드는 중' : '보는 중'}</small>
                    </div>
                  </div>
                ))}
              </div>
              <div className="wow-tabs-bar"><span>{tabs.length}개의 탭</span><button onClick={() => setScreen('doc')}>완료</button></div>
            </div>
          )}

          {screen === 'list' && (
            <div className="wow-chat">
              <header className="wow-bar"><button onClick={() => setScreen('feed')} aria-label="피드로 돌아가기">‹</button><div className="wow-title"><b>메시지</b></div><span style={{ width: 32 }} /></header>
              <div className="wow-threads">
                {CONTACTS.map(c => {
                  const last = chats[c.name].at(-1);
                  return (
                    <button key={c.name} className="wow-thread-row" onClick={() => { setChatWith(c.name); setScreen('chat'); }}>
                      <span className="wow-ava" style={{ background: c.bg }}>{c.ava}</span>
                      <span><b>{c.insta ? '인스타그램 · 내 스토리' : c.name}</b><small>{last ? (last.file ? `📎 ${last.file.name}` : last.text) : '대화 없음'}</small></span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {screen === 'chat' && chatWith && (
            <div className="wow-chat">
              <header className="wow-bar">
                <button onClick={() => setScreen('list')} aria-label="메시지 목록">‹</button>
                <div className="wow-title"><span className="wow-ava sm" style={{ background: contactOf(chatWith)?.bg }}>{contactOf(chatWith)?.ava}</span><b>{contactOf(chatWith)?.insta ? '인스타그램 · 내 스토리' : chatWith}</b></div>
                <span style={{ width: 32 }} />
              </header>
              <div className="wow-chat-list">
                {chats[chatWith].map((m, i) => (
                  <div key={i} className={`wow-msg${m.me ? ' me' : ''}${m.sys ? ' sys' : ''}`}>
                    {m.text && <p>{m.text}</p>}
                    {m.file && (
                      m.file.kind === 'img'
                        ? <button className="wow-file ig" onClick={() => openFromChat(m.file, m.me)} onContextMenu={e => { e.preventDefault(); setFileMenu({ x: e.clientX, y: e.clientY, f: m.file, mine: m.me }); }}>
                            <img src={m.file.thumb} alt="" />
                            <span><b><i className="wow-ig-dot" />instagram.com · 릴스</b><small>wow {m.file.n} · 눌러서 열기 · 우클릭 리믹스</small></span>
                          </button>
                        : <button className="wow-file" onClick={() => openFromChat(m.file, m.me)} onContextMenu={e => { e.preventDefault(); setFileMenu({ x: e.clientX, y: e.clientY, f: m.file, mine: m.me }); }}>
                            <span className="wow-file-ic">PDF</span>
                            <span><b>{m.file.name}</b><small>wow {m.file.n} · 눌러서 열기 · 우클릭 리믹스</small></span>
                          </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="wow-chat-in"><span>메시지</span></div>
            </div>
          )}

          {img && <ImageEditor info={img} doc={doc} onAdd={add} onClose={() => setImg(null)} onPick={onPick} />}

          {sheet && (
            <div className="wow-sheet-bg" onClick={() => setSheet(false)}>
              <div className="wow-sheet" onClick={e => e.stopPropagation()}>
                <div className="wow-sheet-file">{isImg ? <img className="wow-sheet-thumb" src={doc.src} alt="" /> : <span className="wow-file-ic">PDF</span>}<span><b>{fileName}</b><small>숨은 맥락 {n}개</small></span></div>
                {(() => {
                  const s = suggestFor(doc);
                  const Row = ({ list }) => <div className="wow-people">{list.map(c => (
                    <button key={c.name} onClick={() => sendTo(c.name)}>
                      <span className="wow-ava" style={{ background: c.bg }}>{c.ava}</span><span>{c.name}</span>
                    </button>))}</div>;
                  return <>
                    <div className="wow-sug"><b>블립 추천</b><small>{s.reason}</small></div>
                    <Row list={CONTACTS.filter(c => s.names.includes(c.name))} />
                    <input className="wow-find" value={who2} onChange={e => setWho2(e.target.value)} placeholder="🔍 다른 사람 검색" />
                    {who2.trim() && <Row list={CONTACTS.filter(c => c.name.includes(who2.trim()) && !s.names.includes(c.name))} />}
                  </>;
                })()}
                <button className="wow-cancel" onClick={() => setSheet(false)}>취소</button>
              </div>
            </div>
          )}
          {toast && <div className="wow-toast">{toast}</div>}
          {fileMenu && (
            <div className="wow-sheet-bg clear" onPointerDown={() => setFileMenu(null)}>
              <div className="wow-menu" style={{ left: fileMenu.x, top: fileMenu.y }} onPointerDown={e => e.stopPropagation()}>
                <button onClick={() => { const m = fileMenu; setFileMenu(null); openFromChat(m.f, m.mine); }}>열기</button>
                <button onClick={() => { const m = fileMenu; setFileMenu(null); openFromChat(m.f, m.mine, true); }}>리믹스</button>
              </div>
            </div>
          )}
          {/* 홈 인디케이터: 누르면 홈 화면 */}
          <button className="wow-homebar" onClick={() => { setImg(null); setSheet(false); setScreen('home'); }} aria-label="홈 화면으로" />
        </div>
      </div>
      {page && doc?.anchors.find(a => a.id === page.anchorId) && (
        <ProductPage a={doc.anchors.find(x => x.id === page.anchorId)} onBack={() => setPage(null)} />
      )}
      <aside className="wow-found" hidden={!!page}>
        <header>
          <b>대화</b>
          {/* 누가 있는지는 실제로 말이 오간 뒤에만 */}
          {who.length > 0 && <span className="wow-legend2">{who.map(a => <i key={a} style={{ '--who': colorOf(a) }}>{a}{who.length > 1 && a === author && ' (지금)'}</i>)}</span>}
        </header>
        {sug && <Suggest key={sug.kind + sug.key} s={sug} canAttach={eff === 'make'} onAttach={attach} onClose={() => setSug(null)} onName={nameObject} />}
        {!found.length && !sug && <p className="wow-found-empty">글이나 사진 속 궁금한 곳을 눌러보세요.<br />숨은 맥락을 찾으면 여기서 대화가 이어져요.</p>}
        <div className="wow-found-list">
          {found.map(id => doc?.anchors.find(a => a.id === id)).filter(Boolean).map(a => (
            <article key={a.id} className="wow-thread" style={{ '--who': colorOf(authorsOf(a)[0]) }}>
              <div className="wow-thread-ref">
                {a.type === 'image'
                  ? <>{a.thumb ? <img src={a.thumb} alt="" /> : <span className="wow-egg-ph">사진</span>}<span><b>{a.label || '사진 속 사물'}</b><small>{isImg ? "인스타그램 사진" : `${a.page}쪽 사진`}</small></span></>
                  : <><q>{a.quote}</q><small>{a.page}쪽</small></>}
              </div>
              <div className="wow-thread-msgs"><Contexts doc={doc} anchorId={a.id} contexts={a.contexts} chat /></div>
            </article>
          ))}
        </div>
        {found.length > 0 && <p className="wow-found-tip">말을 우클릭하면 댓글을 달 수 있어요</p>}
      </aside>
    </div>
    </WowCtx.Provider>
  );
}
