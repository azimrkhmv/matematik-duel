import { memo } from 'react';
import { config } from '../config';
import type { Side } from '../engine';
import { COLORS, sideState, type WorldProps } from './types';
import { C1, C2, C3, LINE, MUTE, PAPER, Paper, STROKE } from './Paper';

// Tug of war with a lead scale from 30 (blue) through 0 to 30 (red).
const AXIS_Y = 300;
const ROPE_Y = 690;
const UNIT = 10; // px per point on the scale
const MAX_SHIFT = 120; // at a full lead the rival's front puller is in the mud
const CROWD = Array.from({ length: 13 }, (_, i) => 50 + i * 56);
const PASTELS = [C1, C2, C3];

function Person({ x, dir, color, muddy }: { x: number; dir: 1 | -1; color: string; muddy: boolean }) {
  return (
    <g transform={`translate(${x},0) rotate(${dir * 14} 0 800)`} fill="none" stroke={STROKE} strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-14 800 L0 752 L16 800" />
      <rect x={-13} y={664} width={26} height={92} rx={13} fill={muddy ? MUTE : color} />
      <path d={`M0 684 L${-dir * 48} ${ROPE_Y}`} />
      <circle cx={0} cy={638} r={20} fill={PAPER} />
    </g>
  );
}

function Team({ side, p }: { side: Side; p: WorldProps }) {
  const lead = side === 'blue' ? p.scores.blue - p.scores.red : p.scores.red - p.scores.blue;
  const st = sideState(p, side, lead <= -config.closeLead);
  const dir = side === 'blue' ? -1 : 1;
  const xs = side === 'blue' ? [300, 236, 172] : [468, 532, 596];
  const pts = p.last[side];
  const cls = st === 'lose' ? 'fall' : st === 'close' ? 'slide' : st === 'win' ? 'cheer' : '';
  return (
    <g className={cls} style={{ '--dir': dir } as React.CSSProperties}>
      <g key={pts > 0 ? p.revealId : 'still'} className={pts > 0 && !p.result ? 'pull' : ''} style={{ '--dir': dir } as React.CSSProperties}>
        {xs.map((x) => <Person key={x} x={x} dir={dir as 1 | -1} color={COLORS[side]} muddy={st === 'lose'} />)}
      </g>
      {pts === 7 && !p.result && (
        <g key={`d${p.revealId}`}>
          {xs.map((x) => <ellipse key={x} className="dust" cx={x} cy={806} rx={22} ry={8} fill={PAPER} stroke={STROKE} strokeWidth={2} />)}
        </g>
      )}
    </g>
  );
}

export const RopeWorld = memo(function RopeWorld(p: WorldProps) {
  const diff = p.scores.blue - p.scores.red;
  const lead = Math.max(-1, Math.min(1, diff / config.ropeLead));
  const full = p.result === 'blue' ? 1 : p.result === 'red' ? -1 : lead;
  const shift = -full * MAX_SHIFT;
  const marker = -full * config.ropeLead * UNIT; // blue leads to the left
  const won = p.result === 'blue' || p.result === 'red';
  const ticks = Array.from({ length: 7 }, (_, i) => (i - 3) * 10);
  return (
    <svg className="world" viewBox="0 0 768 970" preserveAspectRatio={p.crop ?? 'xMidYMid slice'}>
      <Paper fill={PAPER} />
      <g className={won ? 'crowd-jump' : ''} stroke={STROKE} strokeWidth={LINE}>
        {CROWD.map((x, i) => <circle key={x} cx={x} cy={120 + (i % 2) * 20} r={18} fill={PASTELS[i % 3]} />)}
      </g>
      <rect x={44} y={AXIS_Y - 6} width={680} height={12} rx={6} fill="#E6E6E2" />
      {ticks.map((t) => (
        <g key={t}>
          <circle cx={384 + t * UNIT} cy={AXIS_Y} r={5} fill={STROKE} />
          <text className="tick-label" x={384 + t * UNIT} y={AXIS_Y + 50} textAnchor="middle" fill={t === 0 ? MUTE : STROKE}>{Math.abs(t)}</text>
        </g>
      ))}
      <g className="fill-x" style={{ transform: `translateX(${marker}px)` }}>
        <rect x={354} y={AXIS_Y - 88} width={60} height={50} rx={14} fill={diff > 0 ? COLORS.blue : diff < 0 ? COLORS.red : PAPER} stroke={STROKE} strokeWidth={LINE} />
        <text className="tick-label" x={384} y={AXIS_Y - 53} textAnchor="middle" fill={diff ? PAPER : STROKE}>{Math.abs(diff)}</text>
        <path d={`M376 ${AXIS_Y - 38} L384 ${AXIS_Y - 14} L392 ${AXIS_Y - 38}`} fill={PAPER} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
      </g>
      <rect x={-10} y={804} width={788} height={180} fill="#F2F2EE" stroke={STROKE} strokeWidth={LINE} />
      <rect x={324} y={790} width={120} height={30} rx={15} fill={C1} stroke={STROKE} strokeWidth={LINE} />
      <g className="fill-x" style={{ transform: `translateX(${shift}px)` }}>
        <line x1={-200} x2={968} y1={ROPE_Y} y2={ROPE_Y} stroke={STROKE} strokeWidth={6} strokeLinecap="round" />
        <path d={`M384 ${ROPE_Y} V${ROPE_Y + 52}`} stroke={STROKE} strokeWidth={LINE} />
        <path d={`M384 ${ROPE_Y + 14} h30 q6 0 6 6 v10 q0 6 -6 6 h-30 Z`} fill={C1} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        <Team side="blue" p={p} />
        <Team side="red" p={p} />
      </g>
    </svg>
  );
});
