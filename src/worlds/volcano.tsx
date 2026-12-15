import { memo } from 'react';
import { config } from '../config';
import type { Side } from '../engine';
import { COLORS, sideState, type WorldProps } from './types';
import { C1, C2, LINE, MUTE, PAPER, Paper, STROKE } from './Paper';

// Two cut-open volcanoes: lava in the player's colour rises inside each one.
const TOP = 390;
const BASE = 870;
const BLOBS = Array.from({ length: 14 }, (_, i) => ({
  dx: Math.round(Math.sin(i * 2.4) * 170),
  dy: -240 - ((i * 53) % 220),
  r: 8 + (i % 3) * 4,
  d: (i % 7) * 0.12,
}));

function Volcano({ side, cx, p }: { side: Side; cx: number; p: WorldProps }) {
  const ratio = p.result === side ? 1 : Math.min(1, p.scores[side] / config.fillGoal);
  const st = sideState(p, side, p.scores[side] >= config.closeFill);
  const pts = p.last[side];
  const color = COLORS[side];
  // Rounded mound with a soft crater, and a rounded chamber inside it.
  const cone = `M${cx - 190} ${BASE} C${cx - 120} ${BASE - 40} ${cx - 80} ${TOP + 120} ${cx - 58} ${TOP + 20} Q${cx - 52} ${TOP} ${cx - 34} ${TOP} H${cx + 34} Q${cx + 52} ${TOP} ${cx + 58} ${TOP + 20} C${cx + 80} ${TOP + 120} ${cx + 120} ${BASE - 40} ${cx + 190} ${BASE} Z`;
  const inner = `M${cx - 22} ${TOP + 20} Q${cx - 22} ${TOP + 14} ${cx - 16} ${TOP + 14} H${cx + 16} Q${cx + 22} ${TOP + 14} ${cx + 22} ${TOP + 20} V${BASE - 200} C${cx + 110} ${BASE - 190} ${cx + 120} ${BASE - 40} ${cx} ${BASE - 36} C${cx - 120} ${BASE - 40} ${cx - 110} ${BASE - 190} ${cx - 22} ${BASE - 200} Z`;
  return (
    <g>
      {st === 'win' && BLOBS.map((b, i) => (
        <circle key={i} className="blob" cx={cx} cy={TOP} r={b.r} fill={color} stroke={STROKE} strokeWidth={2}
          style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px`, animationDelay: `${b.d}s` } as React.CSSProperties} />
      ))}
      <g className={st === 'close' ? 'shake' : ''}>
        <path d={cone} fill="#E4E4E0" stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        <clipPath id={`ch-${side}`}><path d={inner} /></clipPath>
        <path d={inner} fill={PAPER} />
        <g clipPath={`url(#ch-${side})`}>
          <rect className="fill" x={cx - 130} y={TOP} width={260} height={BASE - TOP} fill={color} style={{ transform: `scaleY(${ratio})` }} />
        </g>
        <path d={inner} fill="none" stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        <path d={`M${cx} ${TOP} V${TOP - 78}`} stroke={STROKE} strokeWidth={LINE} strokeLinecap="round" />
        <path d={`M${cx} ${TOP - 78} h40 q6 0 6 6 v14 q0 6 -6 6 h-40 Z`} fill={color} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
      </g>
      {st === 'close' && [0, 1, 2].map((i) => (
        <circle key={i} className="rock" cx={cx + (i - 1) * 30} cy={TOP} r={8} fill={MUTE} stroke={STROKE} strokeWidth={2}
          style={{ '--dx': `${(i - 1) * 110}px`, animationDelay: `${i * 0.4}s` } as React.CSSProperties} />
      ))}
      {pts > 0 && !p.result && (
        <g key={p.revealId}>
          <circle className="smoke" cx={cx} cy={TOP - 20} r={22} fill={PAPER} stroke={STROKE} strokeWidth={2} />
          <circle className="smoke" cx={cx + 24} cy={TOP - 34} r={16} fill={PAPER} stroke={STROKE} strokeWidth={2} style={{ animationDelay: '0.15s' }} />
          {pts === 7 && [-1, -0.4, 0.4, 1].map((k, i) => (
            <circle key={i} className="spark" cx={cx} cy={TOP} r={7} fill={C1} stroke={STROKE} strokeWidth={2}
              style={{ '--dx': `${k * 100}px`, animationDelay: `${i * 0.05}s` } as React.CSSProperties} />
          ))}
          <text className="float-points" x={cx} y={TOP - 120} textAnchor="middle" fill={STROKE}>+{pts}</text>
        </g>
      )}
      {st === 'lose' && <ellipse className="ring" cx={cx} cy={TOP - 30} rx={26} ry={10} fill="none" stroke={STROKE} strokeWidth={LINE} />}
    </g>
  );
}

export const VolcanoWorld = memo(function VolcanoWorld(p: WorldProps) {
  const winner = p.result === 'blue' || p.result === 'red' ? p.result : null;
  return (
    <svg className="world" viewBox="0 0 768 970" preserveAspectRatio={p.crop ?? 'xMidYMid slice'}>
      <Paper fill={C2} />
      <rect width={768} height={970} className="sky-tint" fill={C1} style={{ opacity: winner ? 1 : 0 }} />
      <circle cx={660} cy={140} r={44} fill={PAPER} stroke={STROKE} strokeWidth={LINE} />
      <g className={winner ? 'shake-strong' : ''}>
        <Volcano side="blue" cx={200} p={p} />
        <Volcano side="red" cx={568} p={p} />
        <rect x={-10} y={BASE} width={788} height={110} fill={PAPER} stroke={STROKE} strokeWidth={LINE} />
      </g>
    </svg>
  );
});
