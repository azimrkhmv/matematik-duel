import { useEffect, useMemo, useRef, useState } from 'react';
import type { Choice } from '../App';
import { config } from '../config';
import {
  SIDES, currentFor, pause, resume, startDuel, tap, tick, timeLeftMs,
  type DuelState, type HistoryRow, type Side,
} from '../engine';
import { buildDecks, markSeen } from '../questions';
import { sfx, startMusic, stopMusic } from '../sound';
import { uz } from '../text/uz';
import { WORLDS } from '../worlds';
import { MathText, SoundToggle } from './common';

interface Props {
  choice: Choice;
  onHome: () => void;
  onNext: () => void;
  onAgain: () => void;
  onMistakes: (h: HistoryRow[]) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];
const secs = (s: DuelState) => Math.ceil(timeLeftMs(s) / 1000);
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
// event.timeStamp is performance.now()-based in Chrome; guard against old epoch-based browsers.
const eventTime = (t: number) => (t > 0 && t < 1e11 ? t : performance.now());

export function Duel({ choice, onHome, onNext, onAgain, onMistakes }: Props) {
  const World = WORLDS[choice.game];
  const decks = useMemo(() => buildDecks(choice.topic, choice.variant), [choice]);
  const ref = useRef<DuelState | null>(null);
  const [, setVersion] = useState(0);
  const [count, setCount] = useState<number | null>(config.countdownSeconds);
  const [scene, setScene] = useState<'play' | 'win' | 'result'>('play');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const rerender = () => setVersion((v) => v + 1);

  const apply = (fn: (s: DuelState) => DuelState) => {
    const prev = ref.current;
    if (!prev) return;
    const next = fn(prev);
    if (next === prev) return;
    ref.current = next;
    if (import.meta.env.DEV) (window as unknown as { __duel: DuelState }).__duel = next; // test hook, dev only

    for (const side of SIDES) {
      if (next.lanes[side].qi !== prev.lanes[side].qi) markSeen(choice.topic, choice.variant, currentFor(next, side).q.id);
    }
    if (next.golden && next.golden.n !== prev.golden?.n) sfx.golden();
    // Each new answer gets its own sound: the other side has a different question, so nothing leaks.
    for (const row of next.history.slice(prev.history.length)) {
      if (row.golden) continue;
      if (row.value === row.q.answer) sfx.someoneCorrect(); else sfx.nobodyCorrect();
    }
    if (next.golden?.step === 'reveal' && prev.golden?.step !== 'reveal') {
      const rows = next.history.slice(-2);
      if (rows.some((r) => r.value === r.q.answer)) sfx.someoneCorrect(); else sfx.nobodyCorrect();
    }
    const left = secs(next);
    if (left !== secs(prev) && left <= config.tickLastSeconds && left > 0 && next.phase === 'play') sfx.tick();
    if (next.phase === 'over' && prev.phase !== 'over') {
      stopMusic();
      if (next.winner !== 'draw') sfx.win(choice.game);
      setScene('win');
    }
    const visible = next.phase !== prev.phase || next.lanes !== prev.lanes || next.golden !== prev.golden ||
      next.revealId !== prev.revealId || left !== secs(prev);
    if (visible) rerender();
  };

  // Countdown, then the duel clock starts (PRD 5.3).
  useEffect(() => {
    let alive = true;
    const timers: number[] = [];
    const fontsReady = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready ?? Promise.resolve();
    fontsReady.then(() => {
      if (!alive) return;
      for (let i = 0; i <= config.countdownSeconds; i++) {
        timers.push(window.setTimeout(() => {
          const n = config.countdownSeconds - i;
          if (n > 0) { sfx.beep(); setCount(n); return; }
          sfx.go();
          setCount(null);
          ref.current = startDuel(decks, choice.game, performance.now());
          for (const side of SIDES) markSeen(choice.topic, choice.variant, currentFor(ref.current, side).q.id);
          startMusic(choice.game);
          rerender();
        }, i * 1000));
      }
    });
    const iv = window.setInterval(() => apply((s) => tick(s, performance.now())), 50);
    const onVis = () => { if (document.hidden) apply((s) => pause(s, performance.now())); };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
      stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Win scene lasts 4 s and can be skipped with a tap.
  useEffect(() => {
    if (scene !== 'win') return;
    const t = window.setTimeout(() => setScene('result'), config.winSceneMs);
    return () => clearTimeout(t);
  }, [scene]);

  const s = ref.current;
  const onTap = (side: Side, value: number, t: number) => {
    sfx.click();
    apply((st) => tap(st, side, value, eventTime(t)));
  };
  const worldProps = s
    ? { scores: s.scores, last: s.last, revealId: s.revealId, result: s.phase === 'over' ? s.winner : null }
    : { scores: { blue: 0, red: 0 }, last: { blue: 0, red: 0 }, revealId: 0, result: null };
  const paused = s?.phase === 'paused';

  return (
    <div className="screen duel" onContextMenu={(e) => e.preventDefault()}>
      <div className="topbar">
        <div className="card who blue"><span className="chip blue">{uz.players.blue}</span><b>{s?.scores.blue ?? 0}</b></div>
        <div className="card mid">
          {s && s.golden && s.phase !== 'over'
            ? <span className="golden-label">{uz.golden}</span>
            : <span className={`clock ${s && secs(s) <= config.tickLastSeconds ? 'low' : ''}`}>{clock(s ? secs(s) : config.duelSeconds)}</span>}
          {s && (s.phase === 'play' || s.phase === 'golden') && (
            <button className="btn pause-btn" onClick={() => apply((st) => pause(st, performance.now()))}>{uz.pause}</button>
          )}
        </div>
        <div className="card who red"><b>{s?.scores.red ?? 0}</b><span className="chip red">{uz.players.red}</span></div>
      </div>

      {SIDES.map((side) => (
        <div key={side} className={`card panel ${side}`}>
          {s && !paused && <Panel side={side} s={s} onTap={onTap} />}
        </div>
      ))}

      <div className="card world-box">
        <World {...worldProps} />
        {count !== null && <div className="countdown"><span key={count}>{count}</span></div>}
      </div>

      {paused && (
        <div className="overlay">
          <div className="card dialog">
            <h2>{uz.pause}</h2>
            <button className="btn big primary" onClick={() => { setConfirmEnd(false); apply((st) => resume(st, performance.now())); }}>{uz.resume}</button>
            {confirmEnd
              ? <button className="btn big danger" onClick={onHome}>{uz.endConfirm}</button>
              : <button className="btn big" onClick={() => setConfirmEnd(true)}>{uz.end}</button>}
            <SoundToggle />
          </div>
        </div>
      )}

      {scene === 'win' && (
        <div className="skip" onPointerDown={() => setScene('result')}>
          <span>{uz.tapToSkip}</span>
        </div>
      )}

      {scene === 'result' && s && (
        <div className="overlay">
          <div className="card dialog result">
            <h2 className={s.winner ?? ''}>{s.winner === 'draw' || !s.winner ? uz.draw : uz.winner[s.winner]}</h2>
            <div className="final-score">
              <span className="chip blue">{uz.players.blue} {s.scores.blue}</span>
              <span> : </span>
              <span className="chip red">{s.scores.red} {uz.players.red}</span>
            </div>
            <div className="result-buttons">
              <button className="btn big" onClick={() => onMistakes(s.history)}>{uz.mistakes}</button>
              <button className="btn big primary" onClick={onNext}>{uz.nextPair}</button>
              <button className="btn big" onClick={onAgain}>{uz.playAgain}</button>
              <button className="btn big" onClick={onHome}>{uz.home}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Panel({ side, s, onTap }: { side: Side; s: DuelState; onTap: (side: Side, v: number, t: number) => void }) {
  if (s.phase === 'over') {
    const won = s.winner === side;
    return (
      <div className="panel-end">
        <div className={`end-text ${won ? 'won' : ''}`}>
          {s.winner === 'draw' ? uz.draw : won ? uz.winner[side] : ''}
        </div>
        <div className="end-score">{s.scores[side]}</div>
      </div>
    );
  }
  const p = currentFor(s, side);
  const q = p.q;
  const g = s.golden;
  const lane = s.lanes[side];
  // Own stream: feedback right after the answer. Golden: shared question, locked until the reveal.
  const reveal = g
    ? g.step === 'reveal' ? { value: g.answers[side]?.value, points: null } : null
    : lane.step === 'feedback' ? { value: lane.answer, points: lane.points } : null;
  const locked = !!g && g.step === 'question' && !!g.answers[side];
  const qKey = g ? `g${g.n}` : `${lane.qi}`;
  const open = g ? g.step === 'question' && !locked : lane.step === 'question';

  return (
    <>
      <div className="prompt">{q.prompt ? uz.prompts[q.prompt as keyof typeof uz.prompts] : '\u00a0'}</div>
      <div className="seq">{q.main.map((l, i) => <div key={i}><MathText s={l} /></div>)}</div>
      <div className="bar">
        {open && <div key={qKey} className="bar-fill" style={{ animationDuration: `${s.cfg.questionSeconds}s` }} />}
      </div>
      <div className="answer-area">
        {reveal ? (
          <Reveal side={side} value={reveal.value} answer={q.answer} points={reveal.points} />
        ) : locked ? (
          <div className="locked">{uz.locked}</div>
        ) : (
          <div className="options">
            {p[side].map((v, i) => (
              <button key={`${qKey}-${i}`} className="option"
                onPointerDown={(e) => { e.preventDefault(); onTap(side, v, e.timeStamp); }}>
                <span className="letter">{LETTERS[i]}</span>
                <span className={`val ${String(v).length > 4 ? 'long' : ''}`}>{v}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Reveal({ value, answer, points }: { side: Side; value?: number; answer: number; points: number | null }) {
  const status = value === undefined ? 'none' : value === answer ? 'ok' : 'bad';
  return (
    <div className={`reveal ${status}`}>
      <div className="status">{status === 'ok' ? uz.correct : status === 'bad' ? uz.wrong : uz.noAnswer}</div>
      <div className="right-answer">{uz.correctAnswer}: <b>{answer}</b></div>
      {points !== null && points > 0 && <div className="points">+{points}</div>}
    </div>
  );
}
