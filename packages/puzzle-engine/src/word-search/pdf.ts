import fontkit from '@pdf-lib/fontkit';
import { LineCapStyle, PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

import { revealSolution } from './gameplay.ts';
import type { Puzzle } from './types.ts';
import { validatePuzzle } from './validate.ts';

export type WordSearchPdfPaper = 'letter' | 'a4';
export type WordSearchPdfProfile = 'standard' | 'large' | 'extra-large';
export type WordSearchPdfErrorCode =
  | 'invalid-puzzle'
  | 'invalid-options'
  | 'layout-overflow'
  | 'invalid-font';

export interface WordSearchPdfPageNumbers {
  readonly puzzle: number;
  readonly answer?: number;
  readonly total: number;
}

export interface WordSearchPdfOptions {
  readonly title: string;
  readonly paper: WordSearchPdfPaper;
  readonly profile: WordSearchPdfProfile;
  readonly fontBytes: Uint8Array;
  readonly pageNumbers?: WordSearchPdfPageNumbers;
  readonly includeAnswers?: boolean;
}

export class WordSearchPdfError extends Error {
  readonly code: WordSearchPdfErrorCode;

  constructor(code: WordSearchPdfErrorCode, message: string) {
    super(message);
    this.name = 'WordSearchPdfError';
    this.code = code;
  }
}

interface PageDimensions {
  readonly width: number;
  readonly height: number;
}

interface ProfileSpec {
  readonly minGridFontSize: number;
  readonly minWordFontSize: number;
  readonly titleFontSize: number;
  readonly subtitleFontSize: number;
  readonly footerFontSize: number;
}

interface PdfLayout {
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly margin: number;
  readonly contentWidth: number;
  readonly titleLines: readonly string[];
  readonly titleFontSize: number;
  readonly titleLineHeight: number;
  readonly titleTopY: number;
  readonly subtitleFontSize: number;
  readonly subtitleY: number;
  readonly headerRuleY: number;
  readonly gridLeft: number;
  readonly gridTop: number;
  readonly gridWidth: number;
  readonly gridHeight: number;
  readonly cellSize: number;
  readonly gridFontSize: number;
  readonly wordListRuleY: number;
  readonly wordListTopY: number;
  readonly wordFontSize: number;
  readonly wordLineHeight: number;
  readonly wordColumns: number;
  readonly wordColumnWidth: number;
  readonly wordColumnGap: number;
  readonly wordBlockLeft: number;
  readonly footerRuleY: number;
  readonly footerTextY: number;
  readonly footerFontSize: number;
}

const PAPER_SIZES: Readonly<Record<WordSearchPdfPaper, PageDimensions>> = {
  letter: { width: 612, height: 792 },
  a4: { width: 595.28, height: 841.89 },
};

const PROFILE_SPECS: Readonly<Record<WordSearchPdfProfile, ProfileSpec>> = {
  standard: {
    minGridFontSize: 14,
    minWordFontSize: 11,
    titleFontSize: 20,
    subtitleFontSize: 10,
    footerFontSize: 9,
  },
  large: {
    minGridFontSize: 18,
    minWordFontSize: 14,
    titleFontSize: 22,
    subtitleFontSize: 11,
    footerFontSize: 10,
  },
  'extra-large': {
    minGridFontSize: 22,
    minWordFontSize: 18,
    titleFontSize: 24,
    subtitleFontSize: 12,
    footerFontSize: 10,
  },
};

const PAGE_MARGIN = 36;
const SECTION_GAP = 16;
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/;
const MIN_TITLE_LENGTH = 1;
const MAX_TITLE_LENGTH = 80;

const COLOR_INK = rgb(0.12, 0.14, 0.13);
const COLOR_MUTED = rgb(0.38, 0.41, 0.39);
const COLOR_RULE = rgb(0.76, 0.78, 0.77);
const COLOR_GRID_BORDER = rgb(0.55, 0.58, 0.56);
const COLOR_ANSWER_PATH = rgb(0.84, 0.89, 0.85);

function isPaper(value: unknown): value is WordSearchPdfPaper {
  return value === 'letter' || value === 'a4';
}

function isProfile(value: unknown): value is WordSearchPdfProfile {
  return value === 'standard' || value === 'large' || value === 'extra-large';
}

function extractPuzzleId(puzzle: Puzzle): string | null {
  const candidate = (puzzle as { readonly id?: unknown }).id;
  if (typeof candidate !== 'string') {
    return null;
  }
  const trimmed = candidate.trim();
  if (trimmed.length === 0 || trimmed.length > 64 || !PRINTABLE_ASCII.test(trimmed)) {
    return null;
  }
  return trimmed;
}

interface NormalizedPageNumbers {
  readonly puzzle: number;
  readonly answer: number | null;
  readonly total: number;
}

function validatePageNumbers(
  value: unknown,
  includeAnswers: boolean,
): NormalizedPageNumbers {
  if (value === undefined) {
    return includeAnswers
      ? { puzzle: 1, answer: 2, total: 2 }
      : { puzzle: 1, answer: null, total: 1 };
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new WordSearchPdfError(
      'invalid-options',
      includeAnswers
        ? 'pageNumbers must be an object with integer puzzle, answer, and total fields.'
        : 'pageNumbers must be an object with integer puzzle and total fields.',
    );
  }

  const record = value as Record<string, unknown>;
  const { puzzle, answer, total } = record;

  if (!includeAnswers) {
    if (answer !== undefined) {
      throw new WordSearchPdfError(
        'invalid-options',
        'pageNumbers.answer must not be provided when includeAnswers is false.',
      );
    }

    if (
      typeof puzzle !== 'number' ||
      typeof total !== 'number' ||
      !Number.isInteger(puzzle) ||
      !Number.isInteger(total)
    ) {
      throw new WordSearchPdfError(
        'invalid-options',
        'pageNumbers.puzzle and pageNumbers.total must be integers.',
      );
    }

    if (puzzle < 1 || total < 1) {
      throw new WordSearchPdfError(
        'invalid-options',
        'pageNumbers values must be at least 1.',
      );
    }

    if (puzzle > total) {
      throw new WordSearchPdfError(
        'invalid-options',
        'pageNumbers.puzzle must not exceed pageNumbers.total.',
      );
    }

    return { puzzle, answer: null, total };
  }

  if (
    typeof puzzle !== 'number' ||
    typeof answer !== 'number' ||
    typeof total !== 'number' ||
    !Number.isInteger(puzzle) ||
    !Number.isInteger(answer) ||
    !Number.isInteger(total)
  ) {
    throw new WordSearchPdfError(
      'invalid-options',
      'pageNumbers.puzzle, pageNumbers.answer, and pageNumbers.total must be integers.',
    );
  }

  if (puzzle < 1 || answer < 1 || total < 1) {
    throw new WordSearchPdfError(
      'invalid-options',
      'pageNumbers values must be at least 1.',
    );
  }

  if (puzzle > total || answer > total) {
    throw new WordSearchPdfError(
      'invalid-options',
      'pageNumbers.puzzle and pageNumbers.answer must not exceed pageNumbers.total.',
    );
  }

  if (puzzle >= answer) {
    throw new WordSearchPdfError(
      'invalid-options',
      'pageNumbers.puzzle must be less than pageNumbers.answer.',
    );
  }

  return { puzzle, answer, total };
}

function validateAndNormalizeOptions(options: unknown): {
  title: string;
  paper: WordSearchPdfPaper;
  profile: WordSearchPdfProfile;
  fontBytes: Uint8Array;
  pageNumbers: NormalizedPageNumbers;
  includeAnswers: boolean;
} {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new WordSearchPdfError('invalid-options', 'PDF options must be a non-null object.');
  }

  const record = options as Record<string, unknown>;

  if (typeof record.title !== 'string') {
    throw new WordSearchPdfError('invalid-options', 'Title must be a string.');
  }

  const trimmedTitle = record.title.trim();
  if (
    trimmedTitle.length < MIN_TITLE_LENGTH ||
    trimmedTitle.length > MAX_TITLE_LENGTH ||
    !PRINTABLE_ASCII.test(trimmedTitle)
  ) {
    throw new WordSearchPdfError(
      'invalid-options',
      'Title must contain 1 to 80 printable ASCII characters after trimming.',
    );
  }

  if (!isPaper(record.paper)) {
    throw new WordSearchPdfError('invalid-options', 'Paper must be "letter" or "a4".');
  }

  if (!isProfile(record.profile)) {
    throw new WordSearchPdfError(
      'invalid-options',
      'Profile must be "standard", "large", or "extra-large".',
    );
  }

  if (record.includeAnswers !== undefined && typeof record.includeAnswers !== 'boolean') {
    throw new WordSearchPdfError('invalid-options', 'includeAnswers must be a boolean.');
  }

  const includeAnswers = record.includeAnswers ?? true;
  const pageNumbers = validatePageNumbers(record.pageNumbers, includeAnswers);

  if (!(record.fontBytes instanceof Uint8Array) || record.fontBytes.byteLength === 0) {
    throw new WordSearchPdfError('invalid-font', 'fontBytes must be a non-empty Uint8Array.');
  }

  return {
    title: trimmedTitle,
    paper: record.paper,
    profile: record.profile,
    fontBytes: record.fontBytes,
    pageNumbers,
    includeAnswers,
  };
}

function wrapTitle(title: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
      throw new WordSearchPdfError(
        'layout-overflow',
        `Title word "${word}" exceeds the available page width.`,
      );
    }

    const candidate = currentLine.length === 0 ? word : `${currentLine} ${word}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
}

function computeLayout(
  puzzle: Puzzle,
  title: string,
  paper: WordSearchPdfPaper,
  profile: WordSearchPdfProfile,
  font: PDFFont,
  puzzleFooter: string,
  answerFooter: string | null,
): PdfLayout {
  const { width: pageWidth, height: pageHeight } = PAPER_SIZES[paper];
  const spec = PROFILE_SPECS[profile];
  const margin = PAGE_MARGIN;
  const contentWidth = pageWidth - margin * 2;

  if (
    font.widthOfTextAtSize(puzzleFooter, spec.footerFontSize) > contentWidth ||
    (answerFooter !== null &&
      font.widthOfTextAtSize(answerFooter, spec.footerFontSize) > contentWidth)
  ) {
    throw new WordSearchPdfError(
      'layout-overflow',
      'Footer text exceeds the available page width.',
    );
  }

  const titleLines = wrapTitle(title, font, spec.titleFontSize, contentWidth);
  const titleLineHeight = spec.titleFontSize * 1.25;
  const titleTopY = pageHeight - margin;
  const titleBlockHeight = titleLines.length * titleLineHeight;
  const subtitleY = titleTopY - titleBlockHeight - spec.subtitleFontSize * 0.9;
  const headerRuleY = subtitleY - 10;

  const footerTextY = margin + spec.footerFontSize;
  const footerRuleY = footerTextY + spec.footerFontSize + 8;

  // Measure word list at the profile's minimum word-list font size.
  const wordFontSize = spec.minWordFontSize;
  const wordLineHeight = wordFontSize * 1.45;
  let maxWordWidth = 0;
  for (const word of puzzle.words) {
    const width = font.widthOfTextAtSize(word, wordFontSize);
    if (width > maxWordWidth) {
      maxWordWidth = width;
    }
  }

  if (maxWordWidth > contentWidth) {
    throw new WordSearchPdfError(
      'layout-overflow',
      'Word list contains a word wider than the printable area.',
    );
  }

  const wordColumnGap = Math.max(16, wordFontSize * 1.2);
  const maxFittingColumns = Math.max(
    1,
    Math.floor((contentWidth + wordColumnGap) / (maxWordWidth + wordColumnGap)),
  );
  const wordColumns = Math.min(puzzle.words.length, maxFittingColumns);
  const wordRows = Math.ceil(puzzle.words.length / wordColumns);
  const wordBlockWidth = wordColumns * maxWordWidth + (wordColumns - 1) * wordColumnGap;
  const wordBlockLeft = margin + (contentWidth - wordBlockWidth) / 2;

  const wordListHeight = wordRows * wordLineHeight;
  const wordListRuleOffset = 10;
  const minWordListBottomY = footerRuleY + SECTION_GAP;
  const minWordListRuleY = minWordListBottomY + wordListHeight + wordListRuleOffset;

  // Compute grid geometry between header rule and word-list rule.
  const availableGridTop = headerRuleY - SECTION_GAP;
  const availableGridBottom = minWordListRuleY + SECTION_GAP;
  const availableGridHeight = availableGridTop - availableGridBottom;
  const availableGridWidth = contentWidth;

  let maxLetterWidth = 0;
  for (const row of puzzle.grid) {
    for (const ch of row) {
      const width = font.widthOfTextAtSize(ch, spec.minGridFontSize);
      if (width > maxLetterWidth) {
        maxLetterWidth = width;
      }
    }
  }

  const minCellSize = Math.max(
    spec.minGridFontSize * 1.35,
    maxLetterWidth + spec.minGridFontSize * 0.4,
  );
  const minGridWidth = puzzle.columns * minCellSize;
  const minGridHeight = puzzle.rows * minCellSize;

  if (availableGridHeight < minGridHeight || availableGridWidth < minGridWidth) {
    throw new WordSearchPdfError(
      'layout-overflow',
      `Puzzle (${puzzle.rows}x${puzzle.columns}, ${puzzle.words.length} words) does not fit on ${paper} at ${profile} profile minima.`,
    );
  }

  const maxFittingCellSize = Math.min(
    availableGridWidth / puzzle.columns,
    availableGridHeight / puzzle.rows,
  );
  const cellSize = Math.min(maxFittingCellSize, minCellSize * 1.85);
  const gridFontSize = Math.max(
    spec.minGridFontSize,
    Math.min(cellSize * 0.62, spec.minGridFontSize * 1.35),
  );

  const gridWidth = puzzle.columns * cellSize;
  const gridHeight = puzzle.rows * cellSize;
  const gridLeft = margin + (contentWidth - gridWidth) / 2;
  const verticalSlack = Math.max(0, availableGridHeight - gridHeight);
  const gridTop = availableGridTop - Math.min(24, verticalSlack / 2);
  const gridBottom = gridTop - gridHeight;
  const wordListRuleY = gridBottom - SECTION_GAP;
  const wordListTopY = wordListRuleY - wordListRuleOffset;

  return {
    pageWidth,
    pageHeight,
    margin,
    contentWidth,
    titleLines,
    titleFontSize: spec.titleFontSize,
    titleLineHeight,
    titleTopY,
    subtitleFontSize: spec.subtitleFontSize,
    subtitleY,
    headerRuleY,
    gridLeft,
    gridTop,
    gridWidth,
    gridHeight,
    cellSize,
    gridFontSize,
    wordListRuleY,
    wordListTopY,
    wordFontSize,
    wordLineHeight,
    wordColumns,
    wordColumnWidth: maxWordWidth,
    wordColumnGap,
    wordBlockLeft,
    footerRuleY,
    footerTextY,
    footerFontSize: spec.footerFontSize,
  };
}

function getCellCenter(layout: PdfLayout, row: number, column: number): { x: number; y: number } {
  return {
    x: layout.gridLeft + (column + 0.5) * layout.cellSize,
    y: layout.gridTop - (row + 0.5) * layout.cellSize,
  };
}

function drawCenteredText(
  page: PDFPage,
  text: string,
  font: PDFFont,
  size: number,
  centerX: number,
  y: number,
  color: ReturnType<typeof rgb>,
): void {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: centerX - width / 2,
    y,
    size,
    font,
    color,
  });
}

function drawSharedChrome(
  page: PDFPage,
  layout: PdfLayout,
  font: PDFFont,
  subtitle: string,
  footer: string,
): void {
  const centerX = layout.pageWidth / 2;

  for (let index = 0; index < layout.titleLines.length; index += 1) {
    const line = layout.titleLines[index];
    if (line === undefined) {
      continue;
    }
    const baselineY = layout.titleTopY - (index + 1) * layout.titleLineHeight + layout.titleFontSize * 0.2;
    drawCenteredText(page, line, font, layout.titleFontSize, centerX, baselineY, COLOR_INK);
  }

  drawCenteredText(page, subtitle, font, layout.subtitleFontSize, centerX, layout.subtitleY, COLOR_MUTED);

  page.drawLine({
    start: { x: layout.margin, y: layout.headerRuleY },
    end: { x: layout.pageWidth - layout.margin, y: layout.headerRuleY },
    thickness: 0.75,
    color: COLOR_RULE,
  });

  page.drawLine({
    start: { x: layout.margin, y: layout.wordListRuleY },
    end: { x: layout.pageWidth - layout.margin, y: layout.wordListRuleY },
    thickness: 0.5,
    color: COLOR_RULE,
  });

  page.drawLine({
    start: { x: layout.margin, y: layout.footerRuleY },
    end: { x: layout.pageWidth - layout.margin, y: layout.footerRuleY },
    thickness: 0.5,
    color: COLOR_RULE,
  });

  drawCenteredText(page, footer, font, layout.footerFontSize, centerX, layout.footerTextY, COLOR_MUTED);
}

function drawGridBorder(page: PDFPage, layout: PdfLayout): void {
  page.drawRectangle({
    x: layout.gridLeft,
    y: layout.gridTop - layout.gridHeight,
    width: layout.gridWidth,
    height: layout.gridHeight,
    borderColor: COLOR_GRID_BORDER,
    borderWidth: 0.75,
  });
}

function drawAnswerPaths(page: PDFPage, puzzle: Puzzle, layout: PdfLayout): void {
  const paths = revealSolution(puzzle);
  const strokeThickness = layout.cellSize * 0.62;

  for (const path of paths) {
    const first = path.cells[0];
    const last = path.cells[path.cells.length - 1];
    if (first === undefined || last === undefined) {
      continue;
    }

    const start = getCellCenter(layout, first.row, first.column);
    const end = getCellCenter(layout, last.row, last.column);

    page.drawLine({
      start,
      end,
      thickness: strokeThickness,
      color: COLOR_ANSWER_PATH,
      opacity: 0.8,
      lineCap: LineCapStyle.Round,
    });
  }
}

function drawGridLetters(page: PDFPage, puzzle: Puzzle, layout: PdfLayout, font: PDFFont): void {
  const capHeight = font.heightAtSize(layout.gridFontSize, { descender: false });

  for (let row = 0; row < puzzle.rows; row += 1) {
    const gridRow = puzzle.grid[row];
    if (gridRow === undefined) {
      continue;
    }

    for (let column = 0; column < puzzle.columns; column += 1) {
      const letter = gridRow[column];
      if (letter === undefined) {
        continue;
      }

      const center = getCellCenter(layout, row, column);
      const letterWidth = font.widthOfTextAtSize(letter, layout.gridFontSize);
      page.drawText(letter, {
        x: center.x - letterWidth / 2,
        y: center.y - capHeight * 0.36,
        size: layout.gridFontSize,
        font,
        color: COLOR_INK,
      });
    }
  }
}

function drawWordList(page: PDFPage, puzzle: Puzzle, layout: PdfLayout, font: PDFFont): void {
  for (let index = 0; index < puzzle.words.length; index += 1) {
    const word = puzzle.words[index];
    if (word === undefined) {
      continue;
    }

    const col = index % layout.wordColumns;
    const row = Math.floor(index / layout.wordColumns);
    const colCenterX =
      layout.wordBlockLeft +
      col * (layout.wordColumnWidth + layout.wordColumnGap) +
      layout.wordColumnWidth / 2;
    const baselineY =
      layout.wordListTopY - (row + 1) * layout.wordLineHeight + layout.wordFontSize * 0.3;

    drawCenteredText(page, word, font, layout.wordFontSize, colCenterX, baselineY, COLOR_INK);
  }
}

export async function renderWordSearchPdf(
  puzzle: Puzzle,
  options: WordSearchPdfOptions,
): Promise<Uint8Array> {
  const validation = validatePuzzle(puzzle);
  if (!validation.valid) {
    throw new WordSearchPdfError(
      'invalid-puzzle',
      validation.errors.join(' ') || 'Puzzle failed validation.',
    );
  }

  const normalized = validateAndNormalizeOptions(options);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  let font: PDFFont;
  try {
    font = await pdfDoc.embedFont(normalized.fontBytes, { subset: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown font error.';
    throw new WordSearchPdfError('invalid-font', `Failed to embed supplied font: ${detail}`);
  }

  const puzzleId = extractPuzzleId(puzzle);
  const idSuffix = puzzleId !== null ? ` | ID: ${puzzleId}` : '';
  const wordSummary = `${puzzle.words.length} ${puzzle.words.length === 1 ? 'word' : 'words'}`;
  const puzzleFooter = `Page ${normalized.pageNumbers.puzzle} of ${normalized.pageNumbers.total} | Puzzle${idSuffix}`;
  const answerFooter =
    normalized.includeAnswers && normalized.pageNumbers.answer !== null
      ? `Page ${normalized.pageNumbers.answer} of ${normalized.pageNumbers.total} | Answer Sheet${idSuffix}`
      : null;

  const layout = computeLayout(
    puzzle,
    normalized.title,
    normalized.paper,
    normalized.profile,
    font,
    puzzleFooter,
    answerFooter,
  );

  pdfDoc.setTitle(normalized.title);
  pdfDoc.setSubject(
    normalized.includeAnswers
      ? 'Word Search Puzzle and Answer Sheet'
      : 'Word Search Puzzle',
  );

  // Page 1: Puzzle
  const puzzlePage = pdfDoc.addPage([layout.pageWidth, layout.pageHeight]);
  drawSharedChrome(
    puzzlePage,
    layout,
    font,
    `Word Search | ${wordSummary}`,
    puzzleFooter,
  );
  drawGridBorder(puzzlePage, layout);
  drawGridLetters(puzzlePage, puzzle, layout, font);
  drawWordList(puzzlePage, puzzle, layout, font);

  if (normalized.includeAnswers && answerFooter !== null) {
    // Page 2: Answer Sheet
    const answerPage = pdfDoc.addPage([layout.pageWidth, layout.pageHeight]);
    drawSharedChrome(
      answerPage,
      layout,
      font,
      `Answer Sheet | ${wordSummary}`,
      answerFooter,
    );
    drawGridBorder(answerPage, layout);
    drawAnswerPaths(answerPage, puzzle, layout);
    drawGridLetters(answerPage, puzzle, layout, font);
    drawWordList(answerPage, puzzle, layout, font);
  }

  return pdfDoc.save();
}
