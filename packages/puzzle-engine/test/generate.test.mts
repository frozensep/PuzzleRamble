import assert from 'node:assert/strict';
import test from 'node:test';
import { generateWordSearch } from '../src/word-search/generate.ts';
import { validatePuzzle } from '../src/word-search/validate.ts';

const example = {
  seed: 0,
  rows: 7,
  columns: 8,
  words: ['CEDAR', 'FERN', 'MAPLE'],
  allowedDirections: ['E', 'SW'] as const,
};

test('pins a version 1 puzzle for seed 42', () => {
  const result = generateWordSearch({
    seed: 42, rows: 4, columns: 5, words: ['CAT', 'DOG'], allowedDirections: ['E', 'S'],
  });
  assert.deepEqual(result, {
    ok: true,
    puzzle: {
      id: 'ws-v1-cc7c94d58640fac7',
      seed: 42,
      generatorVersion: 1,
      rows: 4,
      columns: 5,
      allowedDirections: ['E', 'S'],
      grid: ['CKLMX', 'AGDHU', 'TFOBT', 'HIGPU'],
      words: ['CAT', 'DOG'],
      placements: [
        { word: 'CAT', row: 0, column: 0, direction: 'S' },
        { word: 'DOG', row: 1, column: 2, direction: 'S' },
      ],
    },
  });
});

test('returns repeatable validated puzzles for the seeded corpus', () => {
  for (const seed of [0, 1, 42, 191, 0xffffffff]) {
    const request = { ...example, seed };
    const result = generateWordSearch(request);
    assert.equal(result.ok, true);
    assert.deepEqual(result, generateWordSearch(request));
    if (result.ok) {
      assert.equal(validatePuzzle(result.puzzle).valid, true);
      assert.equal(result.puzzle.seed, seed);
      assert.equal(result.puzzle.generatorVersion, 1);
    }
  }
});

test('normalizes ASCII words without accepting non-ASCII fold equivalents', () => {
  const normalized = generateWordSearch(example);
  assert.deepEqual(generateWordSearch({ ...example, words: [' cedar ', 'fern', ' Maple '] }), normalized);
  for (const words of [['CE DAR'], ['aı'], ['CEDAR', 'cedar'], []]) {
    const result = generateWordSearch({ ...example, words });
    assert.ok(!result.ok && result.reason === 'invalid-input');
  }
});

test('distinguishes invalid dimensions from exhausted placement', () => {
  const invalid = generateWordSearch({ ...example, rows: 21 });
  assert.ok(!invalid.ok && invalid.reason === 'invalid-input');
  const packed = generateWordSearch({
    seed: 0, rows: 2, columns: 2, words: ['AB', 'CD', 'EF'], allowedDirections: ['E'],
  });
  assert.ok(!packed.ok && packed.reason === 'placement-limit');
});
