import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

import { PDFDocument } from 'pdf-lib';

import {
  renderWordSearchPdf,
  WordSearchPdfError,
  type WordSearchPdfPaper,
  type WordSearchPdfProfile,
} from '../src/word-search/pdf.ts';
import type { Puzzle } from '../src/word-search/types.ts';

function loadBundledFontBytes(): Uint8Array {
  const assetsDir = new URL('../assets/', import.meta.url);
  const fontFile = readdirSync(assetsDir).find((name) => name.toLowerCase().endsWith('.ttf'));
  assert.ok(fontFile, 'Expected a .ttf font file in packages/puzzle-engine/assets');
  const raw = readFileSync(new URL(fontFile, assetsDir));
  return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
}

function createWoodlandPuzzle(): Puzzle & { id: string } {
  return {
    id: 'ws-v1-ed2db320c42b34ed',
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
}

function createLargeGridPuzzle(): Puzzle {
  const rows = 20;
  const columns = 20;
  const grid = Array.from({ length: rows }, () => 'Q'.repeat(columns));
  grid[0] = `CAT${'Q'.repeat(columns - 3)}`;
  return {
    rows,
    columns,
    allowedDirections: ['E'],
    grid,
    words: ['CAT'],
    placements: [{ word: 'CAT', row: 0, column: 0, direction: 'E' }],
  };
}

const FONT_BYTES = loadBundledFontBytes();

const EXPECTED_DIMENSIONS: Record<WordSearchPdfPaper, { width: number; height: number }> = {
  letter: { width: 612, height: 792 },
  a4: { width: 595.28, height: 841.89 },
};

const PAPERS: readonly WordSearchPdfPaper[] = ['letter', 'a4'];
const PROFILES: readonly WordSearchPdfProfile[] = ['standard', 'large', 'extra-large'];

for (const paper of PAPERS) {
  for (const profile of PROFILES) {
    test(`renders a two-page PDF for ${paper} / ${profile}`, async () => {
      const puzzle = createWoodlandPuzzle();
      const bytes = await renderWordSearchPdf(puzzle, {
        title: '  Woodland Word Search  ',
        paper,
        profile,
        fontBytes: FONT_BYTES,
      });

      assert.ok(bytes instanceof Uint8Array);
      assert.equal(new TextDecoder().decode(bytes.subarray(0, 5)), '%PDF-');

      const doc = await PDFDocument.load(bytes);
      assert.equal(doc.getPageCount(), 2);

      const expected = EXPECTED_DIMENSIONS[paper];
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        assert.ok(Math.abs(width - expected.width) < 0.05, `Expected width ${expected.width}, got ${width}`);
        assert.ok(Math.abs(height - expected.height) < 0.05, `Expected height ${expected.height}, got ${height}`);
      }
    });
  }
}

test('rejects an invalid puzzle with invalid-puzzle', async () => {
  const invalidPuzzle = {
    ...createWoodlandPuzzle(),
    words: ['NOTINTHEGRID'],
  };

  await assert.rejects(
    () =>
      renderWordSearchPdf(invalidPuzzle, {
        title: 'Woodland Word Search',
        paper: 'letter',
        profile: 'standard',
        fontBytes: FONT_BYTES,
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'invalid-puzzle',
  );
});

test('rejects invalid titles, paper sizes, and profiles with invalid-options', async () => {
  const puzzle = createWoodlandPuzzle();

  const badOptionCases = [
    { title: '   ', paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'A'.repeat(81), paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland\nSearch', paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland — Search', paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland', paper: 'legal', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland', paper: 'letter', profile: 'jumbo', fontBytes: FONT_BYTES },
  ];

  for (const badOptions of badOptionCases) {
    await assert.rejects(
      () => renderWordSearchPdf(puzzle, badOptions as never),
      (error: unknown) =>
        error instanceof WordSearchPdfError && error.code === 'invalid-options',
    );
  }
});

test('rejects empty or corrupt font bytes with invalid-font', async () => {
  const puzzle = createWoodlandPuzzle();

  await assert.rejects(
    () =>
      renderWordSearchPdf(puzzle, {
        title: 'Woodland Word Search',
        paper: 'letter',
        profile: 'standard',
        fontBytes: new Uint8Array(0),
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'invalid-font',
  );

  await assert.rejects(
    () =>
      renderWordSearchPdf(puzzle, {
        title: 'Woodland Word Search',
        paper: 'letter',
        profile: 'standard',
        fontBytes: new TextEncoder().encode('not-a-real-ttf-font'),
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'invalid-font',
  );
});

test('rejects out-of-range grid fit with layout-overflow', async () => {
  const largePuzzle = createLargeGridPuzzle();

  await assert.rejects(
    () =>
      renderWordSearchPdf(largePuzzle, {
        title: 'Oversized Grid',
        paper: 'a4',
        profile: 'extra-large',
        fontBytes: FONT_BYTES,
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'layout-overflow',
  );
});

test('rejects overflowing footer id on A4 extra-large with layout-overflow', async () => {
  const puzzleWithWideId = {
    ...createWoodlandPuzzle(),
    id: 'W'.repeat(64),
  };

  await assert.rejects(
    () =>
      renderWordSearchPdf(puzzleWithWideId, {
        title: 'Woodland Word Search',
        paper: 'a4',
        profile: 'extra-large',
        fontBytes: FONT_BYTES,
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'layout-overflow',
  );
});
