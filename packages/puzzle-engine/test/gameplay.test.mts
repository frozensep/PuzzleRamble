import assert from 'node:assert/strict';
import test from 'node:test';

import type { Puzzle } from '../src/word-search/types.ts';
import { revealSolution, selectWord, type Cell } from '../src/word-search/gameplay.ts';
import { validatePuzzle } from '../src/word-search/validate.ts';

function createCrossingPuzzle(): Puzzle {
  return {
    rows: 3,
    columns: 3,
    allowedDirections: ['E', 'S'],
    grid: ['CAT', 'AXO', 'RXP'],
    words: ['CAT', 'CAR', 'TOP'],
    placements: [
      { word: 'TOP', row: 0, column: 2, direction: 'S' },
      { word: 'CAT', row: 0, column: 0, direction: 'E' },
      { word: 'CAR', row: 0, column: 0, direction: 'S' },
    ],
  };
}

function createMultiDirectionPuzzle(): Puzzle {
  return {
    rows: 5,
    columns: 5,
    allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    grid: [
      'SXXAX',
      'XUXNX',
      'XXNDD',
      'XXXEX',
      'XXRXX',
    ],
    words: ['SUN', 'RED', 'AND'],
    placements: [
      { word: 'AND', row: 0, column: 3, direction: 'S' },
      { word: 'SUN', row: 0, column: 0, direction: 'SE' },
      { word: 'RED', row: 4, column: 2, direction: 'NE' },
    ],
  };
}

test('finds crossing words in forward and reverse directions while preserving puzzle word order', () => {
  const puzzle = createCrossingPuzzle();
  const initialFound: readonly string[] = [];

  const first = selectWord(puzzle, initialFound, { row: 2, column: 2 }, { row: 0, column: 2 });
  assert.deepEqual(first, {
    status: 'found',
    found: ['TOP'],
    complete: false,
  });
  assert.deepEqual(initialFound, []);

  const second = selectWord(puzzle, first.found, { row: 0, column: 0 }, { row: 2, column: 0 });
  assert.deepEqual(second, {
    status: 'found',
    found: ['CAR', 'TOP'],
    complete: false,
  });

  const third = selectWord(puzzle, second.found, { row: 0, column: 2 }, { row: 0, column: 0 });
  assert.deepEqual(third, {
    status: 'found',
    found: ['CAT', 'CAR', 'TOP'],
    complete: true,
  });
});

test('supports diagonal and vertical selections in both endpoint orders', () => {
  const puzzle = createMultiDirectionPuzzle();

  const diagonalSe = selectWord(puzzle, [], { row: 0, column: 0 }, { row: 2, column: 2 });
  assert.deepEqual(diagonalSe, {
    status: 'found',
    found: ['SUN'],
    complete: false,
  });

  const diagonalNeReverse = selectWord(
    puzzle,
    diagonalSe.found,
    { row: 2, column: 4 },
    { row: 4, column: 2 },
  );
  assert.deepEqual(diagonalNeReverse, {
    status: 'found',
    found: ['SUN', 'RED'],
    complete: false,
  });

  const verticalReverse = selectWord(
    puzzle,
    diagonalNeReverse.found,
    { row: 2, column: 3 },
    { row: 0, column: 3 },
  );
  assert.deepEqual(verticalReverse, {
    status: 'found',
    found: ['SUN', 'RED', 'AND'],
    complete: true,
  });
});

test('misses partial selections, non-placement paths, and out-of-bounds or invalid endpoints', () => {
  const puzzle = createCrossingPuzzle();
  const existingFound = ['CAT'];

  const partial = selectWord(puzzle, existingFound, { row: 0, column: 0 }, { row: 0, column: 1 });
  assert.deepEqual(partial, {
    status: 'miss',
    found: ['CAT'],
    complete: false,
  });

  const differentPath = selectWord(puzzle, existingFound, { row: 0, column: 0 }, { row: 2, column: 2 });
  assert.deepEqual(differentPath, {
    status: 'miss',
    found: ['CAT'],
    complete: false,
  });

  const invalidCases: Array<[Cell, Cell]> = [
    [{ row: -1, column: 0 }, { row: 0, column: 2 }],
    [{ row: 0, column: 0 }, { row: 0, column: 3 }],
    [{ row: 3, column: 0 }, { row: 0, column: 0 }],
    [{ row: 0.5, column: 0 }, { row: 0, column: 2 }],
    [{ row: Number.NaN, column: 0 }, { row: 0, column: 2 }],
  ];

  for (const [start, end] of invalidCases) {
    const result = selectWord(puzzle, existingFound, start, end);
    assert.deepEqual(result, {
      status: 'miss',
      found: ['CAT'],
      complete: false,
    });
  }
});

test('ignores stale and duplicate progress when computing found list and completion', () => {
  const puzzle = createCrossingPuzzle();
  const staleFound = ['STALE', 'TOP', 'TOP', 'OLD_WORD'];

  const miss = selectWord(puzzle, staleFound, { row: 1, column: 1 }, { row: 1, column: 2 });
  assert.deepEqual(miss, {
    status: 'miss',
    found: ['TOP'],
    complete: false,
  });
  assert.deepEqual(staleFound, ['STALE', 'TOP', 'TOP', 'OLD_WORD']);

  const found = selectWord(puzzle, staleFound, { row: 0, column: 0 }, { row: 0, column: 2 });
  assert.deepEqual(found, {
    status: 'found',
    found: ['CAT', 'TOP'],
    complete: false,
  });
});

test('replaying an already-found word is idempotent in either direction', () => {
  const puzzle = createCrossingPuzzle();
  const prior = ['TOP', 'CAT'];

  const replayForward = selectWord(puzzle, prior, { row: 0, column: 0 }, { row: 0, column: 2 });
  assert.deepEqual(replayForward, {
    status: 'already-found',
    found: ['CAT', 'TOP'],
    complete: false,
  });
  assert.notEqual(replayForward.found, prior);

  const replayReverse = selectWord(puzzle, replayForward.found, { row: 0, column: 2 }, { row: 0, column: 0 });
  assert.deepEqual(replayReverse, {
    status: 'already-found',
    found: ['CAT', 'TOP'],
    complete: false,
  });
});

test('revealSolution returns fresh geometry in puzzle word order and declared placement direction', () => {
  const puzzle = createMultiDirectionPuzzle();

  const firstReveal = revealSolution(puzzle);
  assert.deepEqual(firstReveal, [
    {
      word: 'SUN',
      cells: [
        { row: 0, column: 0 },
        { row: 1, column: 1 },
        { row: 2, column: 2 },
      ],
    },
    {
      word: 'RED',
      cells: [
        { row: 4, column: 2 },
        { row: 3, column: 3 },
        { row: 2, column: 4 },
      ],
    },
    {
      word: 'AND',
      cells: [
        { row: 0, column: 3 },
        { row: 1, column: 3 },
        { row: 2, column: 3 },
      ],
    },
  ]);

  firstReveal[0].cells.pop();
  firstReveal.pop();

  const secondReveal = revealSolution(puzzle);
  assert.equal(secondReveal.length, 3);
  assert.equal(secondReveal[0].cells.length, 3);
});

test('prefers declared-order placement match when opposite-direction words share endpoints', () => {
  const puzzle: Puzzle = {
    rows: 1,
    columns: 2,
    allowedDirections: ['E', 'W'],
    grid: ['ON'],
    words: ['ON', 'NO'],
    placements: [
      { word: 'ON', row: 0, column: 0, direction: 'E' },
      { word: 'NO', row: 0, column: 1, direction: 'W' },
    ],
  };

  assert.deepEqual(validatePuzzle(puzzle), { valid: true, errors: [] });

  const foundOn = selectWord(puzzle, [], { row: 0, column: 0 }, { row: 0, column: 1 });
  assert.deepEqual(foundOn, {
    status: 'found',
    found: ['ON'],
    complete: false,
  });

  const foundNo = selectWord(puzzle, foundOn.found, { row: 0, column: 1 }, { row: 0, column: 0 });
  assert.deepEqual(foundNo, {
    status: 'found',
    found: ['ON', 'NO'],
    complete: true,
  });
});
