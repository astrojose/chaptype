import type { KeyTally } from './typing';

const HISTORY_KEY = 'session-history';
const BESTS_KEY = 'personal-bests';
const MAX_ENTRIES = 50;

/** Raise this when WPM or accuracy change meaning. Entries without it used target-text scoring. */
export const SCORING_VERSION = 2;
export const RECORD_MIN_ACCURACY = 90;

const AVERAGE_ROUNDS = 5;
const WEAK_KEY_MIN_ATTEMPTS = 20;
const WEAK_KEY_MIN_MISSES = 3;
const WEAK_KEY_MIN_MISS_RATE = 0.05;
const MAX_WEAK_KEYS = 3;

export type HistoryEntry = {
  modeId: string;
  modeName: string;
  wpm: number;
  accuracy: number;
  completedAt: string;
  scoring?: number;
  /** Rounds are comparable only when this matches: the same quote, or the same length or time. */
  round?: string;
  roundLabel?: string;
  /** Repeated word lists and mistake practice are easier or harder, so they are never compared. */
  unranked?: boolean;
  keys?: KeyTally;
};

type PersonalBest = { wpm: number; scoring: number };

export type Comparison = {
  previousBest: number | null;
  isBest: boolean;
  /** Mean of the last few comparable rounds before this one. */
  average: number | null;
};

export type WeakKey = { key: string; accuracy: number };

type HistoryStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function roundKey(
  { modeId, entryIds, round }: { modeId: string; entryIds: string[]; round?: { id: string } },
) {
  return `${modeId}:${round?.id ?? entryIds[0]}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  return isRecord(value)
    && typeof value.modeId === 'string'
    && typeof value.modeName === 'string'
    && Number.isFinite(value.wpm)
    && Number.isFinite(value.accuracy)
    && typeof value.completedAt === 'string'
    && !Number.isNaN(Date.parse(value.completedAt));
}

/** Missing, blocked, or damaged storage reads as empty. */
function readJson(storage: HistoryStorage, key: string): unknown {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function readHistory(storage: HistoryStorage): HistoryEntry[] {
  const stored = readJson(storage, HISTORY_KEY);
  return Array.isArray(stored) ? stored.filter(isHistoryEntry) : [];
}

export function hasCurrentScoring(entry: HistoryEntry) {
  return entry.scoring === SCORING_VERSION;
}

export function getComparable(history: HistoryEntry[], round: string | undefined) {
  return history.filter((entry) => (
    entry.round === round && !entry.unranked && hasCurrentScoring(entry)
  ));
}

function canSetRecord({ wpm, accuracy }: HistoryEntry) {
  return wpm > 0 && accuracy >= RECORD_MIN_ACCURACY;
}

/** Best eligible speed for one kind of round. Kept apart from the history, which is trimmed. */
export function readPersonalBest(
  storage: HistoryStorage,
  history: HistoryEntry[],
  round: string,
): number | null {
  const stored = readJson(storage, BESTS_KEY);
  const saved = isRecord(stored) ? stored[round] : undefined;
  const speeds = getComparable(history, round).filter(canSetRecord).map(({ wpm }) => wpm);
  if (isRecord(saved) && saved.scoring === SCORING_VERSION && typeof saved.wpm === 'number') {
    speeds.push(saved.wpm);
  }
  return speeds.length > 0 ? Math.max(...speeds) : null;
}

/** Saves a finished round and compares it with the earlier rounds of the same kind. */
export function recordRound(
  storage: HistoryStorage,
  entry: HistoryEntry & { round: string },
): Comparison | null {
  const history = readHistory(storage);
  const saved = { ...entry, scoring: SCORING_VERSION };
  const previousBest = readPersonalBest(storage, history, entry.round);
  const recent = getComparable(history, entry.round).slice(0, AVERAGE_ROUNDS);

  storage.setItem(HISTORY_KEY, JSON.stringify([saved, ...history].slice(0, MAX_ENTRIES)));
  if (entry.unranked) return null;

  const isBest = canSetRecord(entry) && (previousBest === null || entry.wpm > previousBest);
  const best = isBest ? entry.wpm : previousBest;
  if (best !== null) {
    const stored = readJson(storage, BESTS_KEY);
    const record: PersonalBest = { wpm: best, scoring: SCORING_VERSION };
    storage.setItem(
      BESTS_KEY,
      JSON.stringify({ ...(isRecord(stored) ? stored : {}), [entry.round]: record }),
    );
  }

  return {
    previousBest,
    isBest,
    average: recent.length < 2
      ? null
      : Math.round(recent.reduce((total, { wpm }) => total + wpm, 0) / recent.length),
  };
}

/** The keys missed most often across the saved rounds, once there is enough typing to judge. */
export function findWeakKeys(history: HistoryEntry[]): WeakKey[] {
  const totals = new Map<string, { attempts: number; misses: number }>();
  for (const { keys } of history) {
    for (const [key, counts] of Object.entries(isRecord(keys) ? keys : {})) {
      if (!Array.isArray(counts) || !counts.every(Number.isFinite)) continue;
      const total = totals.get(key) ?? { attempts: 0, misses: 0 };
      totals.set(key, {
        attempts: total.attempts + counts[0],
        misses: total.misses + counts[1],
      });
    }
  }

  return [...totals]
    .map(([key, { attempts, misses }]) => ({ key, attempts, misses, rate: misses / attempts }))
    .filter(({ attempts, misses, rate }) => (
      attempts >= WEAK_KEY_MIN_ATTEMPTS
      && misses >= WEAK_KEY_MIN_MISSES
      && rate >= WEAK_KEY_MIN_MISS_RATE
    ))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, MAX_WEAK_KEYS)
    .map(({ key, rate }) => ({ key, accuracy: Math.floor((1 - rate) * 100) }));
}
