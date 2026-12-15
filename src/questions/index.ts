// Question lists, variants and wrong options (PRD section 6).
// Text uses "a_3" for subscripts; the UI renders them with <sub>.

export type Topic = 'arith' | 'geom';
export type QType = 'next' | 'missing' | 'first' | 'diff' | 'formula';
export const TYPES: QType[] = ['next', 'missing', 'first', 'diff', 'formula'];
export const VARIANTS = 5;

export interface Question {
  id: string;
  topic: Topic;
  type: QType;
  prompt: string; // small line above the sequence
  main: string[]; // big lines
  answer: number;
  visible: number[]; // numbers shown in the question
  explain: string; // one-line reason for the mistakes screen
  step: number; // d or q
  addWrong?: number; // geometric "added instead of multiplied"
  mixup?: number; // diff/ratio typical mix-up
}

const STEPS = [2, 3, 4, 5, 10];
const seq = (xs: (number | string)[]) => xs.join(', ');
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function arithmetic(): Question[] {
  const out: Question[] = [];
  const add = (q: Omit<Question, 'topic'>) => out.push({ ...q, topic: 'arith' });
  for (const d of STEPS) {
    for (const a1 of range(1, 20)) {
      const t = [0, 1, 2, 3].map((k) => a1 + k * d);
      if (t[3] > 50) continue;
      const base = { step: d, prompt: '' };
      add({ ...base, id: `a-next-${a1}-${d}`, type: 'next', prompt: 'next', main: [seq([t[0], t[1], t[2], '?'])],
        answer: t[3], visible: t.slice(0, 3), explain: `d = ${d}, ${t[2]} + ${d} = ${t[3]}` });
      const r = t.slice().reverse();
      add({ ...base, id: `a-down-${a1}-${d}`, type: 'next', prompt: 'next', main: [seq([r[0], r[1], r[2], '?'])],
        answer: r[3], visible: r.slice(0, 3), explain: `d = −${d}, ${r[2]} − ${d} = ${r[3]}` });
      for (const i of [1, 2]) {
        const shown = t.map((x, k) => (k === i ? '?' : x));
        add({ ...base, id: `a-miss${i}-${a1}-${d}`, type: 'missing', prompt: 'missing', main: [seq(shown)],
          answer: t[i], visible: t.filter((_, k) => k !== i), explain: `d = ${d}, ${t[i - 1]} + ${d} = ${t[i]}` });
      }
      add({ ...base, id: `a-first-${a1}-${d}`, type: 'first', prompt: 'first', main: [seq(['?', t[1], t[2], t[3]])],
        answer: t[0], visible: t.slice(1), explain: `d = ${d}, ${t[1]} − ${d} = ${t[0]}` });
      add({ ...base, id: `a-diff-${a1}-${d}`, type: 'diff', prompt: 'diff', main: [seq(t)],
        answer: d, visible: t, mixup: t[0], explain: `d = ${t[1]} − ${t[0]} = ${d}` });
    }
    for (const a1 of range(1, 10)) {
      for (const n of [2, 3, 4]) {
        const ans = a1 + (n - 1) * d;
        const how = n === 2 ? `${a1} + ${d}` : `${a1} + ${n - 1} · ${d}`;
        add({ id: `a-form-${a1}-${d}-${n}`, type: 'formula', step: d, prompt: '', main: [`a_1 = ${a1},  d = ${d}`, `a_${n} = ?`],
          answer: ans, visible: [a1, d], explain: `a_${n} = ${how} = ${ans}` });
      }
    }
  }
  return out;
}

export const geomMax = (q: number) => (q <= 4 ? 100 : q === 5 ? 150 : 9000);

function geometric(): Question[] {
  const out: Question[] = [];
  const add = (q: Omit<Question, 'topic'>) => out.push({ ...q, topic: 'geom' });
  for (const q of STEPS) {
    const max = geomMax(q);
    for (const b1 of range(1, q === 10 ? 9 : 12)) {
      const t = [0, 1, 2, 3].map((k) => b1 * q ** k);
      const base = { step: q, prompt: '' };
      if (t[3] <= max) {
        add({ ...base, id: `g-next-${b1}-${q}`, type: 'next', prompt: 'next', main: [seq([t[0], t[1], t[2], '?'])],
          answer: t[3], visible: t.slice(0, 3), addWrong: t[2] + q, explain: `q = ${q}, ${t[2]} · ${q} = ${t[3]}` });
        if (q === 2) {
          const r = t.slice().reverse();
          add({ ...base, id: `g-down-${b1}`, type: 'next', prompt: 'next', main: [seq([r[0], r[1], r[2], '?'])],
            answer: r[3], visible: r.slice(0, 3), addWrong: r[2] - 2, explain: `har had 2 marta kichrayadi, ${r[2]} : 2 = ${r[3]}` });
        }
        // Missing term keeps two neighbouring terms visible, so the answer is unique.
        add({ ...base, id: `g-miss1-${b1}-${q}`, type: 'missing', prompt: 'missing', main: [seq([t[0], '?', t[2], t[3]])],
          answer: t[1], visible: [t[0], t[2], t[3]], addWrong: t[0] + q, explain: `q = ${t[3]} : ${t[2]} = ${q}, ${t[0]} · ${q} = ${t[1]}` });
        add({ ...base, id: `g-miss2-${b1}-${q}`, type: 'missing', prompt: 'missing', main: [seq([t[0], t[1], '?', t[3]])],
          answer: t[2], visible: [t[0], t[1], t[3]], addWrong: t[1] + q, explain: `q = ${t[1]} : ${t[0]} = ${q}, ${t[1]} · ${q} = ${t[2]}` });
      }
      if (t[2] <= max) {
        add({ ...base, id: `g-first-${b1}-${q}`, type: 'first', prompt: 'first', main: [seq(['?', t[1], t[2]])],
          answer: t[0], visible: [t[1], t[2]], addWrong: t[1] - q, explain: `q = ${t[2]} : ${t[1]} = ${q}, ${t[1]} : ${q} = ${t[0]}` });
        add({ ...base, id: `g-ratio-${b1}-${q}`, type: 'diff', prompt: 'ratio', main: [seq(t.slice(0, 3))],
          answer: q, visible: t.slice(0, 3), mixup: t[1] - t[0], explain: `q = ${t[1]} : ${t[0]} = ${q}` });
      }
      for (const n of [2, 3]) {
        const ans = b1 * q ** (n - 1);
        if (ans > max) continue;
        add({ id: `g-form-${b1}-${q}-${n}`, type: 'formula', step: q, prompt: '', main: [`b_1 = ${b1},  q = ${q}`, `b_${n} = ?`],
          answer: ans, visible: [b1, q], addWrong: b1 + (n - 1) * q,
          explain: `b_${n} = ${b1} · ${q}${n === 3 ? '²' : ''} = ${ans}` });
      }
    }
  }
  return out;
}

export const ALL: Record<Topic, Question[]> = { arith: arithmetic(), geom: geometric() };

// ---------- random ----------
export type Rng = () => number;
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: T[], rng: Rng = Math.random): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- variants: each type split into 5 parts with a fixed seed ----------
export function variantPool(topic: Topic, variant: number): Record<QType, Question[]> {
  const rng = mulberry32(topic === 'arith' ? 20261215 : 20261216);
  const pool = {} as Record<QType, Question[]>;
  for (const type of TYPES) {
    const all = shuffle(ALL[topic].filter((q) => q.type === type), rng);
    pool[type] = all.filter((_, i) => i % VARIANTS === variant - 1);
  }
  return pool;
}

// ---------- wrong options ----------
export function wrongOptions(q: Question, rng: Rng = Math.random): number[] {
  const a = q.answer;
  let cands: (number | undefined)[];
  if (q.type === 'diff') cands = [q.mixup, a + 1, a - 1, a + 2, a - 2, a + 3, a + 5];
  else if (q.topic === 'arith') cands = [a + q.step, a - q.step, a + 1, a - 1, a + 2, a - 2, a + 10];
  else cands = [q.addWrong, a * q.step, a + q.step, a - q.step, a + 1, a - 1, a + 2, a - 2, a + 10];
  const ok = (x: number | undefined, taken: number[]): x is number =>
    x !== undefined && Number.isInteger(x) && x > 0 && x !== a && !taken.includes(x) &&
    (q.type === 'diff' || !q.visible.includes(x));
  const valid: number[] = [];
  for (const x of cands) if (ok(x, valid)) valid.push(x);
  const picked = shuffle(valid, rng).slice(0, 3);
  for (let k = 3; picked.length < 3; k++) if (ok(a + k, picked)) picked.push(a + k);
  return picked;
}

// ---------- deck for one duel ----------
export interface Prepared {
  q: Question;
  blue: number[]; // option order on the left
  red: number[]; // separate order on the right (anti-copy)
}

const seen = new Map<string, Set<string>>(); // until reload

export function markSeen(topic: Topic, variant: number, id: string) {
  const key = `${topic}-${variant}`;
  if (!seen.has(key)) seen.set(key, new Set());
  seen.get(key)!.add(id);
}

export interface Decks { blue: Prepared[]; red: Prepared[]; golden: Prepared[] }

const prepare = (q: Question, rng: Rng): Prepared => {
  const opts = [q.answer, ...wrongOptions(q, rng)];
  return { q, blue: shuffle(opts, rng), red: shuffle(opts, rng) };
};

/**
 * Each player gets an own question stream, with the same type at the same position,
 * so both face equal difficulty and nobody waits or copies. Blocks of 5 contain each type once.
 * Unseen questions of the variant come first; golden questions are shared.
 */
export function buildDecks(topic: Topic, variant: number, blocks = 10, rng: Rng = Math.random): Decks {
  const pool = variantPool(topic, variant);
  const key = `${topic}-${variant}`;
  let s = seen.get(key) ?? new Set<string>();
  const total = TYPES.reduce((n, t) => n + pool[t].length, 0);
  if (s.size >= total) { s = new Set(); seen.set(key, s); }
  const queues = {} as Record<QType, Question[]>;
  const used = {} as Record<QType, number>;
  for (const t of TYPES) {
    queues[t] = [...shuffle(pool[t].filter((q) => !s.has(q.id)), rng), ...shuffle(pool[t].filter((q) => s.has(q.id)), rng)];
    used[t] = 0;
  }
  // ponytail: a type pool smaller than the duel cycles; geometric repeats only after ~7 of one type.
  const take = (t: QType) => prepare(queues[t][used[t]++ % queues[t].length], rng);
  const d: Decks = { blue: [], red: [], golden: [] };
  for (let b = 0; b < blocks; b++) {
    for (const t of shuffle(TYPES, rng)) {
      d.blue.push(take(t));
      d.red.push(take(t));
    }
  }
  for (const t of shuffle(TYPES, rng)) d.golden.push(take(t));
  return d;
}
