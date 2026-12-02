import {
  PRINTABLE_CATALOG_COLLECTIONS,
  type PrintableCatalogCollection,
  type PrintableCollectionEntry,
  type PrintableCollectionSource,
} from '../../apps/site/src/content/printable-catalog.ts';
import { renderWordSearchPdf } from '../../packages/puzzle-engine/src/word-search/pdf.ts';
import {
  buildCollectionPrintEntries,
  GARDEN_COLLECTION_PRINT_ENTRIES,
  loadApprovedFontBytes,
  WOODLAND_COLLECTION_PRINT_ENTRIES,
  type WoodlandCollectionPrintEntry,
  type WoodlandPrintVariant,
} from './woodland-print.ts';

export interface PrintableCollectionPrintBundle {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly downloadBasePath: string;
  readonly source: PrintableCollectionSource;
  readonly entries: readonly WoodlandCollectionPrintEntry[];
  readonly variants: readonly WoodlandPrintVariant[];
}

export interface ExpansionDownloadEntry {
  readonly collectionId: string;
  readonly collectionTitle: string;
  readonly variant: WoodlandPrintVariant;
  readonly puzzleEntry: PrintableCollectionEntry;
}

const FIXED_PRINT_ENTRIES_BY_ID: Readonly<Record<string, readonly WoodlandCollectionPrintEntry[]>> = {
  woodland: WOODLAND_COLLECTION_PRINT_ENTRIES,
  garden: GARDEN_COLLECTION_PRINT_ENTRIES,
};

function resolvePrintEntriesForCollection(
  collection: PrintableCatalogCollection,
): readonly WoodlandCollectionPrintEntry[] {
  if (collection.source === 'fixed') {
    const fixedEntries = FIXED_PRINT_ENTRIES_BY_ID[collection.id];
    if (!fixedEntries) {
      throw new Error(`Missing fixed print entries for collection "${collection.id}".`);
    }
    return fixedEntries;
  }

  return buildCollectionPrintEntries(collection.puzzles, collection.downloadBasePath);
}

export const PRINTABLE_CATALOG_PRINT_COLLECTIONS: readonly PrintableCollectionPrintBundle[] =
  PRINTABLE_CATALOG_COLLECTIONS.map((collection) => {
    const entries = resolvePrintEntriesForCollection(collection);
    return {
      id: collection.id,
      name: collection.name,
      title: collection.title,
      description: collection.description,
      href: collection.href,
      downloadBasePath: collection.downloadBasePath,
      source: collection.source,
      entries,
      variants: entries.flatMap((entry) => entry.variants),
    };
  });

export const EXPANSION_PRINT_COLLECTIONS: readonly PrintableCollectionPrintBundle[] =
  PRINTABLE_CATALOG_PRINT_COLLECTIONS.filter((collection) => collection.source === 'expansion');

const PUZZLE_ENTRY_BY_ID = new Map<string, PrintableCollectionEntry>();
for (const collection of PRINTABLE_CATALOG_COLLECTIONS) {
  for (const puzzleEntry of collection.puzzles) {
    if (PUZZLE_ENTRY_BY_ID.has(puzzleEntry.puzzle.id)) {
      throw new Error(
        `Duplicate puzzle id "${puzzleEntry.puzzle.id}" across printable catalog collections.`,
      );
    }
    PUZZLE_ENTRY_BY_ID.set(puzzleEntry.puzzle.id, puzzleEntry);
  }
}

function downloadKey(collectionId: string, variant: string): string {
  return `${collectionId}/${variant}`;
}

export const EXPANSION_DOWNLOAD_ENTRIES: readonly ExpansionDownloadEntry[] =
  EXPANSION_PRINT_COLLECTIONS.flatMap((collection) =>
    collection.variants.map((variant) => {
      const puzzleEntry = PUZZLE_ENTRY_BY_ID.get(variant.puzzleId);
      if (!puzzleEntry) {
        throw new Error(
          `Missing puzzle entry "${variant.puzzleId}" for expansion collection "${collection.id}".`,
        );
      }
      return {
        collectionId: collection.id,
        collectionTitle: collection.title,
        variant,
        puzzleEntry,
      };
    }),
  );

const EXPANSION_DOWNLOAD_BY_KEY = new Map<string, ExpansionDownloadEntry>();
for (const download of EXPANSION_DOWNLOAD_ENTRIES) {
  const key = downloadKey(download.collectionId, download.variant.variant);
  if (EXPANSION_DOWNLOAD_BY_KEY.has(key)) {
    throw new Error(`Duplicate expansion download route key "${key}".`);
  }
  EXPANSION_DOWNLOAD_BY_KEY.set(key, download);
}

export function getExpansionDownloadEntry(
  collectionId: string,
  variant: string,
): ExpansionDownloadEntry | undefined {
  return EXPANSION_DOWNLOAD_BY_KEY.get(downloadKey(collectionId, variant));
}

export async function renderExpansionPrintPdf(
  target: ExpansionDownloadEntry | { readonly collectionId: string; readonly variant: string },
): Promise<Uint8Array> {
  const lookupVariant =
    typeof target.variant === 'string' ? target.variant : target.variant.variant;
  const canonical = getExpansionDownloadEntry(target.collectionId, lookupVariant);

  if (!canonical) {
    throw new Error(
      `Unknown expansion print variant: ${target.collectionId}/${String(lookupVariant)}`,
    );
  }

  const fontBytes = loadApprovedFontBytes();
  return renderWordSearchPdf(canonical.puzzleEntry.puzzle, {
    title: canonical.puzzleEntry.title,
    paper: canonical.variant.paper,
    profile: canonical.variant.profile,
    fontBytes,
  });
}
