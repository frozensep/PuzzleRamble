import type { Direction } from '../../packages/puzzle-engine/src/word-search/types.ts';

export interface DailyRecipe {
  readonly date: string;
  readonly seed: number;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly words: readonly string[];
}

export const DAILY_GRID_ROWS = 7;
export const DAILY_GRID_COLUMNS = 7;

export const DAILY_ALLOWED_DIRECTIONS: readonly Direction[] = [
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
];

export const DAILY_RECIPES: readonly DailyRecipe[] = [
  {
    date: '2026-12-07',
    seed: 100,
    slug: 'autumn-walk',
    title: 'Autumn Walk',
    description:
      'A crisp 7×7 autumn-stroll word search featuring ACORN, AMBER, LEAF, PATH, and OAK.',
    words: ['ACORN', 'AMBER', 'LEAF', 'PATH', 'OAK'],
  },
  {
    date: '2026-12-08',
    seed: 101,
    slug: 'night-sky',
    title: 'Night Sky',
    description:
      'A stargazing 7×7 word search hiding MOON, COMET, STAR, ORBIT, and NOVA.',
    words: ['MOON', 'COMET', 'STAR', 'ORBIT', 'NOVA'],
  },
  {
    date: '2026-12-09',
    seed: 102,
    slug: 'library-visit',
    title: 'Library Visit',
    description:
      'A quiet 7×7 reading-room word search tucked with BOOK, INDEX, PAGE, SHELF, and NOVEL.',
    words: ['BOOK', 'INDEX', 'PAGE', 'SHELF', 'NOVEL'],
  },
  {
    date: '2026-12-10',
    seed: 103,
    slug: 'seaside-finds',
    title: 'Seaside Finds',
    description:
      'A coastal 7×7 shoreline word search featuring SHELL, TIDE, SAND, KELP, and CRAB.',
    words: ['SHELL', 'TIDE', 'SAND', 'KELP', 'CRAB'],
  },
  {
    date: '2026-12-11',
    seed: 104,
    slug: 'winter-weather',
    title: 'Winter Weather',
    description:
      'A brisk 7×7 winter-forecast word search hiding SNOW, FROST, SLEET, ICE, and WIND.',
    words: ['SNOW', 'FROST', 'SLEET', 'ICE', 'WIND'],
  },
  {
    date: '2026-12-12',
    seed: 105,
    slug: 'kitchen-baking',
    title: 'Kitchen Baking',
    description:
      'A warm 7×7 bakery-bench word search featuring FLOUR, DOUGH, YEAST, OVEN, and CRUMB.',
    words: ['FLOUR', 'DOUGH', 'YEAST', 'OVEN', 'CRUMB'],
  },
  {
    date: '2026-12-13',
    seed: 106,
    slug: 'mountain-trail',
    title: 'Mountain Trail',
    description:
      'An alpine 7×7 hiking word search tucked with RIDGE, SUMMIT, ROCK, SLOPE, and PEAK.',
    words: ['RIDGE', 'SUMMIT', 'ROCK', 'SLOPE', 'PEAK'],
  },
  {
    date: '2026-12-14',
    seed: 107,
    slug: 'morning-market',
    title: 'Morning Market',
    description:
      'A fresh 7×7 produce-stand word search featuring APPLE, PEAR, PEACH, PLUM, and MELON.',
    words: ['APPLE', 'PEAR', 'PEACH', 'PLUM', 'MELON'],
  },
  {
    date: '2026-12-15',
    seed: 108,
    slug: 'pond-life',
    title: 'Pond Life',
    description:
      'A calm 7×7 waterside word search hiding FROG, NEWT, REED, DUCK, and LOTUS.',
    words: ['FROG', 'NEWT', 'REED', 'DUCK', 'LOTUS'],
  },
  {
    date: '2026-12-16',
    seed: 109,
    slug: 'music-room',
    title: 'Music Room',
    description:
      'A melodic 7×7 instrument word search featuring PIANO, CELLO, DRUM, FLUTE, and HARP.',
    words: ['PIANO', 'CELLO', 'DRUM', 'FLUTE', 'HARP'],
  },
  {
    date: '2026-12-17',
    seed: 110,
    slug: 'cozy-evening',
    title: 'Cozy Evening',
    description:
      'A fireside 7×7 comfort word search tucked with QUILT, LAMP, SOCKS, COCOA, and CHAIR.',
    words: ['QUILT', 'LAMP', 'SOCKS', 'COCOA', 'CHAIR'],
  },
  {
    date: '2026-12-18',
    seed: 111,
    slug: 'desert-plants',
    title: 'Desert Plants',
    description:
      'A sunlit 7×7 arid-garden word search featuring CACTUS, YUCCA, AGAVE, ALOE, and SOTOL.',
    words: ['CACTUS', 'YUCCA', 'AGAVE', 'ALOE', 'SOTOL'],
  },
  {
    date: '2026-12-19',
    seed: 112,
    slug: 'train-journey',
    title: 'Train Journey',
    description:
      'A scenic 7×7 railway word search hiding TRAIN, TRACK, CABIN, RAIL, and DEPOT.',
    words: ['TRAIN', 'TRACK', 'CABIN', 'RAIL', 'DEPOT'],
  },
  {
    date: '2026-12-20',
    seed: 113,
    slug: 'citrus-grove',
    title: 'Citrus Grove',
    description:
      'A zesty 7×7 orchard word search featuring LEMON, LIME, ORANGE, POMELO, and ZEST.',
    words: ['LEMON', 'LIME', 'ORANGE', 'POMELO', 'ZEST'],
  },
  {
    date: '2026-12-21',
    seed: 114,
    slug: 'ocean-giants',
    title: 'Ocean Giants',
    description:
      'A deep-sea 7×7 marine word search tucked with WHALE, ORCA, RAY, SHARK, and SQUID.',
    words: ['WHALE', 'ORCA', 'RAY', 'SHARK', 'SQUID'],
  },
  {
    date: '2026-12-22',
    seed: 115,
    slug: 'workshop-tools',
    title: 'Workshop Tools',
    description:
      'A workbench 7×7 craft word search featuring HAMMER, SAW, DRILL, FILE, and CLAMP.',
    words: ['HAMMER', 'SAW', 'DRILL', 'FILE', 'CLAMP'],
  },
  {
    date: '2026-12-23',
    seed: 116,
    slug: 'country-picnic',
    title: 'Country Picnic',
    description:
      'A meadow 7×7 lunch word search hiding BASKET, NAPKIN, JUICE, BREAD, and GRAPE.',
    words: ['BASKET', 'NAPKIN', 'JUICE', 'BREAD', 'GRAPE'],
  },
  {
    date: '2026-12-24',
    seed: 117,
    slug: 'wild-tracks',
    title: 'Wild Tracks',
    description:
      'A woodland-trail 7×7 wildlife word search featuring FOX, DEER, OTTER, BADGER, and HARE.',
    words: ['FOX', 'DEER', 'OTTER', 'BADGER', 'HARE'],
  },
  {
    date: '2026-12-25',
    seed: 118,
    slug: 'studio-colors',
    title: 'Studio Colors',
    description:
      'A painter-palette 7×7 color word search tucked with INDIGO, OCHRE, TEAL, CORAL, and MAUVE.',
    words: ['INDIGO', 'OCHRE', 'TEAL', 'CORAL', 'MAUVE'],
  },
  {
    date: '2026-12-26',
    seed: 119,
    slug: 'evening-tea',
    title: 'Evening Tea',
    description:
      'A soothing 7×7 teatime word search featuring KETTLE, STEEP, CUP, HONEY, and LEAVES.',
    words: ['KETTLE', 'STEEP', 'CUP', 'HONEY', 'LEAVES'],
  },
  {
    date: '2026-12-27',
    seed: 120,
    slug: 'museum-visit',
    title: 'Museum Visit',
    description:
      'A gallery 7×7 exhibit word search hiding FOSSIL, RELIC, STATUE, FRAME, and MURAL.',
    words: ['FOSSIL', 'RELIC', 'STATUE', 'FRAME', 'MURAL'],
  },
  {
    date: '2026-12-28',
    seed: 121,
    slug: 'riverbank',
    title: 'Riverbank',
    description:
      'A meandering 7×7 streamside word search featuring PEBBLE, EDDY, BANK, CANOE, and SEDGE.',
    words: ['PEBBLE', 'EDDY', 'BANK', 'CANOE', 'SEDGE'],
  },
  {
    date: '2026-12-29',
    seed: 122,
    slug: 'weekend-crafts',
    title: 'Weekend Crafts',
    description:
      'A tabletop 7×7 maker word search tucked with FELT, THREAD, BEADS, PAPER, and GLUE.',
    words: ['FELT', 'THREAD', 'BEADS', 'PAPER', 'GLUE'],
  },
  {
    date: '2026-12-30',
    seed: 123,
    slug: 'sunny-orchard',
    title: 'Sunny Orchard',
    description:
      'A sunlit 7×7 fruit-tree word search featuring CHERRY, APRICOT, FIG, OLIVE, and GUAVA.',
    words: ['CHERRY', 'APRICOT', 'FIG', 'OLIVE', 'GUAVA'],
  },
];
