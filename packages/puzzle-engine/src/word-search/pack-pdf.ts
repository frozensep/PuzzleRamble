import { PDFDocument, type PDFPage } from 'pdf-lib';

import {
  renderWordSearchPdf,
  WordSearchPdfError,
  type WordSearchPdfPaper,
  type WordSearchPdfProfile,
} from './pdf.ts';
import type { Puzzle } from './types.ts';

export interface WordSearchPackItem {
  readonly title: string;
  readonly puzzle: Puzzle;
}

export interface WordSearchPackPdfOptions {
  readonly title: string;
  readonly paper: WordSearchPdfPaper;
  readonly profile: WordSearchPdfProfile;
  readonly fontBytes: Uint8Array;
  readonly includeAnswers?: boolean;
}

const MIN_PACK_ITEMS = 2;
const MAX_PACK_ITEMS = 10;
const MIN_TITLE_LENGTH = 1;
const MAX_TITLE_LENGTH = 80;
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/;

function isPaper(value: unknown): value is WordSearchPdfPaper {
  return value === 'letter' || value === 'a4';
}

function isProfile(value: unknown): value is WordSearchPdfProfile {
  return value === 'standard' || value === 'large' || value === 'extra-large';
}

function validateItems(items: unknown): readonly WordSearchPackItem[] {
  if (!Array.isArray(items)) {
    throw new WordSearchPdfError(
      'invalid-options',
      'Pack items must be an array of 2 to 10 puzzle entries.',
    );
  }

  if (items.length < MIN_PACK_ITEMS || items.length > MAX_PACK_ITEMS) {
    throw new WordSearchPdfError(
      'invalid-options',
      `Pack must contain between ${MIN_PACK_ITEMS} and ${MAX_PACK_ITEMS} puzzles.`,
    );
  }

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new WordSearchPdfError(
        'invalid-options',
        `Pack item at index ${index} must be a non-null object.`,
      );
    }
  }

  return items as readonly WordSearchPackItem[];
}

function validateAndNormalizePackOptions(options: unknown): {
  title: string;
  paper: WordSearchPdfPaper;
  profile: WordSearchPdfProfile;
  fontBytes: Uint8Array;
  includeAnswers: boolean;
} {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new WordSearchPdfError('invalid-options', 'Pack PDF options must be a non-null object.');
  }

  const record = options as Record<string, unknown>;

  if (typeof record.title !== 'string') {
    throw new WordSearchPdfError('invalid-options', 'Pack title must be a string.');
  }

  const trimmedTitle = record.title.trim();
  if (
    trimmedTitle.length < MIN_TITLE_LENGTH ||
    trimmedTitle.length > MAX_TITLE_LENGTH ||
    !PRINTABLE_ASCII.test(trimmedTitle)
  ) {
    throw new WordSearchPdfError(
      'invalid-options',
      'Pack title must contain 1 to 80 printable ASCII characters after trimming.',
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

  if (!(record.fontBytes instanceof Uint8Array) || record.fontBytes.byteLength === 0) {
    throw new WordSearchPdfError('invalid-font', 'fontBytes must be a non-empty Uint8Array.');
  }

  return {
    title: trimmedTitle,
    paper: record.paper,
    profile: record.profile,
    fontBytes: record.fontBytes,
    includeAnswers: record.includeAnswers ?? true,
  };
}

export async function renderWordSearchPackPdf(
  items: readonly WordSearchPackItem[],
  options: WordSearchPackPdfOptions,
): Promise<Uint8Array> {
  const validatedItems = validateItems(items);
  const normalized = validateAndNormalizePackOptions(options);

  const totalItems = validatedItems.length;
  const totalPages = normalized.includeAnswers ? totalItems * 2 : totalItems;

  const packDoc = await PDFDocument.create();
  const puzzlePages: PDFPage[] = [];
  const answerPages: PDFPage[] = [];

  for (let index = 0; index < totalItems; index += 1) {
    const item = validatedItems[index];
    if (item === undefined) {
      continue;
    }

    const singleBytes = await renderWordSearchPdf(item.puzzle, {
      title: item.title,
      paper: normalized.paper,
      profile: normalized.profile,
      fontBytes: normalized.fontBytes,
      includeAnswers: normalized.includeAnswers,
      pageNumbers: normalized.includeAnswers
        ? {
            puzzle: index + 1,
            answer: totalItems + index + 1,
            total: totalPages,
          }
        : {
            puzzle: index + 1,
            total: totalPages,
          },
    });

    const singleDoc = await PDFDocument.load(singleBytes);
    if (normalized.includeAnswers) {
      if (singleDoc.getPageCount() !== 2) {
        throw new WordSearchPdfError(
          'invalid-options',
          'Single-puzzle renderer did not produce both puzzle and answer pages.',
        );
      }

      const [puzzlePage, answerPage] = await packDoc.copyPages(singleDoc, [0, 1]);
      if (puzzlePage === undefined || answerPage === undefined) {
        throw new WordSearchPdfError(
          'invalid-options',
          'Single-puzzle renderer did not produce both puzzle and answer pages.',
        );
      }

      puzzlePages.push(puzzlePage);
      answerPages.push(answerPage);
    } else {
      if (singleDoc.getPageCount() !== 1) {
        throw new WordSearchPdfError(
          'invalid-options',
          'Single-puzzle renderer did not produce exactly one puzzle page.',
        );
      }

      const [puzzlePage] = await packDoc.copyPages(singleDoc, [0]);
      if (puzzlePage === undefined) {
        throw new WordSearchPdfError(
          'invalid-options',
          'Single-puzzle renderer did not produce exactly one puzzle page.',
        );
      }

      puzzlePages.push(puzzlePage);
    }
  }

  for (const puzzlePage of puzzlePages) {
    packDoc.addPage(puzzlePage);
  }

  for (const answerPage of answerPages) {
    packDoc.addPage(answerPage);
  }

  packDoc.setTitle(normalized.title);
  packDoc.setSubject(
    normalized.includeAnswers
      ? 'Word Search Puzzle Pack and Answer Sheets'
      : 'Word Search Puzzle Pack',
  );

  return packDoc.save();
}
