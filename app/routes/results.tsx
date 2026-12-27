import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { ContentReference } from '../components/content-reference';
import { buildMeta } from '../seo';

export function meta() {
  return buildMeta({
    title: 'Results · Chaptyp',
    path: '/results',
    noIndex: true,
  });
}

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest('[contenteditable="true"]') !== null ||
    target.closest('.cmd-palette') !== null ||
    target.closest('a, button, input, textarea, select') !== null
  );
}

type RetryState = { mode: { id: string }; session: { round?: { id: string } } };

function getRetryPath({ mode, session }: RetryState) {
  return `/practice/${mode.id}${session.round ? `?round=${session.round.id}` : ''}`;
}

export default function ResultsRoute() {
  const { state } = useLocation();
  const navigate = useNavigate();

  // Enter key → try again (same mode and length); ignore if focus is on an interactive element
  React.useEffect(() => {
    if (!state?.mode) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Enter' || event.defaultPrevented) return;
      if (isInteractiveTarget(event.target)) return;
      navigate(getRetryPath(state as RetryState));
    }
    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [navigate, state]);

  if (!state?.result || !state?.mode) {
    return (
      <section className="page state-page">
        <p className="eyebrow">Results</p>
        <h1>No completed session found.</h1>
        <p className="page-summary">Finish a practice session to view your typing summary.</p>
        <Link className="primary-action" to="/">
          Choose a practice mode
        </Link>
      </section>
    );
  }

  const { mode, result, session, typedWords } = state as {
    mode: { id: string; name: string };
    result: {
      wpm: number;
      accuracy: number;
      mistakes: number;
      elapsedSeconds: number;
    };
    session: {
      text: string;
      round?: { id: string; label: string };
      translations?: (string | null)[];
      meta: { category: string; sourceAttribution: string; authorOrigin: string };
    };
    typedWords?: string[];
  };

  // Quotes have no translations. Single words may have none either, but are still worth reviewing.
  const missedWords: { sw: string; en: string | null }[] = [];
  if (typedWords && session.translations) {
    // A timed round ends before all of its words are reached
    const words = session.text.trim().split(/\s+/).slice(0, typedWords.length);
    const translations = session.translations;
    words.forEach((word, i) => {
      if (typedWords[i] !== word) missedWords.push({ sw: word, en: translations[i] });
    });
  }

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Session complete{session.round && ` · ${session.round.label}`}</p>
          <h1>{mode.name}</h1>
        </div>
        <Link className="primary-action" to={getRetryPath({ mode, session })}>
          Try again
        </Link>
      </header>

      <div className="results-grid">
        <article className="result-card">
          <span>Speed</span>
          <strong>{result.wpm} WPM</strong>
        </article>
        <article className="result-card">
          <span>Accuracy</span>
          <strong>{result.accuracy}%</strong>
        </article>
        <article className="result-card">
          <span>Mistakes</span>
          <strong>{result.mistakes}</strong>
        </article>
        <article className="result-card">
          <span>Duration</span>
          <strong>{result.elapsedSeconds}s</strong>
        </article>
      </div>

      {missedWords.length > 0 && (
        <article className="missed-words">
          <h2>Words to review</h2>
          <ul className="missed-words-list">
            {missedWords.map(({ sw, en }, index) => (
              <li key={`${sw}-${index}`} className="missed-word-item">
                <span className="missed-word-sw" lang="sw">{sw}</span>
                {en && <span className="missed-word-en">{en}</span>}
              </li>
            ))}
          </ul>
        </article>
      )}

      <ContentReference
        entries={[
          { term: 'Category', detail: session.meta.category },
          { term: 'Source', detail: session.meta.sourceAttribution },
          { term: 'Origin', detail: session.meta.authorOrigin },
        ]}
      />
    </section>
  );
}
