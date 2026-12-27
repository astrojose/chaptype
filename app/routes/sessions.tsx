import React from 'react';
import { Link } from 'react-router';

import { buildMeta } from '../seo';
import { hasCurrentScoring, readHistory } from '../session-history';
import type { HistoryEntry } from '../session-history';

export function meta() {
  return buildMeta({
    title: 'Recent sessions · Chaptyp',
    path: '/sessions',
    noIndex: true,
  });
}

export default function SessionsRoute() {
  // null until browser storage has been read, so the empty state does not flash
  const [history, setHistory] = React.useState<HistoryEntry[] | null>(null);

  React.useEffect(() => {
    try {
      setHistory(readHistory(localStorage));
    } catch {
      setHistory([]);
    }
  }, []);

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Your practice</p>
          <h1>Recent sessions</h1>
        </div>
        <Link className="secondary-action" to="/">Back to practice</Link>
      </header>
      {history?.length === 0 && (
        <p className="page-summary">Complete a round to see your recent sessions here.</p>
      )}
      {history && history.length > 0 && <SessionHistory history={history} />}
    </section>
  );
}

function SessionHistory({ history }: Readonly<{ history: HistoryEntry[] }>) {
  // Earlier scoring credited text that was never typed, so those entries are listed but not compared.
  const comparable = history.filter(hasCurrentScoring);
  const bestWpm = Math.max(...comparable.map((entry) => entry.wpm));
  const averageAccuracy = Math.round(
    comparable.reduce((total, entry) => total + entry.accuracy, 0) / comparable.length,
  );

  return (
    <>
      {comparable.length > 0 && (
        <>
          <div className="history-summary" aria-label="Practice summary">
            <span><strong>{bestWpm}</strong> best WPM</span>
            <span><strong>{averageAccuracy}%</strong> avg accuracy</span>
          </div>
          <div className="history-chart" aria-label="Recent speed trend">
            {comparable.slice(0, 7).reverse().map((entry) => (
              <div key={`chart-${entry.completedAt}`} className="history-bar-wrap">
                <span className="history-bar-value">{entry.wpm}</span>
                <div
                  className="history-bar"
                  style={{ height: `${Math.max(10, (entry.wpm / Math.max(bestWpm, 1)) * 100)}%` }}
                  title={`${entry.modeName}: ${entry.wpm} WPM`}
                />
              </div>
            ))}
          </div>
        </>
      )}
      <ol className="history-list">
        {history.map((entry) => (
          <li key={entry.completedAt} className="history-item">
            <div>
              <span>{entry.modeName}</span>
              <time className="history-date" dateTime={entry.completedAt}>
                {new Date(entry.completedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
                {entry.roundLabel && ` · ${entry.roundLabel}`}
                {!hasCurrentScoring(entry) && ' · earlier scoring'}
              </time>
            </div>
            <span className="history-stat"><strong>{entry.wpm}</strong> WPM</span>
            <span className="history-stat"><strong>{entry.accuracy}%</strong> accuracy</span>
          </li>
        ))}
      </ol>
      <p className="help-text">The last ten sessions are saved in this browser.</p>
    </>
  );
}
