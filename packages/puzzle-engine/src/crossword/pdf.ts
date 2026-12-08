import {
  PDFDocument,
  PageSizes,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';

import { parseCrossword, type CrosswordEntry, type CrosswordPuzzle } from './puzzle.ts';

export type CrosswordPdfPaper = 'letter' | 'a4';
export type CrosswordPdfErrorCode =
  | 'invalid-puzzle'
  | 'invalid-options'
  | 'layout-overflow';

export class CrosswordPdfError extends Error {
  readonly code: CrosswordPdfErrorCode;

  constructor(code: CrosswordPdfErrorCode, message: string) {
    super(message);
    this.name = 'CrosswordPdfError';
    this.code = code;
  }
}

interface NormalizedCrossword {
  readonly id: string;
  readonly title: string;
  readonly grid: readonly string[];
  readonly across: readonly CrosswordEntry[];
  readonly down: readonly CrosswordEntry[];
  readonly startNumbers: ReadonlyMap<number, number>;
}

interface WrappedClueItem {
  readonly numberLabel: string;
  readonly lines: readonly string[];
}

interface ClueColumnLayout {
  readonly heading: string;
  readonly items: readonly WrappedClueItem[];
  readonly numberIndent: number;
  readonly height: number;
}

interface CrosswordPdfLayout {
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
  readonly numberFontSize: number;
  readonly letterFontSize: number;
  readonly cluesTopY: number;
  readonly clueHeadingSize: number;
  readonly clueFontSize: number;
  readonly clueLineHeight: number;
  readonly clueItemGap: number;
  readonly clueColumnWidth: number;
  readonly clueColumnGap: number;
  readonly acrossColumn: ClueColumnLayout;
  readonly downColumn: ClueColumnLayout;
  readonly footerRuleY: number;
  readonly footerTextY: number;
  readonly footerFontSize: number;
}

interface ClueTypographyCandidate {
  readonly clueHeadingSize: number;
  readonly clueFontSize: number;
  readonly clueLineHeight: number;
  readonly clueItemGap: number;
}

const PAGE_MARGIN = 36;
const TITLE_FONT_SIZE = 18;
const TITLE_LINE_HEIGHT = 22;
const MAX_TITLE_LINES = 2;
const SUBTITLE_FONT_SIZE = 10.5;
const FOOTER_FONT_SIZE = 9;
const GRID_TOP_GAP = 18;
const CLUE_TOP_GAP = 20;
const CLUE_COLUMN_GAP = 24;
const FOOTER_TOP_GAP = 14;
const MIN_CELL_SIZE = 24;
const MAX_CELL_SIZE = 34;


const PAPER_DIMENSIONS: Readonly<Record<CrosswordPdfPaper, readonly [number, number]>> = {
  letter: PageSizes.Letter,
  a4: PageSizes.A4,
};

const CLUE_TYPOGRAPHY_CANDIDATES: readonly ClueTypographyCandidate[] = [
  { clueHeadingSize: 11, clueFontSize: 10, clueLineHeight: 13.5, clueItemGap: 4.5 },
  { clueHeadingSize: 10.5, clueFontSize: 9.5, clueLineHeight: 12.75, clueItemGap: 4 },
  { clueHeadingSize: 10, clueFontSize: 9, clueLineHeight: 12, clueItemGap: 3.5 },
  { clueHeadingSize: 9.5, clueFontSize: 8.5, clueLineHeight: 11.25, clueItemGap: 3 },
];

const COLOR_BLACK = rgb(0, 0, 0);
const COLOR_MUTED = rgb(0.28, 0.28, 0.28);
const COLOR_RULE = rgb(0.62, 0.62, 0.62);

function isPaper(value: unknown): value is CrosswordPdfPaper {
  return value === 'letter' || value === 'a4';
}

function isBlockChar(char: string): boolean {
  return char === '#';
}

function validateAndNormalizePuzzle(puzzle: CrosswordPuzzle): NormalizedCrossword {
  let canonical: CrosswordPuzzle;
  try {
    canonical = parseCrossword({
      id: puzzle?.id,
      title: puzzle?.title,
      grid: puzzle?.grid,
      clues: puzzle?.entries,
    });
  } catch (error) {
    throw new CrosswordPdfError(
      'invalid-puzzle',
      error instanceof Error ? error.message : 'Invalid crossword puzzle.',
    );
  }

  const startNumbers = new Map<number, number>();
  for (const entry of canonical.entries) {
    const start = entry.cells[0];
    if (start !== undefined) startNumbers.set(start, entry.number);
  }

  return {
    id: canonical.id,
    title: canonical.title,
    grid: canonical.grid,
    across: canonical.entries.filter((entry) => entry.direction === 'across'),
    down: canonical.entries.filter((entry) => entry.direction === 'down'),
    startNumbers,
  };
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
  contextLabel: string,
): string[] {
  if (maxWidth <= 0) {
    throw new CrosswordPdfError(
      'layout-overflow',
      `${contextLabel} has no available horizontal width.`,
    );
  }

  const words = text.split(/\s+/).filter((token) => token.length > 0);
  if (words.length === 0) {
    throw new CrosswordPdfError('invalid-puzzle', `${contextLabel} must not be empty.`);
  }

  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
      throw new CrosswordPdfError(
        'layout-overflow',
        `${contextLabel} token "${word}" exceeds available width.`,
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

function measureClueColumn(
  heading: string,
  entries: readonly CrosswordEntry[],
  regularFont: PDFFont,
  boldFont: PDFFont,
  columnWidth: number,
  candidate: ClueTypographyCandidate,
): ClueColumnLayout {
  let maxNumberWidth = 0;
  for (const entry of entries) {
    const label = `${entry.number}.`;
    const labelWidth = boldFont.widthOfTextAtSize(label, candidate.clueFontSize);
    if (labelWidth > maxNumberWidth) {
      maxNumberWidth = labelWidth;
    }
  }

  const numberIndent = maxNumberWidth + 5;
  const textMaxWidth = columnWidth - numberIndent;
  if (textMaxWidth <= 0) {
    throw new CrosswordPdfError(
      'layout-overflow',
      `${heading} clue column is too narrow for clue text.`,
    );
  }

  const headingHeight = candidate.clueHeadingSize + 10;
  const items: WrappedClueItem[] = [];
  let itemsHeight = 0;

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (entry === undefined) {
      continue;
    }

    const lines = wrapTextLines(
      entry.text,
      regularFont,
      candidate.clueFontSize,
      textMaxWidth,
      `${heading} clue ${entry.number}`,
    );

    items.push({
      numberLabel: `${entry.number}.`,
      lines,
    });

    itemsHeight += lines.length * candidate.clueLineHeight;
    if (index < entries.length - 1) {
      itemsHeight += candidate.clueItemGap;
    }
  }

  return {
    heading,
    items,
    numberIndent,
    height: headingHeight + itemsHeight,
  };
}

function computeLayout(
  puzzle: NormalizedCrossword,
  paper: CrosswordPdfPaper,
  regularFont: PDFFont,
  boldFont: PDFFont,
  page1Subtitle: string,
  page2Heading: string,
  page1Footer: string,
  page2Footer: string,
): CrosswordPdfLayout {
  const size = puzzle.grid.length;
  const [pageWidth, pageHeight] = PAPER_DIMENSIONS[paper];
  const margin = PAGE_MARGIN;
  const contentWidth = pageWidth - margin * 2;

  if (
    regularFont.widthOfTextAtSize(page1Subtitle, SUBTITLE_FONT_SIZE) > contentWidth ||
    boldFont.widthOfTextAtSize(page2Heading, SUBTITLE_FONT_SIZE) > contentWidth
  ) {
    throw new CrosswordPdfError(
      'layout-overflow',
      'Header subtitle exceeds available page width.',
    );
  }

  if (
    regularFont.widthOfTextAtSize(page1Footer, FOOTER_FONT_SIZE) > contentWidth ||
    regularFont.widthOfTextAtSize(page2Footer, FOOTER_FONT_SIZE) > contentWidth
  ) {
    throw new CrosswordPdfError(
      'layout-overflow',
      'Footer text exceeds available page width.',
    );
  }

  const titleLines = wrapTextLines(
    puzzle.title,
    boldFont,
    TITLE_FONT_SIZE,
    contentWidth,
    'Puzzle title',
  );
  if (titleLines.length > MAX_TITLE_LINES) {
    throw new CrosswordPdfError(
      'layout-overflow',
      `Puzzle title wraps to ${titleLines.length} lines, exceeding maximum of ${MAX_TITLE_LINES}.`,
    );
  }

  const titleTopY = pageHeight - margin;
  const titleBlockHeight = titleLines.length * TITLE_LINE_HEIGHT;
  const subtitleY = titleTopY - titleBlockHeight - SUBTITLE_FONT_SIZE * 1.1;
  const headerRuleY = subtitleY - 10;

  const footerTextY = margin + 4;
  const footerRuleY = footerTextY + FOOTER_FONT_SIZE + 6;
  const cluesMinBottomY = footerRuleY + FOOTER_TOP_GAP;

  const clueColumnWidth = (contentWidth - CLUE_COLUMN_GAP) / 2;
  const availableBodyHeight = headerRuleY - GRID_TOP_GAP - cluesMinBottomY;

  let chosenCandidate: ClueTypographyCandidate | null = null;
  let chosenAcross: ClueColumnLayout | null = null;
  let chosenDown: ClueColumnLayout | null = null;
  let chosenCellSize = 0;
  let lastLayoutError: CrosswordPdfError | null = null;

  for (const candidate of CLUE_TYPOGRAPHY_CANDIDATES) {
    let acrossColumn: ClueColumnLayout;
    let downColumn: ClueColumnLayout;
    try {
      acrossColumn = measureClueColumn(
        'ACROSS',
        puzzle.across,
        regularFont,
        boldFont,
        clueColumnWidth,
        candidate,
      );
      downColumn = measureClueColumn(
        'DOWN',
        puzzle.down,
        regularFont,
        boldFont,
        clueColumnWidth,
        candidate,
      );
    } catch (error) {
      if (error instanceof CrosswordPdfError && error.code === 'layout-overflow') {
        lastLayoutError = error;
        continue;
      }
      throw error;
    }

    const clueBlockHeight = Math.max(acrossColumn.height, downColumn.height);
    const maxGridHeight = availableBodyHeight - CLUE_TOP_GAP - clueBlockHeight;
    const maxCellFromHeight = maxGridHeight / size;
    const maxCellFromWidth = contentWidth / size;
    const cellSize = Math.min(MAX_CELL_SIZE, maxCellFromHeight, maxCellFromWidth);

    if (cellSize >= MIN_CELL_SIZE) {
      chosenCandidate = candidate;
      chosenAcross = acrossColumn;
      chosenDown = downColumn;
      chosenCellSize = cellSize;
      break;
    }
  }

  if (chosenCandidate === null || chosenAcross === null || chosenDown === null) {
    if (lastLayoutError !== null) {
      throw lastLayoutError;
    }
    throw new CrosswordPdfError(
      'layout-overflow',
      `Crossword puzzle "${puzzle.id}" and clue lists do not fit on ${paper} without clipping.`,
    );
  }

  const gridWidth = size * chosenCellSize;
  const gridHeight = size * chosenCellSize;
  const gridLeft = margin + (contentWidth - gridWidth) / 2;
  const gridTop = headerRuleY - GRID_TOP_GAP;
  const cluesTopY = gridTop - gridHeight - CLUE_TOP_GAP;

  const numberFontSize = Math.max(6.5, Math.min(8, chosenCellSize * 0.24));
  const letterFontSize = Math.max(12, Math.min(18, chosenCellSize * 0.5));

  return {
    pageWidth,
    pageHeight,
    margin,
    contentWidth,
    titleLines,
    titleFontSize: TITLE_FONT_SIZE,
    titleLineHeight: TITLE_LINE_HEIGHT,
    titleTopY,
    subtitleFontSize: SUBTITLE_FONT_SIZE,
    subtitleY,
    headerRuleY,
    gridLeft,
    gridTop,
    gridWidth,
    gridHeight,
    cellSize: chosenCellSize,
    numberFontSize,
    letterFontSize,
    cluesTopY,
    clueHeadingSize: chosenCandidate.clueHeadingSize,
    clueFontSize: chosenCandidate.clueFontSize,
    clueLineHeight: chosenCandidate.clueLineHeight,
    clueItemGap: chosenCandidate.clueItemGap,
    clueColumnWidth,
    clueColumnGap: CLUE_COLUMN_GAP,
    acrossColumn: chosenAcross,
    downColumn: chosenDown,
    footerRuleY,
    footerTextY,
    footerFontSize: FOOTER_FONT_SIZE,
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

function drawPageChrome(
  page: PDFPage,
  layout: CrosswordPdfLayout,
  regularFont: PDFFont,
  boldFont: PDFFont,
  subtitle: string,
  subtitleBold: boolean,
  footer: string,
): void {
  const centerX = layout.pageWidth / 2;

  for (let index = 0; index < layout.titleLines.length; index += 1) {
    const line = layout.titleLines[index];
    if (line === undefined) {
      continue;
    }
    const baselineY =
      layout.titleTopY - (index + 1) * layout.titleLineHeight + layout.titleFontSize * 0.22;
    drawCenteredText(page, line, boldFont, layout.titleFontSize, centerX, baselineY, COLOR_BLACK);
  }

  drawCenteredText(
    page,
    subtitle,
    subtitleBold ? boldFont : regularFont,
    layout.subtitleFontSize,
    centerX,
    layout.subtitleY,
    subtitleBold ? COLOR_BLACK : COLOR_MUTED,
  );

  page.drawLine({
    start: { x: layout.margin, y: layout.headerRuleY },
    end: { x: layout.pageWidth - layout.margin, y: layout.headerRuleY },
    thickness: 0.75,
    color: COLOR_RULE,
  });

  page.drawLine({
    start: { x: layout.margin, y: layout.footerRuleY },
    end: { x: layout.pageWidth - layout.margin, y: layout.footerRuleY },
    thickness: 0.5,
    color: COLOR_RULE,
  });

  drawCenteredText(
    page,
    footer,
    regularFont,
    layout.footerFontSize,
    centerX,
    layout.footerTextY,
    COLOR_MUTED,
  );
}

function drawCrosswordGrid(
  page: PDFPage,
  puzzle: NormalizedCrossword,
  layout: CrosswordPdfLayout,
  regularFont: PDFFont,
  boldFont: PDFFont,
  showAnswers: boolean,
): void {
  const size = puzzle.grid.length;
  const numberCapHeight = regularFont.heightAtSize(layout.numberFontSize, { descender: false });
  const letterCapHeight = boldFont.heightAtSize(layout.letterFontSize, { descender: false });
  const numPadX = Math.max(2, layout.cellSize * 0.08);
  const numPadTop = Math.max(2, layout.cellSize * 0.08);

  for (let row = 0; row < size; row += 1) {
    const gridRow = puzzle.grid[row];
    if (gridRow === undefined) {
      continue;
    }

    for (let col = 0; col < size; col += 1) {
      const char = gridRow.charAt(col);
      const cellX = layout.gridLeft + col * layout.cellSize;
      const cellY = layout.gridTop - (row + 1) * layout.cellSize;

      if (isBlockChar(char)) {
        page.drawRectangle({
          x: cellX,
          y: cellY,
          width: layout.cellSize,
          height: layout.cellSize,
          color: COLOR_BLACK,
          borderColor: COLOR_BLACK,
          borderWidth: 0.75,
        });
        continue;
      }

      page.drawRectangle({
        x: cellX,
        y: cellY,
        width: layout.cellSize,
        height: layout.cellSize,
        borderColor: COLOR_BLACK,
        borderWidth: 0.75,
      });

      const cellIndex = row * size + col;
      const startNumber = puzzle.startNumbers.get(cellIndex);
      if (startNumber !== undefined) {
        page.drawText(String(startNumber), {
          x: cellX + numPadX,
          y: cellY + layout.cellSize - numPadTop - numberCapHeight,
          size: layout.numberFontSize,
          font: regularFont,
          color: COLOR_BLACK,
        });
      }

      if (showAnswers) {
        const letterWidth = boldFont.widthOfTextAtSize(char, layout.letterFontSize);
        const letterX = cellX + (layout.cellSize - letterWidth) / 2;
        const letterY = cellY + (layout.cellSize - letterCapHeight) / 2 - layout.cellSize * 0.08;
        page.drawText(char, {
          x: letterX,
          y: letterY,
          size: layout.letterFontSize,
          font: boldFont,
          color: COLOR_BLACK,
        });
      }
    }
  }

  page.drawRectangle({
    x: layout.gridLeft,
    y: layout.gridTop - layout.gridHeight,
    width: layout.gridWidth,
    height: layout.gridHeight,
    borderColor: COLOR_BLACK,
    borderWidth: 1.5,
  });
}

function drawClueColumn(
  page: PDFPage,
  column: ClueColumnLayout,
  leftX: number,
  layout: CrosswordPdfLayout,
  regularFont: PDFFont,
  boldFont: PDFFont,
): void {
  const headingBaselineY = layout.cluesTopY - layout.clueHeadingSize;
  page.drawText(column.heading, {
    x: leftX,
    y: headingBaselineY,
    size: layout.clueHeadingSize,
    font: boldFont,
    color: COLOR_BLACK,
  });

  const headingRuleY = headingBaselineY - 4;
  page.drawLine({
    start: { x: leftX, y: headingRuleY },
    end: { x: leftX + layout.clueColumnWidth, y: headingRuleY },
    thickness: 0.75,
    color: COLOR_RULE,
  });

  let cursorY = headingRuleY - 6;

  for (let itemIndex = 0; itemIndex < column.items.length; itemIndex += 1) {
    const item = column.items[itemIndex];
    if (item === undefined) {
      continue;
    }

    for (let lineIndex = 0; lineIndex < item.lines.length; lineIndex += 1) {
      const line = item.lines[lineIndex];
      if (line === undefined) {
        continue;
      }

      const baselineY = cursorY - layout.clueFontSize;
      if (lineIndex === 0) {
        page.drawText(item.numberLabel, {
          x: leftX,
          y: baselineY,
          size: layout.clueFontSize,
          font: boldFont,
          color: COLOR_BLACK,
        });
      }

      page.drawText(line, {
        x: leftX + column.numberIndent,
        y: baselineY,
        size: layout.clueFontSize,
        font: regularFont,
        color: COLOR_BLACK,
      });

      cursorY -= layout.clueLineHeight;
    }

    if (itemIndex < column.items.length - 1) {
      cursorY -= layout.clueItemGap;
    }
  }
}

export async function renderCrosswordPdf(
  puzzle: CrosswordPuzzle,
  paper: CrosswordPdfPaper,
): Promise<Uint8Array> {
  if (!isPaper(paper)) {
    throw new CrosswordPdfError('invalid-options', 'Paper must be "letter" or "a4".');
  }

  const normalized = validateAndNormalizePuzzle(puzzle);

  const pdfDoc = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page1Subtitle = `Crossword Puzzle | ID: ${normalized.id}`;
  const page2Heading = `Answer Key | ID: ${normalized.id}`;
  const page1Footer = `Crossword Puzzle | ID: ${normalized.id} | Page 1 of 2`;
  const page2Footer = `Answer Key | ID: ${normalized.id} | Page 2 of 2`;

  const layout = computeLayout(
    normalized,
    paper,
    regularFont,
    boldFont,
    page1Subtitle,
    page2Heading,
    page1Footer,
    page2Footer,
  );

  pdfDoc.setTitle(normalized.title);
  pdfDoc.setSubject('Crossword Puzzle and Answer Key');

  // Page 1: Blank Crossword Grid + Across/Down Clues
  const puzzlePage = pdfDoc.addPage([layout.pageWidth, layout.pageHeight]);
  drawPageChrome(puzzlePage, layout, regularFont, boldFont, page1Subtitle, false, page1Footer);
  drawCrosswordGrid(puzzlePage, normalized, layout, regularFont, boldFont, false);
  drawClueColumn(puzzlePage, layout.acrossColumn, layout.margin, layout, regularFont, boldFont);
  drawClueColumn(
    puzzlePage,
    layout.downColumn,
    layout.margin + layout.clueColumnWidth + layout.clueColumnGap,
    layout,
    regularFont,
    boldFont,
  );

  // Page 2: Answer Key with Solution Letters
  const answerPage = pdfDoc.addPage([layout.pageWidth, layout.pageHeight]);
  drawPageChrome(answerPage, layout, regularFont, boldFont, page2Heading, true, page2Footer);
  drawCrosswordGrid(answerPage, normalized, layout, regularFont, boldFont, true);

  return pdfDoc.save();
}
