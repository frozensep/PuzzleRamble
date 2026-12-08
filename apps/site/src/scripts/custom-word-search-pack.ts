import type { GeneratedPuzzle } from '../../../../packages/puzzle-engine/src/word-search/generate.ts';
import type {
  WordSearchPdfPaper,
  WordSearchPdfProfile,
} from '../../../../packages/puzzle-engine/src/word-search/pdf.ts';
import type { Direction } from '../../../../packages/puzzle-engine/src/word-search/types.ts';
import type {
  CustomWordSearchPackWorkerRequest,
  CustomWordSearchPackWorkerResponse,
  PackEntryRequest,
  PackPdfEntry,
} from './custom-word-search-pack.worker.ts';

const ALL_DIRECTIONS: readonly Direction[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const ALLOWED_PACK_COUNTS = new Set<number>([2, 3]);
const ALLOWED_GRID_SIZES = new Set<number>([9, 11, 12]);
const ALLOWED_PAPERS = new Set<WordSearchPdfPaper>(['letter', 'a4']);
const ALLOWED_PROFILES = new Set<WordSearchPdfProfile>(['standard', 'large', 'extra-large']);
const MIN_WORDS = 1;
const MAX_WORDS = 8;
const MIN_WORD_LENGTH = 2;
const MAX_SEED = 0xffffffff;
const ASCII_LETTERS_RE = /^[A-Za-z]+$/;
const PRINTABLE_ASCII_RE = /^[\x20-\x7e]{1,80}$/;
const GENERATE_TIMEOUT_MS = 20_000;
const PDF_TIMEOUT_MS = 45_000;
const MAX_SLOTS = 3;

type ActiveOperation = 'idle' | 'generate' | 'pdf';

interface PuzzleSlotElements {
  readonly index: number;
  readonly section: HTMLFieldSetElement;
  readonly titleInput: HTMLInputElement;
  readonly wordsInput: HTMLTextAreaElement;
}

interface PendingPdfMeta {
  readonly count: number;
  readonly paper: WordSearchPdfPaper;
  readonly profile: WordSearchPdfProfile;
  readonly includeAnswers: boolean;
}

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

function deriveEntrySeed(baseSeed: number, index: number): number {
  return (baseSeed + index) >>> 0;
}

function validateWordList(
  rawWords: string,
  gridSize: number,
  puzzleNumber: number,
): { ok: true; words: string[] } | { ok: false; message: string } {
  const words = parseWords(rawWords);
  if (words.length < MIN_WORDS || words.length > MAX_WORDS) {
    return {
      ok: false,
      message: `Puzzle ${puzzleNumber}: Enter between ${MIN_WORDS} and ${MAX_WORDS} words, separated by commas or new lines.`,
    };
  }

  const seen = new Set<string>();
  for (const word of words) {
    if (!ASCII_LETTERS_RE.test(word)) {
      return {
        ok: false,
        message: `Puzzle ${puzzleNumber}: Word "${word}" must contain only ASCII letters A–Z without spaces.`,
      };
    }
    if (word.length < MIN_WORD_LENGTH) {
      return {
        ok: false,
        message: `Puzzle ${puzzleNumber}: Word "${word}" must be at least ${MIN_WORD_LENGTH} letters long.`,
      };
    }
    const normalized = word.toUpperCase();
    if (normalized.length > gridSize) {
      return {
        ok: false,
        message: `Puzzle ${puzzleNumber}: Word "${normalized}" is too long for a ${gridSize}×${gridSize} grid.`,
      };
    }
    if (seen.has(normalized)) {
      return {
        ok: false,
        message: `Puzzle ${puzzleNumber}: Duplicate word "${normalized}".`,
      };
    }
    seen.add(normalized);
  }

  return { ok: true, words };
}

function formatPdfErrorMessage(code: string, fallback: string): string {
  if (code === 'layout-overflow') {
    return 'One or more puzzles in this pack do not fit at the selected paper and print size. Try a smaller print size, fewer words, shorter titles, or a smaller grid.';
  }
  if (code === 'invalid-options') {
    return (
      fallback ||
      'Check the pack title, puzzle titles, paper, print size, and answer sheet settings. Titles must be 1 to 80 printable ASCII characters.'
    );
  }
  if (code === 'font-load-error' || code === 'invalid-font') {
    return 'Could not load the printable font on this device. Please try preparing the PDF again.';
  }
  return fallback || 'Could not prepare the pack PDF. Please try again.';
}

function getPreviewHeadingText(rawTitle: string, index: number): string {
  const trimmed = rawTitle.trim();
  const fallback = `Puzzle ${index + 1}`;
  if (trimmed.length === 0 || trimmed === fallback) {
    return fallback;
  }
  return `${fallback}: ${trimmed}`;
}

export function initCustomWordSearchPack(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>('[data-pack-form]');
  const noscriptNote = root.querySelector<HTMLElement>('[data-pack-noscript-note]');
  const packTitleInput = root.querySelector<HTMLInputElement>('[data-pack-title]');
  const packCountSelect = root.querySelector<HTMLSelectElement>('[data-pack-count]');
  const sizeSelect = root.querySelector<HTMLSelectElement>('[data-pack-size]');
  const seedInput = root.querySelector<HTMLInputElement>('[data-pack-seed]');
  const paperSelect = root.querySelector<HTMLSelectElement>('[data-pack-paper]');
  const profileSelect = root.querySelector<HTMLSelectElement>('[data-pack-profile]');
  const includeAnswersCheckbox = root.querySelector<HTMLInputElement>(
    '[data-pack-include-answers]',
  );
  const generateBtn = root.querySelector<HTMLButtonElement>('[data-pack-generate]');
  const preparePdfBtn = root.querySelector<HTMLButtonElement>('[data-pack-prepare-pdf]');
  const cancelBtn = root.querySelector<HTMLButtonElement>('[data-pack-cancel]');
  const statusEl = root.querySelector<HTMLElement>('[data-pack-status]');
  const pdfActionsEl = root.querySelector<HTMLElement>('[data-pack-pdf-actions]');
  const savePdfLink = root.querySelector<HTMLAnchorElement>('[data-pack-save-pdf]');
  const openPdfLink = root.querySelector<HTMLAnchorElement>('[data-pack-open-pdf]');
  const previewEl = root.querySelector<HTMLElement>('[data-pack-preview]');
  const previewListEl = root.querySelector<HTMLElement>('[data-pack-preview-list]');

  const slots: PuzzleSlotElements[] = [];
  for (let index = 0; index < MAX_SLOTS; index += 1) {
    const section = root.querySelector<HTMLFieldSetElement>(
      `[data-pack-puzzle-section="${index}"]`,
    );
    const titleInput = section?.querySelector<HTMLInputElement>('[data-pack-puzzle-title]') ?? null;
    const wordsInput =
      section?.querySelector<HTMLTextAreaElement>('[data-pack-puzzle-words]') ?? null;
    if (!section || !titleInput || !wordsInput) {
      return;
    }
    slots.push({ index, section, titleInput, wordsInput });
  }

  if (
    !form ||
    !packTitleInput ||
    !packCountSelect ||
    !sizeSelect ||
    !seedInput ||
    !paperSelect ||
    !profileSelect ||
    !includeAnswersCheckbox ||
    !generateBtn ||
    !preparePdfBtn ||
    !cancelBtn ||
    !statusEl ||
    !pdfActionsEl ||
    !savePdfLink ||
    !openPdfLink ||
    !previewEl ||
    !previewListEl
  ) {
    return;
  }

  let worker: Worker | null = null;
  let activeOperation: ActiveOperation = 'idle';
  let requestCounter = 0;
  let activeRequestId: number | null = null;
  let watchdogTimer: number | null = null;
  let currentPack: readonly GeneratedPuzzle[] | null = null;
  let currentPdfUrl: string | null = null;
  let pendingPdfMeta: PendingPdfMeta | null = null;

  function setStatus(message: string): void {
    statusEl!.textContent = message;
  }

  function clearInvalidFlags(): void {
    packTitleInput!.removeAttribute('aria-invalid');
    packCountSelect!.removeAttribute('aria-invalid');
    sizeSelect!.removeAttribute('aria-invalid');
    seedInput!.removeAttribute('aria-invalid');
    paperSelect!.removeAttribute('aria-invalid');
    profileSelect!.removeAttribute('aria-invalid');
    for (const slot of slots) {
      slot.titleInput.removeAttribute('aria-invalid');
      slot.wordsInput.removeAttribute('aria-invalid');
    }
  }

  function getActivePackCount(): number {
    const count = Number(packCountSelect!.value);
    return ALLOWED_PACK_COUNTS.has(count) ? count : 2;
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
    previewListEl!.replaceChildren();
    previewEl!.hidden = true;
  }

  function syncPackSlots(): void {
    const busy = activeOperation !== 'idle';
    const activeCount = getActivePackCount();
    for (const slot of slots) {
      const isActive = slot.index < activeCount;
      slot.section.hidden = !isActive;
      slot.section.disabled = busy || !isActive;
      if (!isActive) {
        slot.titleInput.removeAttribute('aria-invalid');
        slot.wordsInput.removeAttribute('aria-invalid');
      }
    }
  }

  function syncControls(): void {
    const busy = activeOperation !== 'idle';
    packTitleInput!.disabled = busy;
    packCountSelect!.disabled = busy;
    sizeSelect!.disabled = busy;
    seedInput!.disabled = busy;
    paperSelect!.disabled = busy;
    profileSelect!.disabled = busy;
    includeAnswersCheckbox!.disabled = busy;
    generateBtn!.disabled = busy;
    preparePdfBtn!.disabled = busy || currentPack === null;
    cancelBtn!.hidden = !busy;
    cancelBtn!.disabled = !busy;
    syncPackSlots();
  }

  function resetToIdle(): void {
    clearWatchdog();
    activeOperation = 'idle';
    activeRequestId = null;
    pendingPdfMeta = null;
    syncControls();
  }

  function renderPreview(puzzles: readonly GeneratedPuzzle[]): void {
    previewListEl!.replaceChildren();
    const listFragment = document.createDocumentFragment();

    for (let index = 0; index < puzzles.length; index += 1) {
      const puzzle = puzzles[index];
      const slot = slots[index];
      const puzzleNumber = index + 1;

      const card = document.createElement('article');
      card.className = 'pack-preview-item';

      const header = document.createElement('div');
      header.className = 'pack-preview-header';

      const heading = document.createElement('h3');
      heading.className = 'pack-preview-heading';
      heading.setAttribute('data-pack-preview-title', String(index));
      heading.textContent = getPreviewHeadingText(slot ? slot.titleInput.value : '', index);

      const meta = document.createElement('p');
      meta.className = 'pack-preview-meta';
      meta.textContent = `${puzzle.rows}×${puzzle.columns} grid · ${puzzle.words.length} ${puzzle.words.length === 1 ? 'word' : 'words'} · Seed ${puzzle.seed}`;

      header.appendChild(heading);
      header.appendChild(meta);
      card.appendChild(header);

      const body = document.createElement('div');
      body.className = 'pack-preview-body';

      const gridWrap = document.createElement('div');
      gridWrap.className = 'pack-preview-grid-wrap';

      const gridEl = document.createElement('div');
      gridEl.className = 'pack-grid';
      gridEl.style.setProperty('--pack-cols', String(puzzle.columns));
      gridEl.setAttribute('role', 'region');
      gridEl.setAttribute(
        'aria-label',
        `Puzzle ${puzzleNumber}, ${puzzle.rows} by ${puzzle.columns} word search letter grid`,
      );

      const gridFragment = document.createDocumentFragment();
      for (let row = 0; row < puzzle.grid.length; row += 1) {
        const rowChars = puzzle.grid[row];
        for (let col = 0; col < rowChars.length; col += 1) {
          const cell = document.createElement('span');
          cell.className = 'pack-cell';
          cell.textContent = rowChars[col];
          gridFragment.appendChild(cell);
        }
      }
      gridEl.appendChild(gridFragment);
      gridWrap.appendChild(gridEl);

      const wordsWrap = document.createElement('div');
      wordsWrap.className = 'pack-preview-words';

      const wordsHeading = document.createElement('h4');
      wordsHeading.textContent = 'Words';

      const wordListEl = document.createElement('ul');
      wordListEl.className = 'pack-word-list';

      const wordsFragment = document.createDocumentFragment();
      for (const word of puzzle.words) {
        const item = document.createElement('li');
        item.className = 'pack-word-item';
        item.textContent = word;
        wordsFragment.appendChild(item);
      }
      wordListEl.appendChild(wordsFragment);

      wordsWrap.appendChild(wordsHeading);
      wordsWrap.appendChild(wordListEl);

      body.appendChild(gridWrap);
      body.appendChild(wordsWrap);
      card.appendChild(body);
      listFragment.appendChild(card);
    }

    previewListEl!.appendChild(listFragment);
    previewEl!.hidden = false;
  }

  function ensureWorker(): Worker {
    if (worker !== null) {
      return worker;
    }

    const instance = new Worker(
      new URL('./custom-word-search-pack.worker.ts', import.meta.url),
      {
        type: 'module',
      },
    );

    instance.addEventListener(
      'message',
      (event: MessageEvent<CustomWordSearchPackWorkerResponse>) => {
        const response = event.data;
        if (!response || typeof response !== 'object') {
          return;
        }
        if (activeRequestId === null || response.requestId !== activeRequestId) {
          return;
        }

        const pdfMeta = pendingPdfMeta;
        resetToIdle();

        if (response.type === 'generate-pack-result') {
          if (response.ok) {
            currentPack = response.puzzles;
            revokePdfUrl();
            renderPreview(response.puzzles);
            syncControls();

            const first = response.puzzles[0];
            const seedsSummary = response.puzzles.map((puzzle) => puzzle.seed).join(', ');
            setStatus(
              `Generated ${response.puzzles.length}-puzzle pack (${first.rows}×${first.columns} grids; seeds ${seedsSummary}). Select Prepare PDF when ready.`,
            );
          } else {
            currentPack = null;
            clearPreview();
            syncControls();
            if (
              response.puzzleNumber !== null &&
              response.puzzleNumber >= 1 &&
              response.puzzleNumber <= slots.length
            ) {
              slots[response.puzzleNumber - 1].wordsInput.setAttribute('aria-invalid', 'true');
            }
            setStatus(response.message);
          }
          return;
        }

        if (response.type === 'pdf-pack-result') {
          if (response.ok) {
            revokePdfUrl();
            const blob = new Blob([response.pdfBuffer], { type: 'application/pdf' });
            const objectUrl = URL.createObjectURL(blob);
            currentPdfUrl = objectUrl;

            const count = pdfMeta ? pdfMeta.count : currentPack ? currentPack.length : 2;
            const includeAnswers = pdfMeta ? pdfMeta.includeAnswers : true;
            const modeSlug = includeAnswers ? 'with-answers' : 'puzzles-only';
            const filename = pdfMeta
              ? `custom-word-search-pack-${count}p-${pdfMeta.paper}-${pdfMeta.profile}-${modeSlug}.pdf`
              : 'custom-word-search-pack.pdf';

            savePdfLink!.href = objectUrl;
            savePdfLink!.download = filename;
            openPdfLink!.href = objectUrl;
            pdfActionsEl!.hidden = false;

            if (includeAnswers) {
              const totalPages = count * 2;
              setStatus(
                `Pack PDF ready (${totalPages} pages: puzzles on pages 1–${count}, answer sheets on pages ${count + 1}–${totalPages}). Use Save PDF or Open PDF.`,
              );
            } else {
              setStatus(
                `Pack PDF ready (${count} pages: puzzles only, no answer sheets). Use Save PDF or Open PDF.`,
              );
            }
          } else {
            setStatus(formatPdfErrorMessage(response.code, response.message));
          }
        }
      },
    );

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
          ? 'The PDF worker encountered an error. Please try preparing the pack PDF again.'
          : 'The puzzle worker encountered an error. Please try generating the pack again.',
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
          ? 'Pack PDF preparation timed out. Try a smaller grid, fewer puzzles, or a smaller print size.'
          : 'Pack generation timed out. Try fewer words or a larger grid.',
      );
    }, timeoutMs);
  }

  function handleGenerate(): void {
    if (activeOperation !== 'idle') {
      return;
    }

    clearInvalidFlags();

    const packCount = Number(packCountSelect!.value);
    if (!ALLOWED_PACK_COUNTS.has(packCount)) {
      packCountSelect!.setAttribute('aria-invalid', 'true');
      setStatus('Choose 2 or 3 puzzles for the pack.');
      return;
    }

    const baseSeed = parseSeed(seedInput!.value);
    if (baseSeed === null) {
      seedInput!.setAttribute('aria-invalid', 'true');
      setStatus(`Base seed must be a whole number from 0 to ${MAX_SEED}.`);
      return;
    }

    const gridSize = Number(sizeSelect!.value);
    if (!ALLOWED_GRID_SIZES.has(gridSize)) {
      sizeSelect!.setAttribute('aria-invalid', 'true');
      setStatus('Choose a shared grid size of 9×9, 11×11, or 12×12.');
      return;
    }

    const entries: PackEntryRequest[] = [];
    const listErrors: string[] = [];

    for (let index = 0; index < packCount; index += 1) {
      const slot = slots[index];
      const puzzleNumber = index + 1;
      const result = validateWordList(slot.wordsInput.value, gridSize, puzzleNumber);
      if (!result.ok) {
        slot.wordsInput.setAttribute('aria-invalid', 'true');
        listErrors.push(result.message);
      } else {
        entries.push({
          seed: deriveEntrySeed(baseSeed, index),
          rows: gridSize,
          columns: gridSize,
          words: result.words,
          allowedDirections: [...ALL_DIRECTIONS],
        });
      }
    }

    if (listErrors.length > 0) {
      revokePdfUrl();
      if (currentPack !== null) {
        currentPack = null;
        clearPreview();
        syncControls();
      }
      setStatus(listErrors.join(' '));
      return;
    }

    revokePdfUrl();
    requestCounter += 1;
    const requestId = requestCounter;
    activeOperation = 'generate';
    activeRequestId = requestId;
    pendingPdfMeta = null;
    syncControls();
    setStatus(`Generating ${packCount}-puzzle pack on your device...`);

    try {
      const instance = ensureWorker();
      const message: CustomWordSearchPackWorkerRequest = {
        type: 'generate-pack',
        requestId,
        payload: {
          entries,
        },
      };
      startWatchdog('generate', requestId);
      instance.postMessage(message);
    } catch {
      terminateWorker();
      resetToIdle();
      setStatus('Could not start the puzzle pack worker in this browser.');
    }
  }

  function handlePreparePdf(): void {
    if (activeOperation !== 'idle' || currentPack === null) {
      return;
    }

    clearInvalidFlags();

    const packTitle = parseTitle(packTitleInput!.value);
    if (packTitle === null) {
      packTitleInput!.setAttribute('aria-invalid', 'true');
      setStatus('Pack title must be 1 to 80 printable ASCII characters.');
      return;
    }

    const paper = paperSelect!.value as WordSearchPdfPaper;
    if (!ALLOWED_PAPERS.has(paper)) {
      paperSelect!.setAttribute('aria-invalid', 'true');
      setStatus('Choose US Letter or A4 paper.');
      return;
    }

    const profile = profileSelect!.value as WordSearchPdfProfile;
    if (!ALLOWED_PROFILES.has(profile)) {
      profileSelect!.setAttribute('aria-invalid', 'true');
      setStatus('Choose Standard, Large, or Extra-large print size.');
      return;
    }

    const items: PackPdfEntry[] = [];
    const titleErrors: string[] = [];

    for (let index = 0; index < currentPack.length; index += 1) {
      const slot = slots[index];
      const puzzleTitle = parseTitle(slot.titleInput.value);
      if (puzzleTitle === null) {
        slot.titleInput.setAttribute('aria-invalid', 'true');
        titleErrors.push(`Puzzle ${index + 1}: Title must be 1 to 80 printable ASCII characters.`);
      } else {
        items.push({
          title: puzzleTitle,
          puzzle: currentPack[index],
        });
      }
    }

    if (titleErrors.length > 0) {
      setStatus(titleErrors.join(' '));
      return;
    }

    const includeAnswers = includeAnswersCheckbox!.checked;

    revokePdfUrl();
    requestCounter += 1;
    const requestId = requestCounter;
    activeOperation = 'pdf';
    activeRequestId = requestId;
    pendingPdfMeta = {
      count: items.length,
      paper,
      profile,
      includeAnswers,
    };
    syncControls();
    setStatus('Preparing pack PDF on your device...');

    try {
      const instance = ensureWorker();
      const message: CustomWordSearchPackWorkerRequest = {
        type: 'pdf-pack',
        requestId,
        payload: {
          title: packTitle,
          paper,
          profile,
          includeAnswers,
          items,
        },
      };
      startWatchdog('pdf', requestId);
      instance.postMessage(message);
    } catch {
      terminateWorker();
      resetToIdle();
      setStatus('Could not start the pack PDF worker in this browser.');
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
      cancelledOp === 'pdf' ? 'Pack PDF preparation cancelled.' : 'Pack generation cancelled.',
    );
  }

  function invalidateGeneratedPack(reasonMessage: string): void {
    const hadPack = currentPack !== null;
    const hadPdf = currentPdfUrl !== null;
    if (hadPdf) {
      revokePdfUrl();
    }
    if (hadPack) {
      currentPack = null;
      clearPreview();
      syncControls();
      setStatus(reasonMessage);
    }
  }

  function handlePuzzleInputEdit(target?: Element): void {
    if (target) {
      target.removeAttribute('aria-invalid');
    }
    if (activeOperation !== 'idle') {
      return;
    }
    invalidateGeneratedPack('Puzzle inputs changed. Select Generate pack to update the preview.');
  }

  function handlePackCountChange(): void {
    packCountSelect!.removeAttribute('aria-invalid');
    syncPackSlots();
    if (activeOperation !== 'idle') {
      return;
    }
    const count = getActivePackCount();
    invalidateGeneratedPack(
      `Pack size changed to ${count} puzzles. Select Generate pack to update the preview.`,
    );
  }

  function handlePrintInputEdit(target?: Element, slotIndex?: number): void {
    if (target) {
      target.removeAttribute('aria-invalid');
    }
    if (activeOperation !== 'idle') {
      return;
    }
    if (slotIndex !== undefined && currentPack !== null && slotIndex < currentPack.length) {
      const heading = previewListEl!.querySelector<HTMLElement>(
        `[data-pack-preview-title="${slotIndex}"]`,
      );
      if (heading) {
        heading.textContent = getPreviewHeadingText(slots[slotIndex].titleInput.value, slotIndex);
      }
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

  packCountSelect.addEventListener('change', handlePackCountChange);
  sizeSelect.addEventListener('change', () => handlePuzzleInputEdit(sizeSelect));
  seedInput.addEventListener('input', () => handlePuzzleInputEdit(seedInput));

  packTitleInput.addEventListener('input', () => handlePrintInputEdit(packTitleInput));
  paperSelect.addEventListener('change', () => handlePrintInputEdit(paperSelect));
  profileSelect.addEventListener('change', () => handlePrintInputEdit(profileSelect));
  includeAnswersCheckbox.addEventListener('change', () =>
    handlePrintInputEdit(includeAnswersCheckbox),
  );

  for (const slot of slots) {
    slot.wordsInput.addEventListener('input', () => handlePuzzleInputEdit(slot.wordsInput));
    slot.titleInput.addEventListener('input', () =>
      handlePrintInputEdit(slot.titleInput, slot.index),
    );
  }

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
