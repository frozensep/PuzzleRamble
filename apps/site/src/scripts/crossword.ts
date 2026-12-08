import type { CrosswordDirection, CrosswordEntry, CrosswordPuzzle } from '../../../../packages/puzzle-engine/src/crossword/puzzle.ts';
import { trackGameRound } from './game-metrics.ts';

const EMPTY = '.';

function entryKey(entry: CrosswordEntry): string {
  return `${entry.direction}-${entry.number}`;
}

export function initCrossword(root: HTMLElement): void {
  const payload = root.dataset.crosswordPuzzle;
  if (!payload) return;

  let puzzle: CrosswordPuzzle;
  try {
    // The page serializes the puzzle only after build-time validation.
    puzzle = JSON.parse(payload) as CrosswordPuzzle;
  } catch {
    return;
  }

  const size = puzzle.grid.length;
  const answer = puzzle.grid.join('');
  const inputs = new Map(
    Array.from(root.querySelectorAll<HTMLInputElement>('[data-cw-cell]'), (input) => [
      Number(input.dataset.cwCell), input,
    ] as const),
  );
  const firstIndex = inputs.keys().next().value;
  const directionButton = root.querySelector<HTMLButtonElement>('[data-cw-direction]');
  const restart = root.querySelector<HTMLButtonElement>('[data-cw-restart]');
  const reveal = root.querySelector<HTMLButtonElement>('[data-cw-reveal]');
  const status = root.querySelector<HTMLElement>('[data-cw-status]');
  if (firstIndex === undefined || !directionButton || !restart || !status) return;

  const clues = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cw-clue]'));
  const entriesByCell = Array.from({ length: answer.length }, () => [] as CrosswordEntry[]);
  const entriesByKey = new Map<string, CrosswordEntry>();
  for (const entry of puzzle.entries) {
    entriesByKey.set(entryKey(entry), entry);
    for (const index of entry.cells) entriesByCell[index]?.push(entry);
  }

  const storageKey = `puzzleramble:crossword:v1:${puzzle.id}`;
  let values = Array<string>(answer.length).fill(EMPTY);
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved?.length === answer.length && /^[.A-Z]+$/.test(saved) &&
        [...answer].every((letter, index) => letter !== '#' || saved[index] === EMPTY)) {
      values = [...saved];
    }
  } catch {
    // The board remains playable when browser storage is unavailable.
  }

  let activeIndex = firstIndex;
  let activeEntry = entriesByCell[firstIndex]?.[0];
  let revealActive = false;
  const metrics = trackGameRound(() => ({ game: 'crossword', puzzle: puzzle.id }));

  function setRevealMode(enabled: boolean): void {
    revealActive = enabled;
    root.dataset.cwRevealActive = String(enabled);
    reveal?.setAttribute('aria-pressed', String(enabled));
  }

  function render(): void {
    for (const [index, input] of inputs) {
      input.tabIndex = index === activeIndex ? 0 : -1;
      input.dataset.cwActive = String(index === activeIndex);
      input.dataset.cwHighlight = String(activeEntry?.cells.includes(index) ?? false);
    }
    for (const clue of clues) {
      clue.setAttribute('aria-pressed', String(activeEntry !== undefined && clue.dataset.cwClue === entryKey(activeEntry)));
    }
    if (directionButton) {
      directionButton.disabled = (entriesByCell[activeIndex]?.length ?? 0) < 2;
      directionButton.textContent = activeEntry?.direction === 'down' ? 'Direction: Down' : 'Direction: Across';
    }
    const complete = [...inputs.keys()].every((index) => values[index] === answer[index]);
    if (complete) metrics.finish('solve');
    const message = complete ? 'Crossword complete!' : activeEntry
      ? `${activeEntry.number} ${activeEntry.direction === 'across' ? 'Across' : 'Down'}. ${activeEntry.text}`
      : 'Select a square or clue to begin.';
    if (status && status.textContent !== message) status.textContent = message;
  }

  function selectCell(index: number, direction: CrosswordDirection | undefined, focus: boolean): void {
    const input = inputs.get(index);
    if (!input) return;
    const entries = entriesByCell[index] ?? [];
    activeIndex = index;
    activeEntry = entries.find((entry) => entry.direction === direction) ?? entries[0];
    render();
    if (focus) {
      input.focus();
      input.select();
    }
  }

  function setValue(index: number, value: string): void {
    values[index] = value;
    const input = inputs.get(index);
    if (input) input.value = value === EMPTY ? '' : value;
  }

  function saveProgress(): void {
    try {
      window.localStorage.setItem(storageKey, values.join(''));
    } catch {
      // Storage errors do not prevent editing.
    }
  }

  function write(index: number, value: string): void {
    setValue(index, value);
    saveProgress();
    render();
  }

  for (const [index, input] of inputs) {
    const value = values[index];
    input.value = value && value !== EMPTY ? value : '';
    input.readOnly = false;
    input.addEventListener('focus', () => {
      if (index !== activeIndex) selectCell(index, activeEntry?.direction, false);
      input.select();
    });
    input.addEventListener('input', () => {
      const letter = input.value.toUpperCase().match(/[A-Z]/)?.[0] ?? EMPTY;
      if (letter !== EMPTY) metrics.start();
      write(index, letter);
      const cells = activeEntry?.cells ?? [];
      const next = cells[cells.indexOf(index) + 1];
      if (letter !== EMPTY && next !== undefined) selectCell(next, activeEntry?.direction, true);
    });
    input.addEventListener('keydown', (event) => {
      const cells = activeEntry?.cells ?? [];
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        const previous = cells[cells.indexOf(index) - 1];
        if (event.key === 'Backspace' && values[index] === EMPTY && previous !== undefined) {
          selectCell(previous, activeEntry?.direction, true);
          write(previous, EMPTY);
        } else {
          write(index, EMPTY);
        }
        return;
      }
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0],
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      const [dy, dx] = move;
      let row = Math.floor(index / size) + dy;
      let col = index % size + dx;
      while (row >= 0 && row < size && col >= 0 && col < size) {
        const next = row * size + col;
        if (inputs.has(next)) {
          selectCell(next, dx ? 'across' : 'down', true);
          break;
        }
        row += dy;
        col += dx;
      }
    });
  }

  for (const clue of clues) {
    const entry = entriesByKey.get(clue.dataset.cwClue ?? '');
    if (!entry) continue;
    clue.disabled = false;
    clue.addEventListener('click', () => {
      if (revealActive) {
        const start = entry.cells[0];
        if (start === undefined) return;
        metrics.action('reveal');
        entry.cells.forEach((index) => setValue(index, answer.charAt(index)));
        saveProgress();
        setRevealMode(false);
        selectCell(start, entry.direction, false);
        if (status.textContent !== 'Crossword complete!') {
          status.textContent = `${entry.number} ${entry.direction === 'across' ? 'Across' : 'Down'} revealed: ${entry.answer}.`;
        }
        return;
      }
      const first = entry.cells.find((index) => values[index] === EMPTY) ?? entry.cells[0];
      if (first !== undefined) selectCell(first, entry.direction, true);
    });
  }

  directionButton.addEventListener('click', () => {
    selectCell(activeIndex, activeEntry?.direction === 'across' ? 'down' : 'across', true);
  });

  if (reveal) {
    reveal.disabled = false;
    reveal.addEventListener('click', () => setRevealMode(!revealActive));
  }
  restart.disabled = false;
  restart.addEventListener('click', () => {
    metrics.action('restart');
    metrics.reset();
    setRevealMode(false);
    values = Array<string>(answer.length).fill(EMPTY);
    for (const input of inputs.values()) input.value = '';
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Clear the active board even when storage is unavailable.
    }
    selectCell(firstIndex, undefined, true);
  });
  render();
}
