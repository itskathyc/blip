// dain_bread 계정 = 버전 2 첫 화면(다인이 만든 앱들)을 휴대폰 세로로 다시 놓은 것
import { useState } from 'react';
import AppIcon from '../AppIcon/AppIcon';
import { MINE, FOLDERS } from '../Home/homeApps';
import { APP } from './breadData';
import './Profile.css';

const Icon = ({ a, size = 58 }) => (a.art
  ? <AppIcon art={a.art} size={size} />
  : <span className="pf-ic" style={{ width: size, height: size, background: a.bg, fontSize: size * .5 }}>{a.e}</span>);

// 피드에 올린 '전세계 빵서관'도 다인이 만든 앱이라 맨 앞에
const APPS = [{ t: APP.name, e: '🥐', bg: '#f4f1ea', feed: true }, ...MINE];

// 16칸 = 앱 15개 + 폴더 1개. 앞 10개 = 다인이 만든 것(made), 뒤 6개 = 다인이 리믹스한 것(remix)
const TILES = [...APPS.map(a => ({ kind: 'app', a })), ...FOLDERS.map(f => ({ kind: 'folder', f }))];
const MADE = TILES.slice(0, 10), REMIX = TILES.slice(10, 16);

export default function Profile({ onBack, onOpenPost }) {
  const [folder, setFolder] = useState(null);
  const [bump, setBump] = useState(null);
  const tile = x => x.kind === 'folder'
    ? <button key={x.f.t} className="pf-app" onClick={() => setFolder(x.f)}>
        <span className="pf-folder">{x.f.items.slice(0, 9).map(([t, e, bg]) => <i key={t} style={{ background: bg }}>{e}</i>)}</span><span>{x.f.t}</span>
      </button>
    : <button key={x.a.t} className={'pf-app' + (bump === x.a.t ? ' bump' : '')} onClick={() => { if (x.a.feed) { onOpenPost?.(); return; } setBump(x.a.t); setTimeout(() => setBump(null), 300); }}>
        <Icon a={x.a} /><span>{x.a.t}</span>
      </button>;
  return (
    <div className="pf-root">
      <header className="pf-bar">
        <button onClick={onBack} aria-label="뒤로">‹</button>
        <b>{APP.maker}</b>
        <span />
      </header>
      <div className="pf-who">
        <span className="pf-ava">{APP.ava}</span>
        <span><b>{APP.makerName}</b><small>빵 때문에 비행기 탄 게 열한 번째 · 빵서관 블로그</small></span>
      </div>
      {/* 화면 위 반 = made · 아래 반 = remix */}
      <section className="pf-half">
        <h3>{APP.makerName} <em>made</em><small>{MADE.length}</small></h3>
        <div className="pf-grid">{MADE.map(tile)}</div>
      </section>
      <section className="pf-half remix">
        <h3>{APP.makerName} <em>remix</em><small>{REMIX.length}</small></h3>
        <div className="pf-grid">{REMIX.map(tile)}</div>
      </section>
      {folder && (
        <div className="pf-folder-open" onClick={e => { if (e.target === e.currentTarget) setFolder(null); }}>
          <b>{folder.t}</b>
          <div className="pf-folder-grid">
            {folder.items.map(([t, e, bg]) => <span key={t} className="pf-app"><span className="pf-ic" style={{ width: 58, height: 58, background: bg, fontSize: 29 }}>{e}</span><span>{t}</span></span>)}
          </div>
        </div>
      )}
    </div>
  );
}
