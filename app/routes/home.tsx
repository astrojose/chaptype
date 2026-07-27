import React from 'react';
import { Link, useNavigate } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { buildMeta } from '../seo';

export function meta() {
  return buildMeta({
    title: 'Chaptyp — Swahili-first typing practice',
    description: 'Build speed and vocabulary at once with typing drills built around Swahili words, sentences, and texts.',
    path: '/',
  });
}

type HistoryEntry = {
  modeId: string;
  modeName: string;
  wpm: number;
  accuracy: number;
  completedAt: string;
};

export default function HomeRoute() {
  const practiceModes = React.useMemo(() => getPracticeModes(), []);
  const [history, setHistory] = React.useState<HistoryEntry[]>([]);
  const [difficultyFilter, setDifficultyFilter] = React.useState('All');
  const navigate = useNavigate();
  const difficulties = React.useMemo(
    () => ['All', ...Array.from(new Set(practiceModes.map((mode) => mode.metadata.difficulty)))],
    [practiceModes],
  );
  const visibleModes = React.useMemo(
    () => difficultyFilter === 'All'
      ? practiceModes
      : practiceModes.filter((mode) => mode.metadata.difficulty === difficultyFilter),
    [difficultyFilter, practiceModes],
  );
  const bestWpm = history.length ? Math.max(...history.map((entry) => entry.wpm)) : 0;
  const averageAccuracy = history.length
    ? Math.round(history.reduce((total, entry) => total + entry.accuracy, 0) / history.length)
    : 0;

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('session-history');
      if (stored) setHistory(JSON.parse(stored));
    } catch {
      // localStorage unavailable — ignore silently
    }
  }, []);

  // Digit keys 1–9 jump directly to that practice mode
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).tagName === 'INPUT') return;
      const index = parseInt(event.key, 10) - 1;
      if (index >= 0 && index < practiceModes.length) {
        navigate(`/practice/${practiceModes[index].id}`);
      }
    }
    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [navigate, practiceModes]);

  return (
    <section className="page home-page">
      <header className="hero-section">
        <p className="eyebrow">Swahili-first</p>
        <h1>Typing that teaches you language.</h1>
        <p className="hero-sub">
          Build speed and vocabulary at once. Each session uses structured Swahili
          content — words, sentences, and texts chosen to build real language muscle
          alongside typing skill.
        </p>
      </header>

      <div>
        <div className="section-heading">
          <p className="section-label">Practice modes</p>
          <div className="mode-filters" role="group" aria-label="Filter by difficulty">
            {difficulties.map((difficulty) => (
              <button
                key={difficulty}
                type="button"
                className={`mode-filter${difficultyFilter === difficulty ? ' is-active' : ''}`}
                aria-pressed={difficultyFilter === difficulty}
                onClick={() => setDifficultyFilter(difficulty)}
              >
                {difficulty}
              </button>
            ))}
          </div>
        </div>
        <nav className="mode-list" aria-label="Practice modes">
          {visibleModes.map((mode) => {
            const originalIndex = practiceModes.findIndex((item) => item.id === mode.id);
            return (
            <Link key={mode.id} to={`/practice/${mode.id}`} className="mode-item">
              <div className="mode-item-body">
                <span className="mode-name">{mode.name}</span>
                <span className="mode-desc">{mode.description}</span>
              </div>
              <div className="mode-meta">
                <span className="mode-tag">{mode.metadata.difficulty}</span>
                <span className="mode-tag">{mode.metadata.language}</span>
                <span className="kbd-hint mode-shortcut" aria-hidden="true">{originalIndex + 1}</span>
                <span className="mode-cta">Start →</span>
              </div>
            </Link>
            );
          })}
        </nav>
        {visibleModes.length === 0 && (
          <p className="empty-state">No practice modes match this difficulty.</p>
        )}
      </div>

      <aside className="shortcut-guide" aria-label="Keyboard shortcuts">
        <div>
          <p className="section-label">Quick keys</p>
          <p>Jump to a mode with <kbd>1</kbd>–<kbd>9</kbd>, or open commands with <kbd>⌘K</kbd>/<kbd>Ctrl K</kbd>.</p>
        </div>
      </aside>

      {history.length > 0 && (
        <div>
          <div className="section-heading">
            <p className="section-label">Recent sessions</p>
            <div className="history-summary" aria-label="Practice summary">
              <span><strong>{bestWpm}</strong> best WPM</span>
              <span><strong>{averageAccuracy}%</strong> avg accuracy</span>
            </div>
          </div>
          <div className="history-chart" aria-label="Recent speed trend">
            {history.slice(0, 7).reverse().map((entry) => (
              <div key={`chart-${entry.completedAt}`} className="history-bar-wrap">
                <span className="history-bar-value">{entry.wpm}</span>
                <div
                  className="history-bar"
                  style={{ height: `${Math.max(10, (entry.wpm / bestWpm) * 100)}%` }}
                  title={`${entry.modeName}: ${entry.wpm} WPM`}
                />
              </div>
            ))}
          </div>
          <ol className="history-list">
            {history.map((entry) => (
              <li key={entry.completedAt} className="history-item">
                <div className="history-item-meta">
                  <span className="history-mode">{entry.modeName}</span>
                  <time className="history-date" dateTime={entry.completedAt}>
                    {new Date(entry.completedAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </time>
                </div>
                <div className="history-item-stats">
                  <span className="history-stat">
                    <strong>{entry.wpm}</strong> WPM
                  </span>
                  <span className="history-stat">
                    <strong>{entry.accuracy}%</strong> accuracy
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
