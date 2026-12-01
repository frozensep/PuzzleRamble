import fontUrl from '../../../../packages/puzzle-engine/assets/SourceSans3-Regular.ttf?url';
import {
  generateWordSearch,
  type GeneratedPuzzle,
  type GenerationFailureReason,
} from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type {
  WordSearchPackItem,
  WordSearchPackPdfOptions,
} from '../../../../packages/puzzle-engine/src/word-search/pack-pdf.ts';
import type {
  WordSearchPdfErrorCode,
  WordSearchPdfPaper,
  WordSearchPdfProfile,
} from '../../../../packages/puzzle-engine/src/word-search/pdf.ts';
import type { Direction } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import { validatePuzzle } from '../../../../packages/puzzle-engine/src/word-search/validate.ts';

export interface PackEntryRequest {
  readonly seed: number;
  readonly rows: number;
  readonly columns: number;
  readonly words: readonly string[];
  readonly allowedDirections: readonly Direction[];
}

export interface GeneratePackWorkerRequest {
  readonly type: 'generate-pack';
  readonly requestId: number;
  readonly payload: {
    readonly entries: readonly PackEntryRequest[];
  };
}

export interface PackPdfEntry {
  readonly title: string;
  readonly puzzle: GeneratedPuzzle;
}

export interface PdfPackWorkerRequest {
  readonly type: 'pdf-pack';
  readonly requestId: number;
  readonly payload: {
    readonly title: string;
    readonly paper: WordSearchPdfPaper;
    readonly profile: WordSearchPdfProfile;
    readonly includeAnswers: boolean;
    readonly items: readonly PackPdfEntry[];
  };
}

export type CustomWordSearchPackWorkerRequest =
  | GeneratePackWorkerRequest
  | PdfPackWorkerRequest;

export type CustomWordSearchPackWorkerResponse =
  | {
      readonly type: 'generate-pack-result';
      readonly requestId: number;
      readonly ok: true;
      readonly puzzles: readonly GeneratedPuzzle[];
    }
  | {
      readonly type: 'generate-pack-result';
      readonly requestId: number;
      readonly ok: false;
      readonly puzzleNumber: number | null;
      readonly reason: GenerationFailureReason | 'validation-error' | 'worker-error';
      readonly message: string;
    }
  | {
      readonly type: 'pdf-pack-result';
      readonly requestId: number;
      readonly ok: true;
      readonly pdfBuffer: ArrayBuffer;
    }
  | {
      readonly type: 'pdf-pack-result';
      readonly requestId: number;
      readonly ok: false;
      readonly code: WordSearchPdfErrorCode | 'font-load-error' | 'worker-error';
      readonly message: string;
    };

type PackPdfOptionsWithAnswers = WordSearchPackPdfOptions & {
  readonly includeAnswers?: boolean;
};

const MIN_PACK_PUZZLES = 2;
const MAX_PACK_PUZZLES = 3;

let cachedFontBytes: Uint8Array | null = null;

async function loadFontBytes(): Promise<Uint8Array> {
  if (cachedFontBytes !== null) {
    return cachedFontBytes;
  }

  const response = await fetch(fontUrl);
  if (!response.ok) {
    throw new Error(`Could not load the printable font asset (HTTP ${response.status}).`);
  }

  const buffer = await response.arrayBuffer();
  cachedFontBytes = new Uint8Array(buffer);
  return cachedFontBytes;
}

function postResponse(
  message: CustomWordSearchPackWorkerResponse,
  transfer: Transferable[] = [],
): void {
  self.postMessage(message, transfer);
}

self.addEventListener('message', (event: MessageEvent<CustomWordSearchPackWorkerRequest>) => {
  const message = event.data;
  if (!message || typeof message !== 'object') {
    return;
  }

  if (message.type === 'generate-pack') {
    try {
      const entries = message.payload?.entries;
      if (
        !Array.isArray(entries) ||
        entries.length < MIN_PACK_PUZZLES ||
        entries.length > MAX_PACK_PUZZLES
      ) {
        postResponse({
          type: 'generate-pack-result',
          requestId: message.requestId,
          ok: false,
          puzzleNumber: null,
          reason: 'invalid-input',
          message: `A pack must include ${MIN_PACK_PUZZLES} or ${MAX_PACK_PUZZLES} puzzles.`,
        });
        return;
      }

      const seenSeeds = new Set<number>();
      for (let index = 0; index < entries.length; index += 1) {
        const seed = entries[index]?.seed;
        if (typeof seed !== 'number' || seenSeeds.has(seed)) {
          postResponse({
            type: 'generate-pack-result',
            requestId: message.requestId,
            ok: false,
            puzzleNumber: index + 1,
            reason: 'invalid-input',
            message: `Puzzle ${index + 1}: Each puzzle in a pack must use a distinct seed.`,
          });
          return;
        }
        seenSeeds.add(seed);
      }

      const puzzles: GeneratedPuzzle[] = [];

      for (let index = 0; index < entries.length; index += 1) {
        const puzzleNumber = index + 1;
        const entry = entries[index];
        const result = generateWordSearch(entry);

        if (!result.ok) {
          postResponse({
            type: 'generate-pack-result',
            requestId: message.requestId,
            ok: false,
            puzzleNumber,
            reason: result.reason,
            message: `Puzzle ${puzzleNumber}: ${result.message}`,
          });
          return;
        }

        const validation = validatePuzzle(result.puzzle);
        if (!validation.valid) {
          postResponse({
            type: 'generate-pack-result',
            requestId: message.requestId,
            ok: false,
            puzzleNumber,
            reason: 'validation-error',
            message: `Puzzle ${puzzleNumber}: ${validation.errors[0] ?? 'Generated puzzle failed independent validation.'}`,
          });
          return;
        }

        puzzles.push(result.puzzle);
      }

      postResponse({
        type: 'generate-pack-result',
        requestId: message.requestId,
        ok: true,
        puzzles,
      });
    } catch (error) {
      postResponse({
        type: 'generate-pack-result',
        requestId: message.requestId,
        ok: false,
        puzzleNumber: null,
        reason: 'worker-error',
        message: error instanceof Error ? error.message : 'Unexpected pack generation error.',
      });
    }
    return;
  }

  if (message.type === 'pdf-pack') {
    void (async () => {
      try {
        const items = message.payload?.items;
        if (
          !Array.isArray(items) ||
          items.length < MIN_PACK_PUZZLES ||
          items.length > MAX_PACK_PUZZLES
        ) {
          postResponse({
            type: 'pdf-pack-result',
            requestId: message.requestId,
            ok: false,
            code: 'invalid-options',
            message: `A pack PDF must include ${MIN_PACK_PUZZLES} or ${MAX_PACK_PUZZLES} puzzles.`,
          });
          return;
        }

        for (let index = 0; index < items.length; index += 1) {
          const validation = validatePuzzle(items[index]?.puzzle);
          if (!validation.valid) {
            postResponse({
              type: 'pdf-pack-result',
              requestId: message.requestId,
              ok: false,
              code: 'invalid-puzzle',
              message: `Puzzle ${index + 1}: ${validation.errors[0] ?? 'Puzzle failed validation.'}`,
            });
            return;
          }
        }

        let fontBytes: Uint8Array;
        try {
          fontBytes = await loadFontBytes();
        } catch (fontError) {
          postResponse({
            type: 'pdf-pack-result',
            requestId: message.requestId,
            ok: false,
            code: 'font-load-error',
            message:
              fontError instanceof Error
                ? fontError.message
                : 'Could not load the printable font.',
          });
          return;
        }

        const [{ renderWordSearchPackPdf }, { WordSearchPdfError }] = await Promise.all([
          import('../../../../packages/puzzle-engine/src/word-search/pack-pdf.ts'),
          import('../../../../packages/puzzle-engine/src/word-search/pdf.ts'),
        ]);

        const packItems: WordSearchPackItem[] = items.map((item) => ({
          title: item.title,
          puzzle: item.puzzle,
        }));

        const pdfOptions: PackPdfOptionsWithAnswers = {
          title: message.payload.title,
          paper: message.payload.paper,
          profile: message.payload.profile,
          fontBytes,
          includeAnswers: message.payload.includeAnswers,
        };

        try {
          const pdfBytes = await renderWordSearchPackPdf(packItems, pdfOptions);
          const pdfBuffer = pdfBytes.buffer.slice(
            pdfBytes.byteOffset,
            pdfBytes.byteOffset + pdfBytes.byteLength,
          ) as ArrayBuffer;

          postResponse(
            {
              type: 'pdf-pack-result',
              requestId: message.requestId,
              ok: true,
              pdfBuffer,
            },
            [pdfBuffer],
          );
        } catch (pdfError) {
          if (pdfError instanceof WordSearchPdfError) {
            postResponse({
              type: 'pdf-pack-result',
              requestId: message.requestId,
              ok: false,
              code: pdfError.code,
              message: pdfError.message,
            });
            return;
          }

          postResponse({
            type: 'pdf-pack-result',
            requestId: message.requestId,
            ok: false,
            code: 'worker-error',
            message:
              pdfError instanceof Error
                ? pdfError.message
                : 'Unexpected pack PDF preparation error.',
          });
        }
      } catch (error) {
        postResponse({
          type: 'pdf-pack-result',
          requestId: message.requestId,
          ok: false,
          code: 'worker-error',
          message: error instanceof Error ? error.message : 'Unexpected pack PDF worker error.',
        });
      }
    })();
  }
});
