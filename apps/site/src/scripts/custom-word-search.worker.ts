import fontUrl from '../../../../packages/puzzle-engine/assets/SourceSans3-Regular.ttf?url';
import {
  generateWordSearch,
  type GeneratedPuzzle,
  type GenerationFailureReason,
} from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type {
  WordSearchPdfErrorCode,
  WordSearchPdfPaper,
  WordSearchPdfProfile,
} from '../../../../packages/puzzle-engine/src/word-search/pdf.ts';
import type { Direction } from '../../../../packages/puzzle-engine/src/word-search/types.ts';

export interface GenerateWorkerRequest {
  readonly type: 'generate';
  readonly requestId: number;
  readonly payload: {
    readonly seed: number;
    readonly rows: number;
    readonly columns: number;
    readonly words: readonly string[];
    readonly allowedDirections: readonly Direction[];
  };
}

export interface PdfWorkerRequest {
  readonly type: 'pdf';
  readonly requestId: number;
  readonly payload: {
    readonly puzzle: GeneratedPuzzle;
    readonly title: string;
    readonly paper: WordSearchPdfPaper;
    readonly profile: WordSearchPdfProfile;
  };
}

export type CustomWordSearchWorkerRequest = GenerateWorkerRequest | PdfWorkerRequest;

export type CustomWordSearchWorkerResponse =
  | {
      readonly type: 'generate-result';
      readonly requestId: number;
      readonly ok: true;
      readonly puzzle: GeneratedPuzzle;
    }
  | {
      readonly type: 'generate-result';
      readonly requestId: number;
      readonly ok: false;
      readonly reason: GenerationFailureReason | 'worker-error';
      readonly message: string;
    }
  | {
      readonly type: 'pdf-result';
      readonly requestId: number;
      readonly ok: true;
      readonly pdfBuffer: ArrayBuffer;
    }
  | {
      readonly type: 'pdf-result';
      readonly requestId: number;
      readonly ok: false;
      readonly code: WordSearchPdfErrorCode | 'font-load-error' | 'worker-error';
      readonly message: string;
    };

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
  message: CustomWordSearchWorkerResponse,
  transfer: Transferable[] = [],
): void {
  self.postMessage(message, transfer);
}

self.addEventListener('message', (event: MessageEvent<CustomWordSearchWorkerRequest>) => {
  const message = event.data;
  if (!message || typeof message !== 'object') {
    return;
  }

  if (message.type === 'generate') {
    try {
      const result = generateWordSearch(message.payload);
      if (result.ok) {
        postResponse({
          type: 'generate-result',
          requestId: message.requestId,
          ok: true,
          puzzle: result.puzzle,
        });
      } else {
        postResponse({
          type: 'generate-result',
          requestId: message.requestId,
          ok: false,
          reason: result.reason,
          message: result.message,
        });
      }
    } catch (error) {
      postResponse({
        type: 'generate-result',
        requestId: message.requestId,
        ok: false,
        reason: 'worker-error',
        message: error instanceof Error ? error.message : 'Unexpected puzzle generation error.',
      });
    }
    return;
  }

  if (message.type === 'pdf') {
    void (async () => {
      try {
        let fontBytes: Uint8Array;
        try {
          fontBytes = await loadFontBytes();
        } catch (fontError) {
          postResponse({
            type: 'pdf-result',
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

        const { renderWordSearchPdf, WordSearchPdfError } = await import(
          '../../../../packages/puzzle-engine/src/word-search/pdf.ts'
        );

        try {
          const pdfBytes = await renderWordSearchPdf(message.payload.puzzle, {
            title: message.payload.title,
            paper: message.payload.paper,
            profile: message.payload.profile,
            fontBytes,
          });
          const pdfBuffer = pdfBytes.buffer.slice(
            pdfBytes.byteOffset,
            pdfBytes.byteOffset + pdfBytes.byteLength,
          ) as ArrayBuffer;

          postResponse(
            {
              type: 'pdf-result',
              requestId: message.requestId,
              ok: true,
              pdfBuffer,
            },
            [pdfBuffer],
          );
        } catch (pdfError) {
          if (pdfError instanceof WordSearchPdfError) {
            postResponse({
              type: 'pdf-result',
              requestId: message.requestId,
              ok: false,
              code: pdfError.code,
              message: pdfError.message,
            });
            return;
          }

          postResponse({
            type: 'pdf-result',
            requestId: message.requestId,
            ok: false,
            code: 'worker-error',
            message:
              pdfError instanceof Error ? pdfError.message : 'Unexpected PDF preparation error.',
          });
        }
      } catch (error) {
        postResponse({
          type: 'pdf-result',
          requestId: message.requestId,
          ok: false,
          code: 'worker-error',
          message: error instanceof Error ? error.message : 'Unexpected PDF worker error.',
        });
      }
    })();
  }
});
