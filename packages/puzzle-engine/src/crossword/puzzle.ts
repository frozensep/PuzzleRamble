export type CrosswordDirection = 'across' | 'down';

export interface CrosswordClue {
  readonly number: number;
  readonly direction: CrosswordDirection;
  readonly text: string;
}

export interface CrosswordEntry extends CrosswordClue {
  readonly cells: readonly number[];
  readonly answer: string;
}

export interface CrosswordPuzzle {
  readonly id: string;
  readonly title: string;
  readonly grid: readonly string[];
  readonly entries: readonly CrosswordEntry[];
}

const MIN_RUN_LENGTH = 3;
const BLOCK_CHAR = '#';
const LOWER_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PRINTABLE_ASCII_PATTERN = /^[\x20-\x7E]+$/;
const GRID_ROW_PATTERN = /^[A-Z#]+$/;

interface RawRun {
  readonly cells: readonly number[];
  readonly answer: string;
}

interface DerivedEntry {
  readonly number: number;
  readonly direction: CrosswordDirection;
  readonly cells: readonly number[];
  readonly answer: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseSlugId(value: unknown): string {
  if (typeof value !== 'string' || !LOWER_SLUG_PATTERN.test(value)) {
    throw new Error('Crossword id must be a lowercase slug.');
  }
  return value;
}

function parsePrintableAscii(value: unknown, label: string): string {
  if (typeof value !== 'string' || !PRINTABLE_ASCII_PATTERN.test(value)) {
    throw new Error(`${label} must be nonempty printable ASCII.`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error(`${label} must be nonempty printable ASCII.`);
  }
  return trimmed;
}

function parseGrid(value: unknown): readonly string[] {
  if (!Array.isArray(value) || (value.length !== 9 && value.length !== 11)) {
    throw new Error('Crossword grid must be 9×9 or 11×11.');
  }
  const size = value.length;

  const rows: string[] = [];
  for (let rowIndex = 0; rowIndex < size; rowIndex += 1) {
    const row = value[rowIndex];
    if (typeof row !== 'string' || row.length !== size || !GRID_ROW_PATTERN.test(row)) {
      throw new Error(
        `Crossword grid row ${rowIndex} must be ${size} characters of A-Z or '#'.`,
      );
    }
    rows.push(row);
  }

  return rows;
}

function cellIndex(row: number, col: number, size: number): number {
  return row * size + col;
}

function charAtCell(grid: readonly string[], row: number, col: number): string {
  const line = grid[row];
  if (line === undefined) {
    throw new Error(`Grid row ${row} is out of bounds.`);
  }
  return line.charAt(col);
}

function deriveEntries(grid: readonly string[]): readonly DerivedEntry[] {
  const size = grid.length;
  const acrossByStart = new Map<number, RawRun>();
  const downByStart = new Map<number, RawRun>();

  for (let row = 0; row < size; row += 1) {
    let col = 0;
    while (col < size) {
      if (charAtCell(grid, row, col) === BLOCK_CHAR) {
        col += 1;
        continue;
      }

      const startCol = col;
      const cells: number[] = [];
      let answer = '';
      while (col < size && charAtCell(grid, row, col) !== BLOCK_CHAR) {
        cells.push(cellIndex(row, col, size));
        answer += charAtCell(grid, row, col);
        col += 1;
      }

      if (cells.length === 2) {
        throw new Error(`Invalid 2-letter across run at row ${row}, col ${startCol}.`);
      }
      if (cells.length >= MIN_RUN_LENGTH) {
        acrossByStart.set(cellIndex(row, startCol, size), { cells, answer });
      }
    }
  }

  for (let col = 0; col < size; col += 1) {
    let row = 0;
    while (row < size) {
      if (charAtCell(grid, row, col) === BLOCK_CHAR) {
        row += 1;
        continue;
      }

      const startRow = row;
      const cells: number[] = [];
      let answer = '';
      while (row < size && charAtCell(grid, row, col) !== BLOCK_CHAR) {
        cells.push(cellIndex(row, col, size));
        answer += charAtCell(grid, row, col);
        row += 1;
      }

      if (cells.length === 2) {
        throw new Error(`Invalid 2-letter down run at row ${startRow}, col ${col}.`);
      }
      if (cells.length >= MIN_RUN_LENGTH) {
        downByStart.set(cellIndex(startRow, col, size), { cells, answer });
      }
    }
  }

  const entries: DerivedEntry[] = [];
  let nextNumber = 0;

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const startCell = cellIndex(row, col, size);
      const acrossRun = acrossByStart.get(startCell);
      const downRun = downByStart.get(startCell);

      if (acrossRun === undefined && downRun === undefined) {
        continue;
      }

      nextNumber += 1;
      if (acrossRun !== undefined) {
        entries.push({
          number: nextNumber,
          direction: 'across',
          cells: acrossRun.cells,
          answer: acrossRun.answer,
        });
      }
      if (downRun !== undefined) {
        entries.push({
          number: nextNumber,
          direction: 'down',
          cells: downRun.cells,
          answer: downRun.answer,
        });
      }
    }
  }

  return entries;
}

function validateGridTopology(
  grid: readonly string[],
  entries: readonly DerivedEntry[],
): void {
  const size = grid.length;
  const letterCells: number[] = [];
  const letterCellSet = new Set<number>();

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (charAtCell(grid, row, col) !== BLOCK_CHAR) {
        const index = cellIndex(row, col, size);
        letterCells.push(index);
        letterCellSet.add(index);
      }
    }
  }

  if (letterCells.length === 0) {
    throw new Error('Crossword grid must contain at least one letter cell.');
  }

  const acrossCells = new Set<number>();
  const downCells = new Set<number>();
  let acrossCount = 0;
  let downCount = 0;

  for (const entry of entries) {
    if (entry.direction === 'across') {
      acrossCount += 1;
      for (const cell of entry.cells) {
        acrossCells.add(cell);
      }
    } else {
      downCount += 1;
      for (const cell of entry.cells) {
        downCells.add(cell);
      }
    }
  }

  if (acrossCount === 0 || downCount === 0) {
    throw new Error('Crossword must include both across and down entries.');
  }

  for (const index of letterCells) {
    const row = Math.floor(index / size);
    const col = index % size;
    const hasOrthogonalNeighbor =
      (row > 0 && letterCellSet.has(cellIndex(row - 1, col, size))) ||
      (row + 1 < size && letterCellSet.has(cellIndex(row + 1, col, size))) ||
      (col > 0 && letterCellSet.has(cellIndex(row, col - 1, size))) ||
      (col + 1 < size && letterCellSet.has(cellIndex(row, col + 1, size)));

    if (!hasOrthogonalNeighbor || (!acrossCells.has(index) && !downCells.has(index))) {
      throw new Error(`Isolated letter cell at row ${row}, col ${col}.`);
    }
  }

  for (const entry of entries) {
    const oppositeCells = entry.direction === 'across' ? downCells : acrossCells;
    const crosses = entry.cells.some((cell) => oppositeCells.has(cell));
    if (!crosses) {
      throw new Error(
        `Crossword entry ${entry.number} ${entry.direction} does not cross any perpendicular entry.`,
      );
    }
  }

  const firstCell = letterCells[0];
  if (firstCell === undefined) {
    throw new Error('Crossword grid must contain at least one letter cell.');
  }

  const visited = new Set<number>([firstCell]);
  const queue: number[] = [firstCell];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (current === undefined) {
      continue;
    }

    const row = Math.floor(current / size);
    const col = current % size;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(cellIndex(row - 1, col, size));
    if (row + 1 < size) neighbors.push(cellIndex(row + 1, col, size));
    if (col > 0) neighbors.push(cellIndex(row, col - 1, size));
    if (col + 1 < size) neighbors.push(cellIndex(row, col + 1, size));

    for (const neighbor of neighbors) {
      if (letterCellSet.has(neighbor) && !visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  if (visited.size !== letterCells.length) {
    throw new Error('Crossword grid letter cells must form a single connected component.');
  }
}

function clueKey(number: number, direction: CrosswordDirection): string {
  return `${number}:${direction}`;
}

function parseClues(value: unknown): ReadonlyMap<string, CrosswordClue> {
  if (!Array.isArray(value)) {
    throw new Error('Crossword clues must be an array.');
  }

  const clueMap = new Map<string, CrosswordClue>();

  for (let index = 0; index < value.length; index += 1) {
    const item: unknown = value[index];
    if (!isRecord(item)) {
      throw new Error(`Crossword clue at index ${index} must be an object.`);
    }

    const rawNumber = item.number;
    if (typeof rawNumber !== 'number' || !Number.isInteger(rawNumber) || rawNumber < 1) {
      throw new Error(`Crossword clue at index ${index} has an invalid number.`);
    }

    const rawDirection = item.direction;
    if (rawDirection !== 'across' && rawDirection !== 'down') {
      throw new Error(`Crossword clue at index ${index} has an invalid direction.`);
    }

    const text = parsePrintableAscii(item.text, `Crossword clue ${rawNumber} ${rawDirection}`);
    const key = clueKey(rawNumber, rawDirection);
    if (clueMap.has(key)) {
      throw new Error(`Duplicate clue for ${rawNumber} ${rawDirection}.`);
    }

    clueMap.set(key, {
      number: rawNumber,
      direction: rawDirection,
      text,
    });
  }

  return clueMap;
}

export function parseCrossword(value: unknown): CrosswordPuzzle {
  if (!isRecord(value)) {
    throw new Error('Crossword payload must be an object.');
  }

  const id = parseSlugId(value.id);
  const title = parsePrintableAscii(value.title, 'Crossword title');
  const grid = parseGrid(value.grid);
  const derivedEntries = deriveEntries(grid);
  validateGridTopology(grid, derivedEntries);

  const clueMap = parseClues(value.clues);
  const matchedKeys = new Set<string>();
  const entries: CrosswordEntry[] = [];

  for (const derived of derivedEntries) {
    const key = clueKey(derived.number, derived.direction);
    const clue = clueMap.get(key);
    if (clue === undefined) {
      throw new Error(`Missing clue for ${derived.number} ${derived.direction}.`);
    }
    matchedKeys.add(key);
    entries.push({
      number: derived.number,
      direction: derived.direction,
      text: clue.text,
      cells: derived.cells,
      answer: derived.answer,
    });
  }

  if (clueMap.size !== matchedKeys.size) {
    for (const [key, clue] of clueMap) {
      if (!matchedKeys.has(key)) {
        throw new Error(`Unexpected extra clue for ${clue.number} ${clue.direction}.`);
      }
    }
  }

  return {
    id,
    title,
    grid,
    entries,
  };
}
