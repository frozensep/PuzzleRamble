import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type { ValidationResult } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import {
  WOODLAND_COLLECTION,
  validateWoodlandCollection,
  type WoodlandCollectionEntry,
} from './woodland-collection.ts';

export type GardenCollectionEntry = WoodlandCollectionEntry;

export const GARDEN_FLOWERS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-624019121ffda374',
  seed: 81,
  generatorVersion: 1,
  rows: 7,
  columns: 7,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'NNRKRUR',
    'EPILUTB',
    'RDSRSZI',
    'CAYJORT',
    'ZILHISQ',
    'VSISOXE',
    'HYLYPPI',
  ],
  words: ['TULIP', 'DAISY', 'ROSE', 'LILY', 'IRIS'],
  placements: [
    { word: 'TULIP', row: 1, column: 5, direction: 'W' },
    { word: 'DAISY', row: 2, column: 1, direction: 'S' },
    { word: 'ROSE', row: 2, column: 3, direction: 'SE' },
    { word: 'LILY', row: 6, column: 2, direction: 'N' },
    { word: 'IRIS', row: 2, column: 6, direction: 'SW' },
  ],
};

export const GARDEN_HERBS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-48718f98cd26f52e',
  seed: 19,
  generatorVersion: 1,
  rows: 7,
  columns: 7,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'EOTWNAN',
    'EINBAMT',
    'GOIXLGT',
    'AQMIDHF',
    'SASIYEP',
    'PALMNTM',
    'BLEQLNA',
  ],
  words: ['BASIL', 'THYME', 'MINT', 'DILL', 'SAGE'],
  placements: [
    { word: 'BASIL', row: 6, column: 0, direction: 'NE' },
    { word: 'THYME', row: 2, column: 6, direction: 'SW' },
    { word: 'MINT', row: 3, column: 2, direction: 'N' },
    { word: 'DILL', row: 3, column: 4, direction: 'SW' },
    { word: 'SAGE', row: 4, column: 0, direction: 'N' },
  ],
};

export const GARDEN_TOOLS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-68187ef5c77d2c33',
  seed: 67,
  generatorVersion: 1,
  rows: 7,
  columns: 7,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'JUTWINE',
    'CHOEPTE',
    'KZASZWQ',
    'CEDAPSO',
    'XSEVOLG',
    'DSJOGDB',
    'FEKARQN',
  ],
  words: ['SPADE', 'RAKE', 'HOE', 'GLOVES', 'TWINE'],
  placements: [
    { word: 'SPADE', row: 3, column: 5, direction: 'W' },
    { word: 'RAKE', row: 6, column: 4, direction: 'W' },
    { word: 'HOE', row: 1, column: 1, direction: 'E' },
    { word: 'GLOVES', row: 4, column: 6, direction: 'W' },
    { word: 'TWINE', row: 0, column: 2, direction: 'E' },
  ],
};

export const GARDEN_COLLECTION: readonly GardenCollectionEntry[] = [
  {
    slug: 'garden-flowers',
    title: 'Garden Flowers',
    description:
      'A bright 7×7 flower-bed word search featuring TULIP, DAISY, ROSE, LILY, and IRIS.',
    puzzle: GARDEN_FLOWERS_PUZZLE,
  },
  {
    slug: 'garden-herbs',
    title: 'Garden Herbs',
    description:
      'A fragrant 7×7 kitchen-garden word search hiding BASIL, THYME, MINT, DILL, and SAGE.',
    puzzle: GARDEN_HERBS_PUZZLE,
  },
  {
    slug: 'garden-tools',
    title: 'Garden Tools',
    description:
      'A potting-shed 7×7 word search tucked with SPADE, RAKE, HOE, GLOVES, and TWINE.',
    puzzle: GARDEN_TOOLS_PUZZLE,
  },
];

export function validateGardenCollection(
  entries: readonly GardenCollectionEntry[],
): ValidationResult {
  return validateWoodlandCollection(entries);
}

export function validatePublishedCatalog(
  entries: readonly WoodlandCollectionEntry[],
): ValidationResult {
  return validateWoodlandCollection(entries);
}

const gardenValidation = validateGardenCollection(GARDEN_COLLECTION);
if (!gardenValidation.valid) {
  throw new Error(`Invalid prebuilt garden collection: ${gardenValidation.errors.join(' ')}`);
}

const catalogValidation = validatePublishedCatalog([
  ...WOODLAND_COLLECTION,
  ...GARDEN_COLLECTION,
]);
if (!catalogValidation.valid) {
  throw new Error(
    `Invalid published word search catalog: ${catalogValidation.errors.join(' ')}`,
  );
}
