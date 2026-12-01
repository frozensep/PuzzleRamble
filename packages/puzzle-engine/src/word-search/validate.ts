import type { Direction, Placement, ValidationResult } from './types.ts';

interface DirectionDelta {
  readonly row: number;
  readonly column: number;
}

const DIRECTION_DELTAS: Readonly<Record<Direction, DirectionDelta>> = {
  N: { row: -1, column: 0 },
  NE: { row: -1, column: 1 },
  E: { row: 0, column: 1 },
  SE: { row: 1, column: 1 },
  S: { row: 1, column: 0 },
  SW: { row: 1, column: -1 },
  W: { row: 0, column: -1 },
  NW: { row: -1, column: -1 },
};

const VALID_DIRECTIONS: ReadonlySet<string> = new Set<Direction>([
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
]);

const ASCII_UPPERCASE_ROW = /^[A-Z]+$/;
const ASCII_UPPERCASE_WORD = /^[A-Z]{2,}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isDirection(value: unknown): value is Direction {
  return typeof value === 'string' && VALID_DIRECTIONS.has(value);
}

function safeReadProperty(
  record: Record<string, unknown>,
  key: string,
  errors: string[],
  label: string,
): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: record[key] };
  } catch {
    errors.push(`Failed to read ${label}.`);
    return { ok: false };
  }
}

function readDenseArray(
  value: unknown,
  label: string,
  errors: string[],
): { ok: true; items: unknown[] } | { ok: false } {
  if (!Array.isArray(value)) {
    errors.push(`${label} must be an array.`);
    return { ok: false };
  }

  let length: number;
  try {
    length = value.length;
  } catch {
    errors.push(`Failed to read ${label}.length.`);
    return { ok: false };
  }

  if (!Number.isSafeInteger(length) || length < 0) {
    errors.push(`${label} has an invalid length.`);
    return { ok: false };
  }

  const items: unknown[] = [];
  for (let index = 0; index < length; index += 1) {
    try {
      if (!Object.prototype.hasOwnProperty.call(value, index)) {
        errors.push(`${label} must not be a sparse array (missing element at index ${index}).`);
        return { ok: false };
      }
      items.push(value[index]);
    } catch {
      errors.push(`Failed to read ${label}[${index}].`);
      return { ok: false };
    }
  }

  return { ok: true, items };
}

function canonicalEndpointsKey(
  startRow: number,
  startColumn: number,
  endRow: number,
  endColumn: number,
): string {
  if (startRow < endRow || (startRow === endRow && startColumn <= endColumn)) {
    return `${startRow},${startColumn}:${endRow},${endColumn}`;
  }
  return `${endRow},${endColumn}:${startRow},${startColumn}`;
}

function findWordPaths(
  grid: readonly string[],
  rows: number,
  columns: number,
  allowedDirections: readonly Direction[],
  word: string,
): Set<string> {
  const paths = new Set<string>();
  const wordLength = word.length;
  const firstChar = word[0];

  for (let row = 0; row < rows; row += 1) {
    const gridRow = grid[row];
    if (gridRow === undefined) {
      continue;
    }

    for (let column = 0; column < columns; column += 1) {
      if (gridRow[column] !== firstChar) {
        continue;
      }

      for (const direction of allowedDirections) {
        const delta = DIRECTION_DELTAS[direction];
        const endRow = row + delta.row * (wordLength - 1);
        const endColumn = column + delta.column * (wordLength - 1);

        if (endRow < 0 || endRow >= rows || endColumn < 0 || endColumn >= columns) {
          continue;
        }

        let matched = true;
        for (let offset = 1; offset < wordLength; offset += 1) {
          const targetRow = grid[row + delta.row * offset];
          if (
            targetRow === undefined ||
            targetRow[column + delta.column * offset] !== word[offset]
          ) {
            matched = false;
            break;
          }
        }

        if (matched) {
          paths.add(canonicalEndpointsKey(row, column, endRow, endColumn));
        }
      }
    }
  }

  return paths;
}

export function validatePuzzle(value: unknown): ValidationResult {
  const errors: string[] = [];

  try {
    if (!isRecord(value)) {
      return { valid: false, errors: ['Puzzle must be a non-null object.'] };
    }

    const rowsRead = safeReadProperty(value, 'rows', errors, 'rows');
    const rows = rowsRead.ok && isPositiveSafeInteger(rowsRead.value) ? rowsRead.value : null;
    if (rowsRead.ok && rows === null) {
      errors.push('rows must be a positive safe integer.');
    }

    const columnsRead = safeReadProperty(value, 'columns', errors, 'columns');
    const columns =
      columnsRead.ok && isPositiveSafeInteger(columnsRead.value) ? columnsRead.value : null;
    if (columnsRead.ok && columns === null) {
      errors.push('columns must be a positive safe integer.');
    }

    const allowedDirections: Direction[] = [];
    const allowedDirectionSet = new Set<Direction>();
    let allowedDirectionsArrayOk = false;

    const directionsRead = safeReadProperty(
      value,
      'allowedDirections',
      errors,
      'allowedDirections',
    );
    if (directionsRead.ok) {
      const parsedDirections = readDenseArray(
        directionsRead.value,
        'allowedDirections',
        errors,
      );
      if (parsedDirections.ok) {
        allowedDirectionsArrayOk = true;
        if (parsedDirections.items.length === 0) {
          errors.push('allowedDirections must be a nonempty array.');
        }
        for (let index = 0; index < parsedDirections.items.length; index += 1) {
          const item = parsedDirections.items[index];
          if (!isDirection(item)) {
            errors.push(`allowedDirections[${index}] must be a valid compass direction.`);
          } else if (allowedDirectionSet.has(item)) {
            errors.push(`Duplicate direction "${item}" in allowedDirections.`);
          } else {
            allowedDirectionSet.add(item);
            allowedDirections.push(item);
          }
        }
      }
    }

    const grid: string[] = [];
    let gridValid = false;

    const gridRead = safeReadProperty(value, 'grid', errors, 'grid');
    if (gridRead.ok) {
      const parsedGrid = readDenseArray(gridRead.value, 'grid', errors);
      if (parsedGrid.ok) {
        let allRowsValid = true;
        if (rows !== null && parsedGrid.items.length !== rows) {
          errors.push(`grid row count (${parsedGrid.items.length}) must equal rows (${rows}).`);
          allRowsValid = false;
        } else if (parsedGrid.items.length === 0) {
          errors.push('grid must not be empty.');
          allRowsValid = false;
        }

        for (let rowIndex = 0; rowIndex < parsedGrid.items.length; rowIndex += 1) {
          const rowValue = parsedGrid.items[rowIndex];
          if (typeof rowValue !== 'string') {
            errors.push(`grid[${rowIndex}] must be a string.`);
            allRowsValid = false;
            continue;
          }

          if (columns !== null && rowValue.length !== columns) {
            errors.push(
              `grid[${rowIndex}] length (${rowValue.length}) must equal columns (${columns}).`,
            );
            allRowsValid = false;
          }

          if (!ASCII_UPPERCASE_ROW.test(rowValue)) {
            errors.push(`grid[${rowIndex}] must contain only ASCII uppercase letters A-Z.`);
            allRowsValid = false;
          }

          grid.push(rowValue);
        }

        gridValid = rows !== null && columns !== null && allRowsValid && grid.length === rows;
      }
    }

    const words: string[] = [];
    const wordSet = new Set<string>();
    let wordsArrayOk = false;

    const wordsRead = safeReadProperty(value, 'words', errors, 'words');
    if (wordsRead.ok) {
      const parsedWords = readDenseArray(wordsRead.value, 'words', errors);
      if (parsedWords.ok) {
        wordsArrayOk = true;
        if (parsedWords.items.length === 0) {
          errors.push('words must be a nonempty array.');
        }
        for (let index = 0; index < parsedWords.items.length; index += 1) {
          const item = parsedWords.items[index];
          if (typeof item !== 'string') {
            errors.push(`words[${index}] must be a string.`);
          } else if (!ASCII_UPPERCASE_WORD.test(item)) {
            errors.push(
              `words[${index}] must be at least 2 ASCII uppercase letters A-Z.`,
            );
          } else if (wordSet.has(item)) {
            errors.push(`Duplicate word "${item}" in words.`);
          } else {
            wordSet.add(item);
            words.push(item);
          }
        }
      }
    }

    const placementsByWord = new Map<string, Placement>();
    const seenPlacementWords = new Set<string>();

    const placementsRead = safeReadProperty(value, 'placements', errors, 'placements');
    if (placementsRead.ok) {
      const parsedPlacements = readDenseArray(placementsRead.value, 'placements', errors);
      if (parsedPlacements.ok) {
        for (let index = 0; index < parsedPlacements.items.length; index += 1) {
          const item = parsedPlacements.items[index];
          if (!isRecord(item)) {
            errors.push(`placements[${index}] must be a non-null object.`);
            continue;
          }

          const wordRead = safeReadProperty(item, 'word', errors, `placements[${index}].word`);
          const rowRead = safeReadProperty(item, 'row', errors, `placements[${index}].row`);
          const columnRead = safeReadProperty(
            item,
            'column',
            errors,
            `placements[${index}].column`,
          );
          const directionRead = safeReadProperty(
            item,
            'direction',
            errors,
            `placements[${index}].direction`,
          );

          let placementWord: string | null = null;
          if (wordRead.ok) {
            if (typeof wordRead.value !== 'string') {
              errors.push(`placements[${index}].word must be a string.`);
            } else if (!ASCII_UPPERCASE_WORD.test(wordRead.value)) {
              errors.push(
                `placements[${index}].word must be at least 2 ASCII uppercase letters A-Z.`,
              );
            } else {
              placementWord = wordRead.value;
              if (wordsArrayOk && !wordSet.has(placementWord)) {
                errors.push(
                  `placements[${index}].word "${placementWord}" is not present in words.`,
                );
              }
              if (seenPlacementWords.has(placementWord)) {
                errors.push(`Duplicate placement for word "${placementWord}".`);
              } else {
                seenPlacementWords.add(placementWord);
              }
            }
          }

          let placementRow: number | null = null;
          if (rowRead.ok) {
            if (!isNonNegativeSafeInteger(rowRead.value)) {
              errors.push(`placements[${index}].row must be a non-negative safe integer.`);
            } else if (rows !== null && rowRead.value >= rows) {
              errors.push(
                `placements[${index}].row (${rowRead.value}) is out of bounds for ${rows} rows.`,
              );
            } else {
              placementRow = rowRead.value;
            }
          }

          let placementColumn: number | null = null;
          if (columnRead.ok) {
            if (!isNonNegativeSafeInteger(columnRead.value)) {
              errors.push(`placements[${index}].column must be a non-negative safe integer.`);
            } else if (columns !== null && columnRead.value >= columns) {
              errors.push(
                `placements[${index}].column (${columnRead.value}) is out of bounds for ${columns} columns.`,
              );
            } else {
              placementColumn = columnRead.value;
            }
          }

          let placementDirection: Direction | null = null;
          if (directionRead.ok) {
            if (!isDirection(directionRead.value)) {
              errors.push(`placements[${index}].direction must be a valid compass direction.`);
            } else if (allowedDirectionsArrayOk && !allowedDirectionSet.has(directionRead.value)) {
              errors.push(
                `placements[${index}].direction "${directionRead.value}" is not in allowedDirections.`,
              );
            } else {
              placementDirection = directionRead.value;
            }
          }

          if (
            placementWord !== null &&
            placementRow !== null &&
            placementColumn !== null &&
            placementDirection !== null
          ) {
            const placement: Placement = {
              word: placementWord,
              row: placementRow,
              column: placementColumn,
              direction: placementDirection,
            };

            if (!placementsByWord.has(placementWord)) {
              placementsByWord.set(placementWord, placement);
            }

            if (gridValid && rows !== null && columns !== null) {
              const delta = DIRECTION_DELTAS[placementDirection];
              const endRow = placementRow + delta.row * (placementWord.length - 1);
              const endColumn = placementColumn + delta.column * (placementWord.length - 1);

              if (endRow < 0 || endRow >= rows || endColumn < 0 || endColumn >= columns) {
                errors.push(
                  `Placement for "${placementWord}" extends outside grid bounds.`,
                );
              } else {
                for (let offset = 0; offset < placementWord.length; offset += 1) {
                  const targetRowIndex = placementRow + delta.row * offset;
                  const targetColumnIndex = placementColumn + delta.column * offset;
                  const targetRow = grid[targetRowIndex];
                  if (
                    targetRow === undefined ||
                    targetRow[targetColumnIndex] !== placementWord[offset]
                  ) {
                    errors.push(
                      `Placement for "${placementWord}" does not match grid at (${targetRowIndex}, ${targetColumnIndex}).`,
                    );
                    break;
                  }
                }
              }
            }
          }
        }

        for (const word of words) {
          if (!seenPlacementWords.has(word)) {
            errors.push(`Missing placement for word "${word}".`);
          }
        }
      }
    }

    if (gridValid && rows !== null && columns !== null && allowedDirections.length > 0) {
      for (const word of words) {
        const paths = findWordPaths(grid, rows, columns, allowedDirections, word);

        if (paths.size === 0) {
          errors.push(`Word "${word}" was not found in the grid within allowed directions.`);
        } else if (paths.size > 1) {
          errors.push(
            `Word "${word}" appears ${paths.size} times in the grid within allowed directions; expected exactly 1.`,
          );
        } else {
          const placement = placementsByWord.get(word);
          if (placement !== undefined) {
            const delta = DIRECTION_DELTAS[placement.direction];
            const endRow = placement.row + delta.row * (word.length - 1);
            const endColumn = placement.column + delta.column * (word.length - 1);
            const placementKey = canonicalEndpointsKey(
              placement.row,
              placement.column,
              endRow,
              endColumn,
            );
            if (!paths.has(placementKey)) {
              errors.push(
                `Placement for "${word}" does not match the unique scanned path in the grid.`,
              );
            }
          }
        }
      }
    }
  } catch {
    errors.push('Unexpected error while validating corrupt puzzle input.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
