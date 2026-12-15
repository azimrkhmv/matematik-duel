import { useState } from 'react';
import { isMuted, setMuted } from '../sound';
import { uz } from '../text/uz';

/** Renders "a_3" as a with subscript 3 (the bundled font has no ₃ glyph). */
export function MathText({ s }: { s: string }) {
  const parts = s.split(/([ab])_(\d)/);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 3 === 0) out.push(parts[i]);
    else if (i % 3 === 1) out.push(<span key={i}>{parts[i]}<sub>{parts[i + 1]}</sub></span>);
  }
  return <>{out}</>;
}

export function SoundToggle() {
  const [m, setM] = useState(isMuted());
  return (
    <button className={`btn ${m ? '' : 'primary'}`} aria-pressed={!m} onClick={() => { setMuted(!m); setM(!m); }}>
      {uz.sound}
    </button>
  );
}
