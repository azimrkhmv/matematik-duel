import { describe, expect, it } from 'vitest';
import { ALL, TYPES, VARIANTS, buildDecks, geomMax, variantPool, wrongOptions, mulberry32, type Question } from './questions';
import { startDuel, tap, tick, pause, resume, pointsFor, fillWinner, mistakes, currentFor, type DuelState, type Side } from './engine';
import { config } from './config';

const nums = (q: Question) => q.main.join(' ').replace(/[ab]_\d/g, '').match(/\d+/g)!.map(Number);

describe('questions (PRD 6)', () => {
  it('counts', () => {
    expect(ALL.geom.length).toBe(279);
    expect(ALL.arith.length).toBeGreaterThan(700);
  });

  for (const topic of ['arith', 'geom'] as const) {
    it(`${topic}: limits, one answer, 4 different positive options`, () => {
      const rng = mulberry32(1);
      const ids = new Set<string>();
      for (const q of ALL[topic]) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        for (const n of [...nums(q), q.answer]) {
          expect(Number.isInteger(n) && n > 0).toBe(true);
          if (q.type !== 'diff' && q.type !== 'formula') expect(n).toBeLessThanOrEqual(topic === 'arith' ? 50 : geomMax(q.step));
        }
        if (topic === 'arith' && q.type === 'formula') expect(q.visible[0]).toBeLessThanOrEqual(10);
        for (let k = 0; k < 30; k++) {
          const w = wrongOptions(q, rng);
          const opts = [q.answer, ...w];
          expect(new Set(opts).size).toBe(4);
          for (const o of w) {
            expect(Number.isInteger(o) && o > 0).toBe(true);
            if (q.type !== 'diff') expect(q.visible).not.toContain(o);
          }
        }
      }
    });

    it(`${topic}: 5 variants share no question and cover every type`, () => {
      const owner = new Map<string, number>();
      for (let v = 1; v <= VARIANTS; v++) {
        const pool = variantPool(topic, v);
        for (const t of TYPES) {
          expect(pool[t].length).toBeGreaterThanOrEqual(7);
          for (const q of pool[t]) {
            expect(owner.has(q.id)).toBe(false);
            owner.set(q.id, v);
          }
        }
      }
      expect(owner.size).toBe(ALL[topic].length);
    });

    it(`${topic}: own streams, same type at each position, no repeat within the first 30 questions`, () => {
      for (let v = 1; v <= VARIANTS; v++) {
        const d = buildDecks(topic, v);
        d.blue.forEach((p, i) => expect(p.q.type).toBe(d.red[i].q.type));
        const first = [...d.blue.slice(0, 15), ...d.red.slice(0, 15)].map((p) => p.q.id);
        expect(new Set(first).size).toBe(30);
        for (let b = 0; b < 7; b++) expect(new Set(d.blue.slice(b * 5, b * 5 + 5).map((p) => p.q.type)).size).toBe(5);
        for (const p of d.blue) expect(p.blue.slice().sort()).toEqual(p.red.slice().sort());
      }
    });
  }

  it('geometric missing term always keeps two neighbours visible', () => {
    for (const q of ALL.geom.filter((q) => q.type === 'missing')) {
      const parts = q.main[0].split(', ');
      const i = parts.indexOf('?');
      expect(i === 1 ? parts[2] !== '?' && parts[3] !== '?' : parts[0] !== '?' && parts[1] !== '?').toBe(true);
    }
  });
});

describe('engine (PRD 5, own streams)', () => {
  const decks = buildDecks('arith', 1);
  const ans = (s: DuelState, side: Side) => currentFor(s, side).q.answer;

  it('scoring: +7 fast, +5 slow, 0 wrong', () => {
    expect(pointsFor(true, 2000)).toBe(7);
    expect(pointsFor(true, 6000)).toBe(5);
    expect(pointsFor(false, 1000)).toBe(0);
  });

  it('answering moves only that side on, the other keeps its question', () => {
    let s = startDuel(decks, 'rocket', 0);
    s = tap(s, 'blue', ans(s, 'blue'), 100); // too early, ignored
    expect(s.lanes.blue.step).toBe('question');
    s = tap(s, 'blue', ans(s, 'blue'), 1000);
    expect(s.scores.blue).toBe(7);
    expect(s.lanes.blue.step).toBe('feedback');
    expect(s.lanes.red.step).toBe('question');
    s = tap(s, 'blue', 1, 1100); // no taps during feedback
    expect(s.history.length).toBe(1);
    s = tick(s, 1000 + config.feedbackMs);
    expect(s.lanes.blue.qi).toBe(1);
    expect(s.lanes.red.qi).toBe(0);
  });

  it('timeout counts as a mistake with 0 points', () => {
    let s = startDuel(decks, 'rocket', 0);
    s = tick(s, config.questionSeconds * 1000);
    expect(s.scores).toEqual({ blue: 0, red: 0 });
    expect(mistakes(s.history).length).toBe(2);
  });

  it('fill wins immediately; rope needs a 30 lead', () => {
    expect(fillWinner('rocket', { blue: 100, red: 30 })).toBe('blue');
    expect(fillWinner('rope', { blue: 60, red: 31 })).toBe(null);
    expect(fillWinner('rope', { blue: 10, red: 40 })).toBe('red');
  });

  it('a fast correct player fills the rocket alone', () => {
    let s = startDuel(decks, 'rocket', 0);
    let now = 0;
    while (s.phase !== 'over' && now < 400_000) {
      now += 50;
      if (s.lanes.blue.step === 'question' && now - s.lanes.blue.start >= 1500) s = tap(s, 'blue', ans(s, 'blue'), now);
      s = tick(s, now);
    }
    expect(s.winner).toBe('blue');
    expect(s.scores.blue).toBe(105);
  });

  it('0:00 with equal scores goes to golden questions, then draw after 5', () => {
    let s = startDuel(decks, 'rope', 0);
    let now = 0;
    while (s.phase !== 'over' && now < 400_000) { now += 50; s = tick(s, now); }
    expect(s.winner).toBe('draw');
    expect(s.history.filter((r) => r.golden).length).toBe(config.goldenMax * 2);
  });

  it('golden: first correct wins at once', () => {
    let s = startDuel(decks, 'rope', 0);
    let now = 0;
    while (s.phase !== 'golden') { now += 50; s = tick(s, now); }
    s = tap(s, 'red', ans(s, 'red'), now + 1000);
    expect(s.winner).toBe('red');
  });

  it('pause stops the clock and gives both sides a fresh question', () => {
    let s = startDuel(decks, 'rocket', 0);
    s = pause(s, 1000);
    s = tick(s, 60_000);
    expect(s.clockMs).toBe(1000);
    s = resume(s, 60_000);
    expect(s.phase).toBe('play');
    expect(s.lanes.blue.qi).toBe(1);
    expect(s.lanes.red.qi).toBe(1);
  });
});
