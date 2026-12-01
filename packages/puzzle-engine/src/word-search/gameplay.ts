import type { Direction, Placement, Puzzle } from './types.ts';

export interface Cell {
  readonly row: number;
  readonly column: number;
}

export type SelectionStatus = 'found' | 'already-found' | 'miss';

export interface SelectWordResult {
  readonly status: SelectionStatus;
  readonly found: readonly string[];
  readonly complete: boolean;
}

export interface SolutionPath {
  word: string;
  cells: Cell[];
}

interface DirectionDelta {
  readonly row: number;
  readonly column: number;
}

const DIRECTION_DELTAS: Readonly<Record<Direction, DirectionDelta>> = {
  N: { row: -1, column: 0 },
  NE: { row: -1, column: 1 },
  E: { row: 0, column: 1 },
  SE: { row: 1, column: 1 },
  S: { row: 1, column: 0 },
  SW: { row: 1, column: -1 },
  W: { row: 0, column: -1 },
  NW: { row: -1, column: -1 },
};

function isValidCell(cell: Cell | null | undefined, rows: number, columns: number): cell is Cell {
  return (
    cell !== null &&
    cell !== undefined &&
    typeof cell.row === 'number' &&
    typeof cell.column === 'number' &&
    Number.isSafeInteger(cell.row) &&
    Number.isSafeInteger(cell.column) &&
    cell.row >= 0 &&
    cell.row < rows &&
    cell.column >= 0 &&
    cell.column < columns
  );
}

function getPlacementEnd(placement: Placement): Cell {
  const delta = DIRECTION_DELTAS[placement.direction];
  const steps = placement.word.length - 1;
  return {
    row: placement.row + delta.row * steps,
    column: placement.column + delta.column * steps,
  };
}

function matchesPlacementForward(placement: Placement, start: Cell, end: Cell): boolean {
  const placementEnd = getPlacementEnd(placement);
  return (
    start.row === placement.row &&
    start.column === placement.column &&
    end.row === placementEnd.row &&
    end.column === placementEnd.column
  );
}

function matchesPlacementReverse(placement: Placement, start: Cell, end: Cell): boolean {
  const placementEnd = getPlacementEnd(placement);
  return (
    start.row === placementEnd.row &&
    start.column === placementEnd.column &&
    end.row === placement.row &&
    end.column === placement.column
  );
}

function normalizeFoundWords(puzzleWords: readonly string[], foundSet: ReadonlySet<string>): string[] {
  return puzzleWords.filter((word) => foundSet.has(word));
}

export function selectWord(
  puzzle: Puzzle,
  found: readonly string[],
  start: Cell,
  end: Cell,
): SelectWordResult {
  const puzzleWordSet = new Set(puzzle.words);
  const validFound = new Set<string>();
  for (const word of found) {
    if (puzzleWordSet.has(word)) {
      validFound.add(word);
    }
  }

  if (!isValidCell(start, puzzle.rows, puzzle.columns) || !isValidCell(end, puzzle.rows, puzzle.columns)) {
    const normalized = normalizeFoundWords(puzzle.words, validFound);
    return {
      status: 'miss',
      found: normalized,
      complete: normalized.length === puzzle.words.length,
    };
  }

  const matchedPlacement =
    puzzle.placements.find(
      (placement) => puzzleWordSet.has(placement.word) && matchesPlacementForward(placement, start, end),
    ) ??
    puzzle.placements.find(
      (placement) => puzzleWordSet.has(placement.word) && matchesPlacementReverse(placement, start, end),
    );

  if (matchedPlacement === undefined) {
    const normalized = normalizeFoundWords(puzzle.words, validFound);
    return {
      status: 'miss',
      found: normalized,
      complete: normalized.length === puzzle.words.length,
    };
  }

  if (validFound.has(matchedPlacement.word)) {
    const normalized = normalizeFoundWords(puzzle.words, validFound);
    return {
      status: 'already-found',
      found: normalized,
      complete: normalized.length === puzzle.words.length,
    };
  }

  validFound.add(matchedPlacement.word);
  const normalized = normalizeFoundWords(puzzle.words, validFound);
  return {
    status: 'found',
    found: normalized,
    complete: normalized.length === puzzle.words.length,
  };
}

export function revealSolution(puzzle: Puzzle): SolutionPath[] {
  const placementsByWord = new Map<string, Placement>();
  for (const placement of puzzle.placements) {
    placementsByWord.set(placement.word, placement);
  }

  return puzzle.words.map((word) => {
    const placement = placementsByWord.get(word);
    if (placement === undefined) {
      throw new Error(`Missing placement for word "${word}".`);
    }

    const delta = DIRECTION_DELTAS[placement.direction];
    const cells: Cell[] = [];
    for (let index = 0; index < placement.word.length; index += 1) {
      cells.push({
        row: placement.row + delta.row * index,
        column: placement.column + delta.column * index,
      });
    }

    return { word, cells };
  });
}
