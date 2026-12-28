import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findKey, getNextKey } from '../app/keyboard.ts';
import { applyInput, createRound } from '../app/typing.ts';
import { getPracticeEntries } from '../src/content/practiceContent.js';

function describe(character) {
  const { key, shift } = findKey(character);
  return [key.id, key.finger, shift];
}

function nextAfter(text, values) {
  const round = values.reduce((current, value) => applyInput(current, value, 0), createRound(text));
  return getNextKey(round)?.key.id ?? null;
}

test('every character in the passages has a key', () => {
  const characters = new Set(['swahili-words', 'swahili-quotes']
    .flatMap((modeId) => getPracticeEntries(modeId))
    .flatMap(({ text }) => Array.from(text)));
  assert.deepEqual([...characters].filter((character) => findKey(character) === null), []);
});

test('keys use standard fingers, with Shift on the other hand', () => {
  assert.deepEqual(describe('f'), ['f', 'left index finger', null]);
  assert.deepEqual(describe('k'), ['k', 'right middle finger', null]);
  assert.deepEqual(describe('b'), ['b', 'left index finger', null]);
  assert.deepEqual(describe('A'), ['a', 'left little finger', 'ShiftRight']);
  assert.deepEqual(describe('N'), ['n', 'right index finger', 'ShiftLeft']);
  assert.deepEqual(describe('!'), ['1', 'left little finger', 'ShiftRight']);
  assert.deepEqual(describe(' '), [' ', 'either thumb', null]);
});

test('the next key follows the caret', () => {
  assert.equal(nextAfter('na mimi', []), 'n');
  assert.equal(nextAfter('na mimi', ['n']), 'a');
  assert.equal(nextAfter('na mimi', ['na']), ' ');
  assert.equal(nextAfter('na mimi', ['na ']), 'm');
});

test('the next key is Backspace when only a correction helps', () => {
  assert.equal(nextAfter('na mimi', ['naa']), 'Backspace');
  assert.equal(nextAfter('na mimi', ['na ', 'mimo']), 'Backspace');
});

test('a finished round has no next key', () => {
  assert.equal(nextAfter('na', ['na']), null);
});
