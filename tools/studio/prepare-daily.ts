import { randomUUID } from 'node:crypto';
import { renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isValidCalendarDate } from '../../apps/site/src/lib/daily-date.ts';
import {
  generateWordSearch,
  type GeneratedPuzzle,
} from '../../packages/puzzle-engine/src/word-search/generate.ts';
import { validatePuzzle } from '../../packages/puzzle-engine/src/word-search/validate.ts';
import {
  DAILY_ALLOWED_DIRECTIONS,
  DAILY_GRID_COLUMNS,
  DAILY_GRID_ROWS,
  DAILY_RECIPES,
  type DailyRecipe,
} from './daily-recipes.ts';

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

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OUTPUT_URL = new URL('../../apps/site/src/content/daily-prepared.json', import.meta.url);

export function buildPreparedDailyInventory(
  recipes: readonly DailyRecipe[],
): PreparedDailyInventory {
  if (!Array.isArray(recipes) || recipes.length === 0) {
    throw new Error('Daily recipes must be a nonempty array.');
  }

  const seenDates = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenPuzzleIds = new Set<string>();
  const entries: PreparedDailyEntry[] = [];

  for (let index = 0; index < recipes.length; index += 1) {
    const recipe = recipes[index];
    const label = `recipes[${index}]`;

    if (!isValidCalendarDate(recipe.date)) {
      throw new Error(`${label} has an invalid calendar date "${recipe.date}".`);
    }
    if (seenDates.has(recipe.date)) {
      throw new Error(`Duplicate recipe date "${recipe.date}".`);
    }
    seenDates.add(recipe.date);

    if (!SLUG_PATTERN.test(recipe.slug)) {
      throw new Error(`${label} has an invalid slug "${recipe.slug}".`);
    }
    if (seenSlugs.has(recipe.slug)) {
      throw new Error(`Duplicate recipe slug "${recipe.slug}".`);
    }
    seenSlugs.add(recipe.slug);

    if (recipe.title.trim().length === 0) {
      throw new Error(`${label} (${recipe.date}) must have a nonempty title.`);
    }
    if (recipe.description.trim().length === 0) {
      throw new Error(`${label} (${recipe.date}) must have a nonempty description.`);
    }

    const generated = generateWordSearch({
      seed: recipe.seed,
      rows: DAILY_GRID_ROWS,
      columns: DAILY_GRID_COLUMNS,
      words: recipe.words,
      allowedDirections: DAILY_ALLOWED_DIRECTIONS,
    });

    if (!generated.ok) {
      throw new Error(
        `Failed to generate puzzle for ${recipe.date} (${recipe.slug}): ${generated.message}`,
      );
    }

    const validation = validatePuzzle(generated.puzzle);
    if (!validation.valid) {
      throw new Error(
        `Generated puzzle failed validation for ${recipe.date} (${recipe.slug}): ${validation.errors.join(' ')}`,
      );
    }

    if (seenPuzzleIds.has(generated.puzzle.id)) {
      throw new Error(
        `Duplicate generated puzzle id "${generated.puzzle.id}" for ${recipe.date} (${recipe.slug}).`,
      );
    }
    seenPuzzleIds.add(generated.puzzle.id);

    entries.push({
      date: recipe.date,
      slug: recipe.slug,
      title: recipe.title,
      description: recipe.description,
      puzzle: generated.puzzle,
    });
  }

  return {
    schemaVersion: 1,
    entries,
  };
}

export function serializePreparedDailyInventory(inventory: PreparedDailyInventory): string {
  return `${JSON.stringify(inventory, null, 2)}\n`;
}

function isMainModule(): boolean {
  if (!process.argv[1]) {
    return false;
  }
  const scriptPath = path.resolve(fileURLToPath(import.meta.url));
  const invokedPath = path.resolve(process.argv[1]);
  return process.platform === 'win32'
    ? scriptPath.toLowerCase() === invokedPath.toLowerCase()
    : scriptPath === invokedPath;
}

function writePreparedInventoryAtomically(outputPath: string, serialized: string): void {
  const tempPath = path.join(
    path.dirname(outputPath),
    `.${path.basename(outputPath)}.${process.pid}.${randomUUID()}.tmp`,
  );

  try {
    writeFileSync(tempPath, serialized, 'utf8');
    renameSync(tempPath, outputPath);
  } catch (error) {
    try {
      rmSync(tempPath, { force: true });
    } catch {
      // Ignore cleanup errors so the original write/rename failure surfaces.
    }
    throw error;
  }
}

if (isMainModule()) {
  const inventory = buildPreparedDailyInventory(DAILY_RECIPES);
  const serialized = serializePreparedDailyInventory(inventory);
  writePreparedInventoryAtomically(fileURLToPath(OUTPUT_URL), serialized);
}
