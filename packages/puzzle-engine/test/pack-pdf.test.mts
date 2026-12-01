import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

import { PDFDocument } from 'pdf-lib';

import {
  renderWordSearchPackPdf,
  type WordSearchPackItem,
} from '../src/word-search/pack-pdf.ts';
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

function createSamplePuzzle(id: string): Puzzle & { id: string } {
  return {
    id,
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

function createPackItems(count: number): WordSearchPackItem[] {
  return Array.from({ length: count }, (_, index) => ({
    title: `Woodland Trail ${index + 1}`,
    puzzle: createSamplePuzzle(`ws-v1-pack-${index + 1}`),
  }));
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
    test(`renders a 3-puzzle pack PDF with 6 pages, dimensions, and metadata for ${paper} / ${profile}`, async () => {
      const items = createPackItems(3);
      const bytes = await renderWordSearchPackPdf(items, {
        title: '  Woodland Starter Pack  ',
        paper,
        profile,
        fontBytes: FONT_BYTES,
      });

      assert.ok(bytes instanceof Uint8Array);
      assert.equal(new TextDecoder().decode(bytes.subarray(0, 5)), '%PDF-');

      const doc = await PDFDocument.load(bytes);
      assert.equal(doc.getPageCount(), 6);
      assert.equal(doc.getTitle(), 'Woodland Starter Pack');

      const expected = EXPECTED_DIMENSIONS[paper];
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        assert.ok(
          Math.abs(width - expected.width) < 0.05,
          `Expected width ${expected.width}, got ${width}`,
        );
        assert.ok(
          Math.abs(height - expected.height) < 0.05,
          `Expected height ${expected.height}, got ${height}`,
        );
      }
    });
  }
}

test('rejects out-of-range pack item counts and non-array items with invalid-options', async () => {
  const invalidItemLists: unknown[] = [
    null,
    undefined,
    'not-an-array',
    [],
    createPackItems(1),
    createPackItems(11),
    [createPackItems(1)[0], null],
  ];

  for (const badItems of invalidItemLists) {
    await assert.rejects(
      () =>
        renderWordSearchPackPdf(badItems as never, {
          title: 'Woodland Pack',
          paper: 'letter',
          profile: 'standard',
          fontBytes: FONT_BYTES,
        }),
      (error: unknown) =>
        error instanceof WordSearchPdfError && error.code === 'invalid-options',
    );
  }
});

test('rejects malformed pack options with invalid-options and empty fontBytes with invalid-font', async () => {
  const items = createPackItems(2);

  const badOptionsCases: unknown[] = [
    null,
    [],
    { title: '   ', paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'A'.repeat(81), paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland — Pack', paper: 'letter', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland Pack', paper: 'legal', profile: 'standard', fontBytes: FONT_BYTES },
    { title: 'Woodland Pack', paper: 'letter', profile: 'jumbo', fontBytes: FONT_BYTES },
  ];

  for (const badOptions of badOptionsCases) {
    await assert.rejects(
      () => renderWordSearchPackPdf(items, badOptions as never),
      (error: unknown) =>
        error instanceof WordSearchPdfError && error.code === 'invalid-options',
    );
  }

  await assert.rejects(
    () =>
      renderWordSearchPackPdf(items, {
        title: 'Woodland Pack',
        paper: 'letter',
        profile: 'standard',
        fontBytes: new Uint8Array(0),
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'invalid-font',
  );
});

test('rejects invalid pageNumbers on renderWordSearchPdf with invalid-options', async () => {
  const puzzle = createSamplePuzzle('ws-v1-page-num-test');

  const badPageNumberCases: unknown[] = [
    null,
    [],
    '1/2',
    { puzzle: 1.5, answer: 2, total: 2 },
    { puzzle: 1, answer: 2.5, total: 3 },
    { puzzle: 1, answer: 2, total: 2.5 },
    { puzzle: Number.NaN, answer: 2, total: 2 },
    { puzzle: 0, answer: 2, total: 2 },
    { puzzle: 1, answer: 0, total: 2 },
    { puzzle: 1, answer: 2, total: 0 },
    { puzzle: -1, answer: 2, total: 2 },
    { puzzle: 1, answer: 7, total: 6 },
    { puzzle: 7, answer: 8, total: 6 },
    { puzzle: 2, answer: 2, total: 4 },
    { puzzle: 3, answer: 2, total: 4 },
  ];

  for (const pageNumbers of badPageNumberCases) {
    await assert.rejects(
      () =>
        renderWordSearchPdf(puzzle, {
          title: 'Woodland Word Search',
          paper: 'letter',
          profile: 'standard',
          fontBytes: FONT_BYTES,
          pageNumbers: pageNumbers as never,
        }),
      (error: unknown) =>
        error instanceof WordSearchPdfError && error.code === 'invalid-options',
    );
  }
});

test('accepts valid custom pageNumbers on renderWordSearchPdf', async () => {
  const puzzle = createSamplePuzzle('ws-v1-custom-page-num');
  const bytes = await renderWordSearchPdf(puzzle, {
    title: 'Woodland Word Search',
    paper: 'letter',
    profile: 'standard',
    fontBytes: FONT_BYTES,
    pageNumbers: { puzzle: 2, answer: 5, total: 6 },
  });

  const doc = await PDFDocument.load(bytes);
  assert.equal(doc.getPageCount(), 2);
});

test('rejects a pack containing an invalid puzzle with invalid-puzzle', async () => {
  const items = createPackItems(2);
  const badItems: WordSearchPackItem[] = [
    items[0]!,
    {
      title: 'Broken Puzzle',
      puzzle: {
        ...createSamplePuzzle('ws-v1-broken'),
        words: ['NOTINTHEGRID'],
      },
    },
  ];

  await assert.rejects(
    () =>
      renderWordSearchPackPdf(badItems, {
        title: 'Woodland Pack',
        paper: 'letter',
        profile: 'standard',
        fontBytes: FONT_BYTES,
      }),
    (error: unknown) =>
      error instanceof WordSearchPdfError && error.code === 'invalid-puzzle',
  );
});


test('omits answer pages from a custom pack when requested', async () => {
  for (const count of [2, 3]) {
    const bytes = await renderWordSearchPackPdf(createPackItems(count), {
      title: 'Custom Pack',
      paper: 'letter',
      profile: 'standard',
      fontBytes: FONT_BYTES,
      includeAnswers: false,
    });
    const doc = await PDFDocument.load(bytes);
    assert.equal(doc.getPageCount(), count);
    assert.equal(doc.getSubject(), 'Word Search Puzzle Pack');
  }
});

test('rejects a non-boolean includeAnswers option', async () => {
  const items = createPackItems(2);
  const options = {
    title: 'Custom Pack',
    paper: 'letter' as const,
    profile: 'standard' as const,
    fontBytes: FONT_BYTES,
    includeAnswers: 'false' as unknown as boolean,
  };
  const invalidOptions = (error: unknown) =>
    error instanceof WordSearchPdfError && error.code === 'invalid-options';
  await assert.rejects(() => renderWordSearchPackPdf(items, options), invalidOptions);
  await assert.rejects(() => renderWordSearchPdf(items[0].puzzle, options), invalidOptions);
});
