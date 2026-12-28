import wordsData from '../data/words.json' with { type: 'json' };
import quotesData from '../data/greats.json' with { type: 'json' };

const CONTENT_SOURCES = {
  swahiliWords: wordsData.map((entry) => ({
    id: `word-${entry.id}`,
    text: entry.sw,
    meta: {
      category: 'word',
      difficulty: 'beginner',
      language: 'sw',
      sourceAttribution: 'Chaptyp Swahili core vocabulary',
      authorOrigin: 'Chaptyp curated word list',
      tags: ['swahili', 'vocabulary', 'foundation'],
      translation: entry.en,
    },
  })),
  swahiliQuotes: quotesData.map((entry, index) => ({
    id: `quote-${index + 1}`,
    text: entry.quote,
    meta: {
      category: 'quote',
      difficulty: entry.quote.split(/\s+/).length > 20 ? 'intermediate' : 'beginner',
      language: 'sw',
      sourceAttribution: entry.book,
      authorOrigin: entry.author,
      year: entry.year,
      tags: ['swahili', 'literature', 'quote'],
    },
  })),
};

export const PRACTICE_MODES = [
  {
    id: 'swahili-words',
    name: 'Swahili Words',
    label: 'Words',
    description: 'Build consistency with high-frequency Swahili vocabulary drills.',
    sourceKey: 'swahiliWords',
    sessionType: 'generated',
    // The first is the default. Timed rounds get more words than anyone can type in the time.
    rounds: [
      { id: 'words-25', label: '25 words', wordCount: 25 },
      { id: 'words-50', label: '50 words', wordCount: 50 },
      { id: 'time-30', label: '30 seconds', wordCount: 150, timeLimitSeconds: 30 },
      { id: 'time-60', label: '60 seconds', wordCount: 300, timeLimitSeconds: 60 },
    ],
    defaultFilters: {
      category: 'word',
      language: 'sw',
    },
    metadata: {
      category: 'Vocabulary',
      difficulty: 'Beginner',
      language: 'Swahili',
      sourceAttribution: 'Chaptyp Swahili core vocabulary',
      authorOrigin: 'Chaptyp curated word list',
      tags: ['swahili', 'vocabulary', 'daily practice'],
    },
  },
  {
    id: 'swahili-quotes',
    name: 'Swahili Quotes',
    label: 'Quotes',
    description: 'Practice typing full Swahili quotations from East African literature, with the author and source shown for each passage.',
    sourceKey: 'swahiliQuotes',
    sessionType: 'entry',
    defaultFilters: {
      category: 'quote',
      language: 'sw',
    },
    metadata: {
      category: 'Quotes',
      difficulty: 'Mixed',
      language: 'Swahili',
      sourceAttribution: 'Great African thinkers and literature',
      authorOrigin: 'Mwalimu Julius Nyerere, Shaban Robert, and more',
      tags: ['swahili', 'quotes', 'culture', 'literature'],
    },
  },
];

const matchesFilter = (value, filterValue) => {
  if (Array.isArray(value)) {
    return value.includes(filterValue);
  }

  return value === filterValue;
};

const createSeed = () => Math.floor(Math.random() * 2 ** 32).toString(36);

// mulberry32: the same seed always gives the same sequence, so a text can be rebuilt from its URL.
const createRandom = (seed) => {
  let state = Number.parseInt(seed, 36) >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
};

const shuffle = (items, random) => {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }

  return copy;
};

export const getPracticeModes = () => PRACTICE_MODES;

export const getPracticeMode = (modeId) =>
  PRACTICE_MODES.find((mode) => mode.id === modeId) ?? null;

export const getPracticeEntries = (modeId, filters = {}) => {
  const mode = getPracticeMode(modeId);

  if (!mode) {
    return [];
  }

  const source = CONTENT_SOURCES[mode.sourceKey] ?? [];

  return source.filter((entry) =>
    Object.entries(filters).every(([key, value]) => matchesFilter(entry.meta[key], value))
  );
};

const PRACTICE_ROUND = { id: 'practice', label: 'Mistake practice', wordCount: 25 };

// Missed words first, then words that use the missed letters, then any others needed to fill up.
const selectTargetEntries = (entries, keys, missedTexts) => {
  const usesKey = ({ text }) => Array.from(keys).some((key) => text.includes(key));
  const missed = entries.filter(({ text }) => missedTexts.has(text));
  const others = entries.filter((entry) => !missed.includes(entry));

  return [...missed, ...others.filter(usesKey), ...others.filter((entry) => !usesKey(entry))]
    .slice(0, PRACTICE_ROUND.wordCount);
};

const buildGeneratedSession = (mode, entries, { round: roundId, keys = '', words = [], seed, isRepeat, random }) => {
  const missedEntries = entries.filter(({ id }) => words.includes(id));
  const target = {
    keys: keys.toLowerCase().replace(/[^a-z]/g, ''),
    words: missedEntries.map(({ id }) => id),
  };
  const isTargeted = target.keys !== '' || target.words.length > 0;
  const round = isTargeted
    ? PRACTICE_ROUND
    : mode.rounds.find(({ id }) => id === roundId) ?? mode.rounds[0];

  // Words with several meanings have several entries; use each word once per round.
  const uniqueEntries = [...new Map(shuffle(entries, random).map((entry) => [entry.text, entry])).values()];
  const selectedEntries = isTargeted
    ? shuffle(selectTargetEntries(
        uniqueEntries,
        target.keys,
        new Set(missedEntries.map(({ text }) => text)),
      ), random)
    : uniqueEntries.slice(0, round.wordCount);

  return {
    id: `${mode.id}-${Date.now()}`,
    modeId: mode.id,
    seed,
    isRepeat,
    round,
    target: isTargeted ? target : undefined,
    text: selectedEntries.map((entry) => entry.text).join(' '),
    entryIds: selectedEntries.map((entry) => entry.id),
    translations: selectedEntries.map((entry) => entry.meta.translation),
    meta: {
      category: mode.metadata.category,
      difficulty: mode.metadata.difficulty,
      language: mode.metadata.language,
      sourceAttribution: mode.metadata.sourceAttribution,
      authorOrigin: mode.metadata.authorOrigin,
      tags: mode.metadata.tags,
    },
  };
};

const buildEntrySession = (mode, entries, { seed, isRepeat, random }) => {
  const entry = entries[Math.floor(random() * entries.length)];

  return {
    id: `${mode.id}-${entry.id}-${Date.now()}`,
    modeId: mode.id,
    seed,
    isRepeat,
    text: entry.text,
    entryIds: [entry.id],
    meta: {
      category: entry.meta.category,
      difficulty: entry.meta.difficulty,
      language: entry.meta.language,
      sourceAttribution: entry.meta.sourceAttribution,
      authorOrigin: entry.meta.authorOrigin,
      year: entry.meta.year,
      tags: entry.meta.tags,
    },
  };
};

export const getPracticeSession = (modeId, options = {}) => {
  const mode = getPracticeMode(modeId);

  if (!mode) {
    return null;
  }

  const entries = getPracticeEntries(modeId, mode.defaultFilters);

  if (!entries.length) {
    return null;
  }

  const isRepeat = /^[0-9a-z]{1,7}$/.test(options.seed ?? '');
  const seed = isRepeat ? options.seed : createSeed();
  const source = { ...options, seed, isRepeat, random: createRandom(seed) };

  return mode.sessionType === 'generated'
    ? buildGeneratedSession(mode, entries, source)
    : buildEntrySession(mode, entries, source);
};
