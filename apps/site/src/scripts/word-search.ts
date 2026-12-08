import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import {
  revealSolution,
  selectWord,
  type Cell,
} from '../../../../packages/puzzle-engine/src/word-search/gameplay.ts';
import { trackGameRound } from './game-metrics.ts';
import { dailyStreak } from '../lib/daily-progress.ts';
import { newYorkDate } from '../lib/daily-date.ts';

const STORAGE_VERSION = 1 as const;
const STORAGE_PREFIX = 'puzzleramble:word-search:v1:';

interface StoredProgress {
  version: 1;
  puzzleId: string;
  found: string[];
}

function cellKey(row: number, column: number): string {
  return `${row},${column}`;
}

function sameCell(a: Cell | null, b: Cell | null): boolean {
  return a !== null && b !== null && a.row === b.row && a.column === b.column;
}

function parseCellFromButton(button: HTMLButtonElement): Cell | null {
  const rowText = button.dataset.row;
  const colText = button.dataset.column;
  if (rowText === undefined || colText === undefined) {
    return null;
  }
  const row = Number(rowText);
  const column = Number(colText);
  if (!Number.isSafeInteger(row) || !Number.isSafeInteger(column)) {
    return null;
  }
  return { row, column };
}

function getStorageKey(puzzleId: string): string {
  return `${STORAGE_PREFIX}${puzzleId}`;
}

function loadFoundWords(puzzle: GeneratedPuzzle): string[] {
  try {
    const raw = window.localStorage.getItem(getStorageKey(puzzle.id));
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return [];
    }
    const candidate = parsed as Record<string, unknown>;
    if (
      candidate.version !== STORAGE_VERSION ||
      candidate.puzzleId !== puzzle.id ||
      !Array.isArray(candidate.found)
    ) {
      return [];
    }
    const validSet = new Set<string>();
    const puzzleWordSet = new Set(puzzle.words);
    for (const entry of candidate.found) {
      if (typeof entry === 'string' && puzzleWordSet.has(entry)) {
        validSet.add(entry);
      }
    }
    return puzzle.words.filter((word) => validSet.has(word));
  } catch {
    return [];
  }
}

function saveFoundWords(puzzle: GeneratedPuzzle, found: readonly string[]): void {
  try {
    const payload: StoredProgress = {
      version: STORAGE_VERSION,
      puzzleId: puzzle.id,
      found: [...found],
    };
    window.localStorage.setItem(getStorageKey(puzzle.id), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode failures.
  }
}

function clearStoredProgress(puzzleId: string): void {
  try {
    window.localStorage.removeItem(getStorageKey(puzzleId));
  } catch {
    // Ignore storage failures.
  }
}

function getLineCells(start: Cell, end: Cell): Cell[] {
  const dRow = end.row - start.row;
  const dCol = end.column - start.column;
  const absRow = Math.abs(dRow);
  const absCol = Math.abs(dCol);

  if (absRow !== 0 && absCol !== 0 && absRow !== absCol) {
    return [start, end];
  }

  const steps = Math.max(absRow, absCol);
  const stepRow = steps === 0 ? 0 : Math.sign(dRow);
  const stepCol = steps === 0 ? 0 : Math.sign(dCol);
  const cells: Cell[] = [];
  for (let i = 0; i <= steps; i += 1) {
    cells.push({
      row: start.row + stepRow * i,
      column: start.column + stepCol * i,
    });
  }
  return cells;
}

export function initWordSearch(root: HTMLElement, puzzle: GeneratedPuzzle): void {
  const gridEl = root.querySelector<HTMLElement>('[data-ws-grid]');
  const statusEl = root.querySelector<HTMLElement>('[data-ws-status]');
  const progressEl = root.querySelector<HTMLElement>('[data-ws-progress]');
  const revealBtn = root.querySelector<HTMLButtonElement>('[data-ws-reveal]');
  const restartBtn = root.querySelector<HTMLButtonElement>('[data-ws-restart]');
  const wordList = root.querySelector<HTMLElement>('[data-ws-word-list]');

  if (!gridEl) {
    return;
  }

  const cellButtons = new Map<string, HTMLButtonElement>();
  for (const button of gridEl.querySelectorAll<HTMLButtonElement>('button[data-row][data-column]')) {
    const cell = parseCellFromButton(button);
    if (cell) {
      cellButtons.set(cellKey(cell.row, cell.column), button);
    }
  }

  const wordItems = new Map<string, HTMLElement>();
  const wordChoices = new Map<string, HTMLButtonElement>();
  for (const item of root.querySelectorAll<HTMLElement>('[data-ws-word]')) {
    const word = item.dataset.wsWord;
    if (word) {
      wordItems.set(word, item);
      const choice = item.querySelector<HTMLButtonElement>('[data-ws-word-choice]');
      if (choice) wordChoices.set(word, choice);
    }
  }

  const solutionPaths = revealSolution(puzzle);
  const solutionByWord = new Map<string, Cell[]>();
  for (const entry of solutionPaths) {
    solutionByWord.set(entry.word, entry.cells);
  }

  let found: readonly string[] = loadFoundWords(puzzle);
  const metrics = trackGameRound(() => ({ game: 'word-search', puzzle: puzzle.id }));
  const dailyPage = root.closest<HTMLElement>('[data-daily-word-search-date]');
  const streakLabel = dailyPage?.querySelector<HTMLElement>('[data-daily-word-search-streak]');

  function updateDailyStreak(completed: boolean): void {
    if (!streakLabel || !dailyPage) return;
    const today = newYorkDate(new Date());
    const count = dailyStreak('daily-word-search', today, completed ? dailyPage.dataset.dailyWordSearchDate : undefined);
    streakLabel.textContent = `${count}-day Daily Word Search streak`;
    streakLabel.hidden = false;
  }
  let revealOpen = false;
  let revealedWord = '';
  let pendingStart: Cell | null = null;
  let activeCell: Cell = { row: 0, column: 0 };

  let activePointerId: number | null = null;
  let dragStartCell: Cell | null = null;
  let dragCurrentCell: Cell | null = null;
  let didDrag = false;
  let suppressNextClick = false;

  function announce(message: string): void {
    if (statusEl) {
      statusEl.textContent = message;
    }
  }

  function setRovingFocus(target: Cell, moveFocus: boolean): void {
    const prevBtn = cellButtons.get(cellKey(activeCell.row, activeCell.column));
    const nextBtn = cellButtons.get(cellKey(target.row, target.column));
    if (!nextBtn) {
      return;
    }
    if (prevBtn && prevBtn !== nextBtn) {
      prevBtn.tabIndex = -1;
    }
    activeCell = target;
    nextBtn.tabIndex = 0;
    if (moveFocus) {
      nextBtn.focus();
    }
  }

  function render(): void {
    const foundWordSet = new Set(found);
    const foundCellKeys = new Set<string>();
    for (const word of found) {
      const cells = solutionByWord.get(word);
      if (cells) {
        for (const cell of cells) {
          foundCellKeys.add(cellKey(cell.row, cell.column));
        }
      }
    }

    const revealedCellKeys = new Set(
      (solutionByWord.get(revealedWord) ?? []).map(({ row, column }) => cellKey(row, column)),
    );

    const previewCellKeys = new Set<string>();
    if (didDrag && dragStartCell && dragCurrentCell) {
      for (const cell of getLineCells(dragStartCell, dragCurrentCell)) {
        previewCellKeys.add(cellKey(cell.row, cell.column));
      }
    }

    const pendingKey = pendingStart ? cellKey(pendingStart.row, pendingStart.column) : null;

    for (const [key, button] of cellButtons) {
      const isFound = foundCellKeys.has(key);
      const isRevealed = revealedCellKeys.has(key);
      const isSelected = pendingKey === key;
      const isPreview = previewCellKeys.has(key);

      button.dataset.found = isFound ? 'true' : 'false';
      button.dataset.revealed = isRevealed ? 'true' : 'false';
      button.dataset.selected = isSelected ? 'true' : 'false';
      button.dataset.preview = isPreview ? 'true' : 'false';
      button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    }

    for (const [word, item] of wordItems) {
      const isFound = foundWordSet.has(word);
      item.dataset.found = isFound ? 'true' : 'false';
      const badge = item.querySelector<HTMLElement>('[data-ws-word-state]');
      if (badge) {
        badge.textContent = isFound ? '✓ Found' : '';
      }
      const choice = wordChoices.get(word);
      if (choice) {
        choice.hidden = !revealOpen;
        choice.setAttribute('aria-pressed', String(word === revealedWord));
        item.querySelector('[data-ws-word-label]')?.setAttribute('aria-hidden', String(revealOpen));
      }
    }

    if (progressEl) {
      progressEl.textContent = `${found.length} of ${puzzle.words.length} words found`;
    }

    if (revealBtn) {
      revealBtn.setAttribute('aria-expanded', revealOpen ? 'true' : 'false');
      revealBtn.textContent = revealOpen ? 'Hide solution' : 'Reveal solution';
    }

    if (wordList) wordList.dataset.revealActive = String(revealOpen);
  }

  function commitSelection(start: Cell, end: Cell): void {
    if (found.length < puzzle.words.length) metrics.start();
    const previousFound = new Set(found);
    const result = selectWord(puzzle, found, start, end);
    found = result.found;

    if (result.status === 'found') {
      saveFoundWords(puzzle, found);
      const newlyFound = found.find((word) => !previousFound.has(word)) ?? 'Word';
      if (result.complete) {
        metrics.finish('solve');
        updateDailyStreak(true);
        announce(`Found ${newlyFound}. Puzzle complete! All ${puzzle.words.length} words found.`);
      } else {
        announce(`Found ${newlyFound}. ${found.length} of ${puzzle.words.length} words found.`);
      }
    } else if (result.status === 'already-found') {
      announce('That word has already been found.');
    } else {
      announce('No matching word for that selection.');
    }

    render();
  }

  function handleCellActivation(cell: Cell): void {
    setRovingFocus(cell, false);

    if (pendingStart === null) {
      pendingStart = cell;
      const letter = puzzle.grid[cell.row]?.[cell.column] ?? '';
      announce(
        `Selected start letter ${letter} at row ${cell.row + 1}, column ${cell.column + 1}. Choose an end letter.`,
      );
      render();
      return;
    }

    if (sameCell(pendingStart, cell)) {
      pendingStart = null;
      announce('Selection cleared.');
      render();
      return;
    }

    const start = pendingStart;
    pendingStart = null;
    commitSelection(start, cell);
  }

  function hitTestCell(clientX: number, clientY: number): Cell | null {
    const element = document.elementFromPoint(clientX, clientY);
    const button = element?.closest<HTMLButtonElement>('button[data-row][data-column]');
    if (!button || !gridEl?.contains(button)) {
      return null;
    }
    return parseCellFromButton(button);
  }

  gridEl.addEventListener('pointerdown', (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>('button[data-row][data-column]');
    if (!button || !gridEl.contains(button)) {
      return;
    }
    const cell = parseCellFromButton(button);
    if (!cell) {
      return;
    }

    activePointerId = event.pointerId;
    dragStartCell = cell;
    dragCurrentCell = cell;
    didDrag = false;
    setRovingFocus(cell, false);
  });

  window.addEventListener('pointermove', (event: PointerEvent) => {
    if (activePointerId === null || event.pointerId !== activePointerId || !dragStartCell) {
      return;
    }
    const hit = hitTestCell(event.clientX, event.clientY);
    if (!hit) {
      return;
    }
    if (!sameCell(hit, dragCurrentCell)) {
      dragCurrentCell = hit;
      if (!sameCell(hit, dragStartCell)) {
        didDrag = true;
      }
      render();
    }
  });

  function finishPointerDrag(event: PointerEvent, cancelled: boolean): void {
    if (activePointerId === null || event.pointerId !== activePointerId) {
      return;
    }

    const start = dragStartCell;
    const hit = cancelled ? null : hitTestCell(event.clientX, event.clientY);
    const wasDrag = didDrag;

    activePointerId = null;
    dragStartCell = null;
    dragCurrentCell = null;
    didDrag = false;

    if (!cancelled && start && hit && (wasDrag || !sameCell(start, hit)) && !sameCell(start, hit)) {
      pendingStart = null;
      suppressNextClick = true;
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 0);
      commitSelection(start, hit);
      return;
    }

    render();
  }

  window.addEventListener('pointerup', (event: PointerEvent) => {
    finishPointerDrag(event, false);
  });

  window.addEventListener('pointercancel', (event: PointerEvent) => {
    finishPointerDrag(event, true);
  });

  gridEl.addEventListener('click', (event: MouseEvent) => {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>('button[data-row][data-column]');
    if (!button || !gridEl.contains(button)) {
      return;
    }
    const cell = parseCellFromButton(button);
    if (!cell) {
      return;
    }
    handleCellActivation(cell);
  });

  gridEl.addEventListener('keydown', (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>('button[data-row][data-column]');
    if (!button || !gridEl.contains(button)) {
      return;
    }
    const cell = parseCellFromButton(button);
    if (!cell) {
      return;
    }

    let nextRow = cell.row;
    let nextColumn = cell.column;

    switch (event.key) {
      case 'ArrowUp':
        nextRow = Math.max(0, cell.row - 1);
        event.preventDefault();
        setRovingFocus({ row: nextRow, column: nextColumn }, true);
        break;
      case 'ArrowDown':
        nextRow = Math.min(puzzle.rows - 1, cell.row + 1);
        event.preventDefault();
        setRovingFocus({ row: nextRow, column: nextColumn }, true);
        break;
      case 'ArrowLeft':
        nextColumn = Math.max(0, cell.column - 1);
        event.preventDefault();
        setRovingFocus({ row: nextRow, column: nextColumn }, true);
        break;
      case 'ArrowRight':
        nextColumn = Math.min(puzzle.columns - 1, cell.column + 1);
        event.preventDefault();
        setRovingFocus({ row: nextRow, column: nextColumn }, true);
        break;
      case 'Escape':
        if (pendingStart !== null) {
          event.preventDefault();
          pendingStart = null;
          announce('Selection cleared.');
          render();
        }
        break;
      default:
        break;
    }
  });

  if (revealBtn) {
    revealBtn.addEventListener('click', (event) => {
      revealOpen = !revealOpen;
      if (revealedWord) announce('Solution hidden.');
      revealedWord = '';
      render();
      if (revealOpen && event.detail === 0) wordChoices.values().next().value?.focus();
    });
  }

  for (const [word, choice] of wordChoices) {
    choice.addEventListener('click', () => {
      if (!revealOpen) return;
      const cells = solutionByWord.get(word);
      const start = cells?.[0];
      const end = cells?.at(-1);
      if (!start || !end) return;
      metrics.action('reveal');
      revealedWord = word;
      announce(`${word}: row ${start.row + 1}, column ${start.column + 1} to row ${end.row + 1}, column ${end.column + 1}.`);
      render();
      gridEl.scrollIntoView({ block: 'nearest' });
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      metrics.action('restart');
      metrics.reset();
      found = [];
      pendingStart = null;
      revealOpen = false;
      revealedWord = '';
      clearStoredProgress(puzzle.id);
      announce(`Puzzle restarted. 0 of ${puzzle.words.length} words found.`);
      render();
    });
  }

  // Initialize roving focus and state.
  updateDailyStreak(found.length === puzzle.words.length);
  for (const [key, button] of cellButtons) {
    button.tabIndex = key === cellKey(0, 0) ? 0 : -1;
  }
  render();
  if (found.length > 0) {
    announce(`Restored progress: ${found.length} of ${puzzle.words.length} words found.`);
  }
}
