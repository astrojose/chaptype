const STORAGE_KEY = 'session-history';
const MAX_ENTRIES = 10;

/** Raise this when WPM or accuracy change meaning. Entries without it used target-text scoring. */
export const SCORING_VERSION = 2;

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
};

type HistoryStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function roundKey(
  { modeId, entryIds, round }: { modeId: string; entryIds: string[]; round?: { id: string } },
) {
  return `${modeId}:${round?.id ?? entryIds[0]}`;
}

export function readHistory(storage: HistoryStorage): HistoryEntry[] {
  const stored: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]');
  return Array.isArray(stored) ? stored : [];
}

export function addToHistory(storage: HistoryStorage, entry: HistoryEntry) {
  const entries = [{ ...entry, scoring: SCORING_VERSION }, ...readHistory(storage)];
  storage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
}

export function hasCurrentScoring(entry: HistoryEntry) {
  return entry.scoring === SCORING_VERSION;
}
