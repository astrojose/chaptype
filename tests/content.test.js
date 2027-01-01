import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getPracticeEntries, getPracticeMode, getPracticeSession } from '../src/content/practiceContent.js';

const words = getPracticeEntries('swahili-words');
const quotes = getPracticeEntries('swahili-quotes');

test('every passage can be typed on a standard keyboard', () => {
  const untypable = [...words, ...quotes].filter(({ text }) => !/^[\x21-\x7e]+( [\x21-\x7e]+)*$/.test(text));
  assert.deepEqual(untypable, []);
});

test('sentences in quotes are separated by a space', () => {
  const joined = quotes.filter(({ text }) => /[a-z][.!?;,]['A-Z]/.test(text));
  assert.deepEqual(joined, []);
});

test('each word entry is one word, and any English meaning is separate from it', () => {
  const broken = words.filter(({ text, meta }) => (
    /\s/.test(text)
    || (meta.translation !== null
      && (/\s/.test(meta.translation) || text.toLowerCase() === meta.translation.toLowerCase()))
  ));
  assert.deepEqual(broken, []);
});

test('entry IDs are unique', () => {
  assert.equal(new Set(words.map(({ id }) => id)).size, words.length);
});

test('quote IDs stay the same, because personal bests are saved under them', () => {
  const byId = new Map(quotes.map((entry) => [entry.id, entry.text]));
  assert.equal(byId.size, quotes.length);
  assert.match(byId.get('quote-1'), /^Kujielimisha/);
  assert.match(byId.get('quote-34'), /^Hasira/);
});

test('each quote names its title and author, and a collection only has its own quotes', () => {
  assert.ok(quotes.every(({ quote }) => quote.text && quote.title && quote.author));
  const { collections } = getPracticeMode('swahili-quotes');
  for (const { id } of collections) {
    const ids = new Set(quotes.filter(({ meta }) => meta.collection === id).map((entry) => entry.id));
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const session = getPracticeSession('swahili-quotes', { collection: id });
      assert.equal(session.collection, id);
      assert.ok(ids.has(session.entryIds[0]));
    }
  }
  assert.ok(quotes.every(({ meta }) => collections.some(({ id }) => id === meta.collection)));
});

test('each round length has different words matched to their own meanings', () => {
  const byId = new Map(words.map((entry) => [entry.id, entry]));
  for (const { id: roundId, wordCount } of getPracticeMode('swahili-words').rounds) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const session = getPracticeSession('swahili-words', { round: roundId });
      const roundWords = session.text.split(' ');
      assert.equal(session.round.id, roundId);
      assert.equal(new Set(roundWords).size, wordCount);
      session.entryIds.forEach((id, index) => {
        assert.equal(byId.get(id).text, roundWords[index]);
        assert.equal(byId.get(id).meta.translation, session.translations[index]);
      });
    }
  }
});

test('an unknown round length falls back to the default', () => {
  assert.equal(getPracticeSession('swahili-words', { round: 'nope' }).round.id, 'words-25');
  assert.equal(getPracticeSession('swahili-words').round.id, 'words-25');
});

test('a seed rebuilds the same text, and a bad seed does not', () => {
  for (const [modeId, round] of [['swahili-words', 'time-60'], ['swahili-quotes', undefined]]) {
    const first = getPracticeSession(modeId, { round });
    const again = getPracticeSession(modeId, { round, seed: first.seed });
    assert.equal(first.isRepeat, false);
    assert.equal(again.isRepeat, true);
    assert.equal(again.text, first.text);
  }
  assert.equal(getPracticeSession('swahili-words', { seed: '<script>' }).isRepeat, false);
});

test('mistake practice includes every missed word, then words with the missed letters', () => {
  const missed = words.filter(({ text }) => ['nguvu', 'ndege'].includes(text)).slice(0, 2);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const session = getPracticeSession('swahili-words', { keys: 'G', words: missed.map(({ id }) => id) });
    const roundWords = session.text.split(' ');
    assert.equal(session.round.id, 'practice');
    assert.equal(new Set(roundWords).size, 25);
    missed.forEach(({ text }) => assert.ok(roundWords.includes(text)));
    assert.ok(roundWords.every((word) => word.includes('g')));
  }
});

test('mistake practice with nothing valid to practise is a normal round', () => {
  const session = getPracticeSession('swahili-words', { keys: '<1>', words: ['word-0'] });
  assert.equal(session.round.id, 'words-25');
  assert.equal(session.target, undefined);
});
