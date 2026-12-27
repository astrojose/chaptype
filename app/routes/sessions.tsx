import React from 'react';
import { Link } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { WeakKeys } from '../components/weak-keys';
import { buildMeta } from '../seo';
import { getComparable, hasCurrentScoring, readHistory, readPersonalBest } from '../session-history';
import type { HistoryEntry } from '../session-history';

export function meta() {
  return buildMeta({
    title: 'Recent sessions · Chaptyp',
    path: '/sessions',
    noIndex: true,
  });
}

type Best = { label: string; wpm: number };

// Every quote is its own challenge, so quote bests appear with that quote's results instead.
function readWordBests(storage: Storage, history: HistoryEntry[]): Best[] {
  const rounds = getPracticeModes().flatMap((mode) => (
    mode.rounds?.map(({ id, label }) => ({ label, round: `${mode.id}:${id}` })) ?? []
  ));
  return rounds.flatMap(({ label, round }) => {
    const wpm = readPersonalBest(storage, history, round);
    return wpm === null ? [] : [{ label, wpm }];
  });
}

export default function SessionsRoute() {
  // null until browser storage has been read, so the empty state does not flash
  const [history, setHistory] = React.useState<HistoryEntry[] | null>(null);
  const [bests, setBests] = React.useState<Best[]>([]);

  React.useEffect(() => {
    try {
      const saved = readHistory(localStorage);
      setHistory(saved);
      setBests(readWordBests(localStorage, saved));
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
      {history && history.length > 0 && <SessionHistory history={history} bests={bests} />}
    </section>
  );
}

function SessionHistory({ history, bests }: Readonly<{ history: HistoryEntry[]; bests: Best[] }>) {
  const latest = history.find((entry) => hasCurrentScoring(entry) && !entry.unranked);
  const trend = latest ? getComparable(history, latest.round).slice(0, 7).reverse() : [];
  const fastest = Math.max(1, ...trend.map(({ wpm }) => wpm));

  return (
    <>
      {bests.length > 0 && (
        <section>
          <h2>Personal bests</h2>
          <dl className="history-summary">
            {bests.map(({ label, wpm }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd><strong>{wpm}</strong> WPM</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {latest && trend.length > 1 && (
        <section>
          <h2>Recent speed: {latest.roundLabel ?? 'your latest quote'}</h2>
          <div className="history-chart">
            {/* 80% leaves room for the number above the tallest bar */}
            {trend.map((entry) => (
              <div key={entry.completedAt} className="history-bar-wrap">
                <span className="history-bar-value">{entry.wpm}</span>
                <div className="history-bar" style={{ height: `${Math.max(10, (entry.wpm / fastest) * 80)}%` }} />
              </div>
            ))}
          </div>
        </section>
      )}
      <WeakKeys />
      <h2>Sessions</h2>
      <ol className="history-list">
        {history.slice(0, 10).map((entry) => (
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
      <p className="help-text">Your last ten sessions. Everything is saved in this browser only.</p>
    </>
  );
}
