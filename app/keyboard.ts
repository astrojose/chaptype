import type { Round } from './typing';

/** Finger names in the order they sit over a QWERTY keyboard. */
const FINGERS = [
  'left little finger',
  'left ring finger',
  'left middle finger',
  'left index finger',
  'right index finger',
  'right middle finger',
  'right ring finger',
  'right little finger',
] as const;

export type Key = {
  id: string;
  label: string;
  /** Character typed while Shift is held. */
  shifted?: string;
  finger: string;
  hand: 'left' | 'right' | 'either';
};

export type KeyHint = { key: Key; shift: 'ShiftLeft' | 'ShiftRight' | null };

/** Builds a row from its characters, their shifted forms, and one finger number per key. */
function buildRow(plain: string, shifted: string, fingers: string): Key[] {
  return Array.from(plain, (character, index) => {
    const finger = Number(fingers[index]);
    return {
      id: character,
      label: character.toUpperCase(),
      shifted: shifted[index],
      finger: FINGERS[finger],
      hand: finger < 4 ? 'left' : 'right',
    };
  });
}

const BACKSPACE: Key = { id: 'Backspace', label: 'Backspace', finger: FINGERS[7], hand: 'right' };
const SPACE: Key = { id: ' ', label: 'Space', finger: 'either thumb', hand: 'either' };

export const KEYBOARD_ROWS: Key[][] = [
  [...buildRow('1234567890-=', '!@#$%^&*()_+', '012334456777'), BACKSPACE],
  buildRow('qwertyuiop', 'QWERTYUIOP', '0123344567'),
  buildRow("asdfghjkl;'", 'ASDFGHJKL:"', '01233445677'),
  [
    { id: 'ShiftLeft', label: 'Shift', finger: FINGERS[0], hand: 'left' },
    ...buildRow('zxcvbnm,./', 'ZXCVBNM<>?', '0123344567'),
    { id: 'ShiftRight', label: 'Shift', finger: FINGERS[7], hand: 'right' },
  ],
  [SPACE],
];

const KEYS = KEYBOARD_ROWS.flat();

/** The key for a character, with Shift on the opposite hand when it is needed. */
export function findKey(character: string): KeyHint | null {
  const plain = KEYS.find(({ id }) => id === character);
  if (plain) return { key: plain, shift: null };
  const key = KEYS.find(({ shifted }) => shifted === character);
  return key ? { key, shift: key.hand === 'left' ? 'ShiftRight' : 'ShiftLeft' } : null;
}

/** The key that moves the round forward, following the same position as the caret. */
export function getNextKey({ words, committed, input }: Round): KeyHint | null {
  const word = words[committed.length];
  if (word === undefined) return null;
  if (input.length < word.length) return findKey(word[input.length]);

  // A last word that is full but unfinished must contain a mistake.
  const isLastWord = committed.length === words.length - 1;
  return { key: input.length > word.length || isLastWord ? BACKSPACE : SPACE, shift: null };
}
