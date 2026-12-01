import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { WOODLAND_PUZZLE } from '../../apps/site/src/content/woodland.ts';
import {
  renderWordSearchPdf,
  type WordSearchPdfPaper,
  type WordSearchPdfProfile,
} from '../../packages/puzzle-engine/src/word-search/pdf.ts';

export const WOODLAND_PRINT_TITLE = 'Woodland Word Search';
export const WOODLAND_PRINT_VERSION = 'print-v1';

export interface WoodlandPrintVariant {
  readonly variant: string;
  readonly filename: string;
  readonly href: string;
  readonly paper: WordSearchPdfPaper;
  readonly paperLabel: string;
  readonly profile: WordSearchPdfProfile;
  readonly profileLabel: string;
}

export interface WoodlandPrintGroup {
  readonly paper: WordSearchPdfPaper;
  readonly paperLabel: string;
  readonly variants: readonly WoodlandPrintVariant[];
}

const PAPER_DEFINITIONS: readonly {
  readonly paper: WordSearchPdfPaper;
  readonly paperLabel: string;
}[] = [
  { paper: 'letter', paperLabel: 'US Letter' },
  { paper: 'a4', paperLabel: 'A4' },
];

const PROFILE_DEFINITIONS: readonly {
  readonly profile: WordSearchPdfProfile;
  readonly profileLabel: string;
}[] = [
  { profile: 'standard', profileLabel: 'Standard print' },
  { profile: 'large', profileLabel: 'Large print' },
  { profile: 'extra-large', profileLabel: 'Extra-large print' },
];

export const WOODLAND_PRINT_GROUPS: readonly WoodlandPrintGroup[] = PAPER_DEFINITIONS.map(
  ({ paper, paperLabel }) => ({
    paper,
    paperLabel,
    variants: PROFILE_DEFINITIONS.map(({ profile, profileLabel }) => {
      const variant = `${WOODLAND_PUZZLE.id}-${WOODLAND_PRINT_VERSION}-${paper}-${profile}`;
      const filename = `${variant}.pdf`;
      return {
        variant,
        filename,
        href: `/downloads/woodland/${filename}`,
        paper,
        paperLabel,
        profile,
        profileLabel,
      };
    }),
  }),
);

export const WOODLAND_PRINT_VARIANTS: readonly WoodlandPrintVariant[] =
  WOODLAND_PRINT_GROUPS.flatMap((group) => group.variants);

const VARIANT_BY_ID = new Map<string, WoodlandPrintVariant>(
  WOODLAND_PRINT_VARIANTS.map((entry) => [entry.variant, entry]),
);

const APPROVED_FONT_FILENAME = 'SourceSans3-Regular.ttf';

let cachedFontBytes: Uint8Array | null = null;

function resolveApprovedFontPath(): string {
  let currentDir = dirname(fileURLToPath(import.meta.url));
  while (true) {
    const candidate = join(
      currentDir,
      'packages',
      'puzzle-engine',
      'assets',
      APPROVED_FONT_FILENAME,
    );
    if (existsSync(candidate)) {
      return candidate;
    }
    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) {
      throw new Error(
        `Unable to locate packages/puzzle-engine/assets/${APPROVED_FONT_FILENAME} from studio helper module path.`,
      );
    }
    currentDir = parentDir;
  }
}

function loadApprovedFontBytes(): Uint8Array {
  if (cachedFontBytes !== null) {
    return cachedFontBytes;
  }

  const raw = readFileSync(resolveApprovedFontPath());
  cachedFontBytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  return cachedFontBytes;
}

export function getWoodlandPrintVariant(variant: string): WoodlandPrintVariant | undefined {
  return VARIANT_BY_ID.get(variant);
}

export async function renderWoodlandPrintPdf(
  variantOrEntry: string | WoodlandPrintVariant,
): Promise<Uint8Array> {
  const entry =
    typeof variantOrEntry === 'string' ? getWoodlandPrintVariant(variantOrEntry) : variantOrEntry;

  if (!entry) {
    throw new Error(`Unknown woodland print variant: ${String(variantOrEntry)}`);
  }

  const fontBytes = loadApprovedFontBytes();
  return renderWordSearchPdf(WOODLAND_PUZZLE, {
    title: WOODLAND_PRINT_TITLE,
    paper: entry.paper,
    profile: entry.profile,
    fontBytes,
  });
}
