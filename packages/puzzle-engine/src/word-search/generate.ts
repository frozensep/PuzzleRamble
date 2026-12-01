import type { Direction, Placement, Puzzle } from './types.ts';
import { validatePuzzle } from './validate.ts';

export interface GenerationRequest {
  readonly seed: number;
  readonly rows: number;
  readonly columns: number;
  readonly words: readonly string[];
  readonly allowedDirections: readonly Direction[];
}

export interface GeneratedPuzzle extends Puzzle {
  id: string;
  seed: number;
  generatorVersion: 1;
}

export type GenerationFailureReason = 'invalid-input' | 'placement-limit';

export type GenerationResult =
  | { ok: true; puzzle: GeneratedPuzzle }
  | { ok: false; reason: GenerationFailureReason; message: string };

interface DirectionDelta {
  readonly row: number;
  readonly column: number;
}

interface CandidatePlacement {
  readonly row: number;
  readonly column: number;
  readonly direction: Direction;
}

interface IndexedWord {
  readonly word: string;
  readonly index: number;
}

const GENERATOR_VERSION = 1 as const;
const MIN_DIMENSION = 2;
const MAX_DIMENSION = 20;
const MIN_WORDS = 1;
const MAX_WORDS = 20;
const MIN_WORD_LENGTH = 2;
const MAX_SEED = 0xffffffff;
const MAX_ATTEMPTS = 24;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ASCII_LETTERS_RE = /^[A-Za-z]+$/;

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

function isValidDirection(value: unknown): value is Direction {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(DIRECTION_DELTAS, value);
}

/**
 * Deterministic Mulberry32 PRNG returning unsigned 32-bit integers.
 */
function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function nextInt(nextUint32: () => number, maxExclusive: number): number {
  return nextUint32() % maxExclusive;
}

/**
 * Deterministic 64-bit-wide FNV-1a style hash (two 32-bit lanes) for stable puzzle IDs.
 */
function derivePuzzleId(
  seed: number,
  rows: number,
  columns: number,
  allowedDirections: readonly Direction[],
  words: readonly string[],
): string {
  const canonical = `v${GENERATOR_VERSION}|${seed}|${rows}x${columns}|${allowedDirections.join(',')}|${words.join(',')}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < canonical.length; i += 1) {
    const code = canonical.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const hex1 = h1.toString(16).padStart(8, '0');
  const hex2 = h2.toString(16).padStart(8, '0');
  return `ws-v${GENERATOR_VERSION}-${hex1}${hex2}`;
}

function maxFitLength(
  rows: number,
  columns: number,
  allowedDirections: readonly Direction[],
): number {
  let best = 0;
  for (const direction of allowedDirections) {
    const delta = DIRECTION_DELTAS[direction];
    let capacity: number;
    if (delta.row === 0) {
      capacity = columns;
    } else if (delta.column === 0) {
      capacity = rows;
    } else {
      capacity = Math.min(rows, columns);
    }
    if (capacity > best) {
      best = capacity;
    }
  }
  return best;
}

function invalidInput(message: string): GenerationResult {
  return { ok: false, reason: 'invalid-input', message };
}

function buildFillerPool(words: readonly string[]): string {
  const hasTwoLetterWord = words.some((word) => word.length === 2);
  if (!hasTwoLetterWord) {
    return ALPHABET;
  }

  const used = new Set<string>();
  for (const word of words) {
    for (let i = 0; i < word.length; i += 1) {
      used.add(word[i]);
    }
  }

  let safePool = '';
  for (let i = 0; i < ALPHABET.length; i += 1) {
    const ch = ALPHABET[i];
    if (!used.has(ch)) {
      safePool += ch;
    }
  }

  return safePool.length > 0 ? safePool : ALPHABET;
}

function enumerateInBoundsStarts(
  wordLength: number,
  rows: number,
  columns: number,
  allowedDirections: readonly Direction[],
): CandidatePlacement[] {
  const starts: CandidatePlacement[] = [];
  for (const direction of allowedDirections) {
    const delta = DIRECTION_DELTAS[direction];
    const minRow = delta.row < 0 ? wordLength - 1 : 0;
    const maxRow = delta.row > 0 ? rows - wordLength : rows - 1;
    const minCol = delta.column < 0 ? wordLength - 1 : 0;
    const maxCol = delta.column > 0 ? columns - wordLength : columns - 1;

    if (minRow > maxRow || minCol > maxCol) {
      continue;
    }

    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minCol; column <= maxCol; column += 1) {
        starts.push({ row, column, direction });
      }
    }
  }
  return starts;
}

function canPlaceWord(
  grid: string[][],
  word: string,
  candidate: CandidatePlacement,
): boolean {
  const delta = DIRECTION_DELTAS[candidate.direction];
  for (let i = 0; i < word.length; i += 1) {
    const r = candidate.row + delta.row * i;
    const c = candidate.column + delta.column * i;
    const existing = grid[r][c];
    if (existing !== '' && existing !== word[i]) {
      return false;
    }
  }
  return true;
}

function writeWord(
  grid: string[][],
  word: string,
  candidate: CandidatePlacement,
): void {
  const delta = DIRECTION_DELTAS[candidate.direction];
  for (let i = 0; i < word.length; i += 1) {
    const r = candidate.row + delta.row * i;
    const c = candidate.column + delta.column * i;
    grid[r][c] = word[i];
  }
}

export function generateWordSearch(request: GenerationRequest): GenerationResult {
  if (request === null || typeof request !== 'object') {
    return invalidInput('Request must be an object.');
  }

  const { seed, rows, columns, words, allowedDirections } = request as Partial<GenerationRequest>;

  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    return invalidInput('Seed must be an unsigned 32-bit integer.');
  }

  if (
    typeof rows !== 'number' ||
    !Number.isInteger(rows) ||
    rows < MIN_DIMENSION ||
    rows > MAX_DIMENSION
  ) {
    return invalidInput(`Rows must be an integer between ${MIN_DIMENSION} and ${MAX_DIMENSION}.`);
  }

  if (
    typeof columns !== 'number' ||
    !Number.isInteger(columns) ||
    columns < MIN_DIMENSION ||
    columns > MAX_DIMENSION
  ) {
    return invalidInput(
      `Columns must be an integer between ${MIN_DIMENSION} and ${MAX_DIMENSION}.`,
    );
  }

  if (!Array.isArray(allowedDirections) || allowedDirections.length === 0) {
    return invalidInput('allowedDirections must be a non-empty array.');
  }

  const normalizedDirections: Direction[] = [];
  const seenDirections = new Set<Direction>();
  for (const dir of allowedDirections) {
    if (!isValidDirection(dir)) {
      return invalidInput('allowedDirections contains an invalid direction.');
    }
    if (seenDirections.has(dir)) {
      return invalidInput(`Duplicate direction: ${dir}.`);
    }
    seenDirections.add(dir);
    normalizedDirections.push(dir);
  }

  if (!Array.isArray(words) || words.length < MIN_WORDS || words.length > MAX_WORDS) {
    return invalidInput(`Words must contain between ${MIN_WORDS} and ${MAX_WORDS} entries.`);
  }

  const maxLength = maxFitLength(rows, columns, normalizedDirections);
  const normalizedWords: string[] = [];
  const seenWords = new Set<string>();

  for (const rawWord of words) {
    if (typeof rawWord !== 'string') {
      return invalidInput('Every word must be a string.');
    }
    const trimmed = rawWord.trim();
    if (!ASCII_LETTERS_RE.test(trimmed)) {
      return invalidInput('Words must contain only ASCII letters A-Z without internal whitespace.');
    }
    if (trimmed.length < MIN_WORD_LENGTH) {
      return invalidInput(`Words must be at least ${MIN_WORD_LENGTH} characters long.`);
    }
    const normalized = trimmed.toUpperCase();
    if (seenWords.has(normalized)) {
      return invalidInput(`Duplicate word after normalization: ${normalized}.`);
    }
    if (normalized.length > maxLength) {
      return invalidInput(`Word "${normalized}" is too long to fit in any allowed direction.`);
    }
    seenWords.add(normalized);
    normalizedWords.push(normalized);
  }

  const sortedWords: IndexedWord[] = normalizedWords
    .map((word, index) => ({ word, index }))
    .sort((a, b) => b.word.length - a.word.length || a.index - b.index);

  const startsByLength = new Map<number, CandidatePlacement[]>();
  for (const { word } of sortedWords) {
    if (!startsByLength.has(word.length)) {
      startsByLength.set(
        word.length,
        enumerateInBoundsStarts(word.length, rows, columns, normalizedDirections),
      );
    }
  }

  const fillerPool = buildFillerPool(normalizedWords);
  const puzzleId = derivePuzzleId(seed, rows, columns, normalizedDirections, normalizedWords);
  const nextUint32 = createPrng(seed);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const grid: string[][] = Array.from({ length: rows }, () => Array<string>(columns).fill(''));
    const placementsByIndex = new Array<Placement>(normalizedWords.length);
    let placedAll = true;

    for (const { word, index } of sortedWords) {
      const allStarts = startsByLength.get(word.length) ?? [];
      const validCandidates: CandidatePlacement[] = [];
      for (const candidate of allStarts) {
        if (canPlaceWord(grid, word, candidate)) {
          validCandidates.push(candidate);
        }
      }

      if (validCandidates.length === 0) {
        placedAll = false;
        break;
      }

      const chosen = validCandidates[nextInt(nextUint32, validCandidates.length)];
      writeWord(grid, word, chosen);
      placementsByIndex[index] = {
        word,
        row: chosen.row,
        column: chosen.column,
        direction: chosen.direction,
      };
    }

    if (!placedAll) {
      continue;
    }

    const finishedGrid: string[] = new Array<string>(rows);
    for (let r = 0; r < rows; r += 1) {
      let rowStr = '';
      for (let c = 0; c < columns; c += 1) {
        rowStr += grid[r][c] !== '' ? grid[r][c] : fillerPool[nextInt(nextUint32, fillerPool.length)];
      }
      finishedGrid[r] = rowStr;
    }

    const puzzle: GeneratedPuzzle = {
      id: puzzleId,
      seed,
      generatorVersion: GENERATOR_VERSION,
      rows,
      columns,
      allowedDirections: [...normalizedDirections],
      grid: finishedGrid,
      words: [...normalizedWords],
      placements: placementsByIndex,
    };

    if (validatePuzzle(puzzle).valid) {
      return { ok: true, puzzle };
    }
  }

  return {
    ok: false,
    reason: 'placement-limit',
    message: `Unable to generate a valid word search within ${MAX_ATTEMPTS} attempts.`,
  };
}
