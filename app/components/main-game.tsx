import React from 'react';
import { Link, PrefetchPageLinks, useBlocker, useNavigate } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { useCommands } from '../commands';
import { getNextKey } from '../keyboard';
import { buildPracticePath } from '../practice-session';
import { recordRound, roundKey } from '../session-history';
import type { Comparison } from '../session-history';
import { applyInput, createRound, expireRound, getDeadline, scoreRound, tallyKeys } from '../typing';
import type { Round } from '../typing';
import { ContentReference, getSourceEntries } from './content-reference';
import { FingerHints } from './finger-hints';
import { Passage } from './passage';

export type RoundOption = {
  id: string;
  label: string;
  timeLimitSeconds?: number;
};

export type PracticeMode = {
  id: string;
  /** Lengths to choose from. Quotes have none: a round is the whole passage. */
  rounds?: RoundOption[];
  /** Groups of quotes to choose from. */
  collections?: { id: string; label: string; keywords: string }[];
  name: string;
  description: string;
  metadata: {
    category: string;
    difficulty: string;
    language: string;
    sourceAttribution: string;
    authorOrigin: string;
    tags: string[];
  };
};

export type PracticeSession = {
  id: string;
  modeId: string;
  /** Rebuilds the same text. */
  seed: string;
  /** Rebuilt from a seed, so the player has probably typed this text before. */
  isRepeat?: boolean;
  round?: RoundOption;
  /** Letters and words chosen from earlier mistakes. */
  target?: { keys: string; words: string[] };
  /** The chosen group of quotes. Unset means any. */
  collection?: string;
  text: string;
  /** The passage as published, with its line breaks. */
  quote?: { text: string; title: string; author: string };
  entryIds: string[];
  translations?: (string | null)[];
  meta: {
    category: string;
    difficulty: string;
    language: string;
    sourceAttribution: string;
    authorOrigin: string;
    tags: string[];
    year?: number;
    translator?: string;
    license?: string;
    sourceUrl?: string;
  };
};

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// Marks navigation the player has already chosen over the round
const LEAVE_ROUND = { leaveRound: true };
const FINGER_HINTS_KEY = 'finger-hints';
// React warns about layout effects during server rendering
const useBrowserLayoutEffect = typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;
const CARET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

// Quote records are for one quote, so repeating it is the point. Word records are for fresh words.
export function isUnranked({ isRepeat, round, target }: PracticeSession) {
  return Boolean(target || (isRepeat && round));
}

export function getRoundLabel({ isRepeat, round }: PracticeSession) {
  return round && `${round.label}${isRepeat ? ', same text' : ''}`;
}

export function MainGame(
  { heading, session, mode, onRestart }: Readonly<{
    heading: string;
    session: PracticeSession;
    mode: PracticeMode;
    onRestart: () => void;
  }>,
) {
  const navigate = useNavigate();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const timeLimitSeconds = session.round?.timeLimitSeconds;
  const [round, setRound] = React.useState(() => createRound(
    session.text,
    timeLimitSeconds ? timeLimitSeconds * 1000 : null,
  ));
  const [now, setNow] = React.useState(0);
  // Assume focus until the effect below checks, so the prompt does not flash on load.
  const [isFocused, setIsFocused] = React.useState(true);
  const [showHints, setShowHints] = React.useState(true);
  const { startedAt, words } = round;
  const blocker = useBlocker(({ nextLocation }) => (
    startedAt !== null
    && nextLocation.pathname !== '/results'
    && nextLocation.state?.leaveRound !== true
  ));
  const isLeaving = blocker.state === 'blocked';

  React.useEffect(() => {
    // Keep the page at the top on small screens instead of scrolling to the passage.
    inputRef.current?.focus({ preventScroll: true });
    setIsFocused(document.activeElement === inputRef.current);
  }, []);

  // Before paint, so hints do not flash at the start of each round for players who turned them off.
  useBrowserLayoutEffect(() => {
    try {
      setShowHints(localStorage.getItem(FINGER_HINTS_KEY) !== 'off');
    } catch {
      // localStorage unavailable — hints stay on
    }
  }, []);

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // defaultPrevented: Escape was already used to close the command palette
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const onControl = event.target instanceof Element
        && event.target.closest('a, button, input, summary, [role="dialog"]') !== null;
      if (onControl && event.target !== inputRef.current) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onRestart();
      } else if (!onControl && event.key.length === 1) {
        // Focusing during keydown sends this same key to the field, so typing just resumes.
        inputRef.current?.focus({ preventScroll: true });
      }
    }
    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [onRestart]);

  React.useEffect(() => {
    if (startedAt === null) return undefined;
    const intervalId = globalThis.setInterval(() => setNow(performance.now()), 1000);
    return () => globalThis.clearInterval(intervalId);
  }, [startedAt]);

  // Runs again after each key so the callback always ends the latest round.
  React.useEffect(() => {
    const deadline = getDeadline(round);
    if (deadline === null || round.finishedAt !== null) return undefined;
    const timeoutId = globalThis.setTimeout(() => {
      const expired = expireRound(round, deadline);
      setRound(expired);
      finish(expired);
    }, deadline - performance.now());
    return () => globalThis.clearTimeout(timeoutId);
  }, [round]);

  const elapsedSeconds = startedAt === null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000));

  function finish(finished: Round) {
    const result = scoreRound(finished, performance.now());
    const keys = tallyKeys(finished.attempts);
    let comparison: Comparison | null = null;
    try {
      comparison = recordRound(localStorage, {
        modeId: mode.id,
        modeName: mode.name,
        wpm: result.wpm,
        accuracy: result.accuracy,
        completedAt: new Date().toISOString(),
        round: roundKey(session),
        roundLabel: getRoundLabel(session),
        unranked: isUnranked(session) || undefined,
        keys,
      });
    } catch {
      // localStorage unavailable — ignore silently
    }

    navigate('/results', {
      replace: true,
      state: { mode, session, result, comparison, keys, typedWords: finished.committed },
    });
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (round.finishedAt !== null) return;
    const next = applyInput(round, event.target.value, performance.now());
    setRound(next);
    if (next.finishedAt !== null) finish(next);
  }

  function toggleHints() {
    const next = !showHints;
    setShowHints(next);
    try {
      localStorage.setItem(FINGER_HINTS_KEY, next ? 'on' : 'off');
    } catch {
      // localStorage unavailable — the choice lasts for this round only
    }
    inputRef.current?.focus({ preventScroll: true });
  }

  useCommands(() => [
    { id: 'restart', label: 'Restart', keywords: 'new round reset', shortcut: 'Esc', run: onRestart },
    ...(mode.rounds ?? []).filter(({ id }) => id !== session.round?.id).map((option) => ({
      id: `round-${option.id}`,
      label: option.label,
      keywords: `round length ${option.timeLimitSeconds ? 'timer timed test' : 'count'}`,
      run: () => navigate({ search: `?round=${option.id}` }, { replace: true, preventScrollReset: true }),
    })),
    ...(mode.collections ?? []).filter(({ id }) => id !== session.collection).map(({ id, label, keywords }) => ({
      id: `collection-${id}`,
      label,
      keywords,
      run: () => navigate(buildPracticePath(mode.id, { collection: id })),
    })),
    ...getPracticeModes().filter(({ id }) => id !== mode.id).map(({ id, label }) => ({
      id: `mode-${id}`,
      label: `Switch to ${label}`,
      keywords: 'practice mode',
      run: () => navigate(buildPracticePath(id)),
    })),
    // Small screens never show finger hints
    ...(globalThis.matchMedia('(max-width: 640px)').matches ? [] : [{
      id: 'finger-hints',
      label: `Turn finger hints ${showHints ? 'off' : 'on'}`,
      keywords: 'keyboard show hide',
      run: toggleHints,
    }]),
  ]);

  function keepTyping() {
    blocker.reset?.();
    inputRef.current?.focus({ preventScroll: true });
  }

  const wordNumber = Math.min(round.committed.length + 1, words.length);

  return (
    <section className={`page${startedAt !== null && isFocused ? ' is-typing' : ''}`}>
      {startedAt !== null && <PrefetchPageLinks page="/results" />}
      <div className="mode-toolbar">
        <nav className="mode-tabs" aria-label="Practice modes">
          {getPracticeModes().map(({ id, label }) => (
            <Link
              key={id}
              to={buildPracticePath(id)}
              className="mode-tab"
              prefetch="intent"
              viewTransition
              aria-current={id === mode.id ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {mode.rounds && (
          <nav className="round-options" aria-label="Round length">
            {mode.rounds.map(({ id, label }) => (
              <Link
                key={id}
                to={{ search: `?round=${id}` }}
                className="round-option"
                aria-current={id === session.round?.id ? 'true' : undefined}
                preventScrollReset
                replace
                viewTransition
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        {mode.collections && (
          <nav className="round-options" aria-label="Type of quote">
            {[{ id: undefined, label: 'All' }, ...mode.collections].map(({ id, label }) => (
              <Link
                key={label}
                to={buildPracticePath(mode.id, { collection: id })}
                className="round-option"
                lang={id && 'sw'}
                aria-current={id === session.collection ? 'true' : undefined}
                preventScrollReset
                replace
                viewTransition
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <header className="session-status">
        <h1>{heading}</h1>
        <div className="typing-stats">
          <span>
            <span className="stat-label">WPM</span>{' '}
            {/* The first seconds swing too wildly to be useful */}
            {elapsedSeconds < 2 ? '–' : scoreRound(round, now).wpm}
          </span>
          <span>
            <span className="stat-label">{timeLimitSeconds ? 'Time left' : 'Time'}</span>{' '}
            {formatDuration(timeLimitSeconds ? Math.max(0, timeLimitSeconds - elapsedSeconds) : elapsedSeconds)}
          </span>
          <span>
            <span className="stat-label">Word</span> {wordNumber}{!timeLimitSeconds && `/${words.length}`}
          </span>
        </div>
      </header>
      <progress
        className="practice-progress"
        value={timeLimitSeconds ? elapsedSeconds : round.committed.length}
        max={timeLimitSeconds ?? words.length}
        aria-label="Session progress"
      />

      <div className={`arena${startedAt === null ? ' is-ready' : ''}${isFocused ? '' : ' is-blurred'}`}>
        <Passage round={round} />
        {/* Covers the passage so a click or tap anywhere on the text focuses it natively */}
        <input
          id="typing-input"
          ref={inputRef}
          name="typed"
          lang="sw"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          value={round.input}
          inputMode="text"
          autoCapitalize="none"
          aria-label="Type the passage"
          aria-describedby="current-word typing-help"
          onChange={handleChange}
          onPaste={(event) => event.preventDefault()}
          onDrop={(event) => event.preventDefault()}
          // The caret is drawn at the end of what was typed, so keep the real one there too
          onKeyDown={(event) => {
            if (CARET_KEYS.has(event.key)) event.preventDefault();
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
        {isLeaving && (
          <div
            className="leave-prompt"
            role="alertdialog"
            aria-labelledby="leave-title"
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              keepTyping();
            }}
          >
            <p id="leave-title">Leave this round? Your progress will be lost.</p>
            <div>
              <button type="button" className="primary-action" autoFocus onClick={keepTyping}>
                Keep typing
              </button>
              <button type="button" className="secondary-action" onClick={() => blocker.proceed?.()}>
                Leave round
              </button>
            </div>
          </div>
        )}
        {!isFocused && !isLeaving && (
          <p className="focus-prompt">
            {startedAt === null ? 'Click or tap here to start' : 'Click or tap here to continue. The clock is still running.'}
          </p>
        )}
      </div>
      <p id="current-word" className="visually-hidden" lang="sw" aria-live="polite">
        {words[wordNumber - 1]}
      </p>

      {showHints && <FingerHints hint={getNextKey(round)} />}

      <div className="typing-footer">
        <p id="typing-help" className="help-text">
          Press space after each word. Backspace fixes the current word. <kbd>Esc</kbd> restarts.
          <span className="touch-note"> Best with a physical keyboard.</span>
        </p>
        <div className="typing-actions">
          <button
            type="button"
            className="text-action hints-toggle"
            aria-pressed={showHints}
            onClick={toggleHints}
          >
            Finger hints: {showHints ? 'on' : 'off'}
          </button>
          <button type="button" className="secondary-action" onClick={onRestart}>
            Restart
          </button>
          <button type="button" className="text-action" onClick={() => navigate('/practice', { state: LEAVE_ROUND })}>
            Cancel
          </button>
        </div>
      </div>

      <ContentReference
        entries={[
          { term: 'Level', detail: mode.metadata.difficulty },
          ...getSourceEntries(session),
          { term: 'Tags', detail: session.meta.tags.join(', ') },
        ]}
      />
    </section>
  );
}
