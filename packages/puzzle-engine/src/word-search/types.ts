export type Direction = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export interface Placement {
  word: string;
  row: number;
  column: number;
  direction: Direction;
}

export interface Puzzle {
  rows: number;
  columns: number;
  allowedDirections: Direction[];
  grid: string[];
  words: string[];
  placements: Placement[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
