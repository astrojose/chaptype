import { KEYBOARD_ROWS } from '../keyboard';
import type { KeyHint } from '../keyboard';

/** Shows the next key and which finger to use. Visual only: the current word is announced already. */
export function FingerHints({ hint }: Readonly<{ hint: KeyHint | null }>) {
  return (
    <div className="finger-hints" aria-hidden="true">
      <p>
        {hint && (
          <>
            <kbd>{hint.key.label}</kbd> {hint.key.finger}
            {hint.shift && `, with ${hint.shift === 'ShiftLeft' ? 'left' : 'right'} Shift`}
          </>
        )}
      </p>
      <div className="keyboard">
        {KEYBOARD_ROWS.map((row) => (
          <div key={row[0].id} className="keyboard-row">
            {row.map(({ id, label }) => {
              const isNext = id === hint?.key.id || id === hint?.shift;
              const isHome = id === 'f' || id === 'j';
              return (
                <span
                  key={id}
                  data-key={id}
                  className={`key${isHome ? ' is-home' : ''}${isNext ? ' is-next' : ''}`}
                >
                  {label}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
