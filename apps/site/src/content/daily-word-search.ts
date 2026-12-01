import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import { isValidCalendarDate } from '../lib/daily-date.ts';
import preparedDailyInventory from './daily-prepared.json' with { type: 'json' };
import { GARDEN_COLLECTION, validatePublishedCatalog } from './garden-collection.ts';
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

export interface PreparedDailyEntry {
  readonly date: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly puzzle: GeneratedPuzzle;
}

export interface PreparedDailyInventory {
  readonly schemaVersion: 1;
  readonly entries: readonly PreparedDailyEntry[];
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

const MAX_UINT32_SEED = 0xffffffff;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUnsignedUint32(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_UINT32_SEED
  );
}

export function parsePreparedDailyInventory(raw: unknown): readonly DailyWordSearchEntry[] {
  if (!isRecord(raw)) {
    throw new Error('Prepared daily inventory must be a JSON object.');
  }

  if (raw.schemaVersion !== 1) {
    throw new Error(
      `Unsupported prepared daily inventory schemaVersion "${String(raw.schemaVersion)}".`,
    );
  }

  if (!Array.isArray(raw.entries) || raw.entries.length === 0) {
    throw new Error('Prepared daily inventory must contain a nonempty entries array.');
  }

  const seenDates = new Set<string>();
  const catalogEntries: WoodlandCollectionEntry[] = [];
  const preparedDates: string[] = [];

  for (let index = 0; index < raw.entries.length; index += 1) {
    const item = raw.entries[index];
    if (!isRecord(item)) {
      throw new Error(`Prepared daily entry at index ${index} must be an object.`);
    }

    const date = item.date;
    if (typeof date !== 'string' || !isValidCalendarDate(date)) {
      throw new Error(`Invalid prepared daily date "${String(date)}" at index ${index}.`);
    }
    if (seenDates.has(date)) {
      throw new Error(`Duplicate prepared daily date "${date}".`);
    }
    seenDates.add(date);
    preparedDates.push(date);

    const puzzle = item.puzzle;
    if (!isRecord(puzzle)) {
      throw new Error(`Prepared daily entry "${date}" must include a puzzle object.`);
    }
    if (puzzle.generatorVersion !== 1) {
      throw new Error(
        `Invalid prepared daily puzzle generatorVersion "${String(puzzle.generatorVersion)}" for "${date}".`,
      );
    }
    if (!isUnsignedUint32(puzzle.seed)) {
      throw new Error(
        `Invalid prepared daily puzzle seed "${String(puzzle.seed)}" for "${date}".`,
      );
    }

    catalogEntries.push({
      slug: item.slug as string,
      title: item.title as string,
      description: item.description as string,
      puzzle: puzzle as unknown as GeneratedPuzzle,
    });
  }

  const catalogValidation = validatePublishedCatalog(catalogEntries);
  if (!catalogValidation.valid) {
    throw new Error(
      `Invalid prepared daily inventory catalog: ${catalogValidation.errors.join(' ')}`,
    );
  }

  return catalogEntries.map((entry, index) => {
    const date = preparedDates[index];
    return {
      date,
      slug: entry.slug,
      title: entry.title,
      description: entry.description,
      puzzle: entry.puzzle,
      progressId: `daily-${date}-${entry.puzzle.id}`,
    };
  });
}

export function combineDailyWordSearchSchedules(
  pilotEntries: readonly DailyWordSearchEntry[],
  preparedEntries: readonly DailyWordSearchEntry[],
): readonly DailyWordSearchEntry[] {
  const combined = [...pilotEntries, ...preparedEntries];
  const seenDates = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenPuzzleIds = new Set<string>();
  const seenProgressIds = new Set<string>();

  for (const entry of combined) {
    if (seenDates.has(entry.date)) {
      throw new Error(`Duplicate daily schedule date "${entry.date}".`);
    }
    seenDates.add(entry.date);

    if (seenSlugs.has(entry.slug)) {
      throw new Error(`Duplicate daily schedule slug "${entry.slug}".`);
    }
    seenSlugs.add(entry.slug);

    if (seenPuzzleIds.has(entry.puzzle.id)) {
      throw new Error(`Duplicate daily schedule puzzle id "${entry.puzzle.id}".`);
    }
    seenPuzzleIds.add(entry.puzzle.id);

    if (seenProgressIds.has(entry.progressId)) {
      throw new Error(`Duplicate daily schedule progress id "${entry.progressId}".`);
    }
    seenProgressIds.add(entry.progressId);
  }

  const catalogValidation = validatePublishedCatalog(
    combined.map((entry) => ({
      slug: entry.slug,
      title: entry.title,
      description: entry.description,
      puzzle: entry.puzzle,
    })),
  );
  if (!catalogValidation.valid) {
    throw new Error(
      `Invalid combined daily word search catalog: ${catalogValidation.errors.join(' ')}`,
    );
  }

  return combined;
}

const PILOT_DAILY_SCHEDULE = buildDailyWordSearchSchedule(DAILY_WORD_SEARCH_SCHEDULE_SPECS, [
  ...WOODLAND_COLLECTION,
  ...GARDEN_COLLECTION,
]);

export const PREPARED_DAILY_ENTRIES: readonly DailyWordSearchEntry[] =
  parsePreparedDailyInventory(preparedDailyInventory);

export const DAILY_WORD_SEARCH_SCHEDULE: readonly DailyWordSearchEntry[] =
  combineDailyWordSearchSchedules(PILOT_DAILY_SCHEDULE, PREPARED_DAILY_ENTRIES);
