import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getPracticeEntries, getPracticeSession } from '../src/content/practiceContent.js';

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

test('a words round has 40 different words matched to their own meanings', () => {
  const byId = new Map(words.map((entry) => [entry.id, entry]));
  for (let round = 0; round < 200; round += 1) {
    const session = getPracticeSession('swahili-words');
    const roundWords = session.text.split(' ');
    assert.equal(new Set(roundWords).size, 40);
    session.entryIds.forEach((id, index) => {
      assert.equal(byId.get(id).text, roundWords[index]);
      assert.equal(byId.get(id).meta.translation, session.translations[index]);
    });
  }
});
