import type { Game } from '../engine';

// Small rounded illustrations for the game picker. Flat fills, 2px outlines.
const S = '#1E1E1E';
const W = 3;
const BLUE = '#3D6FE3';
const RED = '#E2484B';

export function GameIcon({ game }: { game: Game }) {
  return (
    <svg viewBox="0 0 240 160" className="game-icon" aria-hidden="true">
      {game === 'rocket' && (
        <g stroke={S} strokeWidth={W} strokeLinejoin="round" strokeLinecap="round">
          <circle cx={42} cy={36} r={5} fill="#fff" />
          <circle cx={196} cy={50} r={4} fill="#fff" />
          <circle cx={186} cy={112} r={6} fill="#fff" />
          <circle cx={54} cy={118} r={4} fill="#fff" />
          <path d="M120 140 q-14 -2 -10 -18 h20 q4 16 -10 18 z" fill="#FCEFB4" />
          <path d="M94 104 q-20 8 -20 30 l24 -12 z M146 104 q20 8 20 30 l-24 -12 z" fill={RED} />
          <path d="M120 18 c26 18 30 58 26 98 q-1 8 -9 8 h-34 q-8 0 -9 -8 c-4 -40 0 -80 26 -98 z" fill="#fff" />
          <path d="M120 18 c14 10 22 26 25 44 h-50 c3 -18 11 -34 25 -44 z" fill={BLUE} />
          <circle cx={120} cy={84} r={12} fill="#E5DCFA" />
        </g>
      )}
      {game === 'volcano' && (
        <g stroke={S} strokeWidth={W} strokeLinejoin="round" strokeLinecap="round">
          <circle cx={190} cy={36} r={14} fill="#fff" />
          <path d="M70 34 q10 -16 24 -6 q14 -12 24 4" fill="none" />
          <path d="M20 140 c30 -8 50 -60 72 -88 q8 -10 18 -10 h20 q10 0 18 10 c22 28 42 80 72 88 z" fill="#E4E4E0" />
          <path d="M100 42 h40 q-2 12 6 22 q6 8 -2 14 q-8 6 -14 -4 q-4 14 -14 8 q-10 -6 -4 -18 q-8 6 -14 -2 q-6 -8 2 -20 z" fill={RED} />
          <path d="M14 140 h212" />
        </g>
      )}
      {game === 'rope' && (
        <g stroke={S} strokeWidth={W} strokeLinejoin="round" strokeLinecap="round">
          <rect x={88} y={124} width={64} height={16} rx={8} fill="#FCEFB4" />
          <path d="M14 140 h212" />
          <path d="M20 92 h200" strokeWidth={5} />
          <path d="M120 92 v22" />
          <path d="M120 98 h18 q4 0 4 4 v6 q0 4 -4 4 h-18 z" fill="#FCEFB4" />
          {[{ x: 54, c: BLUE, d: -1 }, { x: 186, c: RED, d: 1 }].map(({ x, c, d }) => (
            <g key={x} transform={`rotate(${d * 12} ${x} 140)`}>
              <path d={`M${x - 10} 140 l10 -26 l10 26`} fill="none" />
              <rect x={x - 11} y={70} width={22} height={48} rx={11} fill={c} />
              <path d={`M${x} 82 l${-d * 30} 10`} fill="none" />
              <circle cx={x} cy={56} r={13} fill="#fff" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
