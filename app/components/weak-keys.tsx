import React from 'react';
import { Link } from 'react-router';

import { buildPracticePath } from '../practice-session';
import { findWeakKeys, readHistory } from '../session-history';
import type { WeakKey } from '../session-history';

/** Keys missed most across recent rounds. Shows nothing until there is enough typing to judge. */
export function WeakKeys() {
  const [weakKeys, setWeakKeys] = React.useState<WeakKey[]>([]);

  React.useEffect(() => {
    try {
      setWeakKeys(findWeakKeys(readHistory(localStorage)));
    } catch {
      // localStorage unavailable — show nothing
    }
  }, []);

  if (weakKeys.length === 0) return null;

  return (
    <section className="weak-keys">
      <h2>Keys to work on</h2>
      <ul>
        {weakKeys.map(({ key, accuracy }) => (
          <li key={key}>
            <kbd>{key}</kbd> {accuracy}% correct
          </li>
        ))}
      </ul>
      <Link
        className="secondary-action"
        to={buildPracticePath('swahili-words', { keys: weakKeys.map(({ key }) => key).join('') })}
      >
        Practice these keys
      </Link>
    </section>
  );
}
