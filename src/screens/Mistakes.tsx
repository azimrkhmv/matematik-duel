import { useState } from 'react';
import { mistakes, type HistoryRow } from '../engine';
import { uz } from '../text/uz';
import { MathText } from './common';

const PER_PAGE = 5;

export function Mistakes({ history, onNext, onHome }: { history: HistoryRow[]; onNext: () => void; onHome: () => void }) {
  const rows = mistakes(history);
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const [page, setPage] = useState(0);
  const shown = rows.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);

  return (
    <div className="screen mistakes">
      <h1>{uz.mistakes}</h1>
      {rows.length === 0 ? (
        <div className="no-mistakes">{uz.noMistakes}</div>
      ) : (
        <div className="card m-list">
          <div className="m-row m-head">
            <div />
            <div>{uz.player}</div>
            <div>{uz.answered}</div>
            <div>{uz.correctAnswer}</div>
          </div>
          {shown.map((r, i) => (
            <div key={i} className="m-row">
              <div className="m-q">
                <small>{r.q.prompt ? uz.prompts[r.q.prompt as keyof typeof uz.prompts] : ''}{r.golden ? `, ${uz.golden.toLowerCase()}` : ''}</small>
                <div>{r.q.main.map((l, k) => <span key={k}><MathText s={l} />{k < r.q.main.length - 1 ? ';  ' : ''}</span>)}</div>
                <small className="m-why"><MathText s={r.q.explain} /></small>
              </div>
              <div className="m-who"><span className={`chip ${r.side}`}>{uz.players[r.side]}</span></div>
              <div className={`m-ans ${r.value === undefined ? 'none' : 'bad'}`}>{r.value === undefined ? uz.noAnswer : r.value}</div>
              <div className="m-right"><span>{r.q.answer}</span></div>
            </div>
          ))}
        </div>
      )}
      <div className="m-nav">
        {pages > 1 && (
          <>
            <button className="btn big" disabled={page === 0} onClick={() => setPage(page - 1)}>{uz.back}</button>
            <span className="m-page">{uz.page(page + 1, pages)}</span>
            <button className="btn big" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>{uz.forward}</button>
          </>
        )}
        <span className="spacer" />
        <button className="btn big" onClick={onHome}>{uz.home}</button>
        <button className="btn big primary" onClick={onNext}>{uz.nextPair}</button>
      </div>
    </div>
  );
}
