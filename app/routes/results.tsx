import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { useCommands } from '../commands';
import { ContentReference, getSourceEntries } from '../components/content-reference';
import { getRoundLabel, isUnranked } from '../components/main-game';
import type { PracticeSession } from '../components/main-game';
import { WeakKeys } from '../components/weak-keys';
import { buildPracticePath } from '../practice-session';
import { buildMeta } from '../seo';
import { RECORD_MIN_ACCURACY } from '../session-history';
import type { Comparison } from '../session-history';
import type { KeyTally, RoundResult } from '../typing';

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

type ResultsState = {
  mode: { id: string; name: string };
  result: RoundResult;
  session: PracticeSession;
  comparison?: Comparison | null;
  keys?: KeyTally;
  typedWords?: string[];
};

function getNewRoundPath({ mode, session }: ResultsState) {
  return buildPracticePath(mode.id, {
    round: session.target ? undefined : session.round?.id,
    collection: session.collection,
  });
}

function getMistakesPath(session: PracticeSession, keys: KeyTally, typedWords: string[]) {
  const missedKeys = Object.entries(keys).filter(([, [, misses]]) => misses > 0).map(([key]) => key);
  const words = session.text.split(' ');
  const missedWords = session.translations
    ? session.entryIds.filter((_, index) => index < typedWords.length && typedWords[index] !== words[index])
    : [];
  if (missedKeys.length === 0 && missedWords.length === 0) return null;
  return buildPracticePath('swahili-words', { keys: missedKeys.join(''), words: missedWords });
}

function getNextRounds(results: ResultsState) {
  const { mode, session, keys = {}, typedWords = [] } = results;
  const mistakesPath = getMistakesPath(session, keys, typedWords);
  return [
    { label: 'New round', path: getNewRoundPath(results) },
    {
      label: 'Same text',
      path: buildPracticePath(mode.id, {
        round: session.round?.id,
        collection: session.collection,
        ...session.target,
        seed: session.seed,
      }),
    },
    ...(mistakesPath ? [{ label: 'Practice mistakes', path: mistakesPath }] : []),
  ];
}

function describeComparison(
  { result, session, comparison }: ResultsState,
): string | null {
  if (isUnranked(session)) {
    return `${session.target ? 'Mistake practice' : 'A repeated word list'} doesn’t count towards your personal best.`;
  }
  if (!comparison) return null;
  const { previousBest, isBest, average } = comparison;
  const averageNote = average === null ? '' : ` Your recent average is ${average} WPM.`;
  if (isBest) {
    return previousBest === null
      ? 'This is your first personal best for this round.'
      : `New personal best, up from ${previousBest} WPM.${averageNote}`;
  }
  const bestNote = previousBest === null ? '' : `Your best is ${previousBest} WPM.`;
  const accuracyNote = result.accuracy < RECORD_MIN_ACCURACY
    ? ` Reach ${RECORD_MIN_ACCURACY}% accuracy to set a personal best.`
    : '';
  return `${bestNote}${averageNote}${accuracyNote}`.trim() || null;
}

export default function ResultsRoute() {
  const { state } = useLocation();
  const navigate = useNavigate();

  // Enter key → new round (same mode and length); ignore if focus is on an interactive element
  React.useEffect(() => {
    if (!state?.mode) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Enter' || event.defaultPrevented) return;
      if (isInteractiveTarget(event.target)) return;
      navigate(getNewRoundPath(state as ResultsState));
    }
    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [navigate, state]);

  const hasResults = Boolean(state?.result && state?.mode);
  useCommands(() => [
    ...(hasResults ? getNextRounds(state as ResultsState) : []).map(({ label, path }, index) => ({
      id: `next-${index}`,
      label,
      keywords: 'restart again retry',
      shortcut: index === 0 ? 'Enter' : undefined,
      run: () => navigate(path),
    })),
    ...getPracticeModes().map(({ id, label }) => ({
      id: `mode-${id}`,
      label: `Start ${label}`,
      keywords: 'practice play',
      searchOnly: hasResults,
      run: () => navigate(buildPracticePath(id)),
    })),
  ]);

  if (!hasResults) {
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

  const results = state as ResultsState;
  const { mode, result, session, typedWords = [] } = results;
  const comparisonNote = describeComparison(results);

  // Quotes have no translations. Single words may have none either, but are still worth reviewing.
  const missedWords: { sw: string; en: string | null }[] = [];
  if (session.translations) {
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
          <p className="eyebrow">Session complete{session.round && ` · ${getRoundLabel(session)}`}</p>
          <h1>{mode.name}</h1>
        </div>
      </header>

      {comparisonNote && (
        <p className={`comparison${results.comparison?.isBest ? ' is-best' : ''}`}>{comparisonNote}</p>
      )}

      <div className="results-grid">
        <article className="result-card">
          <span>Speed</span>
          <strong>{result.wpm} WPM</strong>
          <small>Correct letters only</small>
        </article>
        <article className="result-card">
          <span>Accuracy</span>
          <strong>{result.accuracy}%</strong>
          <small>Correct key presses</small>
        </article>
        <article className="result-card">
          <span>Mistakes</span>
          <strong>{result.mistakes}</strong>
          <small>Including ones you fixed</small>
        </article>
        <article className="result-card">
          <span>Duration</span>
          <strong>{result.elapsedSeconds}s</strong>
          <small>From your first key</small>
        </article>
      </div>

      <div className="result-actions">
        {getNextRounds(results).map(({ label, path }, index) => (
          <Link key={label} className={index === 0 ? 'primary-action' : 'secondary-action'} to={path} prefetch="intent">
            {label}
          </Link>
        ))}
      </div>

      {session.quote && (
        <figure className="finished-quote">
          <blockquote lang="sw">“{session.quote.text}”</blockquote>
          <figcaption>— <cite>{session.quote.title}</cite>, {session.quote.author}</figcaption>
        </figure>
      )}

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

      <WeakKeys />

      <ContentReference
        entries={[
          { term: 'Category', detail: session.meta.category },
          ...getSourceEntries(session),
        ]}
      />
    </section>
  );
}
