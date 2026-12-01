import assert from 'node:assert/strict';
import test from 'node:test';

import type { Direction, Placement, Puzzle } from '../src/word-search/types.ts';
import { validatePuzzle } from '../src/word-search/validate.ts';

function createValidCatPuzzle(overrides: Partial<Puzzle> = {}): Puzzle {
  return {
    rows: 2,
    columns: 3,
    allowedDirections: ['E'],
    grid: ['CAT', 'XXX'],
    words: ['CAT'],
    placements: [{ word: 'CAT', row: 0, column: 0, direction: 'E' }],
    ...overrides,
  };
}

test('accepts the canonical rectangular CAT puzzle fixture', () => {
  const result = validatePuzzle(createValidCatPuzzle());
  assert.deepEqual(result, { valid: true, errors: [] });
});

test('accepts valid placements across all eight directions', () => {
  const allDirections: Direction[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const puzzle: Puzzle = {
    rows: 9,
    columns: 11,
    allowedDirections: allDirections,
    grid: [
      'CATXXXXXGOD',
      'XXXXXXXXXXX',
      'PXLXSXXXPXX',
      'IXWXXUXXXAX',
      'GXOXXXNXXXM',
      'XXXXXXXXXXX',
      'XXDXXXCXXXX',
      'XEXXXUXXXXX',
      'RXXXPXXXXXX',
    ],
    words: ['CAT', 'DOG', 'PIG', 'OWL', 'SUN', 'MAP', 'RED', 'CUP'],
    placements: [
      { word: 'CAT', row: 0, column: 0, direction: 'E' },
      { word: 'DOG', row: 0, column: 10, direction: 'W' },
      { word: 'PIG', row: 2, column: 0, direction: 'S' },
      { word: 'OWL', row: 4, column: 2, direction: 'N' },
      { word: 'SUN', row: 2, column: 4, direction: 'SE' },
      { word: 'MAP', row: 4, column: 10, direction: 'NW' },
      { word: 'RED', row: 8, column: 0, direction: 'NE' },
      { word: 'CUP', row: 6, column: 6, direction: 'SW' },
    ],
  };

  const result = validatePuzzle(puzzle);
  assert.deepEqual(result, { valid: true, errors: [] });
});

test('accepts overlapping words and minimum two-letter words', () => {
  const overlapping: Puzzle = {
    rows: 3,
    columns: 3,
    allowedDirections: ['E', 'S'],
    grid: ['CAT', 'AXO', 'RXP'],
    words: ['CAT', 'CAR', 'TOP'],
    placements: [
      { word: 'CAT', row: 0, column: 0, direction: 'E' },
      { word: 'CAR', row: 0, column: 0, direction: 'S' },
      { word: 'TOP', row: 0, column: 2, direction: 'S' },
    ],
  };

  assert.deepEqual(validatePuzzle(overlapping), { valid: true, errors: [] });

  const twoLetter: Puzzle = {
    rows: 1,
    columns: 2,
    allowedDirections: ['E'],
    grid: ['AT'],
    words: ['AT'],
    placements: [{ word: 'AT', row: 0, column: 0, direction: 'E' }],
  };

  assert.deepEqual(validatePuzzle(twoLetter), { valid: true, errors: [] });
});

test('ignores occurrences that only appear in disallowed directions', () => {
  const puzzle = createValidCatPuzzle({
    allowedDirections: ['E'],
    grid: ['CAT', 'TAC'],
  });

  assert.deepEqual(validatePuzzle(puzzle), { valid: true, errors: [] });
});

test('deduplicates reversed traversals of the same physical palindrome path', () => {
  const eastPlacement: Puzzle = {
    rows: 2,
    columns: 3,
    allowedDirections: ['E', 'W'],
    grid: ['ABA', 'XXX'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 0, column: 0, direction: 'E' }],
  };
  assert.deepEqual(validatePuzzle(eastPlacement), { valid: true, errors: [] });

  const westPlacement: Puzzle = {
    rows: 2,
    columns: 3,
    allowedDirections: ['E', 'W'],
    grid: ['ABA', 'XXX'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 0, column: 2, direction: 'W' }],
  };
  assert.deepEqual(validatePuzzle(westPlacement), { valid: true, errors: [] });

  const diagonalPalindrome: Puzzle = {
    rows: 3,
    columns: 3,
    allowedDirections: ['SE', 'NW', 'NE', 'SW'],
    grid: ['AXX', 'XBX', 'XXA'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 0, column: 0, direction: 'SE' }],
  };
  assert.deepEqual(validatePuzzle(diagonalPalindrome), { valid: true, errors: [] });

  const antiDiagonalPalindrome: Puzzle = {
    rows: 3,
    columns: 3,
    allowedDirections: ['NE', 'SW'],
    grid: ['XXA', 'XBX', 'AXX'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 2, column: 0, direction: 'NE' }],
  };
  assert.deepEqual(validatePuzzle(antiDiagonalPalindrome), { valid: true, errors: [] });
});

test('rejects palindromes that appear on two distinct physical paths', () => {
  const duplicateRowPalindrome: Puzzle = {
    rows: 2,
    columns: 3,
    allowedDirections: ['E', 'W'],
    grid: ['ABA', 'ABA'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 0, column: 0, direction: 'E' }],
  };
  const rowResult = validatePuzzle(duplicateRowPalindrome);
  assert.equal(rowResult.valid, false);
  assert.ok(rowResult.errors.length > 0);

  const overlappingPalindrome: Puzzle = {
    rows: 2,
    columns: 5,
    allowedDirections: ['E', 'W'],
    grid: ['ABABA', 'XXXXX'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 0, column: 0, direction: 'E' }],
  };
  const overlapResult = validatePuzzle(overlappingPalindrome);
  assert.equal(overlapResult.valid, false);
  assert.ok(overlapResult.errors.length > 0);
});

test('rejects repeated or ambiguous occurrences in allowed directions', () => {
  const secondCatEast = createValidCatPuzzle({
    grid: ['CAT', 'CAT'],
  });
  const eastResult = validatePuzzle(secondCatEast);
  assert.equal(eastResult.valid, false);
  assert.ok(eastResult.errors.length > 0);

  const secondCatWest = createValidCatPuzzle({
    allowedDirections: ['E', 'W'],
    grid: ['CAT', 'TAC'],
  });
  const westResult = validatePuzzle(secondCatWest);
  assert.equal(westResult.valid, false);
  assert.ok(westResult.errors.length > 0);
});

test('rejects disallowed, out-of-bounds, and mismatched placements', () => {
  const disallowedDirection: Puzzle = {
    rows: 2,
    columns: 3,
    allowedDirections: ['E'],
    grid: ['ABA', 'XXX'],
    words: ['ABA'],
    placements: [{ word: 'ABA', row: 0, column: 2, direction: 'W' }],
  };
  assert.equal(validatePuzzle(disallowedDirection).valid, false);

  const outOfBoundsEnd = createValidCatPuzzle({
    placements: [{ word: 'CAT', row: 0, column: 1, direction: 'E' }],
  });
  assert.equal(validatePuzzle(outOfBoundsEnd).valid, false);

  const outOfBoundsNegative = createValidCatPuzzle({
    placements: [{ word: 'CAT', row: -1, column: 0, direction: 'E' }],
  });
  assert.equal(validatePuzzle(outOfBoundsNegative).valid, false);

  const mismatchedLetters = createValidCatPuzzle({
    grid: ['DOG', 'CAT'],
    placements: [{ word: 'CAT', row: 0, column: 0, direction: 'E' }],
  });
  assert.equal(validatePuzzle(mismatchedLetters).valid, false);

  const missingWordInGrid = createValidCatPuzzle({
    grid: ['XXX', 'YYY'],
  });
  assert.equal(validatePuzzle(missingWordInGrid).valid, false);
});

test('rejects duplicate words, duplicate directions, and placement/word list mismatches', () => {
  const duplicateWords = createValidCatPuzzle({
    words: ['CAT', 'CAT'],
  });
  assert.equal(validatePuzzle(duplicateWords).valid, false);

  const duplicateDirections = createValidCatPuzzle({
    allowedDirections: ['E', 'E'],
  });
  assert.equal(validatePuzzle(duplicateDirections).valid, false);

  const emptyDirections = createValidCatPuzzle({
    allowedDirections: [],
  });
  assert.equal(validatePuzzle(emptyDirections).valid, false);

  const duplicatePlacements = createValidCatPuzzle({
    placements: [
      { word: 'CAT', row: 0, column: 0, direction: 'E' },
      { word: 'CAT', row: 0, column: 0, direction: 'E' },
    ],
  });
  assert.equal(validatePuzzle(duplicatePlacements).valid, false);

  const missingPlacement = createValidCatPuzzle({
    placements: [],
  });
  assert.equal(validatePuzzle(missingPlacement).valid, false);

  const undeclaredPlacement = createValidCatPuzzle({
    placements: [
      { word: 'CAT', row: 0, column: 0, direction: 'E' },
      { word: 'XXX', row: 1, column: 0, direction: 'E' },
    ],
  });
  assert.equal(validatePuzzle(undeclaredPlacement).valid, false);
});

test('rejects invalid characters, short words, and mismatched grid geometry', () => {
  const singleLetterWord: Puzzle = {
    rows: 1,
    columns: 2,
    allowedDirections: ['E'],
    grid: ['AX'],
    words: ['A'],
    placements: [{ word: 'A', row: 0, column: 0, direction: 'E' }],
  };
  assert.equal(validatePuzzle(singleLetterWord).valid, false);

  const emptyWords = createValidCatPuzzle({
    words: [],
    placements: [],
  });
  assert.equal(validatePuzzle(emptyWords).valid, false);

  const lowercaseWord = createValidCatPuzzle({
    words: ['cat'],
    placements: [{ word: 'cat', row: 0, column: 0, direction: 'E' }],
  });
  assert.equal(validatePuzzle(lowercaseWord).valid, false);

  const lowercaseGrid = createValidCatPuzzle({
    grid: ['cat', 'XXX'],
  });
  assert.equal(validatePuzzle(lowercaseGrid).valid, false);

  const nonAsciiGrid = createValidCatPuzzle({
    grid: ['CÄT', 'XXX'],
    words: ['CÄT'],
    placements: [{ word: 'CÄT', row: 0, column: 0, direction: 'E' }],
  });
  assert.equal(validatePuzzle(nonAsciiGrid).valid, false);

  const wrongRowCount = createValidCatPuzzle({
    rows: 3,
  });
  assert.equal(validatePuzzle(wrongRowCount).valid, false);

  const raggedGrid = createValidCatPuzzle({
    grid: ['CAT', 'XX'],
  });
  assert.equal(validatePuzzle(raggedGrid).valid, false);
});

test('validates malformed and corrupt inputs safely without throwing', () => {
  const sparseGrid: unknown[] = [];
  sparseGrid[1] = 'XXX';

  const throwingGetter = {};
  Object.defineProperty(throwingGetter, 'rows', {
    get() {
      throw new Error('corrupt getter');
    },
  });

  const invalidInputs: unknown[] = [
    null,
    undefined,
    42,
    Number.NaN,
    'CAT',
    true,
    [],
    () => {},
    {},
    throwingGetter,
    { ...createValidCatPuzzle(), rows: 0 },
    { ...createValidCatPuzzle(), rows: -2 },
    { ...createValidCatPuzzle(), rows: 1.5 },
    { ...createValidCatPuzzle(), columns: Number.POSITIVE_INFINITY },
    { ...createValidCatPuzzle(), allowedDirections: 'E' },
    { ...createValidCatPuzzle(), allowedDirections: ['EAST'] },
    { ...createValidCatPuzzle(), grid: 'CATXXX' },
    { ...createValidCatPuzzle(), grid: sparseGrid },
    { ...createValidCatPuzzle(), grid: [123, 'XXX'] },
    { ...createValidCatPuzzle(), words: 'CAT' },
    { ...createValidCatPuzzle(), words: [null] },
    { ...createValidCatPuzzle(), placements: null },
    { ...createValidCatPuzzle(), placements: [null] },
    {
      ...createValidCatPuzzle(),
      placements: [
        { word: 'CAT', row: 0.5, column: 0, direction: 'E' } as Placement,
      ],
    },
    {
      ...createValidCatPuzzle(),
      placements: [
        { word: 'CAT', row: 0, column: Number.NaN, direction: 'E' } as Placement,
      ],
    },
    {
      ...createValidCatPuzzle(),
      placements: [
        { word: 'CAT', row: 0, column: 0, direction: 'UP' as Direction },
      ],
    },
  ];

  for (const input of invalidInputs) {
    let result: { valid: boolean; errors: string[] } | undefined;
    assert.doesNotThrow(() => {
      result = validatePuzzle(input);
    });
    assert.ok(result !== undefined);
    assert.equal(result.valid, false);
    assert.ok(Array.isArray(result.errors));
    assert.ok(result.errors.length > 0);
  }
});
