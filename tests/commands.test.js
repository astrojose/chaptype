import assert from 'node:assert/strict';
import { test } from 'node:test';

import { filterCommands } from '../app/commands.ts';

const commands = [
  { id: 'restart', label: 'Restart', keywords: 'new round reset' },
  { id: 'time-30', label: '30 seconds', keywords: 'round length timer' },
  { id: 'quotes', label: 'Switch to Quotes' },
  { id: 'sessions', label: 'Recent sessions', keywords: 'history', searchOnly: true },
];
const find = (query) => filterCommands(commands, query).map(({ id }) => id);

test('pages stay out of the list until the player searches', () => {
  assert.deepEqual(find('  '), ['restart', 'time-30', 'quotes']);
  assert.deepEqual(find('recent'), ['sessions']);
});

test('search matches the start of label words and keywords, in any order', () => {
  assert.deepEqual(find('HIST'), ['sessions']);
  assert.deepEqual(find('timer 30'), ['time-30']);
  assert.deepEqual(find('round'), ['restart', 'time-30']);
  assert.deepEqual(find('start'), []);
});
