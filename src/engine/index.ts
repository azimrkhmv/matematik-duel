// Duel rules, clock, scoring, winner. Pure functions, no UI code (PRD 5, 9.2).
// Each player answers an own question stream and never waits for the other.
// All times are performance.now()-style milliseconds passed in from outside.
import { config as defaultConfig, type Config } from '../config';
import type { Decks, Prepared, Question } from '../questions';

export type Side = 'blue' | 'red';
export const SIDES: Side[] = ['blue', 'red'];
export type Game = 'rocket' | 'volcano' | 'rope';
export type Phase = 'play' | 'golden' | 'paused' | 'over';
export type Pair<T> = Record<Side, T>;

export interface Tap { value: number; t: number }
export interface HistoryRow { q: Question; side: Side; value?: number; golden: boolean }

/** One player's own stream: a question, then a short feedback, then the next question. */
export interface Lane { qi: number; step: 'question' | 'feedback'; start: number; answer?: number; points: number }

/** The shared golden question after a tie at 0:00: first correct answer wins. */
export interface Golden { n: number; step: 'question' | 'reveal'; start: number; answers: Partial<Pair<Tap>> }

export interface DuelState {
  game: Game;
  cfg: Config;
  decks: Decks;
  phase: Phase;
  pausedFrom: Phase | null;
  lanes: Pair<Lane>;
  golden: Golden | null;
  clockMs: number;
  lastNow: number;
  scores: Pair<number>;
  last: Pair<number>; // points of the latest scoring event, for the worlds
  revealId: number; // changes on every answer, restarts one-shot effects
  history: HistoryRow[];
  winner: Side | 'draw' | null;
}

const lane = (qi: number, now: number): Lane => ({ qi, step: 'question', start: now, points: 0 });

export function startDuel(decks: Decks, game: Game, now: number, cfg: Config = defaultConfig): DuelState {
  return {
    game, cfg, decks, phase: 'play', pausedFrom: null, lanes: { blue: lane(0, now), red: lane(0, now) }, golden: null,
    clockMs: 0, lastNow: now, scores: { blue: 0, red: 0 }, last: { blue: 0, red: 0 }, revealId: 0, history: [], winner: null,
  };
}

const at = (deck: Prepared[], i: number) => deck[i % deck.length];
/** The question a side sees now (own stream, or the shared golden one). */
export function currentFor(s: DuelState, side: Side): Prepared {
  return s.golden ? at(s.decks.golden, s.golden.n - 1) : at(s.decks[side], s.lanes[side].qi);
}
export const timeLeftMs = (s: DuelState) => Math.max(0, s.cfg.duelSeconds * 1000 - s.clockMs);

/** Points for one answer: +5 correct, +2 more if it took under fastMs. */
export function pointsFor(correct: boolean, ms: number, cfg: Config = defaultConfig): number {
  return correct ? cfg.pointsCorrect + (ms <= cfg.fastMs ? cfg.pointsFastBonus : 0) : 0;
}

/** Winner by filling / rope lead, or null if nobody yet (PRD 5.3). */
export function fillWinner(game: Game, sc: Pair<number>, cfg: Config = defaultConfig): Side | null {
  if (game === 'rope') {
    const lead = sc.blue - sc.red;
    return lead >= cfg.ropeLead ? 'blue' : -lead >= cfg.ropeLead ? 'red' : null;
  }
  if (Math.max(sc.blue, sc.red) < cfg.fillGoal) return null;
  return leader(sc);
}

export const leader = (sc: Pair<number>): Side | null => (sc.blue > sc.red ? 'blue' : sc.red > sc.blue ? 'red' : null);

function advanceClock(s: DuelState, now: number): DuelState {
  if (s.phase === 'paused' || s.phase === 'over') return s;
  return { ...s, clockMs: s.clockMs + Math.max(0, now - s.lastNow), lastNow: now };
}

/** Close a side's open question with an answer (or none on timeout). */
function answer(s: DuelState, side: Side, value: number | undefined, t: number): DuelState {
  const l = s.lanes[side];
  const { q } = currentFor(s, side);
  const pts = pointsFor(value === q.answer, t - l.start, s.cfg);
  const scores = { ...s.scores, [side]: s.scores[side] + pts };
  const next: DuelState = {
    ...s, scores,
    lanes: { ...s.lanes, [side]: { ...l, step: 'feedback', start: t, answer: value, points: pts } },
    last: { blue: 0, red: 0, [side]: pts } as Pair<number>,
    revealId: s.revealId + 1,
    history: [...s.history, { q, side, value, golden: false }],
  };
  const w = fillWinner(s.game, scores, s.cfg);
  return w ? { ...next, phase: 'over', winner: w } : next;
}

function startGolden(s: DuelState, n: number, now: number): DuelState {
  return { ...s, phase: 'golden', golden: { n, step: 'question', start: now, answers: {} } };
}

function revealGolden(s: DuelState, now: number): DuelState {
  const g = s.golden!;
  const { q } = currentFor(s, 'blue');
  const rows = SIDES.map((side) => ({ q, side, value: g.answers[side]?.value, golden: true }));
  const correct = SIDES.filter((side) => g.answers[side]?.value === q.answer);
  const times = correct.map((side) => g.answers[side]!.t);
  const w = correct.length === 1 || (correct.length === 2 && times[0] !== times[1]) ? correct[times.indexOf(Math.min(...times))] : null;
  const next = { ...s, golden: { ...g, step: 'reveal' as const, start: now }, history: [...s.history, ...rows], revealId: s.revealId + 1, last: { blue: 0, red: 0 } };
  if (w) return { ...next, winner: w };
  if (g.n >= s.cfg.goldenMax) return { ...next, winner: 'draw' };
  return next;
}

export function tick(state: DuelState, now: number): DuelState {
  let s = advanceClock(state, now);
  const { cfg } = s;
  if (s.phase === 'play') {
    for (const side of SIDES) {
      const l = s.lanes[side];
      if (l.step === 'question' && now - l.start >= cfg.questionSeconds * 1000) s = answer(s, side, undefined, now);
      else if (l.step === 'feedback' && now - l.start >= cfg.feedbackMs) s = { ...s, lanes: { ...s.lanes, [side]: lane(l.qi + 1, now) } };
      if (s.phase !== 'play') return s;
    }
    if (s.clockMs >= cfg.duelSeconds * 1000) {
      // 0:00: open questions are dropped, the leader wins, a tie goes to the golden question.
      const w = leader(s.scores);
      return w ? { ...s, phase: 'over', winner: w } : startGolden(s, 1, now);
    }
  }
  if (s.phase === 'golden' && s.golden) {
    const g = s.golden;
    if (g.step === 'question' && now - g.start >= cfg.questionSeconds * 1000) return revealGolden(s, now);
    if (g.step === 'reveal' && now - g.start >= cfg.revealMs) {
      return s.winner ? { ...s, phase: 'over' } : startGolden(s, g.n + 1, now);
    }
  }
  return s;
}

/** A tap at event time t. Only the first tap per question counts; leftover taps right after a new question are ignored. */
export function tap(state: DuelState, side: Side, value: number, t: number): DuelState {
  const s = state;
  if (s.phase === 'play') {
    const l = s.lanes[side];
    const age = t - l.start;
    if (l.step !== 'question' || age < s.cfg.ignoreTapMs || age >= s.cfg.questionSeconds * 1000) return s;
    return answer(advanceClock(s, Math.max(t, s.lastNow)), side, value, t);
  }
  if (s.phase === 'golden' && s.golden && s.golden.step === 'question') {
    const g = s.golden;
    const age = t - g.start;
    if (g.answers[side] || age < s.cfg.ignoreTapMs) return s;
    const answers = { ...g.answers, [side]: { value, t } };
    const n = { ...s, golden: { ...g, answers } };
    const hit = value === currentFor(s, side).q.answer;
    return hit || (answers.blue && answers.red) ? revealGolden(n, t) : n;
  }
  return s;
}

export function pause(state: DuelState, now: number): DuelState {
  if (state.phase !== 'play' && state.phase !== 'golden') return state;
  const s = advanceClock(state, now);
  return { ...s, phase: 'paused', pausedFrom: s.phase };
}

/** Open questions are dropped on pause: each side gets a fresh one, a golden try is not used up. */
export function resume(s: DuelState, now: number): DuelState {
  if (s.phase !== 'paused') return s;
  const base = { ...s, lastNow: now, pausedFrom: null };
  if (s.pausedFrom === 'golden' && s.golden) {
    if (s.winner) return { ...base, phase: 'over' };
    const done = s.golden.step === 'reveal';
    const g = startGolden(base, done ? s.golden.n + 1 : s.golden.n, now);
    // a dropped golden question is replaced by the next one in the golden deck
    return done ? g : { ...g, decks: { ...g.decks, golden: [...g.decks.golden.slice(1), g.decks.golden[0]] } };
  }
  return { ...base, phase: 'play', lanes: { blue: lane(s.lanes.blue.qi + 1, now), red: lane(s.lanes.red.qi + 1, now) } };
}

/** Rows for the mistakes screen: wrong or silent answers. */
export const mistakes = (h: HistoryRow[]) => h.filter((r) => r.value !== r.q.answer);
