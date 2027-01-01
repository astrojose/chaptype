import { getPracticeMode, getPracticeSession } from '../src/content/practiceContent';
import type { PracticeMode, PracticeSession } from './components/main-game';

const MAX_TARGET_WORDS = 25;
export const DEFAULT_PRACTICE_MODE = 'swahili-words';

export type PracticeOptions = {
  round?: string;
  /** Group of quotes to choose from. */
  collection?: string;
  /** Rebuilds the same text. */
  seed?: string;
  /** Letters and word entry IDs to practise. */
  keys?: string;
  words?: string[];
};

export function buildPracticePath(modeId: string, { round, collection, seed, keys, words }: PracticeOptions = {}) {
  const params = new URLSearchParams();
  if (round) params.set('round', round);
  if (collection) params.set('collection', collection);
  if (keys) params.set('keys', keys);
  if (words?.length) params.set('words', words.slice(0, MAX_TARGET_WORDS).join('.'));
  if (seed) params.set('seed', seed);
  const search = params.toString();
  const path = modeId === DEFAULT_PRACTICE_MODE ? '/' : `/practice/${modeId}`;
  return `${path}${search && `?${search}`}`;
}

function readPracticeOptions(url: string): PracticeOptions {
  const params = new URL(url).searchParams;
  return {
    round: params.get('round') ?? undefined,
    collection: params.get('collection') ?? undefined,
    seed: params.get('seed') ?? undefined,
    keys: params.get('keys') ?? undefined,
    words: params.get('words')?.split('.').slice(0, MAX_TARGET_WORDS),
  };
}

export function createSession(modeId: string, options: PracticeOptions) {
  return getPracticeSession(modeId, options) as PracticeSession | null;
}

// Sessions are random, so routes build them in a loader to keep server and client markup identical.
export function loadPractice(modeId: string | undefined, request: Request) {
  if (!modeId) throw new Response('Not Found', { status: 404 });

  const mode = getPracticeMode(modeId) as PracticeMode | null;
  if (!mode) throw new Response('Practice mode not found', { status: 404 });

  const session = createSession(mode.id, readPracticeOptions(request.url));
  if (!session) throw new Response('No session available for this mode', { status: 404 });

  return { mode, session };
}
