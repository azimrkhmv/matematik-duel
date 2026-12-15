import { useEffect, useState } from 'react';
import type { Game, HistoryRow } from './engine';
import type { Topic } from './questions';
import { Home } from './screens/Home';
import { Duel } from './screens/Duel';
import { Mistakes } from './screens/Mistakes';
import { TouchTest } from './screens/TouchTest';
import { unlockAudio, stopMusic } from './sound';

export interface Choice { topic: Topic; game: Game; variant: number }
type Screen = { name: 'home' } | { name: 'duel'; key: number } | { name: 'mistakes'; history: HistoryRow[] } | { name: 'touch' };

/** Fixed 1920 x 1080 stage scaled to any screen (PRD 4.3). */
function useStageScale() {
  const calc = () => Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  const [scale, setScale] = useState(calc);
  useEffect(() => {
    const on = () => setScale(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return scale;
}

function goFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => undefined);
}

export function App() {
  const scale = useStageScale();
  const [choice, setChoice] = useState<Choice>({ topic: 'arith', game: 'rocket', variant: 1 });
  const [played, setPlayed] = useState<Set<string>>(new Set());
  const [screen, setScreen] = useState<Screen>({ name: 'home' });

  const start = (c: Choice) => {
    unlockAudio();
    goFullscreen();
    setChoice(c);
    setPlayed((p) => new Set(p).add(`${c.topic}-${c.variant}`));
    setScreen({ name: 'duel', key: Date.now() });
  };
  const nextPair = () => start({ ...choice, variant: (choice.variant % 5) + 1 });
  const home = () => { stopMusic(); setScreen({ name: 'home' }); };

  if (screen.name === 'touch') return <TouchTest onBack={home} />;

  return (
    <div className="viewport">
      <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        {screen.name === 'home' && (
          <Home choice={choice} played={played} onChange={setChoice} onStart={() => start(choice)} onTouchTest={() => setScreen({ name: 'touch' })} />
        )}
        {screen.name === 'duel' && (
          <Duel key={screen.key} choice={choice} onHome={home} onNext={nextPair} onAgain={() => start(choice)}
            onMistakes={(history) => setScreen({ name: 'mistakes', history })} />
        )}
        {screen.name === 'mistakes' && <Mistakes history={screen.history} onNext={nextPair} onHome={home} />}
      </div>
    </div>
  );
}
