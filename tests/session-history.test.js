import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addToHistory, hasCurrentScoring, readHistory, roundKey } from '../app/session-history.ts';

function createStorage(value = null) {
  let stored = value;
  return { getItem: () => stored, setItem: (_key, next) => { stored = next; } };
}

const entry = {
  modeId: 'swahili-words',
  modeName: 'Swahili Words',
  wpm: 40,
  accuracy: 97,
  completedAt: '2026-01-02T00:00:00.000Z',
};

test('older entries are kept and stay distinguishable from new ones', () => {
  const storage = createStorage(JSON.stringify([{ ...entry, wpm: 968 }]));
  addToHistory(storage, entry);
  const history = readHistory(storage);
  assert.deepEqual(history.map(({ wpm }) => wpm), [40, 968]);
  assert.deepEqual(history.map(hasCurrentScoring), [true, false]);
});

test('only the ten newest entries are kept', () => {
  const storage = createStorage();
  for (let wpm = 1; wpm <= 12; wpm += 1) addToHistory(storage, { ...entry, wpm });
  const history = readHistory(storage);
  assert.equal(history.length, 10);
  assert.equal(history[0].wpm, 12);
});

test('quotes compare by quote and word rounds by chosen length', () => {
  assert.equal(roundKey({ modeId: 'swahili-quotes', entryIds: ['quote-3'] }), 'swahili-quotes:quote-3');
  assert.equal(roundKey({ modeId: 'swahili-words', entryIds: ['word-1', 'word-2'], round: { id: 'time-30' } }), 'swahili-words:time-30');
});
