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

test('each round length has different words matched to their own meanings', () => {
  const byId = new Map(words.map((entry) => [entry.id, entry]));
  for (const { id: roundId, wordCount } of getPracticeMode('swahili-words').rounds) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const session = getPracticeSession('swahili-words', roundId);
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
  assert.equal(getPracticeSession('swahili-words', 'nope').round.id, 'words-25');
  assert.equal(getPracticeSession('swahili-words', null).round.id, 'words-25');
});
