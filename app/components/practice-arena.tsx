import React from 'react';

import { getPracticeSession } from '../../src/content/practiceContent';
import { MainGame } from './main-game';
import type { PracticeMode, PracticeSession } from './main-game';

/** Runs one loaded session and its restarts. Key it by session ID so a new load starts clean. */
export function PracticeArena(
  { mode, session: loadedSession }: Readonly<{ mode: PracticeMode; session: PracticeSession }>,
) {
  const [restartVersion, setRestartVersion] = React.useState(0);
  const [restartSession, setRestartSession] = React.useState<PracticeSession | null>(null);
  const session = restartSession ?? loadedSession;

  function handleRestart() {
    const nextSession = getPracticeSession(mode.id, session.round?.id) as PracticeSession | null;
    if (nextSession) {
      const nextVersion = restartVersion + 1;
      setRestartVersion(nextVersion);
      setRestartSession({ ...nextSession, id: `${nextSession.id}-r${nextVersion}` });
    }
  }

  return <MainGame key={session.id} mode={mode} session={session} onRestart={handleRestart} />;
}
