import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCrossword } from '../src/crossword/puzzle.ts';
import { WOODLAND_CROSSWORD } from '../../../apps/site/src/content/woodland-crossword.ts';

const expected = [
  [1, 'down', 'SLOPE', [0, 9, 18, 27, 36]],
  [2, 'down', 'MAPLE', [2, 11, 20, 29, 38]],
  [3, 'across', 'DUSK', [4, 5, 6, 7]],
  [4, 'down', 'SHADE', [6, 15, 24, 33, 42]],
  [5, 'across', 'LEAF', [9, 10, 11, 12]],
  [6, 'down', 'BRANCH', [17, 26, 35, 44, 53, 62]],
  [7, 'down', 'LOG', [22, 31, 40]],
  [8, 'across', 'EVERGREEN', [36, 37, 38, 39, 40, 41, 42, 43, 44]],
  [9, 'down', 'RIDGE', [39, 48, 57, 66, 75]],
  [10, 'across', 'POND', [54, 55, 56, 57]],
  [11, 'across', 'RUSH', [59, 60, 61, 62]],
  [12, 'down', 'SAP', [61, 70, 79]],
  [13, 'across', 'PINE', [72, 73, 74, 75]],
];

const input = {
  id: WOODLAND_CROSSWORD.id,
  title: WOODLAND_CROSSWORD.title,
  grid: [...WOODLAND_CROSSWORD.grid],
  clues: WOODLAND_CROSSWORD.entries.map(({ number, direction, text }) => ({ number, direction, text })),
};

test('derives all 13 original Woodland entries and cell coordinates', () => {
  const parsed = parseCrossword({ ...input, clues: [...input.clues].reverse() });
  assert.equal(parsed.grid.length, 9);
  assert.ok(parsed.grid.every((row) => row.length === 9));
  assert.deepEqual(parsed.entries.map(({ number, direction, answer, cells }) => [number, direction, answer, cells]), expected);
});

test('numbers a cell starting two directions only once', () => {
  const puzzle = parseCrossword({
    id: 'crossing-test-v1',
    title: 'Test grid',
    grid: ['CAT######', 'O########', 'D########', ...Array<string>(6).fill('#########')],
    clues: [
      { number: 1, direction: 'down', text: 'Fish' },
      { number: 1, direction: 'across', text: 'House pet' },
    ],
  });
  assert.deepEqual(puzzle.entries.map(({ number, direction, answer }) => [number, direction, answer]), [
    [1, 'across', 'CAT'],
    [1, 'down', 'COD'],
  ]);
});

test('rejects incomplete, duplicate, and unused clue data', () => {
  assert.throws(() => parseCrossword({ ...input, clues: input.clues.slice(1) }));
  assert.throws(() => parseCrossword({ ...input, clues: [...input.clues, input.clues[0]] }));
  assert.throws(() => parseCrossword({ ...input, clues: [...input.clues, { number: 20, direction: 'down', text: 'Unused clue' }] }));
  assert.throws(() => parseCrossword({ ...input, clues: [{ ...input.clues[0], text: '  ' }, ...input.clues.slice(1)] }));
});

test('rejects malformed, disconnected, and two-letter grids', () => {
  for (const source of [
    null,
    { ...input, id: 'Bad ID' },
    { ...input, grid: input.grid.slice(1) },
    { ...input, grid: ['s#M#DUSK#', ...input.grid.slice(1)] },
    { ...input, grid: ['########A', ...Array<string>(8).fill('#########')] },
    { ...input, grid: ['CAT######', '#R#######', '#E#######', '#########', '#########', '#########', '######DOG', '#######A#', '#######K#'] },
    { ...input, grid: ['CA#######', 'O########', 'D########', ...Array<string>(6).fill('#########')] },
  ]) assert.throws(() => parseCrossword(source));
});

test('uses eleven columns to number and locate entries on a larger crossword', () => {
  const grid = [...input.grid.map((row) => `${row}##`), '###########', '###########'];
  const parsed = parseCrossword({ ...input, grid });
  assert.equal(parsed.grid.length, 11);
  const original = parseCrossword(input);
  assert.deepEqual(parsed.entries, original.entries.map((entry) => ({
    ...entry,
    cells: entry.cells.map((index) => Math.floor(index / 9) * 11 + index % 9),
  })));
  assert.throws(() => parseCrossword({ ...input, grid: grid.slice(0, 10) }));
});
