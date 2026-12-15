import { useRef, useState } from 'react';
import { uz } from '../text/uz';

/** Shows browser, screen size and simultaneous fingers, with a dot under each finger (PRD 9.5). */
export function TouchTest({ onBack }: { onBack: () => void }) {
  // A ref, so two fingers landing in the same frame never overwrite each other.
  const live = useRef<Record<number, { x: number; y: number }>>({});
  const [pts, setPts] = useState<Record<number, { x: number; y: number }>>({});
  const [max, setMax] = useState(0);
  const [ready, setReady] = useState(false);

  const update = (next: Record<number, { x: number; y: number }>) => {
    live.current = next;
    setPts(next);
    const list = Object.values(next);
    setMax((m) => Math.max(m, list.length));
    const half = window.innerWidth / 2;
    if (list.some((p) => p.x < half) && list.some((p) => p.x >= half)) setReady(true);
  };
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    update({ ...live.current, [e.pointerId]: { x: e.clientX, y: e.clientY } });
  };
  const move = (e: React.PointerEvent) => {
    if (live.current[e.pointerId]) update({ ...live.current, [e.pointerId]: { x: e.clientX, y: e.clientY } });
  };
  const up = (e: React.PointerEvent) => {
    const next = { ...live.current };
    delete next[e.pointerId];
    live.current = next;
    setPts(next);
  };

  const chrome = navigator.userAgent.match(/Chrom(e|ium)\/([\d.]+)/);
  const browser = chrome ? `Chrome ${chrome[2]}` : navigator.userAgent;
  const n = Object.keys(pts).length;

  return (
    <div className="touch-test" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}>
      <div className="tt-half left" />
      <div className="tt-info">
        <h1>{uz.touchTest}</h1>
        <p>{uz.browser}: <b>{browser}</b></p>
        <p>{uz.screen}: <b>{screen.width} × {screen.height}</b> (oyna {window.innerWidth} × {window.innerHeight}, DPR {window.devicePixelRatio})</p>
        <p>{uz.fingersNow}: <b>{n}</b> · {uz.fingersMax}: <b>{max}</b> · maxTouchPoints: <b>{navigator.maxTouchPoints}</b></p>
        <p className={ready ? 'tt-ready' : 'tt-hint'}>{ready ? uz.touchReady : uz.touchHint}</p>
        <button className="btn big" onPointerDown={(e) => e.stopPropagation()} onClick={onBack}>{uz.home}</button>
      </div>
      {Object.entries(pts).map(([id, p]) => (
        <div key={id} className="tt-dot" style={{ left: p.x, top: p.y }} />
      ))}
    </div>
  );
}
