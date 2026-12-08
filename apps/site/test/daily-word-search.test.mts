import assert from 'node:assert/strict';
import test from 'node:test';

import { generateWordSearch } from '../../../packages/puzzle-engine/src/word-search/generate.ts';
import { validatePuzzle } from '../../../packages/puzzle-engine/src/word-search/validate.ts';
import {
  DAILY_ALLOWED_DIRECTIONS,
  DAILY_GRID_COLUMNS,
  DAILY_GRID_ROWS,
  DAILY_RECIPES,
} from '../../../tools/studio/daily-recipes.ts';
import { buildPreparedDailyInventory } from '../../../tools/studio/prepare-daily.ts';
import preparedDailyInventory from '../src/content/daily-prepared.json' with { type: 'json' };
import {
  buildDailyWordSearchSchedule,
  combineDailyWordSearchSchedules,
  DAILY_WORD_SEARCH_SCHEDULE,
  parsePreparedDailyInventory,
} from '../src/content/daily-word-search.ts';
import { GARDEN_COLLECTION } from '../src/content/garden-collection.ts';
import { WOODLAND_COLLECTION } from '../src/content/woodland-collection.ts';
import { newYorkDate, selectDailyDate } from '../src/lib/daily-date.ts';

const FULL_CATALOG = [...WOODLAND_COLLECTION, ...GARDEN_COLLECTION];

test('newYorkDate handles US spring-forward DST transition and midnight boundaries', () => {
  // 2026-03-08: EST (UTC-5) transitions to EDT (UTC-4) at 02:00 local (07:00Z).
  assert.equal(newYorkDate(new Date('2026-03-08T04:59:59Z')), '2026-03-07');
  assert.equal(newYorkDate(new Date('2026-03-08T05:00:00Z')), '2026-03-08');
  // Next midnight is under EDT (UTC-4).
  assert.equal(newYorkDate(new Date('2026-03-09T03:59:59Z')), '2026-03-08');
  assert.equal(newYorkDate(new Date('2026-03-09T04:00:00Z')), '2026-03-09');
});

test('newYorkDate handles US fall-back DST transition and midnight boundaries', () => {
  // 2026-11-01: EDT (UTC-4) transitions to EST (UTC-5) at 02:00 local (06:00Z).
  assert.equal(newYorkDate(new Date('2026-11-01T03:59:59Z')), '2026-10-31');
  assert.equal(newYorkDate(new Date('2026-11-01T04:00:00Z')), '2026-11-01');
  // Next midnight is under EST (UTC-5).
  assert.equal(newYorkDate(new Date('2026-11-02T04:59:59Z')), '2026-11-01');
  assert.equal(newYorkDate(new Date('2026-11-02T05:00:00Z')), '2026-11-02');
});

test('newYorkDate rejects invalid Date instances', () => {
  assert.throws(() => newYorkDate(new Date('invalid')), RangeError);
});

test('selectDailyDate picks exact date, latest fallback, upcoming, or empty', () => {
  const scheduleDates = [
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
  ];

  assert.deepEqual(selectDailyDate(scheduleDates, '2026-12-01'), {
    status: 'today',
    date: '2026-12-01',
  });
  assert.deepEqual(selectDailyDate(scheduleDates, '2026-12-06'), {
    status: 'today',
    date: '2026-12-06',
  });
  assert.deepEqual(selectDailyDate(scheduleDates, '2026-12-07'), {
    status: 'latest',
    date: '2026-12-06',
  });
  assert.deepEqual(selectDailyDate(scheduleDates, '2026-11-30'), {
    status: 'upcoming',
    date: '2026-12-01',
  });
  assert.deepEqual(selectDailyDate([], '2026-12-01'), {
    status: 'empty',
    date: null,
  });

  // Unsorted input with a gap still selects the most recent date before today.
  assert.deepEqual(selectDailyDate(['2026-12-06', '2026-12-01', '2026-12-03'], '2026-12-04'), {
    status: 'latest',
    date: '2026-12-03',
  });
});

test('DAILY_WORD_SEARCH_SCHEDULE resolves 30 consecutive dates with ten words and unique IDs', () => {
  assert.equal(DAILY_WORD_SEARCH_SCHEDULE.length, 30);

  const expectedDates = Array.from(
    { length: 30 },
    (_, index) => `2026-12-${String(index + 1).padStart(2, '0')}`,
  );
  assert.deepEqual(
    DAILY_WORD_SEARCH_SCHEDULE.map((entry) => entry.date),
    expectedDates,
  );

  assert.deepEqual(
    DAILY_WORD_SEARCH_SCHEDULE.slice(0, 6).map((entry) => entry.title),
    ['Woodland Word Search', 'Garden Flowers', 'Woodland Trees', 'Garden Herbs', 'Woodland Birds', 'Garden Tools'],
  );

  const puzzleIds = new Set<string>();
  const progressIds = new Set<string>();
  const slugs = new Set<string>();
  for (const entry of DAILY_WORD_SEARCH_SCHEDULE) {
    assert.equal(entry.puzzle.rows, 12);
    assert.equal(entry.puzzle.columns, 12);
    assert.equal(entry.puzzle.words.length, 10);
    assert.ok(entry.progressId.includes(entry.date));
    assert.notEqual(entry.progressId, entry.puzzle.id);
    assert.ok(!puzzleIds.has(entry.puzzle.id));
    assert.ok(!progressIds.has(entry.progressId));
    assert.ok(!slugs.has(entry.slug));
    puzzleIds.add(entry.puzzle.id);
    progressIds.add(entry.progressId);
    slugs.add(entry.slug);
  }
});

test('daily-prepared.json matches schema version 1 and representative regenerated fixtures', () => {
  assert.equal(preparedDailyInventory.schemaVersion, 1);
  assert.equal(preparedDailyInventory.entries.length, 30);
  assert.equal(DAILY_RECIPES.length, 30);

  const byDate = new Map(DAILY_WORD_SEARCH_SCHEDULE.map((entry) => [entry.date, entry]));
  const representativeIndices = [0, 12, 29];

  for (const index of representativeIndices) {
    const recipe = DAILY_RECIPES[index];
    const generated = generateWordSearch({
      seed: recipe.seed,
      rows: DAILY_GRID_ROWS,
      columns: DAILY_GRID_COLUMNS,
      words: recipe.words,
      allowedDirections: DAILY_ALLOWED_DIRECTIONS,
    });

    assert.equal(generated.ok, true);
    if (!generated.ok) {
      continue;
    }

    const scheduled = byDate.get(recipe.date);
    assert.ok(scheduled, `Expected scheduled entry for ${recipe.date}`);
    assert.equal(scheduled.slug, recipe.slug);
    assert.equal(scheduled.title, recipe.title);
    assert.equal(scheduled.description, recipe.description);
    assert.deepEqual(scheduled.puzzle, generated.puzzle);
    assert.equal(validatePuzzle(scheduled.puzzle).valid, true);
  }
});

test('parsePreparedDailyInventory and studio builder reject invalid schema or duplicates', () => {
  const sampleEntry = preparedDailyInventory.entries[0];

  assert.throws(
    () => parsePreparedDailyInventory({ schemaVersion: 2, entries: [sampleEntry] }),
    /Unsupported prepared daily inventory schemaVersion/,
  );
  assert.throws(
    () => parsePreparedDailyInventory({ schemaVersion: 1, entries: [] }),
    /nonempty entries array/,
  );
  assert.throws(
    () =>
      parsePreparedDailyInventory({
        schemaVersion: 1,
        entries: [{ ...sampleEntry, puzzle: null }],
      }),
    /must include a puzzle object/,
  );
  assert.throws(
    () =>
      parsePreparedDailyInventory({
        schemaVersion: 1,
        entries: [
          {
            ...sampleEntry,
            puzzle: { ...sampleEntry.puzzle, generatorVersion: 2 },
          },
        ],
      }),
    /Invalid prepared daily puzzle generatorVersion/,
  );
  assert.throws(
    () =>
      parsePreparedDailyInventory({
        schemaVersion: 1,
        entries: [
          {
            ...sampleEntry,
            puzzle: { ...sampleEntry.puzzle, seed: -1 },
          },
        ],
      }),
    /Invalid prepared daily puzzle seed/,
  );
  assert.throws(
    () =>
      parsePreparedDailyInventory({
        schemaVersion: 1,
        entries: [
          {
            ...sampleEntry,
            puzzle: { ...sampleEntry.puzzle, seed: 1.5 },
          },
        ],
      }),
    /Invalid prepared daily puzzle seed/,
  );
  assert.throws(
    () =>
      parsePreparedDailyInventory({
        schemaVersion: 1,
        entries: [
          {
            ...sampleEntry,
            puzzle: { ...sampleEntry.puzzle, seed: 0x100000000 },
          },
        ],
      }),
    /Invalid prepared daily puzzle seed/,
  );
  assert.throws(
    () =>
      parsePreparedDailyInventory({
        schemaVersion: 1,
        entries: [
          sampleEntry,
          { ...sampleEntry, slug: 'other-slug', puzzle: { ...sampleEntry.puzzle, id: 'ws-v1-0000000000000001' } },
        ],
      }),
    /Duplicate prepared daily date/,
  );
  assert.throws(
    () =>
      combineDailyWordSearchSchedules(
        DAILY_WORD_SEARCH_SCHEDULE.slice(0, 1),
        DAILY_WORD_SEARCH_SCHEDULE.slice(0, 1),
      ),
    /Duplicate daily schedule date/,
  );
  assert.throws(
    () => buildPreparedDailyInventory([DAILY_RECIPES[0], { ...DAILY_RECIPES[1], date: DAILY_RECIPES[0].date }]),
    /Duplicate recipe date/,
  );
  assert.throws(
    () => buildPreparedDailyInventory([DAILY_RECIPES[0], { ...DAILY_RECIPES[1], slug: DAILY_RECIPES[0].slug }]),
    /Duplicate recipe slug/,
  );
});

test('buildDailyWordSearchSchedule rejects invalid dates, duplicates, and missing puzzles', () => {
  const firstId = WOODLAND_COLLECTION[0].puzzle.id;
  const secondId = GARDEN_COLLECTION[0].puzzle.id;

  assert.throws(
    () => buildDailyWordSearchSchedule([{ date: '12/01/2026', puzzleId: firstId }], FULL_CATALOG),
    /Invalid daily schedule date/,
  );
  assert.throws(
    () => buildDailyWordSearchSchedule([{ date: '2026-02-29', puzzleId: firstId }], FULL_CATALOG),
    /Invalid daily schedule date/,
  );
  assert.throws(
    () => buildDailyWordSearchSchedule([{ date: '2026-04-31', puzzleId: firstId }], FULL_CATALOG),
    /Invalid daily schedule date/,
  );
  assert.throws(
    () =>
      buildDailyWordSearchSchedule(
        [
          { date: '2026-12-01', puzzleId: firstId },
          { date: '2026-12-01', puzzleId: secondId },
        ],
        FULL_CATALOG,
      ),
    /Duplicate daily schedule date/,
  );
  assert.throws(
    () =>
      buildDailyWordSearchSchedule(
        [
          { date: '2026-12-01', puzzleId: firstId },
          { date: '2026-12-02', puzzleId: firstId },
        ],
        FULL_CATALOG,
      ),
    /Duplicate daily schedule puzzle id/,
  );
  assert.throws(
    () =>
      buildDailyWordSearchSchedule(
        [{ date: '2026-12-01', puzzleId: 'ws-v1-0000000000000000' }],
        FULL_CATALOG,
      ),
    /Missing catalog puzzle/,
  );
});
