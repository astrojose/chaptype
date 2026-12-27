import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  findWeakKeys,
  hasCurrentScoring,
  readHistory,
  readPersonalBest,
  recordRound,
  roundKey,
} from '../app/session-history.ts';

function createStorage(history = null) {
  const items = new Map([['session-history', history]]);
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

const entry = {
  modeId: 'swahili-words',
  modeName: 'Swahili Words',
  wpm: 40,
  accuracy: 97,
  completedAt: '2026-01-02T00:00:00.000Z',
  round: 'swahili-words:words-25',
};

test('older entries are kept and stay distinguishable from new ones', () => {
  const storage = createStorage(JSON.stringify([{ ...entry, wpm: 968 }]));
  recordRound(storage, entry);
  const history = readHistory(storage);
  assert.deepEqual(history.map(({ wpm }) => wpm), [40, 968]);
  assert.deepEqual(history.map(hasCurrentScoring), [true, false]);
});

test('only the fifty newest entries are kept', () => {
  const storage = createStorage();
  for (let wpm = 1; wpm <= 52; wpm += 1) recordRound(storage, { ...entry, wpm });
  const history = readHistory(storage);
  assert.equal(history.length, 50);
  assert.equal(history[0].wpm, 52);
});

test('quotes compare by quote and word rounds by chosen length', () => {
  assert.equal(roundKey({ modeId: 'swahili-quotes', entryIds: ['quote-3'] }), 'swahili-quotes:quote-3');
  assert.equal(roundKey({ modeId: 'swahili-words', entryIds: ['word-1', 'word-2'], round: { id: 'time-30' } }), 'swahili-words:time-30');
});

test('the first round sets a best, and only a faster one replaces it', () => {
  const storage = createStorage();
  assert.deepEqual(recordRound(storage, entry), { previousBest: null, isBest: true, average: null });
  assert.equal(recordRound(storage, entry).isBest, false);
  assert.deepEqual(
    recordRound(storage, { ...entry, wpm: 46 }),
    { previousBest: 40, isBest: true, average: 40 },
  );
});

test('a fast but inaccurate round cannot set a best', () => {
  const storage = createStorage();
  assert.equal(recordRound(storage, { ...entry, wpm: 90, accuracy: 89 }).isBest, false);
  assert.equal(recordRound(storage, { ...entry, accuracy: 90 }).isBest, true);
});

test('other round types, unranked rounds, and earlier scoring are not compared', () => {
  const storage = createStorage(JSON.stringify([{ ...entry, wpm: 968 }]));
  recordRound(storage, { ...entry, wpm: 80, round: 'swahili-words:time-30' });
  assert.equal(recordRound(storage, { ...entry, wpm: 90, unranked: true }), null);
  assert.deepEqual(recordRound(storage, entry), { previousBest: null, isBest: true, average: null });
});

test('a best survives after its round leaves the history', () => {
  const storage = createStorage();
  recordRound(storage, { ...entry, wpm: 70 });
  for (let count = 0; count < 55; count += 1) recordRound(storage, entry);
  assert.equal(readPersonalBest(storage, readHistory(storage), entry.round), 70);
});

test('damaged storage reads as empty and can be written again', () => {
  for (const damaged of ['{oops', '{}', '[null, 3, {"wpm": "fast"}]']) {
    const storage = createStorage(damaged);
    storage.setItem('personal-bests', '[');
    assert.deepEqual(readHistory(storage), []);
    assert.equal(recordRound(storage, entry).isBest, true);
    assert.equal(readHistory(storage).length, 1);
  }
});

test('weak keys need enough typing and a real miss rate, worst first', () => {
  const history = [
    { ...entry, keys: { k: [15, 3], m: [30, 2], a: [200, 4], x: [4, 4], n: [12, 1] } },
    { ...entry, keys: { k: [15, 3], m: [30, 2], n: [12, 1], u: 'bad' } },
    entry,
  ];
  assert.deepEqual(findWeakKeys(history), [{ key: 'k', accuracy: 80 }, { key: 'm', accuracy: 93 }]);
});
