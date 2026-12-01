import { WOODLAND_COLLECTION } from '../../apps/site/src/content/woodland-collection.ts';
import {
  renderWordSearchPackPdf,
  type WordSearchPackItem,
} from '../../packages/puzzle-engine/src/word-search/pack-pdf.ts';
import type {
  WordSearchPdfPaper,
  WordSearchPdfProfile,
} from '../../packages/puzzle-engine/src/word-search/pdf.ts';
import { loadApprovedFontBytes, WOODLAND_PRINT_GROUPS } from './woodland-print.ts';

export const WOODLAND_PACK_ID = 'woodland-pack';
export const WOODLAND_PACK_VERSION = 'v1';
export const WOODLAND_PACK_TITLE = 'Woodland Word Search Pack';
export const WOODLAND_PACK_DOWNLOAD_BASE_PATH = '/downloads/packs';

export interface WoodlandPackVariant {
  readonly variant: string;
  readonly filename: string;
  readonly href: string;
  readonly paper: WordSearchPdfPaper;
  readonly paperLabel: string;
  readonly profile: WordSearchPdfProfile;
  readonly profileLabel: string;
}

export interface WoodlandPackGroup {
  readonly paper: WordSearchPdfPaper;
  readonly paperLabel: string;
  readonly variants: readonly WoodlandPackVariant[];
}

export const WOODLAND_PACK_PUZZLE_IDS: readonly string[] = [
  'ws-v1-ed2db320c42b34ed',
  'ws-v1-8effbebad96f5aba',
  'ws-v1-3c7f67a19ba49825',
];

const WOODLAND_ENTRY_BY_PUZZLE_ID = new Map(
  WOODLAND_COLLECTION.map((entry) => [entry.puzzle.id, entry]),
);

export const WOODLAND_PACK_ITEMS: readonly WordSearchPackItem[] = WOODLAND_PACK_PUZZLE_IDS.map(
  (puzzleId) => {
    const entry = WOODLAND_ENTRY_BY_PUZZLE_ID.get(puzzleId);
    if (!entry) {
      throw new Error(`Pinned woodland pack puzzle (${puzzleId}) is missing from WOODLAND_COLLECTION.`);
    }
    return {
      title: entry.title,
      puzzle: entry.puzzle,
    };
  },
);

export const WOODLAND_PACK_GROUPS: readonly WoodlandPackGroup[] = WOODLAND_PRINT_GROUPS.map(
  (group) => ({
    paper: group.paper,
    paperLabel: group.paperLabel,
    variants: group.variants.map((item) => {
      const variant = `${WOODLAND_PACK_ID}-${WOODLAND_PACK_VERSION}-${group.paper}-${item.profile}`;
      const filename = `${variant}.pdf`;
      return {
        variant,
        filename,
        href: `${WOODLAND_PACK_DOWNLOAD_BASE_PATH}/${filename}`,
        paper: group.paper,
        paperLabel: group.paperLabel,
        profile: item.profile,
        profileLabel: item.profileLabel,
      };
    }),
  }),
);

export const WOODLAND_PACK_VARIANTS: readonly WoodlandPackVariant[] =
  WOODLAND_PACK_GROUPS.flatMap((group) => group.variants);

const WOODLAND_PACK_VARIANT_BY_ID = new Map<string, WoodlandPackVariant>(
  WOODLAND_PACK_VARIANTS.map((entry) => [entry.variant, entry]),
);

export function getWoodlandPackVariant(variant: string): WoodlandPackVariant | undefined {
  return WOODLAND_PACK_VARIANT_BY_ID.get(variant);
}

export async function renderWoodlandPackPdf(
  variantOrEntry: string | WoodlandPackVariant,
): Promise<Uint8Array> {
  const entry =
    typeof variantOrEntry === 'string' ? getWoodlandPackVariant(variantOrEntry) : variantOrEntry;

  if (!entry) {
    throw new Error(`Unknown woodland pack variant: ${String(variantOrEntry)}`);
  }

  const fontBytes = loadApprovedFontBytes();
  return renderWordSearchPackPdf(WOODLAND_PACK_ITEMS, {
    title: WOODLAND_PACK_TITLE,
    paper: entry.paper,
    profile: entry.profile,
    fontBytes,
  });
}
