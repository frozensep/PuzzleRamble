import { EXPANSION_PRINT_COLLECTIONS } from '../../../../tools/studio/expansion-print.ts';
import { EXPANSION_PRINTABLE_COLLECTIONS } from './printable-catalog.ts';

const themedCollections = new Set([
  'christmas', 'new-year', 'valentines-day', 'insects', 'art', 'trains',
  'camping', 'photography', 'board-games',
  'road-vehicles', 'aircraft', 'watercraft',
]);

export const THEMED_WORD_SEARCHES = EXPANSION_PRINTABLE_COLLECTIONS.flatMap((collection) => {
  if (!themedCollections.has(collection.id)) return [];

  const printCollection = EXPANSION_PRINT_COLLECTIONS.find(({ id }) => id === collection.id);
  return collection.puzzles.map((entry) => {
    const printEntry = printCollection?.entries.find(({ puzzleId }) => puzzleId === entry.puzzle.id);
    if (!printEntry) throw new Error(`Missing downloads for ${entry.slug}`);

    const slug = entry.slug === 'insects-backyard-insects' ? 'backyard-insects' : entry.slug;
    return {
      slug,
      collectionId: collection.id,
      entry,
      printEntry,
      playHref: `/play/word-search/${slug}/`,
      printHref: `/printables/puzzle/${slug}/`,
    };
  });
});

export const THEMED_PLAY_LINKS = Object.fromEntries(
  THEMED_WORD_SEARCHES.map(({ entry, playHref }) => [entry.puzzle.id, playHref]),
);
