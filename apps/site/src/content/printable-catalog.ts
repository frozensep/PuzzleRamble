import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type { ValidationResult } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import preparedExpansionGroups from './expansion-prepared.json' with { type: 'json' };
import { GARDEN_COLLECTION, validatePublishedCatalog } from './garden-collection.ts';
import {
  WOODLAND_COLLECTION,
  type WoodlandCollectionEntry,
} from './woodland-collection.ts';

export type PrintableCollectionEntry = WoodlandCollectionEntry;
export type PrintableCollectionSource = 'fixed' | 'expansion';

export interface PreparedExpansionGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly puzzles: readonly PrintableCollectionEntry[];
}

export interface PrintableCatalogCollection {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly downloadBasePath: string;
  readonly source: PrintableCollectionSource;
  readonly puzzles: readonly PrintableCollectionEntry[];
}

const SAFE_COLLECTION_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_UINT32_SEED = 0xffffffff;

export const FIXED_PRINTABLE_COLLECTION_IDS: readonly string[] = ['woodland', 'garden'];
export const RESERVED_NON_COLLECTION_ROUTE_IDS: readonly string[] = ['woodland-pack', 'index'];
export const RESERVED_EXPANSION_COLLECTION_IDS: readonly string[] = [
  ...FIXED_PRINTABLE_COLLECTION_IDS,
  ...RESERVED_NON_COLLECTION_ROUTE_IDS,
];

const FIXED_COLLECTION_ID_SET = new Set<string>(FIXED_PRINTABLE_COLLECTION_IDS);
const RESERVED_NON_COLLECTION_ROUTE_ID_SET = new Set<string>(RESERVED_NON_COLLECTION_ROUTE_IDS);
const RESERVED_EXPANSION_COLLECTION_ID_SET = new Set<string>(RESERVED_EXPANSION_COLLECTION_IDS);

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

function normalizeCollectionName(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  const stripped = trimmed.replace(/(?:\s+Printable)?\s+Collection$/i, '').trim();
  return stripped.length > 0 ? stripped : trimmed;
}

function normalizeCollectionTitle(rawTitle: string): string {
  const name = normalizeCollectionName(rawTitle);
  return /\bCollection$/i.test(name) ? name : `${name} Collection`;
}

export function isSafeCollectionId(value: unknown): value is string {
  return typeof value === 'string' && SAFE_COLLECTION_ID_PATTERN.test(value);
}

export const FIXED_PRINTABLE_COLLECTIONS: readonly PrintableCatalogCollection[] = [
  {
    id: 'woodland',
    name: 'Woodland',
    title: 'Woodland Collection',
    description:
      'Calm 12×12 forest word searches in US Letter and A4 across standard, large, and extra-large print sizes.',
    href: '/printables/woodland/',
    downloadBasePath: '/downloads/woodland',
    source: 'fixed',
    puzzles: WOODLAND_COLLECTION,
  },
  {
    id: 'garden',
    name: 'Garden',
    title: 'Garden Collection',
    description:
      'Sunlit 12×12 garden word searches in US Letter and A4 across standard, large, and extra-large print sizes.',
    href: '/printables/garden/',
    downloadBasePath: '/downloads/garden',
    source: 'fixed',
    puzzles: GARDEN_COLLECTION,
  },
];

function validateGeneratedPuzzleMetadata(
  puzzle: unknown,
  label: string,
  errors: string[],
): void {
  if (!isRecord(puzzle)) {
    errors.push(`${label} must include a puzzle object.`);
    return;
  }

  if (puzzle.generatorVersion !== 1) {
    errors.push(
      `${label} has invalid puzzle generatorVersion "${String(puzzle.generatorVersion)}" (expected 1).`,
    );
  }

  if (!isUnsignedUint32(puzzle.seed)) {
    errors.push(
      `${label} has invalid puzzle seed "${String(puzzle.seed)}" (expected unsigned 32-bit integer).`,
    );
  }
}

export function parsePreparedExpansionGroups(raw: unknown): readonly PrintableCatalogCollection[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('Prepared expansion manifest must be a nonempty array of collection groups.');
  }

  const seenGroupIds = new Set<string>();
  const collections: PrintableCatalogCollection[] = [];
  const allExpansionPuzzles: PrintableCollectionEntry[] = [];

  for (let groupIndex = 0; groupIndex < raw.length; groupIndex += 1) {
    const groupLabel = `expansionGroups[${groupIndex}]`;
    if (!Object.prototype.hasOwnProperty.call(raw, groupIndex)) {
      throw new Error(`${groupLabel} is missing (sparse array entry).`);
    }

    const group = raw[groupIndex];
    if (!isRecord(group)) {
      throw new Error(`${groupLabel} must be a non-null group object.`);
    }

    const id = group.id;
    if (!isSafeCollectionId(id)) {
      throw new Error(
        `${groupLabel} has an invalid collection id "${String(id)}" (expected lowercase ASCII letters, digits, and single hyphens).`,
      );
    }
    if (RESERVED_EXPANSION_COLLECTION_ID_SET.has(id)) {
      throw new Error(
        `${groupLabel} collection id "${id}" collides with a reserved printable route.`,
      );
    }
    if (seenGroupIds.has(id)) {
      throw new Error(`Duplicate expansion collection id "${id}".`);
    }
    seenGroupIds.add(id);

    const rawTitle = group.title;
    if (typeof rawTitle !== 'string' || rawTitle.trim().length === 0) {
      throw new Error(`Expansion collection "${id}" must have a nonempty title.`);
    }

    const rawDescription = group.description;
    if (typeof rawDescription !== 'string' || rawDescription.trim().length === 0) {
      throw new Error(`Expansion collection "${id}" must have a nonempty description.`);
    }

    const rawPuzzles = group.puzzles;
    if (!Array.isArray(rawPuzzles) || rawPuzzles.length === 0) {
      throw new Error(`Expansion collection "${id}" must contain a nonempty puzzles array.`);
    }

    const groupPuzzles: PrintableCollectionEntry[] = [];
    const metadataErrors: string[] = [];

    for (let puzzleIndex = 0; puzzleIndex < rawPuzzles.length; puzzleIndex += 1) {
      const entryLabel = `expansionGroups[${groupIndex}].puzzles[${puzzleIndex}]`;
      if (!Object.prototype.hasOwnProperty.call(rawPuzzles, puzzleIndex)) {
        throw new Error(`${entryLabel} is missing (sparse array entry).`);
      }

      const item = rawPuzzles[puzzleIndex];
      if (!isRecord(item)) {
        throw new Error(`${entryLabel} must be a non-null puzzle entry object.`);
      }

      validateGeneratedPuzzleMetadata(item.puzzle, entryLabel, metadataErrors);

      const entry: PrintableCollectionEntry = {
        slug: item.slug as string,
        title: item.title as string,
        description: item.description as string,
        puzzle: item.puzzle as unknown as GeneratedPuzzle,
      };
      groupPuzzles.push(entry);
      allExpansionPuzzles.push(entry);
    }

    if (metadataErrors.length > 0) {
      throw new Error(
        `Invalid expansion collection "${id}" puzzle metadata: ${metadataErrors.join(' ')}`,
      );
    }

    collections.push({
      id,
      name: normalizeCollectionName(rawTitle),
      title: normalizeCollectionTitle(rawTitle),
      description: rawDescription.trim(),
      href: `/printables/${id}/`,
      downloadBasePath: `/downloads/collections/${id}`,
      source: 'expansion',
      puzzles: groupPuzzles,
    });
  }

  const expansionValidation = validatePublishedCatalog(allExpansionPuzzles);
  if (!expansionValidation.valid) {
    throw new Error(
      `Invalid prepared expansion puzzle entries: ${expansionValidation.errors.join(' ')}`,
    );
  }

  return collections;
}

export function validatePrintableCatalog(
  collections: readonly PrintableCatalogCollection[],
): ValidationResult {
  const errors: string[] = [];

  if (!Array.isArray(collections) || collections.length === 0) {
    return {
      valid: false,
      errors: ['Printable catalog must be a nonempty array of collections.'],
    };
  }

  const seenCollectionIds = new Set<string>();
  const allPuzzles: PrintableCollectionEntry[] = [];

  for (let index = 0; index < collections.length; index += 1) {
    const label = `collections[${index}]`;
    if (!Object.prototype.hasOwnProperty.call(collections, index)) {
      errors.push(`${label} is missing (sparse array entry).`);
      continue;
    }

    const collection = collections[index];
    if (!isRecord(collection)) {
      errors.push(`${label} must be a non-null collection object.`);
      continue;
    }

    const id = collection.id;
    let validId = false;
    if (!isSafeCollectionId(id)) {
      errors.push(
        `${label} has an invalid collection id "${String(id)}" (expected lowercase ASCII letters, digits, and single hyphens).`,
      );
    } else if (RESERVED_NON_COLLECTION_ROUTE_ID_SET.has(id)) {
      errors.push(`${label} collection id "${id}" collides with a reserved route.`);
    } else if (seenCollectionIds.has(id)) {
      errors.push(`Duplicate collection id "${id}" in printable catalog.`);
    } else {
      seenCollectionIds.add(id);
      validId = true;
    }

    if (collection.source !== 'fixed' && collection.source !== 'expansion') {
      errors.push(`${label} has an invalid source "${String(collection.source)}".`);
    } else if (validId) {
      if (collection.source === 'fixed') {
        if (!FIXED_COLLECTION_ID_SET.has(id)) {
          errors.push(`${label} marks non-fixed collection "${id}" as fixed.`);
        }
        const expectedHref = `/printables/${id}/`;
        const expectedDownloadBasePath = `/downloads/${id}`;
        if (collection.href !== expectedHref) {
          errors.push(
            `Fixed collection "${id}" href must be "${expectedHref}" (received "${String(collection.href)}").`,
          );
        }
        if (collection.downloadBasePath !== expectedDownloadBasePath) {
          errors.push(
            `Fixed collection "${id}" downloadBasePath must be "${expectedDownloadBasePath}" (received "${String(collection.downloadBasePath)}").`,
          );
        }
      } else {
        if (RESERVED_EXPANSION_COLLECTION_ID_SET.has(id)) {
          errors.push(`Expansion collection "${id}" collides with a reserved route id.`);
        }
        const expectedHref = `/printables/${id}/`;
        const expectedDownloadBasePath = `/downloads/collections/${id}`;
        if (collection.href !== expectedHref) {
          errors.push(
            `Expansion collection "${id}" href must be "${expectedHref}" (received "${String(collection.href)}").`,
          );
        }
        if (collection.downloadBasePath !== expectedDownloadBasePath) {
          errors.push(
            `Expansion collection "${id}" downloadBasePath must be "${expectedDownloadBasePath}" (received "${String(collection.downloadBasePath)}").`,
          );
        }
      }
    }

    if (typeof collection.name !== 'string' || collection.name.trim().length === 0) {
      errors.push(`${label} must have a nonempty name.`);
    }

    if (typeof collection.title !== 'string' || collection.title.trim().length === 0) {
      errors.push(`${label} must have a nonempty title.`);
    }

    if (typeof collection.description !== 'string' || collection.description.trim().length === 0) {
      errors.push(`${label} must have a nonempty description.`);
    }

    if (!Array.isArray(collection.puzzles) || collection.puzzles.length === 0) {
      errors.push(`${label} must contain a nonempty puzzles array.`);
      continue;
    }

    for (let puzzleIndex = 0; puzzleIndex < collection.puzzles.length; puzzleIndex += 1) {
      const entryLabel = `${label}.puzzles[${puzzleIndex}]`;
      if (!Object.prototype.hasOwnProperty.call(collection.puzzles, puzzleIndex)) {
        errors.push(`${entryLabel} is missing (sparse array entry).`);
        continue;
      }

      const entry = collection.puzzles[puzzleIndex];
      if (!isRecord(entry)) {
        errors.push(`${entryLabel} must be a non-null puzzle entry object.`);
        continue;
      }

      validateGeneratedPuzzleMetadata(entry.puzzle, entryLabel, errors);
      allPuzzles.push(entry as unknown as PrintableCollectionEntry);
    }
  }

  if (allPuzzles.length === 0) {
    errors.push('Printable catalog must contain at least one puzzle.');
  } else {
    const puzzleValidation = validatePublishedCatalog(allPuzzles);
    if (!puzzleValidation.valid) {
      errors.push(...puzzleValidation.errors);
    }

    for (const entry of allPuzzles) {
      if (typeof entry.slug === 'string' && seenCollectionIds.has(entry.slug)) {
        errors.push(
          `Puzzle slug "${entry.slug}" collides with a collection id in printable catalog.`,
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function buildPrintableCatalog(rawExpansion: unknown): readonly PrintableCatalogCollection[] {
  const expansionCollections = parsePreparedExpansionGroups(rawExpansion);
  const fullCatalog: readonly PrintableCatalogCollection[] = [
    ...FIXED_PRINTABLE_COLLECTIONS,
    ...expansionCollections,
  ];

  const validation = validatePrintableCatalog(fullCatalog);
  if (!validation.valid) {
    throw new Error(`Invalid printable catalog: ${validation.errors.join(' ')}`);
  }

  return fullCatalog;
}

export function formatCollectionNameList(
  collections: readonly Pick<PrintableCatalogCollection, 'name'>[],
): string {
  const names = collections.map((collection) => collection.name);
  if (names.length === 0) {
    return '';
  }
  if (names.length === 1) {
    return names[0];
  }
  if (names.length === 2) {
    return `${names[0]} and ${names[1]}`;
  }
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

export const PRINTABLE_CATALOG_COLLECTIONS: readonly PrintableCatalogCollection[] =
  buildPrintableCatalog(preparedExpansionGroups as unknown);

export const EXPANSION_PRINTABLE_COLLECTIONS: readonly PrintableCatalogCollection[] =
  PRINTABLE_CATALOG_COLLECTIONS.filter((collection) => collection.source === 'expansion');

export const PRINTABLE_CATALOG_PUZZLES: readonly PrintableCollectionEntry[] =
  PRINTABLE_CATALOG_COLLECTIONS.flatMap((collection) => collection.puzzles);

const COLLECTION_BY_ID = new Map<string, PrintableCatalogCollection>(
  PRINTABLE_CATALOG_COLLECTIONS.map((collection) => [collection.id, collection]),
);

export function getPrintableCollectionById(id: string): PrintableCatalogCollection | undefined {
  return COLLECTION_BY_ID.get(id);
}
