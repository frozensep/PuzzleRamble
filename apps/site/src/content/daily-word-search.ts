import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import { isValidCalendarDate } from '../lib/daily-date.ts';
import { GARDEN_COLLECTION } from './garden-collection.ts';
import {
  WOODLAND_COLLECTION,
  type WoodlandCollectionEntry,
} from './woodland-collection.ts';

export interface DailyScheduleSpec {
  readonly date: string;
  readonly puzzleId: string;
}

export interface DailyWordSearchEntry {
  readonly date: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly puzzle: GeneratedPuzzle;
  readonly progressId: string;
}

export const DAILY_WORD_SEARCH_SCHEDULE_SPECS: readonly DailyScheduleSpec[] = [
  { date: '2026-12-01', puzzleId: 'ws-v1-ed2db320c42b34ed' },
  { date: '2026-12-02', puzzleId: 'ws-v1-624019121ffda374' },
  { date: '2026-12-03', puzzleId: 'ws-v1-8effbebad96f5aba' },
  { date: '2026-12-04', puzzleId: 'ws-v1-48718f98cd26f52e' },
  { date: '2026-12-05', puzzleId: 'ws-v1-3c7f67a19ba49825' },
  { date: '2026-12-06', puzzleId: 'ws-v1-68187ef5c77d2c33' },
];

export function buildDailyWordSearchSchedule(
  specs: readonly DailyScheduleSpec[],
  catalog: readonly WoodlandCollectionEntry[],
): readonly DailyWordSearchEntry[] {
  const catalogByPuzzleId = new Map<string, WoodlandCollectionEntry>();
  for (const entry of catalog) {
    if (catalogByPuzzleId.has(entry.puzzle.id)) {
      throw new Error(`Duplicate puzzle id "${entry.puzzle.id}" in daily puzzle catalog.`);
    }
    catalogByPuzzleId.set(entry.puzzle.id, entry);
  }

  const seenDates = new Set<string>();
  const seenPuzzleIds = new Set<string>();
  const resolved: DailyWordSearchEntry[] = [];

  for (const spec of specs) {
    if (typeof spec.date !== 'string' || !isValidCalendarDate(spec.date)) {
      throw new Error(`Invalid daily schedule date "${String(spec.date)}".`);
    }
    if (seenDates.has(spec.date)) {
      throw new Error(`Duplicate daily schedule date "${spec.date}".`);
    }
    seenDates.add(spec.date);

    if (seenPuzzleIds.has(spec.puzzleId)) {
      throw new Error(`Duplicate daily schedule puzzle id "${spec.puzzleId}".`);
    }
    seenPuzzleIds.add(spec.puzzleId);

    const catalogEntry = catalogByPuzzleId.get(spec.puzzleId);
    if (!catalogEntry) {
      throw new Error(`Missing catalog puzzle "${spec.puzzleId}" for daily date "${spec.date}".`);
    }

    resolved.push({
      date: spec.date,
      slug: catalogEntry.slug,
      title: catalogEntry.title,
      description: catalogEntry.description,
      puzzle: catalogEntry.puzzle,
      progressId: `daily-${spec.date}-${catalogEntry.puzzle.id}`,
    });
  }

  return resolved;
}

export const DAILY_WORD_SEARCH_SCHEDULE: readonly DailyWordSearchEntry[] =
  buildDailyWordSearchSchedule(DAILY_WORD_SEARCH_SCHEDULE_SPECS, [
    ...WOODLAND_COLLECTION,
    ...GARDEN_COLLECTION,
  ]);
