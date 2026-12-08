import {
  generateWordSearch,
  type GeneratedPuzzle,
} from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import { validatePuzzle } from '../../../../packages/puzzle-engine/src/word-search/validate.ts';

export const WOODLAND_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-d549468a3cba771a',
  seed: 42,
  generatorVersion: 1,
  rows: 12,
  columns: 12,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'XGHUFBTHIPUC',
    'HHGMMWATCBZP',
    'NIDABETAUXSF',
    'TPPMOSSCAHJE',
    'RWDIBQQGNFUR',
    'DDAEHLUABPDN',
    'TEOUNKVKEIVV',
    'JDNGEYNQVLAG',
    'TJUIPLECPEMH',
    'LIVBSUPWEVKL',
    'PEFWADAANYDZ',
    'LIWJETUEMWEB',
  ],
  words: ['MAPLE', 'FERN', 'ASPEN', 'ELM', 'MOSS'],
  placements: [
    { word: 'MAPLE', row: 11, column: 8, direction: 'NW' },
    { word: 'FERN', row: 2, column: 11, direction: 'S' },
    { word: 'ASPEN', row: 10, column: 4, direction: 'N' },
    { word: 'ELM', row: 6, column: 8, direction: 'SE' },
    { word: 'MOSS', row: 3, column: 3, direction: 'E' },
  ],
};

const validation = validatePuzzle(WOODLAND_PUZZLE);
if (!validation.valid) {
  throw new Error(`Invalid prebuilt woodland puzzle: ${validation.errors.join(' ')}`);
}

const featuredGeneration = generateWordSearch({
  seed: 42,
  rows: 12,
  columns: 12,
  words: [...WOODLAND_PUZZLE.words, 'CEDAR', 'PINE', 'BIRCH', 'ACORN', 'WILLOW'],
  allowedDirections: WOODLAND_PUZZLE.allowedDirections,
});

if (!featuredGeneration.ok) {
  throw new Error(
    `Unable to generate featured 12×12 woodland puzzle: ${featuredGeneration.message}`,
  );
}

export const WOODLAND_FEATURED_PUZZLE: GeneratedPuzzle = featuredGeneration.puzzle;

const featuredValidation = validatePuzzle(WOODLAND_FEATURED_PUZZLE);
if (!featuredValidation.valid) {
  throw new Error(
    `Invalid featured 12×12 woodland puzzle: ${featuredValidation.errors.join(' ')}`,
  );
}

if (WOODLAND_FEATURED_PUZZLE.id === WOODLAND_PUZZLE.id) {
  throw new Error(
    `Featured 12×12 woodland puzzle must have a distinct id from legacy WOODLAND_PUZZLE (${WOODLAND_PUZZLE.id}).`,
  );
}
