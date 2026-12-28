import React from 'react';
import { useLocation, useNavigate } from 'react-router';

import { getPracticeModes } from '../../src/content/practiceContent';
import { CommandSourceContext, filterCommands } from '../commands';
import type { Command } from '../commands';
import { buildPracticePath } from '../practice-session';

const PAGES = [
  { path: '/', label: 'Home', keywords: 'start' },
  { path: '/practice', label: 'Practice modes', keywords: 'levels difficulty' },
  { path: '/sessions', label: 'Recent sessions', keywords: 'history scores progress' },
  { path: '/about', label: 'About', keywords: 'help info' },
];

type PaletteProps = Readonly<{
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onToggleTheme: () => void;
}>;

export function CommandPalette({ open, setOpen, onToggleTheme }: PaletteProps & Readonly<{ open: boolean }>) {
  const location = useLocation();

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (open && event.key === 'Escape' && !event.isComposing) {
        // Capture phase, so page shortcuts see defaultPrevented wherever focus is
        event.preventDefault();
        setOpen(false);
      }
    }
    globalThis.addEventListener('keydown', handleKeyDown, true);
    return () => globalThis.removeEventListener('keydown', handleKeyDown, true);
  }, [open, setOpen]);

  // A timed round can end and show its results while the palette is open.
  React.useEffect(() => setOpen(false), [location.key, setOpen]);

  return open ? <PaletteDialog setOpen={setOpen} onToggleTheme={onToggleTheme} /> : null;
}

function PaletteDialog({ setOpen, onToggleTheme }: PaletteProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const sourceRef = React.useContext(CommandSourceContext);
  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const closeRef = React.useRef<(() => void) | null>(null);
  const listRef = React.useRef<HTMLUListElement | null>(null);
  const [query, setQuery] = React.useState('');
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [commands] = React.useState(buildCommands);

  const visible = filterCommands(commands, query);
  const active = visible[activeIndex];

  function buildCommands(): Command[] {
    const pageCommands = sourceRef.current?.() ?? getPracticeModes().map(({ id, label }) => ({
      id: `mode-${id}`,
      label: `Start ${label}`,
      keywords: 'practice play',
      run: () => navigate(buildPracticePath(id)),
    }));
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    return [
      ...pageCommands,
      {
        id: 'theme',
        label: `Use ${isDark ? 'light' : 'dark'} theme`,
        keywords: 'toggle light dark mode appearance',
        run: onToggleTheme,
      },
      ...PAGES.filter(({ path }) => path !== pathname).map(({ path, label, keywords }) => ({
        id: `page-${label.toLowerCase().replace(' ', '-')}`,
        label,
        keywords,
        searchOnly: true,
        run: () => navigate(path),
      })),
    ];
  }

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const previousFocus = document.activeElement;
    dialog.showModal();

    function closeDialog() {
      // Already closed: a command may have moved focus since
      if (!dialog?.open) return;
      dialog.close();
      if (!(previousFocus instanceof HTMLElement)) return;
      // The browser's own restore is skipped after a backdrop click, and leaves Chrome's typing
      // field focused without a caret. Blurring first makes this a real focus change.
      previousFocus.blur();
      previousFocus.focus({ preventScroll: true });
    }
    closeRef.current = closeDialog;
    return closeDialog;
  }, []);

  function runCommand(command: Command) {
    // Return focus first, so a new round or the leave prompt can then take it.
    closeRef.current?.();
    setOpen(false);
    command.run();
  }

  function moveTo(index: number) {
    if (visible.length === 0) return;
    const next = (index + visible.length) % visible.length;
    setActiveIndex(next);
    listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveTo(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveTo(activeIndex - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (active) runCommand(active);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="cmd-palette"
      aria-label="Commands"
      onClose={() => setOpen(false)}
      onClick={(event) => {
        // The content fills the dialog, so only the backdrop targets the dialog itself
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <input
        type="text"
        role="combobox"
        className="cmd-input"
        placeholder="Search commands…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
          listRef.current?.scrollTo(0, 0);
        }}
        onKeyDown={handleInputKeyDown}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        aria-label="Search commands"
        aria-autocomplete="list"
        aria-expanded={visible.length > 0}
        aria-controls="cmd-results"
        aria-activedescendant={active && `cmd-${active.id}`}
      />
      <ul
        ref={listRef}
        id="cmd-results"
        className="cmd-results"
        role="listbox"
        aria-label="Commands"
        hidden={visible.length === 0}
        // Chrome makes scrolling lists focusable; focus stays in the search field
        tabIndex={-1}
        onMouseDown={(event) => event.preventDefault()}
      >
        {visible.map((command, index) => (
          <li
            key={command.id}
            id={`cmd-${command.id}`}
            role="option"
            aria-selected={index === activeIndex}
            className="cmd-item"
            onMouseMove={() => setActiveIndex(index)}
            onClick={() => runCommand(command)}
          >
            {command.label}
            {command.shortcut && <kbd>{command.shortcut}</kbd>}
          </li>
        ))}
      </ul>
      <p role="status" className={visible.length === 0 ? 'cmd-empty' : 'visually-hidden'}>
        {visible.length === 0 && 'No matching commands'}
        {visible.length > 0 && query.trim() && `${visible.length} ${visible.length === 1 ? 'command' : 'commands'}`}
      </p>
    </dialog>
  );
}
