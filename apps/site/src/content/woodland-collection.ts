import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type { ValidationResult } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import { validatePuzzle } from '../../../../packages/puzzle-engine/src/word-search/validate.ts';
import { WOODLAND_PUZZLE } from './woodland.ts';

export interface WoodlandCollectionEntry {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly puzzle: GeneratedPuzzle;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PUZZLE_ID_PATTERN = /^ws-v1-[0-9a-f]{16}$/;

export const WOODLAND_TREES_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-4655dd08a86cf219',
  seed: 24,
  generatorVersion: 1,
  rows: 12,
  columns: 12,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'IXAESTUWHWEP',
    'RVBCNSQFIWDG',
    'OGNUDKILBLCC',
    'OZFRSPLLZXQA',
    'SLTPYOXPKCBD',
    'RRESWCIQJVZK',
    'GWQFDNWQIAVO',
    'BFMDEZYEBJMT',
    'DBZMBRUAWWTC',
    'ATBRCZFDRJKC',
    'MMATDSCEDARE',
    'JTMHCRIBXKLK',
  ],
  words: ['CEDAR', 'BIRCH', 'WILLOW', 'PINE', 'SPRUCE'],
  placements: [
    { word: 'CEDAR', row: 10, column: 6, direction: 'E' },
    { word: 'BIRCH', row: 11, column: 7, direction: 'W' },
    { word: 'WILLOW', row: 0, column: 9, direction: 'SW' },
    { word: 'PINE', row: 4, column: 7, direction: 'SW' },
    { word: 'SPRUCE', row: 5, column: 3, direction: 'N' },
  ],
};

export const WOODLAND_BIRDS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-dd7761d3fac0f00a',
  seed: 71,
  generatorVersion: 1,
  rows: 12,
  columns: 12,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'TKYSXAHKDRWS',
    'NGVBEPPINXRN',
    'NDGCHHUNFDDC',
    'GTMDCARAICLF',
    'DWUNRORHWSPK',
    'MZIKBZEQJPRS',
    'JFVIQRJTLSCP',
    'DLNGONWJPUZK',
    'APWNUECRROTI',
    'RYROYRBCBCPN',
    'LPUDRWKUDYBN',
    'HSMLYGLQLVAZ',
  ],
  words: ['ROBIN', 'WREN', 'FINCH', 'HERON', 'OWL'],
  placements: [
    { word: 'ROBIN', row: 3, column: 6, direction: 'SW' },
    { word: 'WREN', row: 10, column: 5, direction: 'N' },
    { word: 'FINCH', row: 6, column: 1, direction: 'NE' },
    { word: 'HERON', row: 4, column: 7, direction: 'SW' },
    { word: 'OWL', row: 9, column: 3, direction: 'NW' },
  ],
};

export const WOODLAND_COLLECTION: readonly WoodlandCollectionEntry[] = [
  {
    slug: 'woodland-word-search',
    title: 'Woodland Word Search',
    description:
      'A quiet 12×12 forest-floor puzzle featuring MAPLE, FERN, ASPEN, ELM, and MOSS.',
    puzzle: WOODLAND_PUZZLE,
  },
  {
    slug: 'woodland-trees',
    title: 'Woodland Trees',
    description:
      'A calm canopy-themed 12×12 word search hiding CEDAR, BIRCH, WILLOW, PINE, and SPRUCE.',
    puzzle: WOODLAND_TREES_PUZZLE,
  },
  {
    slug: 'woodland-birds',
    title: 'Woodland Birds',
    description:
      'A gentle birdwatching 12×12 word search tucked with ROBIN, WREN, FINCH, HERON, and OWL.',
    puzzle: WOODLAND_BIRDS_PUZZLE,
  },
];

export function validateWoodlandCollection(
  entries: readonly WoodlandCollectionEntry[],
): ValidationResult {
  const errors: string[] = [];

  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      valid: false,
      errors: ['Woodland collection must be a nonempty array of entries.'],
    };
  }

  const seenSlugs = new Set<string>();
  const seenPuzzleIds = new Set<string>();

  for (let index = 0; index < entries.length; index += 1) {
    const label = `entries[${index}]`;
    if (!Object.prototype.hasOwnProperty.call(entries, index)) {
      errors.push(`${label} is missing (sparse array entry).`);
      continue;
    }

    const entry = entries[index];
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      errors.push(`${label} must be a non-null collection entry object.`);
      continue;
    }

    if (typeof entry.slug !== 'string' || !SLUG_PATTERN.test(entry.slug)) {
      errors.push(`${label} has an invalid slug "${String(entry.slug)}".`);
    } else if (seenSlugs.has(entry.slug)) {
      errors.push(`Duplicate slug "${entry.slug}" in woodland collection.`);
    } else {
      seenSlugs.add(entry.slug);
    }

    if (typeof entry.title !== 'string' || entry.title.trim().length === 0) {
      errors.push(`${label} must have a nonempty title.`);
    }

    if (typeof entry.description !== 'string' || entry.description.trim().length === 0) {
      errors.push(`${label} must have a nonempty description.`);
    }

    const puzzleId =
      typeof entry.puzzle === 'object' && entry.puzzle !== null ? entry.puzzle.id : undefined;
    if (typeof puzzleId !== 'string' || !PUZZLE_ID_PATTERN.test(puzzleId)) {
      errors.push(
        `${label} has an invalid puzzle id "${String(puzzleId)}" (expected ws-v1- followed by 16 lowercase hex digits).`,
      );
    } else if (seenPuzzleIds.has(puzzleId)) {
      errors.push(`Duplicate puzzle id "${puzzleId}" in woodland collection.`);
    } else {
      seenPuzzleIds.add(puzzleId);
    }

    const puzzleValidation = validatePuzzle(entry.puzzle);
    if (!puzzleValidation.valid) {
      errors.push(
        `Invalid puzzle for "${entry.slug || label}": ${puzzleValidation.errors.join(' ')}`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

const collectionValidation = validateWoodlandCollection(WOODLAND_COLLECTION);
if (!collectionValidation.valid) {
  throw new Error(
    `Invalid prebuilt woodland collection: ${collectionValidation.errors.join(' ')}`,
  );
}
