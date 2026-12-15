import type { Pair, Side } from '../engine';

/** A world only draws what the engine reports (PRD 9.2). */
export interface WorldProps {
  scores: Pair<number>;
  last: Pair<number>; // 0, 5 or 7 from the last reveal
  revealId: number; // changes on every reveal, restarts one-shot effects
  result: Side | 'draw' | null; // set when the duel is over
  crop?: string; // SVG preserveAspectRatio, for small previews
}

export type SideState = 'idle' | 'close' | 'win' | 'lose';

export function sideState(p: WorldProps, side: Side, close: boolean): SideState {
  if (p.result === side) return 'win';
  if (p.result && p.result !== 'draw') return 'lose';
  return close ? 'close' : 'idle';
}

export const COLORS = { blue: '#3D6FE3', red: '#E2484B' };
export const PASTEL = { blue: '#D5E7FA', red: '#FADADB' };
