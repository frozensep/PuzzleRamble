import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type { ValidationResult } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import {
  WOODLAND_COLLECTION,
  validateWoodlandCollection,
  type WoodlandCollectionEntry,
} from './woodland-collection.ts';

export type GardenCollectionEntry = WoodlandCollectionEntry;

export const GARDEN_FLOWERS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-c4d1243031757547',
  seed: 81,
  generatorVersion: 1,
  rows: 12,
  columns: 12,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'NNRKRUREBRSS',
    'ZCJTZHYQVOXH',
    'YPPIWLXSBHHP',
    'RVECIVGFIIWW',
    'VKYLVEPFBRPF',
    'GFGOSIKPBEIV',
    'RUQOTDPILUTY',
    'NDREMAMSXONB',
    'ICORPITACCJV',
    'HLWVFSRKHTUX',
    'XJAYUYLCPPSV',
    'EJCBDGMHRJJW',
  ],
  words: ['TULIP', 'DAISY', 'ROSE', 'LILY', 'IRIS'],
  placements: [
    { word: 'TULIP', row: 6, column: 10, direction: 'W' },
    { word: 'DAISY', row: 6, column: 5, direction: 'S' },
    { word: 'ROSE', row: 7, column: 2, direction: 'NE' },
    { word: 'LILY', row: 4, column: 3, direction: 'NE' },
    { word: 'IRIS', row: 5, column: 10, direction: 'NW' },
  ],
};

export const GARDEN_HERBS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-78b60fda481ea40d',
  seed: 19,
  generatorVersion: 1,
  rows: 12,
  columns: 12,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'TEMINTOWNANI',
    'BHAMTOXGQFAE',
    'PPYNTMQLNAHJ',
    'BYBMOESBAHLY',
    'QKYQEWXVTFLS',
    'FKRRGOQBAPIJ',
    'LROVQUOAGGDY',
    'RVVSQSXSOBWZ',
    'LHPAMHMIFPCZ',
    'GKVGHUNLJWZD',
    'MGREDQKWONZY',
    'XFVRHCQZGAOD',
  ],
  words: ['BASIL', 'THYME', 'MINT', 'DILL', 'SAGE'],
  placements: [
    { word: 'BASIL', row: 5, column: 7, direction: 'S' },
    { word: 'THYME', row: 0, column: 0, direction: 'SE' },
    { word: 'MINT', row: 0, column: 2, direction: 'E' },
    { word: 'DILL', row: 6, column: 10, direction: 'N' },
    { word: 'SAGE', row: 7, column: 3, direction: 'S' },
  ],
};

export const GARDEN_TOOLS_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-d97c1c074fc2bc38',
  seed: 67,
  generatorVersion: 1,
  rows: 12,
  columns: 12,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'JGTUCPTEKZAS',
    'ZLWWQCOXDSJO',
    'GODBIFQNJIRF',
    'CVKPBNEKEAYK',
    'PENDSOEJKLLP',
    'ISOKHQMEASWN',
    'KJSGGAGCPEVK',
    'AWAPZMRAUIUB',
    'CLDZUWDITWGZ',
    'BAQEDENEFJAV',
    'LQATZBGVTNFB',
    'WQFNDNSLJSBT',
  ],
  words: ['SPADE', 'RAKE', 'HOE', 'GLOVES', 'TWINE'],
  placements: [
    { word: 'SPADE', row: 5, column: 9, direction: 'SW' },
    { word: 'RAKE', row: 2, column: 10, direction: 'SW' },
    { word: 'HOE', row: 5, column: 4, direction: 'NE' },
    { word: 'GLOVES', row: 0, column: 1, direction: 'S' },
    { word: 'TWINE', row: 0, column: 2, direction: 'SE' },
  ],
};

export const GARDEN_COLLECTION: readonly GardenCollectionEntry[] = [
  {
    slug: 'garden-flowers',
    title: 'Garden Flowers',
    description:
      'A bright 12×12 flower-bed word search featuring TULIP, DAISY, ROSE, LILY, and IRIS.',
    puzzle: GARDEN_FLOWERS_PUZZLE,
  },
  {
    slug: 'garden-herbs',
    title: 'Garden Herbs',
    description:
      'A fragrant 12×12 kitchen-garden word search hiding BASIL, THYME, MINT, DILL, and SAGE.',
    puzzle: GARDEN_HERBS_PUZZLE,
  },
  {
    slug: 'garden-tools',
    title: 'Garden Tools',
    description:
      'A potting-shed 12×12 word search tucked with SPADE, RAKE, HOE, GLOVES, and TWINE.',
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
