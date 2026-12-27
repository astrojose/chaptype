import React from 'react';
import { Link, useNavigate } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { addToHistory, roundKey } from '../session-history';
import { applyInput, createRound, scoreRound } from '../typing';
import type { Round } from '../typing';
import { ContentReference } from './content-reference';
import { Passage } from './passage';

export type PracticeMode = {
  id: string;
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
  text: string;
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
  };
};

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

const CARET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

export function MainGame(
  { session, mode, onRestart }: Readonly<{
    session: PracticeSession;
    mode: PracticeMode;
    onRestart: () => void;
  }>,
) {
  const navigate = useNavigate();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [round, setRound] = React.useState(() => createRound(session.text));
  const [now, setNow] = React.useState(0);
  // Assume focus until the effect below checks, so the prompt does not flash on load.
  const [isFocused, setIsFocused] = React.useState(true);
  const { startedAt, words } = round;

  React.useEffect(() => {
    // Keep the page at the top on small screens instead of scrolling to the passage.
    inputRef.current?.focus({ preventScroll: true });
    setIsFocused(document.activeElement === inputRef.current);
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

  const elapsedSeconds = startedAt === null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000));

  function finish(finished: Round) {
    const result = scoreRound(finished, performance.now());
    try {
      addToHistory(localStorage, {
        modeId: mode.id,
        modeName: mode.name,
        wpm: result.wpm,
        accuracy: result.accuracy,
        completedAt: new Date().toISOString(),
        round: roundKey(session),
      });
    } catch {
      // localStorage unavailable — ignore silently
    }

    navigate('/results', {
      replace: true,
      state: { mode, session, result, typedWords: finished.committed },
    });
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (round.finishedAt !== null) return;
    const next = applyInput(round, event.target.value, performance.now());
    setRound(next);
    if (next.finishedAt !== null) finish(next);
  }

  const wordNumber = Math.min(round.committed.length + 1, words.length);

  return (
    <section className={`page${startedAt !== null && isFocused ? ' is-typing' : ''}`}>
      <div className="mode-toolbar">
        <nav className="mode-tabs" aria-label="Practice modes">
          {getPracticeModes().map(({ id, label }) => (
            <Link
              key={id}
              to={`/practice/${id}`}
              className="mode-tab"
              aria-current={id === mode.id ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="mode-details" aria-label="Practice details">
          {mode.metadata.difficulty} · {mode.metadata.language}
        </p>
      </div>

      <header className="session-status">
        <h1>{mode.name}</h1>
        <div className="typing-stats">
          <span>
            <span className="stat-label">WPM</span>{' '}
            {/* The first seconds swing too wildly to be useful */}
            {elapsedSeconds < 2 ? '–' : scoreRound(round, now).wpm}
          </span>
          <span>
            <span className="stat-label">Time</span> {formatDuration(elapsedSeconds)}
          </span>
          <span>
            <span className="stat-label">Word</span> {wordNumber}/{words.length}
          </span>
        </div>
      </header>
      <progress
        className="practice-progress"
        value={round.committed.length}
        max={words.length}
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
        {!isFocused && (
          <p className="focus-prompt">
            {startedAt === null ? 'Click or tap here to start' : 'Click or tap here to continue. The clock is still running.'}
          </p>
        )}
      </div>
      <p id="current-word" className="visually-hidden" lang="sw" aria-live="polite">
        {words[wordNumber - 1]}
      </p>

      <div className="typing-footer">
        <p id="typing-help" className="help-text">
          Press space after each word. Backspace fixes the current word. <kbd>Esc</kbd> restarts.
        </p>
        <div className="typing-actions">
          <button type="button" className="secondary-action" onClick={onRestart}>
            Restart
          </button>
          <button type="button" className="text-action" onClick={() => navigate('/practice')}>
            Cancel
          </button>
        </div>
      </div>

      <ContentReference
        entries={[
          { term: 'Source', detail: session.meta.sourceAttribution },
          { term: 'Origin', detail: session.meta.authorOrigin },
          { term: 'Tags', detail: session.meta.tags.join(', ') },
        ]}
      />
    </section>
  );
}