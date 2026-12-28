import React from 'react';

export type Command = {
  id: string;
  label: string;
  /** Other words a player might search for. */
  keywords?: string;
  shortcut?: string;
  /** Left out of the list until the player searches. */
  searchOnly?: boolean;
  run: () => void;
};

type CommandSource = () => Command[];

export const CommandSourceContext = React.createContext<React.MutableRefObject<CommandSource | null>>({ current: null });

/** Puts the current page's commands first in the palette. They are built when it opens. */
export function useCommands(source: CommandSource) {
  const sourceRef = React.useContext(CommandSourceContext);

  // Runs after every render so commands use the latest state, without re-rendering the layout.
  React.useEffect(() => {
    sourceRef.current = source;
    return () => {
      sourceRef.current = null;
    };
  });
}

/** Matches the start of any word, so "to" does not find every label containing those letters. */
export function filterCommands(commands: Command[], query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return commands.filter(({ searchOnly }) => !searchOnly);

  return commands.filter(({ label, keywords = '' }) => {
    const words = `${label} ${keywords}`.toLowerCase().split(/\s+/);
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  });
}
