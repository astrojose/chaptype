import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyInput, countCredited, createRound, expireRound, scoreRound, tallyKeys } from '../app/typing.ts';

/** Types keys one at a time the way the text field reports them. '<' is Backspace. */
function type(round, keys, { start = 0, step = 100 } = {}) {
  return Array.from(keys).reduce((current, key, index) => {
    const value = key === '<' ? current.input.slice(0, -1) : current.input + key;
    return applyInput(current, value, start + index * step);
  }, round);
}

test('a clean round finishes on the last letter and credits every character', () => {
  const round = type(createRound('mimi na wewe'), 'mimi na wewe', { step: 1000 });
  assert.equal(round.finishedAt, 11000);
  assert.equal(countCredited(round), 12);
  assert.deepEqual(scoreRound(round, 0), { elapsedSeconds: 11, wpm: 13, accuracy: 100, mistakes: 0 });
});

test('mashing one wrong key per word earns no speed', () => {
  const round = type(createRound('kama mimi yake'), 'x x x ');
  assert.notEqual(round.finishedAt, null);
  assert.equal(scoreRound(round, 0).wpm, 0);
  assert.equal(scoreRound(round, 0).accuracy, 0);
});

test('one correct word followed by mashing credits only that word', () => {
  const round = type(createRound('kama mimi yake'), 'kama x x ');
  assert.equal(countCredited(round), 5);
});

test('a corrected mistake keeps full speed credit but lowers accuracy', () => {
  const round = type(createRound('kama'), 'kx<ama');
  assert.equal(countCredited(round), 4);
  assert.equal(scoreRound(round, 0).mistakes, 1);
  assert.equal(scoreRound(round, 0).accuracy, 80);
});

test('deleting and retyping correct text earns nothing extra', () => {
  const round = type(createRound('kama mimi'), 'kama<<<<kama');
  assert.equal(countCredited(round), 4);
});

test('extra characters are mistakes and forfeit the space credit', () => {
  const round = type(createRound('na mimi'), 'naa ');
  assert.deepEqual(round.committed, ['naa']);
  assert.equal(countCredited(round), 2);
  assert.equal(scoreRound(round, 0).mistakes, 1);
});

test('a long overrun keeps counting mistakes without growing the word', () => {
  const round = type(createRound('na mimi'), `na${'x'.repeat(30)}`);
  assert.equal(round.input.length, 10);
  assert.equal(scoreRound(round, 0).mistakes, 30);
});

test('submitting early skips the remaining letters and counts one mistake', () => {
  const round = type(createRound('kama mimi'), 'ka ');
  assert.equal(countCredited(round), 2);
  assert.deepEqual(round.attempts.at(-1), { expected: 'm', typed: ' ' });
});

test('spaces before a word are ignored and do not start the clock', () => {
  const round = type(createRound('kama mimi'), '  ');
  assert.equal(round.startedAt, null);
  assert.equal(round.attempts.length, 0);
});

test('capitals and punctuation must match', () => {
  const round = type(createRound('Kweli, ndiyo'), 'kweli. ');
  assert.equal(scoreRound(round, 0).mistakes, 2);
});

test('a wrong last word stays editable until corrected', () => {
  const wrong = type(createRound('na wewe'), 'na wewa');
  assert.equal(wrong.finishedAt, null);
  const fixed = type(wrong, '<e');
  assert.notEqual(fixed.finishedAt, null);
  assert.equal(scoreRound(fixed, 0).mistakes, 1);
});

test('a wrong last word can be submitted with space', () => {
  const round = type(createRound('na wewe'), 'na wewa ');
  assert.notEqual(round.finishedAt, null);
  assert.equal(scoreRound(round, 0).mistakes, 1);
});

test('input after the finish changes nothing', () => {
  const round = type(createRound('na'), 'na');
  assert.equal(applyInput(round, 'zzz', 9000), round);
});

test('a whole word inserted at once, as phone keyboards do, is accepted', () => {
  const round = applyInput(createRound('kama mimi'), 'kama ', 0);
  assert.deepEqual(round.committed, ['kama']);
  assert.equal(round.input, '');
});

test('live speed includes the unfinished word', () => {
  const round = type(createRound('kama mimi'), 'kama mi', { step: 0 });
  assert.equal(scoreRound(round, 60000).wpm, 1);
  assert.equal(countCredited(round), 7);
});

test('accuracy never rounds up to 100% after a mistake', () => {
  const word = 'a'.repeat(300);
  const round = type(createRound(word), `x<${word}`);
  assert.equal(scoreRound(round, 0).accuracy, 99);
});

test('a timed round starts on the first key and ends exactly at its limit', () => {
  const idle = createRound('kama mimi yake', 30000);
  assert.equal(expireRound(idle, 99999), idle);
  const typing = type(idle, 'kama mi', { start: 5000 });
  assert.equal(expireRound(typing, 34999), typing);
  const expired = expireRound(typing, 36000);
  assert.equal(expired.finishedAt, 35000);
  assert.deepEqual(expired.committed, ['kama']);
  assert.deepEqual(scoreRound(expired, 0), { elapsedSeconds: 30, wpm: 3, accuracy: 100, mistakes: 0 });
});

test('a key pressed after the limit is not counted, even if the timer is late', () => {
  const typing = type(createRound('kama mimi', 30000), 'kam');
  const late = applyInput(typing, 'kama', 30000);
  assert.equal(late.finishedAt, 30000);
  assert.equal(late.input, 'kam');
});

test('key counts use the expected letter and ignore spaces and extra letters', () => {
  const round = type(createRound('Kama na'), 'Kana<<ma naa');
  assert.deepEqual(tallyKeys(round.attempts), { k: [1, 0], a: [4, 0], m: [2, 1], n: [1, 0] });
});

test('one slip that shifts the next letters counts against one key', () => {
  const round = type(createRound('kitabu leo'), 'ktabu ');
  assert.deepEqual(tallyKeys(round.attempts), { k: [1, 0], i: [1, 1] });
});
