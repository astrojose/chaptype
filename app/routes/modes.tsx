import React from 'react';
import { Link, useNavigate } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { buildPracticePath } from '../practice-session';
import { buildMeta } from '../seo';

export function meta() {
  return buildMeta({
    title: 'Swahili Typing Practice Modes · Chaptyp',
    description: 'Choose between short vocabulary rounds and full Swahili passages from East African literature.',
    path: '/practice',
  });
}

export default function ModesRoute() {
  const practiceModes = React.useMemo(() => getPracticeModes(), []);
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

  // Digit keys 1–9 jump directly to that practice mode
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).tagName === 'INPUT') return;
      const index = parseInt(event.key, 10) - 1;
      if (index >= 0 && index < practiceModes.length) {
        navigate(buildPracticePath(practiceModes[index].id));
      }
    }
    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [navigate, practiceModes]);

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Practice</p>
          <h1>Swahili typing practice modes</h1>
        </div>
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
      </header>

      <nav aria-label="Practice modes">
        {visibleModes.map((mode) => (
          <Link key={mode.id} to={buildPracticePath(mode.id)} prefetch="intent" className="mode-item">
            <span className="mode-item-body">
              <span className="mode-name">{mode.name}</span>
              <span className="mode-desc">{mode.description}</span>
              <span className="mode-desc">{mode.metadata.difficulty} · {mode.metadata.language}</span>
            </span>
            <kbd aria-hidden="true">{practiceModes.indexOf(mode) + 1}</kbd>
            <span className="mode-cta">Start</span>
          </Link>
        ))}
      </nav>
      {visibleModes.length === 0 && (
        <p className="page-summary">No practice modes match this difficulty.</p>
      )}
      <p className="help-text">
        Press <kbd>1</kbd>–<kbd>{practiceModes.length}</kbd> to start a mode.
      </p>
    </section>
  );
}
