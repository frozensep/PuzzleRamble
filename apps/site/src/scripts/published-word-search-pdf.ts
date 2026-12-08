import type {
  CustomWordSearchWorkerResponse,
  PdfWorkerRequest,
} from './custom-word-search.worker.ts';
import { recordGameMetric } from './game-metrics.ts';

class PublishedWordSearchPdf extends HTMLElement {
  private objectUrl: string | undefined;

  connectedCallback(): void {
    const groups = this.querySelector<HTMLElement>('.printables-groups')!;
    const buttons = Array.from(groups.querySelectorAll('button'));
    const status = this.querySelector<HTMLElement>('.status')!;
    const actions = this.querySelector<HTMLElement>('.pdf-actions')!;
    const save = this.querySelector<HTMLAnchorElement>('[data-save]')!;
    const open = this.querySelector<HTMLAnchorElement>('[data-open]')!;
    groups.hidden = false;

    save.onclick = () => {
      recordGameMetric({ event: 'download', game: 'printables', puzzle: save.download.slice(0, -4) });
    };

    for (const button of buttons) {
      button.onclick = async () => {
        this.releasePdf();
        actions.hidden = true;
        status.textContent = 'Preparing PDF…';
        buttons.forEach((option) => { option.disabled = true; });

        try {
          const request: PdfWorkerRequest = {
            type: 'pdf',
            requestId: 1,
            payload: {
              puzzle: JSON.parse(this.dataset.puzzle!),
              title: this.dataset.title!,
              paper: button.dataset.paper as PdfWorkerRequest['payload']['paper'],
              profile: button.dataset.profile as PdfWorkerRequest['payload']['profile'],
            },
          };
          const buffer = await preparePdf(request);
          if (!this.isConnected) return;
          this.objectUrl = URL.createObjectURL(new Blob([buffer], { type: 'application/pdf' }));
          save.href = this.objectUrl;
          save.download = button.dataset.filename!;
          open.href = this.objectUrl;
          actions.hidden = false;
          status.textContent = 'PDF ready to save or open.';
        } catch {
          status.textContent = 'Could not prepare the PDF. Try again.';
        } finally {
          buttons.forEach((option) => { option.disabled = false; });
        }
      };
    }

    const params = new URLSearchParams(location.search);
    const requested = buttons.find(({ dataset }) =>
      dataset.filename === params.get('pdf') ||
      dataset.filename?.split('-print-v1-')[1] === params.get('variant'),
    );
    if (requested) requested.focus();
  }

  disconnectedCallback(): void {
    this.releasePdf();
  }

  private releasePdf(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
  }
}

async function preparePdf(request: PdfWorkerRequest): Promise<ArrayBuffer> {
  const worker = new Worker(new URL('./custom-word-search.worker.ts', import.meta.url), {
    type: 'module',
  });
  let timeout: number | undefined;
  try {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      timeout = window.setTimeout(() => reject(new Error('PDF preparation timed out.')), 30_000);
      worker.onmessage = ({ data }: MessageEvent<CustomWordSearchWorkerResponse>) => {
        if (data.type !== 'pdf-result' || data.requestId !== request.requestId) return;
        if (data.ok) resolve(data.pdfBuffer);
        else reject(new Error(data.message));
      };
      worker.onerror = reject;
      worker.onmessageerror = reject;
      worker.postMessage(request);
    });
  } finally {
    window.clearTimeout(timeout);
    worker.terminate();
  }
}

customElements.define('published-word-search-pdf', PublishedWordSearchPdf);
