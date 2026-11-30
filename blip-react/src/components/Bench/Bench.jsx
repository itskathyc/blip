import './Bench.css';

// 벤치 (하단 2/3): 조합형 툴 V1 — 애셋 슬롯 × 액션 블록 (docs/specs/2026-11-27-tool-bench-design.md)
//   떠 있는 아이템을 슬롯에 끌어 놓으면, 그 애셋 종류에 맞는 액션만 불이 들어옴.
//   결과는 늘 장이 아님: [배경으로 등록] = 지금 장의 배경, [그라데이션 추가] = 변형된 애셋으로 돌아옴.
//   [배경 제거]는 누끼가 준비된 데모 애셋이 아직 없어 꺼 둠 — 되는 척하지 않음.
export default function Bench({ asset, onClear, onAct }) {
  const img = asset && !!asset.src;
  const label = asset ? (asset.text || asset.name || '애셋').split('\n')[0].slice(0, 12) : '';
  const ACTS = [
    { k: 'bg', t: '배경으로 등록', on: img, why: img ? '지금 보는 장의 배경이 돼요' : '사진 애셋을 담으면 켜져요' },
    { k: 'grad', t: '그라데이션 추가', on: !!asset, why: asset ? '그라데이션을 입힌 애셋으로 돌려줘요' : '애셋을 담으면 켜져요' },
    { k: 'cut', t: '배경 제거', on: false, why: '누끼가 준비된 데모 애셋이 아직 없어요' }
  ];
  return (
    <div className="bench" aria-label="툴 벤치">
      <div className={'bn-slot' + (asset ? ' full' : '')} data-bench-slot title="떠 있는 아이템을 여기에 끌어 놓기">
        {asset
          ? (
            <>
              {asset.src ? <img src={asset.src} alt="" draggable={false} /> : <b>{label[0]}</b>}
              <span>{label}</span>
              <button className="bn-x" onClick={onClear} aria-label="슬롯 비우기">×</button>
            </>
          )
          : <span className="bn-ph">애셋 끌어 놓기</span>}
      </div>
      <i className="bn-wire" aria-hidden="true" />
      {ACTS.map(a => (
        <button key={a.k} className={'bn-act' + (a.on ? ' on' : '')} disabled={!a.on} title={a.why} onClick={() => onAct(a.k)}>{a.t}</button>
      ))}
    </div>
  );
}
