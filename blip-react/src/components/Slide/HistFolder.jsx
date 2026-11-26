import './HistFolder.css';

// 오늘 본 것을 하나로 묶은 히스토리 폴더. 빨간 폴더(60%) + '오늘 본 것 중에 ‘전세계 빵지도’'
// 열어 보면 오늘 본 것들이 그 아래 목록으로 (썸네일에선 폴더만 크게)
export default function HistFolder({ layer, play, tr }) {
  return (
    <div className={'hf' + (play ? ' open' : '')}>
      <div className="hf-folder" {...tr('folder', 'img')} aria-hidden="true">
        <i className="hf-tab" />
        <i className="hf-body" />
      </div>
      <p className="hf-kick">오늘 본 것 중에</p>
      <h3 className="hf-title" {...tr('title', 'text')}>‘{layer.label}’</h3>
      {play && layer.seen?.length > 0 && (
        <ul className="hf-list">
          {layer.seen.map((s, i) => <li key={i} {...tr('s' + i)}><b>{s.title}</b>{s.by && <span>{s.by}</span>}</li>)}
        </ul>
      )}
    </div>
  );
}
