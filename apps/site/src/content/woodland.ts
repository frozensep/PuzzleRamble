import {
  generateWordSearch,
  type GeneratedPuzzle,
} from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import { validatePuzzle } from '../../../../packages/puzzle-engine/src/word-search/validate.ts';

export const WOODLAND_PUZZLE: GeneratedPuzzle = {
  id: 'ws-v1-ed2db320c42b34ed',
  seed: 42,
  generatorVersion: 1,
  rows: 7,
  columns: 7,
  allowedDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  grid: [
    'FERNXGH',
    'UFBTHIN',
    'MAPLEEP',
    'UCHHPGM',
    'MMMSWAO',
    'TLACBZS',
    'EPNIDAS',
  ],
  words: ['MAPLE', 'FERN', 'ASPEN', 'ELM', 'MOSS'],
  placements: [
    { word: 'MAPLE', row: 2, column: 0, direction: 'E' },
    { word: 'FERN', row: 0, column: 0, direction: 'E' },
    { word: 'ASPEN', row: 5, column: 2, direction: 'NE' },
    { word: 'ELM', row: 6, column: 0, direction: 'NE' },
    { word: 'MOSS', row: 3, column: 6, direction: 'S' },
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
