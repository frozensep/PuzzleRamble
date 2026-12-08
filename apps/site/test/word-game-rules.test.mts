import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  adjacent, anagramAnswers, answers, dailyIndex, grids, hangmanAnswers,
  ladders, oneLetterApart, scoreGuess, signature, validGridPath,
} from '../src/lib/word-game-rules.ts';

const dictionary = new Set(readFileSync(new URL('../public/enable-3-5.txt', import.meta.url), 'utf8').trim().split(/\r?\n/));

test('all curated answers and ladder steps are in ENABLE, with valid paths and distinct answer pools', () => {
  const curated = [...answers, ...hangmanAnswers, ...anagramAnswers];
  assert.equal(new Set(curated).size, curated.length);
  assert.ok(curated.every((word) => word.length === 5 && dictionary.has(word)));
  for (const ladder of ladders) {
    assert.notEqual(ladder[0], ladder.at(-1));
    assert.ok(ladder.every((word, index) => word.length === 4 && dictionary.has(word) &&
      (!index || oneLetterApart(ladder[index - 1], word))));
  }
  assert.equal(signature('TRACE'), signature('REACT'));
});

test('every letter grid supports at least eight distinct dictionary words', () => {
  const prefixes = new Set([...dictionary].flatMap((word) => [...word].map((_, index) => word.slice(0, index + 1))));
  assert.equal(new Set(grids).size, grids.length);
  for (const board of grids) {
    assert.match(board, /^[A-Z]{16}$/);
    const found = new Set<string>();
    function visit(path: number[], word: string): void {
      if (!prefixes.has(word) || found.size >= 8) return;
      if (dictionary.has(word) && validGridPath(path)) found.add(word);
      if (path.length === 5) return;
      const last = path.at(-1)!;
      for (let next = 0; next < 16; next++) {
        if (adjacent(last, next) && !path.includes(next)) visit([...path, next], word + board[next]);
      }
    }
    [...board].forEach((letter, index) => visit([index], letter));
    assert.equal(found.size, 8, board);
  }
  assert.equal(validGridPath([3, 4, 5]), false);
  assert.equal(validGridPath([0, 1, 0]), false);
});

test('Daily Guess assigns exact letters first and scores only available duplicates', () => {
  assert.deepEqual(scoreGuess('APPLE', 'PAPAL'), ['elsewhere', 'elsewhere', 'exact', 'absent', 'elsewhere']);
  assert.deepEqual(scoreGuess('APPLE', 'ALLEY'), ['exact', 'elsewhere', 'absent', 'elsewhere', 'absent']);
  assert.equal(dailyIndex('2026-12-08', 32), dailyIndex('2026-12-08', 32));
  assert.equal(dailyIndex('2026-12-09', 32), (dailyIndex('2026-12-08', 32) + 1) % 32);
});
