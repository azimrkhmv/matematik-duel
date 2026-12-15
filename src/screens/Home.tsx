import type { Choice } from '../App';
import type { Game } from '../engine';
import type { Topic } from '../questions';
import { uz } from '../text/uz';
import { GameIcon } from './GameIcon';
import { SoundToggle } from './common';

const TOPICS: Topic[] = ['arith', 'geom'];
const GAMES: Game[] = ['rocket', 'volcano', 'rope'];
const EXAMPLE: Record<Topic, string> = { arith: '2, 5, 8, 11', geom: '2, 6, 18, 54' };

interface Props {
  choice: Choice;
  played: Set<string>;
  onChange: (c: Choice) => void;
  onStart: () => void;
  onTouchTest: () => void;
}

export function Home({ choice, played, onChange, onStart, onTouchTest }: Props) {
  const set = (p: Partial<Choice>) => onChange({ ...choice, ...p });
  return (
    <div className="screen home">
      <header className="home-head">
        <h1>{uz.title}</h1>
        <div className="corner">
          <SoundToggle />
          <button className="btn" onClick={onTouchTest}>{uz.touchTest}</button>
        </div>
      </header>

      <div className="card home-card">
        <div className="row-label">{uz.topic}</div>
        <div className="seg two">
          {TOPICS.map((t) => (
            <button key={t} className={`btn opt topic ${choice.topic === t ? 'primary' : ''}`} onClick={() => set({ topic: t })}>
              <span className="topic-name">{uz.topics[t]}</span>
              <span className="topic-ex">{EXAMPLE[t]}</span>
            </button>
          ))}
        </div>

        <div className="row-label">{uz.game}</div>
        <div className="seg three">
          {GAMES.map((g) => (
            <button key={g} className={`btn opt game ${choice.game === g ? 'primary' : ''}`} onClick={() => set({ game: g })}>
              <div className={`preview ${g}`}><GameIcon game={g} /></div>
              <span>{uz.games[g]}</span>
            </button>
          ))}
        </div>

        <div className="row-label">{uz.variant}</div>
        <div className="variant-row">
          <div className="seg five">
            {[1, 2, 3, 4, 5].map((v) => (
              <button key={v} className={`btn opt variant ${choice.variant === v ? 'primary' : ''} ${played.has(`${choice.topic}-${v}`) ? 'played' : ''}`}
                onClick={() => set({ variant: v })} aria-label={uz.variantButton(v)}>
                {v}
              </button>
            ))}
          </div>
          <button className="btn primary start" onClick={onStart}>{uz.start}</button>
        </div>
      </div>
    </div>
  );
}
