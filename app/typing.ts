/** One character key pressed during a round. Space is the expected key once a word is complete. */
export type KeyAttempt = { expected: string; typed: string };

export type Round = {
  words: string[];
  /** What was typed for each word already submitted. */
  committed: string[];
  /** What is typed so far for the current word. */
  input: string;
  attempts: KeyAttempt[];
  /** Set for timed rounds, which end this long after the first key. */
  limitMs: number | null;
  startedAt: number | null;
  finishedAt: number | null;
};

export type RoundResult = {
  elapsedSeconds: number;
  wpm: number;
  accuracy: number;
  mistakes: number;
};

// Keys past this overrun still count as mistakes but are not shown, so the passage cannot balloon.
const MAX_EXTRA_CHARACTERS = 8;

export function createRound(text: string, limitMs: number | null = null): Round {
  return {
    words: text.trim().split(/\s+/),
    committed: [],
    input: '',
    attempts: [],
    limitMs,
    startedAt: null,
    finishedAt: null,
  };
}

function typeCharacter(round: Round, typed: string, now: number): Round {
  if (round.finishedAt !== null) return round;

  const { input, words, committed } = round;
  const isSpace = typed.trim() === '';
  if (isSpace && input === '') return round;

  const word = words[committed.length];
  const isLastWord = committed.length === words.length - 1;
  const expected = word[input.length] ?? (isLastWord ? '' : ' ');
  // Submitting a full but wrong last word is not a mistake in itself: no key was expected.
  const attempts = isSpace && expected === ''
    ? round.attempts
    : [...round.attempts, { expected, typed: isSpace ? ' ' : typed }];
  const next = { ...round, attempts, startedAt: round.startedAt ?? now };

  if (isSpace) {
    return {
      ...next,
      committed: [...committed, input],
      input: '',
      finishedAt: isLastWord ? now : null,
    };
  }

  if (input.length >= word.length + MAX_EXTRA_CHARACTERS) return next;

  const nextInput = input + typed;
  if (isLastWord && nextInput === word) {
    return { ...next, committed: [...committed, nextInput], input: '', finishedAt: now };
  }
  return { ...next, input: nextInput };
}

export function getDeadline({ startedAt, limitMs }: Round) {
  return startedAt === null || limitMs === null ? null : startedAt + limitMs;
}

/** Ends a timed round exactly at its deadline, however late the caller notices. */
export function expireRound(round: Round, now: number): Round {
  const deadline = getDeadline(round);
  if (round.finishedAt !== null || deadline === null || now < deadline) return round;
  return { ...round, finishedAt: deadline };
}

/** Applies a new value of the text field: removed characters are free, added ones are attempts. */
export function applyInput(current: Round, value: string, now: number): Round {
  const round = expireRound(current, now);
  if (round.finishedAt !== null) return round;

  let kept = 0;
  while (kept < value.length && value[kept] === round.input[kept]) kept += 1;

  return Array.from(value.slice(kept)).reduce(
    (next, character) => typeCharacter(next, character, now),
    { ...round, input: round.input.slice(0, kept) },
  );
}

function countMatches(typed: string, word: string) {
  return Array.from(word).filter((character, index) => typed[index] === character).length;
}

/**
 * Characters that earn speed: every position left correct, plus the space after each
 * correct word. Counting final text rather than key presses means retyping earns nothing extra.
 */
export function countCredited({ words, committed, input }: Round) {
  const submitted = committed.reduce((total, typed, index) => {
    const earnsSpace = typed === words[index] && index < words.length - 1;
    return total + countMatches(typed, words[index]) + (earnsSpace ? 1 : 0);
  }, 0);

  return submitted + countMatches(input, words[committed.length] ?? '');
}

export function scoreRound(round: Round, now: number): RoundResult {
  const elapsed = Math.max((round.finishedAt ?? now) - (round.startedAt ?? now), 1000);
  const correct = round.attempts.filter(({ expected, typed }) => expected === typed).length;
  const total = round.attempts.length;

  return {
    elapsedSeconds: Math.round(elapsed / 1000),
    wpm: Math.round(countCredited(round) / 5 / (elapsed / 60000)),
    // Rounded down so 100% always means no mistakes.
    accuracy: total === 0 ? 100 : Math.floor((correct / total) * 100),
    mistakes: total - correct,
  };
}

/** Attempts and misses for each expected letter. */
export type KeyTally = Record<string, [attempts: number, misses: number]>;

/**
 * Counts each letter by the key that was expected. After one wrong key the next ones are often
 * wrong only because the player is out of step, so just the first of a run of misses counts.
 */
export function tallyKeys(attempts: KeyAttempt[]): KeyTally {
  const tally: KeyTally = {};
  attempts.forEach(({ expected, typed }, index) => {
    const key = expected.toLowerCase();
    if (!/^[a-z]$/.test(key) || typed === ' ') return;
    const isMiss = expected !== typed;
    const previous = attempts[index - 1];
    if (isMiss && previous && previous.expected !== previous.typed) return;
    const [count, misses] = tally[key] ?? [0, 0];
    tally[key] = [count + 1, misses + (isMiss ? 1 : 0)];
  });
  return tally;
}
