import { getPracticeMode, getPracticeSession } from '../src/content/practiceContent';
import type { PracticeMode, PracticeSession } from './components/main-game';

// Sessions are random, so routes build them in a loader to keep server and client markup identical.
export function loadPractice(modeId: string | undefined, request: Request) {
  if (!modeId) throw new Response('Not Found', { status: 404 });

  const mode = getPracticeMode(modeId) as PracticeMode | null;
  if (!mode) throw new Response('Practice mode not found', { status: 404 });

  const session = getPracticeSession(
    mode.id,
    new URL(request.url).searchParams.get('round'),
  ) as PracticeSession | null;
  if (!session) throw new Response('No session available for this mode', { status: 404 });

  return { mode, session };
}
