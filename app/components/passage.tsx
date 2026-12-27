import React from 'react';

import type { Round } from '../typing';

type WordState = 'upcoming' | 'current' | 'done';

function letterClass(expected: string, typed: string | undefined, state: WordState) {
  if (typed === undefined) return state === 'done' ? 'is-skipped' : undefined;
  return typed === expected ? 'is-correct' : 'is-wrong';
}

const Word = React.memo(function Word(
  { word, typed, state }: Readonly<{ word: string; typed: string; state: WordState }>,
) {
  const letters = Array.from(word + typed.slice(word.length));
  const caretAt = state === 'current' ? typed.length : -1;
  const isMissed = state === 'done' && typed !== word;

  return (
    <span className={`word${isMissed ? ' is-missed' : ''}`}>
      {letters.map((letter, index) => {
        const status = index < word.length ? letterClass(letter, typed[index], state) : 'is-extra';
        const caret = index === caretAt ? 'has-caret' : undefined;
        return (
          <span key={index} className={[status, caret].filter(Boolean).join(' ') || undefined}>
            {letter}
          </span>
        );
      })}
      {caretAt >= letters.length && <span className="has-caret" />}
    </span>
  );
});

/** The visible text. Hidden from assistive technology, which gets the current word from MainGame. */
export function Passage({ round }: Readonly<{ round: Round }>) {
  const viewRef = React.useRef<HTMLDivElement | null>(null);
  const currentIndex = round.committed.length;

  // Keep the current line in the middle of the three visible lines.
  React.useEffect(() => {
    const view = viewRef.current;
    if (!view) return undefined;

    function followCaret() {
      const caret = view?.querySelector<HTMLElement>('.has-caret');
      if (!view || !caret) return;
      const lineHeight = view.clientHeight / 3;
      view.scrollTop = (Math.floor(caret.offsetTop / lineHeight) - 1) * lineHeight;
    }
    followCaret();
    const observer = new ResizeObserver(followCaret);
    observer.observe(view);
    return () => observer.disconnect();
  }, [currentIndex, round.input]);

  return (
    <div ref={viewRef} className="passage" lang="sw" aria-hidden="true">
      {round.words.map((word, index) => (
        <React.Fragment key={index}>
          <Word
            word={word}
            typed={index === currentIndex ? round.input : round.committed[index] ?? ''}
            state={index === currentIndex ? 'current' : index < currentIndex ? 'done' : 'upcoming'}
          />{' '}
        </React.Fragment>
      ))}
    </div>
  );
}
