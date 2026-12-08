import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type {
  WordSearchPdfPaper,
  WordSearchPdfProfile,
} from '../../../../packages/puzzle-engine/src/word-search/pdf.ts';
import type { Direction } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import type {
  CustomWordSearchWorkerRequest,
  CustomWordSearchWorkerResponse,
} from './custom-word-search.worker.ts';

const ALL_DIRECTIONS: readonly Direction[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const ALLOWED_GRID_SIZES = new Set<number>([9, 11, 12]);
const ALLOWED_PAPERS = new Set<WordSearchPdfPaper>(['letter', 'a4']);
const ALLOWED_PROFILES = new Set<WordSearchPdfProfile>(['standard', 'large', 'extra-large']);
const MIN_WORDS = 1;
const MAX_WORDS = 8;
const MAX_SEED = 0xffffffff;
const PRINTABLE_ASCII_RE = /^[\x20-\x7e]{1,80}$/;
const GENERATE_TIMEOUT_MS = 15_000;
const PDF_TIMEOUT_MS = 30_000;

type ActiveOperation = 'idle' | 'generate' | 'pdf';

function parseWords(raw: string): string[] {
  return raw
    .split(/[\r\n,]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function parseSeed(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_SEED) {
    return null;
  }
  return value;
}

function parseTitle(raw: string): string | null {
  const trimmed = raw.trim();
  if (!PRINTABLE_ASCII_RE.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function formatPdfErrorMessage(code: string, fallback: string): string {
  if (code === 'layout-overflow') {
    return 'This puzzle does not fit at the selected paper and print size. Try a smaller print size, fewer words, or a smaller grid.';
  }
  if (code === 'invalid-options') {
    return 'Check the title, paper, and print size settings. Title must be 1 to 80 printable ASCII characters.';
  }
  if (code === 'font-load-error' || code === 'invalid-font') {
    return 'Could not load the printable font on this device. Please try preparing the PDF again.';
  }
  return fallback || 'Could not prepare the PDF. Please try again.';
}

export function initCustomWordSearch(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>('[data-custom-form]');
  const noscriptNote = root.querySelector<HTMLElement>('[data-custom-noscript-note]');
  const titleInput = root.querySelector<HTMLInputElement>('[data-custom-title]');
  const wordsInput = root.querySelector<HTMLTextAreaElement>('[data-custom-words]');
  const seedInput = root.querySelector<HTMLInputElement>('[data-custom-seed]');
  const sizeSelect = root.querySelector<HTMLSelectElement>('[data-custom-size]');
  const paperSelect = root.querySelector<HTMLSelectElement>('[data-custom-paper]');
  const profileSelect = root.querySelector<HTMLSelectElement>('[data-custom-profile]');
  const generateBtn = root.querySelector<HTMLButtonElement>('[data-custom-generate]');
  const preparePdfBtn = root.querySelector<HTMLButtonElement>('[data-custom-prepare-pdf]');
  const cancelBtn = root.querySelector<HTMLButtonElement>('[data-custom-cancel]');
  const statusEl = root.querySelector<HTMLElement>('[data-custom-status]');
  const previewEl = root.querySelector<HTMLElement>('[data-custom-preview]');
  const gridEl = root.querySelector<HTMLElement>('[data-custom-grid]');
  const wordListEl = root.querySelector<HTMLElement>('[data-custom-word-list]');
  const pdfActionsEl = root.querySelector<HTMLElement>('[data-custom-pdf-actions]');
  const savePdfLink = root.querySelector<HTMLAnchorElement>('[data-custom-save-pdf]');
  const openPdfLink = root.querySelector<HTMLAnchorElement>('[data-custom-open-pdf]');

  if (
    !form ||
    !titleInput ||
    !wordsInput ||
    !seedInput ||
    !sizeSelect ||
    !paperSelect ||
    !profileSelect ||
    !generateBtn ||
    !preparePdfBtn ||
    !cancelBtn ||
    !statusEl ||
    !previewEl ||
    !gridEl ||
    !wordListEl ||
    !pdfActionsEl ||
    !savePdfLink ||
    !openPdfLink
  ) {
    return;
  }

  let worker: Worker | null = null;
  let activeOperation: ActiveOperation = 'idle';
  let requestCounter = 0;
  let activeRequestId: number | null = null;
  let watchdogTimer: number | null = null;
  let currentPuzzle: GeneratedPuzzle | null = null;
  let currentPdfUrl: string | null = null;
  let pendingPdfMeta: {
    readonly puzzleId: string;
    readonly paper: WordSearchPdfPaper;
    readonly profile: WordSearchPdfProfile;
  } | null = null;

  function setStatus(message: string): void {
    statusEl!.textContent = message;
  }

  function clearWatchdog(): void {
    if (watchdogTimer !== null) {
      window.clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  }

  function revokePdfUrl(): void {
    if (currentPdfUrl !== null) {
      URL.revokeObjectURL(currentPdfUrl);
      currentPdfUrl = null;
    }
    savePdfLink!.removeAttribute('href');
    savePdfLink!.removeAttribute('download');
    openPdfLink!.removeAttribute('href');
    pdfActionsEl!.hidden = true;
  }

  function terminateWorker(): void {
    clearWatchdog();
    if (worker !== null) {
      worker.terminate();
      worker = null;
    }
    activeRequestId = null;
    pendingPdfMeta = null;
  }

  function clearPreview(): void {
    gridEl!.replaceChildren();
    wordListEl!.replaceChildren();
    previewEl!.hidden = true;
  }

  function syncControls(): void {
    const busy = activeOperation !== 'idle';
    titleInput!.disabled = busy;
    wordsInput!.disabled = busy;
    seedInput!.disabled = busy;
    sizeSelect!.disabled = busy;
    paperSelect!.disabled = busy;
    profileSelect!.disabled = busy;
    generateBtn!.disabled = busy;
    preparePdfBtn!.disabled = busy || currentPuzzle === null;
    cancelBtn!.hidden = !busy;
    cancelBtn!.disabled = !busy;
  }

  function resetToIdle(): void {
    clearWatchdog();
    activeOperation = 'idle';
    activeRequestId = null;
    pendingPdfMeta = null;
    syncControls();
  }

  function renderPreview(puzzle: GeneratedPuzzle): void {
    gridEl!.replaceChildren();
    gridEl!.style.setProperty('--custom-cols', String(puzzle.columns));
    gridEl!.setAttribute(
      'aria-label',
      `${puzzle.rows} by ${puzzle.columns} custom word search letter grid`,
    );

    const gridFragment = document.createDocumentFragment();
    for (let row = 0; row < puzzle.grid.length; row += 1) {
      const rowChars = puzzle.grid[row];
      for (let col = 0; col < rowChars.length; col += 1) {
        const cell = document.createElement('span');
        cell.className = 'custom-cell';
        cell.textContent = rowChars[col];
        gridFragment.appendChild(cell);
      }
    }
    gridEl!.appendChild(gridFragment);

    wordListEl!.replaceChildren();
    const listFragment = document.createDocumentFragment();
    for (const word of puzzle.words) {
      const item = document.createElement('li');
      item.className = 'custom-word-item';
      item.textContent = word;
      listFragment.appendChild(item);
    }
    wordListEl!.appendChild(listFragment);

    previewEl!.hidden = false;
  }

  function ensureWorker(): Worker {
    if (worker !== null) {
      return worker;
    }

    const instance = new Worker(new URL('./custom-word-search.worker.ts', import.meta.url), {
      type: 'module',
    });

    instance.addEventListener('message', (event: MessageEvent<CustomWordSearchWorkerResponse>) => {
      const response = event.data;
      if (!response || typeof response !== 'object') {
        return;
      }
      if (activeRequestId === null || response.requestId !== activeRequestId) {
        return;
      }

      const pdfMeta = pendingPdfMeta;
      resetToIdle();

      if (response.type === 'generate-result') {
        if (response.ok) {
          currentPuzzle = response.puzzle;
          revokePdfUrl();
          renderPreview(response.puzzle);
          syncControls();
          setStatus(
            `Generated ${response.puzzle.rows}×${response.puzzle.columns} puzzle with ${response.puzzle.words.length} ${response.puzzle.words.length === 1 ? 'word' : 'words'} (seed ${response.puzzle.seed}).`,
          );
        } else {
          currentPuzzle = null;
          clearPreview();
          syncControls();
          setStatus(response.message);
        }
        return;
      }

      if (response.type === 'pdf-result') {
        if (response.ok) {
          revokePdfUrl();
          const blob = new Blob([response.pdfBuffer], { type: 'application/pdf' });
          const objectUrl = URL.createObjectURL(blob);
          currentPdfUrl = objectUrl;

          const filename = pdfMeta
            ? `custom-${pdfMeta.puzzleId}-${pdfMeta.paper}-${pdfMeta.profile}.pdf`
            : 'custom-word-search.pdf';

          savePdfLink!.href = objectUrl;
          savePdfLink!.download = filename;
          openPdfLink!.href = objectUrl;
          pdfActionsEl!.hidden = false;
          setStatus('PDF ready. Use Save PDF or Open PDF. Page 2 is the answer sheet.');
        } else {
          setStatus(formatPdfErrorMessage(response.code, response.message));
        }
      }
    });

    instance.addEventListener('error', () => {
      if (activeOperation === 'idle') {
        terminateWorker();
        return;
      }
      const failedOp = activeOperation;
      terminateWorker();
      resetToIdle();
      setStatus(
        failedOp === 'pdf'
          ? 'The PDF worker encountered an error. Please try preparing the PDF again.'
          : 'The puzzle worker encountered an error. Please try generating again.',
      );
    });

    worker = instance;
    return instance;
  }

  function startWatchdog(operation: 'generate' | 'pdf', requestId: number): void {
    clearWatchdog();
    const timeoutMs = operation === 'pdf' ? PDF_TIMEOUT_MS : GENERATE_TIMEOUT_MS;
    watchdogTimer = window.setTimeout(() => {
      if (activeRequestId !== requestId) {
        return;
      }
      terminateWorker();
      resetToIdle();
      setStatus(
        operation === 'pdf'
          ? 'PDF preparation timed out. Try a smaller grid or print size.'
          : 'Puzzle generation timed out. Try fewer words or a larger grid.',
      );
    }, timeoutMs);
  }

  function handleGenerate(): void {
    if (activeOperation !== 'idle') {
      return;
    }

    const words = parseWords(wordsInput!.value);
    if (words.length < MIN_WORDS || words.length > MAX_WORDS) {
      setStatus(`Enter between ${MIN_WORDS} and ${MAX_WORDS} words, separated by commas or new lines.`);
      return;
    }

    const seed = parseSeed(seedInput!.value);
    if (seed === null) {
      setStatus(`Seed must be a whole number from 0 to ${MAX_SEED}.`);
      return;
    }

    const gridSize = Number(sizeSelect!.value);
    if (!ALLOWED_GRID_SIZES.has(gridSize)) {
      setStatus('Choose a grid size of 9×9, 11×11, or 12×12.');
      return;
    }

    revokePdfUrl();
    requestCounter += 1;
    const requestId = requestCounter;
    activeOperation = 'generate';
    activeRequestId = requestId;
    pendingPdfMeta = null;
    syncControls();
    setStatus('Generating puzzle on your device...');

    try {
      const instance = ensureWorker();
      const message: CustomWordSearchWorkerRequest = {
        type: 'generate',
        requestId,
        payload: {
          seed,
          rows: gridSize,
          columns: gridSize,
          words,
          allowedDirections: [...ALL_DIRECTIONS],
        },
      };
      startWatchdog('generate', requestId);
      instance.postMessage(message);
    } catch {
      terminateWorker();
      resetToIdle();
      setStatus('Could not start the puzzle worker in this browser.');
    }
  }

  function handlePreparePdf(): void {
    if (activeOperation !== 'idle' || currentPuzzle === null) {
      return;
    }

    const title = parseTitle(titleInput!.value);
    if (title === null) {
      setStatus('Title must be 1 to 80 printable ASCII characters.');
      return;
    }

    const paper = paperSelect!.value as WordSearchPdfPaper;
    if (!ALLOWED_PAPERS.has(paper)) {
      setStatus('Choose US Letter or A4 paper.');
      return;
    }

    const profile = profileSelect!.value as WordSearchPdfProfile;
    if (!ALLOWED_PROFILES.has(profile)) {
      setStatus('Choose Standard, Large, or Extra-large print size.');
      return;
    }

    revokePdfUrl();
    requestCounter += 1;
    const requestId = requestCounter;
    activeOperation = 'pdf';
    activeRequestId = requestId;
    pendingPdfMeta = {
      puzzleId: currentPuzzle.id,
      paper,
      profile,
    };
    syncControls();
    setStatus('Preparing PDF on your device...');

    try {
      const instance = ensureWorker();
      const message: CustomWordSearchWorkerRequest = {
        type: 'pdf',
        requestId,
        payload: {
          puzzle: currentPuzzle,
          title,
          paper,
          profile,
        },
      };
      startWatchdog('pdf', requestId);
      instance.postMessage(message);
    } catch {
      terminateWorker();
      resetToIdle();
      setStatus('Could not start the PDF worker in this browser.');
    }
  }

  function handleCancel(): void {
    if (activeOperation === 'idle') {
      return;
    }
    const cancelledOp = activeOperation;
    terminateWorker();
    resetToIdle();
    setStatus(
      cancelledOp === 'pdf' ? 'PDF preparation cancelled.' : 'Puzzle generation cancelled.',
    );
  }

  function handlePuzzleInputEdit(): void {
    if (activeOperation !== 'idle') {
      return;
    }
    const hadPuzzle = currentPuzzle !== null;
    const hadPdf = currentPdfUrl !== null;
    if (hadPdf) {
      revokePdfUrl();
    }
    if (hadPuzzle) {
      currentPuzzle = null;
      clearPreview();
      syncControls();
      setStatus('Inputs changed. Select Generate puzzle to update the preview.');
    }
  }

  function handlePrintInputEdit(): void {
    if (activeOperation !== 'idle') {
      return;
    }
    if (currentPdfUrl !== null) {
      revokePdfUrl();
      setStatus('Print settings changed. Select Prepare PDF to create an updated file.');
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    handleGenerate();
  });

  preparePdfBtn.addEventListener('click', () => {
    handlePreparePdf();
  });

  cancelBtn.addEventListener('click', () => {
    handleCancel();
  });

  wordsInput.addEventListener('input', handlePuzzleInputEdit);
  seedInput.addEventListener('input', handlePuzzleInputEdit);
  sizeSelect.addEventListener('change', handlePuzzleInputEdit);

  titleInput.addEventListener('input', handlePrintInputEdit);
  paperSelect.addEventListener('change', handlePrintInputEdit);
  profileSelect.addEventListener('change', handlePrintInputEdit);

  window.addEventListener('pagehide', () => {
    revokePdfUrl();
    terminateWorker();
    resetToIdle();
  });

  if (noscriptNote) {
    noscriptNote.hidden = true;
  }
  form.hidden = false;
  syncControls();
}
