import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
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
