import React from 'react';

import { createSession } from '../practice-session';
import { MainGame } from './main-game';
import type { PracticeMode, PracticeSession } from './main-game';

/** Runs one loaded session and its restarts. Key it by session ID so a new load starts clean. */
export function PracticeArena(
  { heading, mode, session: loadedSession }: Readonly<{ heading: string; mode: PracticeMode; session: PracticeSession }>,
) {
  const [restartVersion, setRestartVersion] = React.useState(0);
  const [restartSession, setRestartSession] = React.useState<PracticeSession | null>(null);
  const session = restartSession ?? loadedSession;

  function handleRestart() {
    // Someone repeating a text on purpose keeps it; otherwise a restart brings new text.
    const nextSession = createSession(mode.id, {
      round: session.round?.id,
      collection: session.collection,
      ...session.target,
      seed: session.isRepeat ? session.seed : undefined,
    });
    if (nextSession) {
      const nextVersion = restartVersion + 1;
      setRestartVersion(nextVersion);
      setRestartSession({ ...nextSession, id: `${nextSession.id}-r${nextVersion}` });
    }
  }

  return <MainGame key={session.id} heading={heading} mode={mode} session={session} onRestart={handleRestart} />;
}
