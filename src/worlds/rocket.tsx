import { memo } from 'react';
import { config } from '../config';
import type { Side } from '../engine';
import { COLORS, sideState, type WorldProps } from './types';
import { C1, C3, LINE, MUTE, PAPER, Paper, STROKE } from './Paper';

const STARS = Array.from({ length: 22 }, (_, i) => ({ x: 40 + ((i * 197) % 690), y: 50 + ((i * 89) % 360), r: 4 + (i % 3) * 2 }));
const TANK = { y: 500, h: 290 };
const GROUND = 880;

function Rocket({ side, cx, p }: { side: Side; cx: number; p: WorldProps }) {
  const ratio = p.result === side ? 1 : Math.min(1, p.scores[side] / config.fillGoal);
  const st = sideState(p, side, p.scores[side] >= config.closeFill);
  const color = COLORS[side];
  const pts = p.last[side];
  const surface = TANK.y + TANK.h * (1 - ratio);
  return (
    <g transform={`translate(${cx},0)`}>
      <g className={st === 'close' ? 'shake' : st === 'win' ? 'launch' : ''}>
        {(st === 'win' || pts === 7) && (
          <path key={p.revealId} className={st === 'win' ? 'flame-on' : 'flash-once'}
            d={`M-30 850 Q-30 ${st === 'win' ? 960 : 920} 0 ${st === 'win' ? 1010 : 950} Q30 ${st === 'win' ? 960 : 920} 30 850 Z`}
            fill={C1} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        )}
        <path d="M-58 690 Q-108 740 -108 830 L-58 806 Z M58 690 Q108 740 108 830 L58 806 Z" fill={color} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        <path d="M-58 440 Q-58 330 0 270 Q58 330 58 440 V830 Q58 846 42 846 H-42 Q-58 846 -58 830 Z" fill={PAPER} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        <path d="M-58 440 Q-58 330 0 270 Q58 330 58 440 Z" fill={color} stroke={STROKE} strokeWidth={LINE} strokeLinejoin="round" />
        <circle cx={0} cy={395} r={20} fill={C3} stroke={STROKE} strokeWidth={LINE} />
        <rect x={-26} y={846} width={52} height={14} rx={4} fill={MUTE} stroke={STROKE} strokeWidth={LINE} />
        <clipPath id={`tank-${side}`}><rect x={-30} y={TANK.y} width={60} height={TANK.h} rx={14} /></clipPath>
        <rect x={-30} y={TANK.y} width={60} height={TANK.h} rx={14} fill="#F2F2EE" />
        <g clipPath={`url(#tank-${side})`}>
          <rect className="fill" x={-30} y={TANK.y} width={60} height={TANK.h} fill={color} style={{ transform: `scaleY(${ratio})` }} />
          {pts > 0 && !p.result && (
            <g key={p.revealId}>
              {[-12, 0, 12].map((x, i) => (
                <circle key={i} className="bubble" cx={x} cy={surface + 12} r={5} fill={PAPER} stroke={STROKE} strokeWidth={2}
                  style={{ animationDelay: `${0.35 + i * 0.1}s` }} />
              ))}
            </g>
          )}
        </g>
        <rect x={-30} y={TANK.y} width={60} height={TANK.h} rx={14} fill="none" stroke={STROKE} strokeWidth={LINE} />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={14} x2={30} y1={TANK.y + TANK.h * f} y2={TANK.y + TANK.h * f} stroke={STROKE} strokeWidth={2} />
        ))}
        {st === 'close' && <circle className="blink" cx={0} cy={395} r={8} fill={color} />}
      </g>
      {st === 'lose' && (
        <g className="puff" fill={PAPER} stroke={STROKE} strokeWidth={LINE}>
          <circle cx={-34} cy={862} r={22} /><circle cx={40} cy={866} r={18} /><circle cx={4} cy={852} r={28} />
        </g>
      )}
      {pts > 0 && !p.result && (
        <text key={`t${p.revealId}`} className="float-points" x={0} y={240} textAnchor="middle" fill={STROKE}>+{pts}</text>
      )}
    </g>
  );
}

export const RocketWorld = memo(function RocketWorld(p: WorldProps) {
  const launching = p.result === 'blue' || p.result === 'red';
  const pads = (['blue', 'red'] as Side[]).map((s, i) => ({ s, cx: i === 0 ? 230 : 538 }));
  return (
    <svg className="world" viewBox="0 0 768 970" preserveAspectRatio={p.crop ?? 'xMidYMid slice'}>
      <Paper fill={C3} />
      <g className={launching ? 'stream' : ''}>
        {[0, -970].map((dy) => (
          <g key={dy} transform={`translate(0,${dy})`} fill={PAPER} stroke={STROKE} strokeWidth={2}>
            {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} />)}
          </g>
        ))}
      </g>
      <g className={launching ? 'camera-down' : ''}>
        <circle cx={650} cy={150} r={48} fill={C1} stroke={STROKE} strokeWidth={LINE} />
        <circle cx={634} cy={136} r={9} fill="none" stroke={STROKE} strokeWidth={2} />
        <rect x={-10} y={GROUND} width={788} height={110} fill={PAPER} stroke={STROKE} strokeWidth={LINE} />
        {pads.map(({ s, cx }) => (
          <rect key={s} x={cx + 124} y={440} width={30} height={GROUND - 440} rx={6} fill={PAPER} stroke={STROKE} strokeWidth={LINE} />
        ))}
        {pads.filter(({ s }) => p.result !== s).map(({ s, cx }) => <Rocket key={s} side={s} cx={cx} p={p} />)}
      </g>
      {pads.filter(({ s }) => p.result === s).map(({ s, cx }) => <Rocket key={s} side={s} cx={cx} p={p} />)}
    </svg>
  );
});
