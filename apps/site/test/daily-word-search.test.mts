import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildDailyWordSearchSchedule,
  DAILY_WORD_SEARCH_SCHEDULE,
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

test('DAILY_WORD_SEARCH_SCHEDULE resolves six dated pilot puzzles in catalog order', () => {
  assert.equal(DAILY_WORD_SEARCH_SCHEDULE.length, 6);
  assert.deepEqual(
    DAILY_WORD_SEARCH_SCHEDULE.map((entry) => [entry.date, entry.title]),
    [
      ['2026-12-01', 'Woodland Word Search'],
      ['2026-12-02', 'Garden Flowers'],
      ['2026-12-03', 'Woodland Trees'],
      ['2026-12-04', 'Garden Herbs'],
      ['2026-12-05', 'Woodland Birds'],
      ['2026-12-06', 'Garden Tools'],
    ],
  );

  const progressIds = new Set<string>();
  for (const entry of DAILY_WORD_SEARCH_SCHEDULE) {
    assert.ok(entry.progressId.includes(entry.date));
    assert.notEqual(entry.progressId, entry.puzzle.id);
    assert.ok(!progressIds.has(entry.progressId));
    progressIds.add(entry.progressId);
  }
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
