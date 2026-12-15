// All sounds are synthesized with Web Audio: self-made, nothing to download (PRD 7, Sound).
import type { Game } from './engine';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let musicTimer: number | undefined;

/** Must run inside a user tap ("Boshlash"): browsers block audio before that. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(m: boolean) {
  muted = m;
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.02);
}
export const isMuted = () => muted;

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; at?: number; to?: number } = {}) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + (opts.at ?? 0);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.vol ?? 0.3, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(dur: number, opts: { vol?: number; at?: number; freq?: number; q?: number; to?: number } = {}) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + (opts.at ?? 0);
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(opts.freq ?? 800, t0);
  if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
  f.Q.value = opts.q ?? 1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.vol ?? 0.4, t0 + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  beep: () => tone(660, 0.18, { type: 'square', vol: 0.15 }),
  go: () => tone(990, 0.45, { type: 'square', vol: 0.18 }),
  // Same neutral click for every tap: it must not tell right from wrong.
  click: () => tone(1200, 0.04, { type: 'triangle', vol: 0.15 }),
  someoneCorrect: () => { tone(523, 0.15, { vol: 0.25 }); tone(784, 0.3, { vol: 0.25, at: 0.12 }); },
  nobodyCorrect: () => tone(220, 0.35, { type: 'triangle', vol: 0.25, to: 160 }),
  tick: () => tone(1800, 0.03, { type: 'square', vol: 0.08 }),
  golden: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.25, { vol: 0.2, at: i * 0.1 })),
  win(game: Game) {
    if (game === 'rocket') {
      noise(3, { vol: 0.5, freq: 200, to: 2000, q: 0.7 });
      tone(200, 2.5, { type: 'sawtooth', vol: 0.06, to: 1200 });
    } else if (game === 'volcano') {
      noise(2.5, { vol: 0.7, freq: 120, to: 60, q: 0.5 });
      tone(70, 1.5, { type: 'sawtooth', vol: 0.15, to: 40 });
      [0.4, 0.8, 1.2].forEach((at) => noise(0.4, { vol: 0.3, freq: 600, at }));
    } else {
      noise(2.5, { vol: 0.35, freq: 1500, q: 0.4 }); // crowd
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.12, at: i * 0.15 }));
    }
  },
};

const MUSIC: Record<Game, number[]> = {
  rocket: [220, 277, 330, 415, 330, 277],
  volcano: [110, 131, 147, 131, 165, 147],
  rope: [262, 330, 392, 330, 294, 349],
};

/** Quiet background loop per world, well under the teacher's voice. */
export function startMusic(game: Game) {
  stopMusic();
  let i = 0;
  musicTimer = window.setInterval(() => {
    const notes = MUSIC[game];
    tone(notes[i % notes.length], 0.5, { type: 'triangle', vol: 0.035 });
    i++;
  }, 500);
}
export function stopMusic() {
  if (musicTimer !== undefined) window.clearInterval(musicTimer);
  musicTimer = undefined;
}
