import type { Direction } from '../../packages/puzzle-engine/src/word-search/types.ts';

export interface DailyRecipe {
  readonly date: string;
  readonly seed: number;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly words: readonly string[];
}

export const DAILY_GRID_ROWS = 12;
export const DAILY_GRID_COLUMNS = 12;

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
    date: '2026-12-01',
    seed: 42,
    slug: 'woodland-word-search',
    title: 'Woodland Word Search',
    description:
      'A quiet 12×12 forest-floor puzzle featuring MAPLE, FERN, ASPEN, ELM, and MOSS.',
    words: ['MAPLE', 'FERN', 'ASPEN', 'ELM', 'MOSS', 'CEDAR', 'BIRCH', 'ACORN', 'TWIG', 'LICHEN'],
  },
  {
    date: '2026-12-02',
    seed: 81,
    slug: 'garden-flowers',
    title: 'Garden Flowers',
    description:
      'A bright 12×12 flower-bed word search featuring TULIP, DAISY, ROSE, LILY, and IRIS.',
    words: ['TULIP', 'DAISY', 'ROSE', 'LILY', 'IRIS', 'PEONY', 'DAHLIA', 'POPPY', 'VIOLET', 'ZINNIA'],
  },
  {
    date: '2026-12-03',
    seed: 24,
    slug: 'woodland-trees',
    title: 'Woodland Trees',
    description:
      'A calm canopy-themed 12×12 word search hiding CEDAR, BIRCH, WILLOW, PINE, and SPRUCE.',
    words: ['CEDAR', 'BIRCH', 'WILLOW', 'PINE', 'SPRUCE', 'HEMLOCK', 'LARCH', 'HICKORY', 'BEECH', 'WALNUT'],
  },
  {
    date: '2026-12-04',
    seed: 19,
    slug: 'garden-herbs',
    title: 'Garden Herbs',
    description:
      'A fragrant 12×12 kitchen-garden word search hiding BASIL, THYME, MINT, DILL, and SAGE.',
    words: ['BASIL', 'THYME', 'MINT', 'DILL', 'SAGE', 'CHIVES', 'PARSLEY', 'OREGANO', 'TARRAGON', 'ROSEMARY'],
  },
  {
    date: '2026-12-05',
    seed: 71,
    slug: 'woodland-birds',
    title: 'Woodland Birds',
    description:
      'A gentle birdwatching 12×12 word search tucked with ROBIN, WREN, FINCH, HERON, and OWL.',
    words: ['ROBIN', 'WREN', 'FINCH', 'HERON', 'OWL', 'THRUSH', 'NUTHATCH', 'WARBLER', 'BLUEJAY', 'WOODPECKER'],
  },
  {
    date: '2026-12-06',
    seed: 67,
    slug: 'garden-tools',
    title: 'Garden Tools',
    description:
      'A potting-shed 12×12 word search tucked with SPADE, RAKE, HOE, GLOVES, and TWINE.',
    words: ['SPADE', 'RAKE', 'HOE', 'GLOVES', 'TWINE', 'TROWEL', 'PRUNERS', 'HOSE', 'SCOOP', 'WATERINGCAN'],
  },
  {
    date: '2026-12-07',
    seed: 100,
    slug: 'autumn-walk',
    title: 'Autumn Walk',
    description:
      'A crisp 12×12 autumn-stroll word search featuring ACORN, AMBER, LEAF, PATH, and OAK.',
    words: ['ACORN', 'AMBER', 'LEAF', 'PATH', 'OAK', 'TRAIL', 'MAPLE', 'BREEZE', 'PINE', 'TWIG'],
  },
  {
    date: '2026-12-08',
    seed: 101,
    slug: 'night-sky',
    title: 'Night Sky',
    description:
      'A stargazing 12×12 word search hiding MOON, COMET, STAR, ORBIT, and NOVA.',
    words: ['MOON', 'COMET', 'STAR', 'ORBIT', 'NOVA', 'VENUS', 'GALAXY', 'PLANET', 'ECLIPSE', 'METEOR'],
  },
  {
    date: '2026-12-09',
    seed: 102,
    slug: 'library-visit',
    title: 'Library Visit',
    description:
      'A quiet 12×12 reading-room word search tucked with BOOK, INDEX, PAGE, SHELF, and NOVEL.',
    words: ['BOOK', 'INDEX', 'PAGE', 'SHELF', 'NOVEL', 'AUTHOR', 'COVER', 'POETRY', 'ARCHIVE', 'READER'],
  },
  {
    date: '2026-12-10',
    seed: 103,
    slug: 'seaside-finds',
    title: 'Seaside Finds',
    description:
      'A coastal 12×12 shoreline word search featuring SHELL, TIDE, SAND, KELP, and CRAB.',
    words: ['SHELL', 'TIDE', 'SAND', 'KELP', 'CRAB', 'FOAM', 'PEBBLE', 'DRIFTWOOD', 'SEAWEED', 'JETTY'],
  },
  {
    date: '2026-12-11',
    seed: 104,
    slug: 'winter-weather',
    title: 'Winter Weather',
    description:
      'A brisk 12×12 winter-forecast word search hiding SNOW, FROST, SLEET, ICE, and WIND.',
    words: ['SNOW', 'FROST', 'SLEET', 'ICE', 'WIND', 'HAIL', 'CLOUD', 'FLURRY', 'WHITEOUT', 'BLIZZARD'],
  },
  {
    date: '2026-12-12',
    seed: 105,
    slug: 'kitchen-baking',
    title: 'Kitchen Baking',
    description:
      'A warm 12×12 bakery-bench word search featuring FLOUR, DOUGH, YEAST, OVEN, and CRUMB.',
    words: ['FLOUR', 'DOUGH', 'YEAST', 'OVEN', 'CRUMB', 'MIXER', 'BUTTER', 'SUGAR', 'WHISK', 'TIMER'],
  },
  {
    date: '2026-12-13',
    seed: 106,
    slug: 'mountain-trail',
    title: 'Mountain Trail',
    description:
      'An alpine 12×12 hiking word search tucked with RIDGE, SUMMIT, ROCK, SLOPE, and PEAK.',
    words: ['RIDGE', 'SUMMIT', 'ROCK', 'SLOPE', 'PEAK', 'CLEAT', 'BIVOUAC', 'PATH', 'CAIRN', 'BOOTS'],
  },
  {
    date: '2026-12-14',
    seed: 107,
    slug: 'morning-market',
    title: 'Morning Market',
    description:
      'A fresh 12×12 produce-stand word search featuring APPLE, PEAR, PEACH, PLUM, and MELON.',
    words: ['APPLE', 'PEAR', 'PEACH', 'PLUM', 'MELON', 'FIG', 'GUAVA', 'CHERRY', 'MANGO', 'QUINCE'],
  },
  {
    date: '2026-12-15',
    seed: 108,
    slug: 'pond-life',
    title: 'Pond Life',
    description:
      'A calm 12×12 waterside word search hiding FROG, NEWT, REED, DUCK, and LOTUS.',
    words: ['FROG', 'NEWT', 'REED', 'DUCK', 'LOTUS', 'HERON', 'ALGAE', 'MINNOW', 'TURTLE', 'DRAGONFLY'],
  },
  {
    date: '2026-12-16',
    seed: 109,
    slug: 'music-room',
    title: 'Music Room',
    description:
      'A melodic 12×12 instrument word search featuring PIANO, CELLO, DRUM, FLUTE, and HARP.',
    words: ['PIANO', 'CELLO', 'DRUM', 'FLUTE', 'HARP', 'OBOE', 'VIOLA', 'TRUMPET', 'BANJO', 'GONG'],
  },
  {
    date: '2026-12-17',
    seed: 110,
    slug: 'cozy-evening',
    title: 'Cozy Evening',
    description:
      'A fireside 12×12 comfort word search tucked with QUILT, LAMP, SOCKS, COCOA, and CHAIR.',
    words: ['QUILT', 'LAMP', 'SOCKS', 'COCOA', 'CHAIR', 'SLIPPERS', 'BLANKET', 'BOOK', 'HEARTH', 'CUSHION'],
  },
  {
    date: '2026-12-18',
    seed: 111,
    slug: 'desert-plants',
    title: 'Desert Plants',
    description:
      'A sunlit 12×12 arid-garden word search featuring CACTUS, YUCCA, AGAVE, ALOE, and SOTOL.',
    words: ['CACTUS', 'YUCCA', 'AGAVE', 'ALOE', 'SOTOL', 'PRICKLE', 'BLOOM', 'ROOT', 'ROSETTE', 'SUCCULENT'],
  },
  {
    date: '2026-12-19',
    seed: 112,
    slug: 'train-journey',
    title: 'Train Journey',
    description:
      'A scenic 12×12 railway word search hiding TRAIN, TRACK, CABIN, RAIL, and DEPOT.',
    words: ['TRAIN', 'TRACK', 'CABIN', 'RAIL', 'DEPOT', 'CONDUCTOR', 'TICKET', 'TIMETABLE', 'STATION', 'SIGNAL'],
  },
  {
    date: '2026-12-20',
    seed: 113,
    slug: 'citrus-grove',
    title: 'Citrus Grove',
    description:
      'A zesty 12×12 orchard word search featuring LEMON, LIME, ORANGE, POMELO, and ZEST.',
    words: ['LEMON', 'LIME', 'ORANGE', 'POMELO', 'ZEST', 'TANGERINE', 'CITRON', 'KUMQUAT', 'CALAMANSI', 'MANDARIN'],
  },
  {
    date: '2026-12-21',
    seed: 114,
    slug: 'ocean-giants',
    title: 'Ocean Giants',
    description:
      'A deep-sea 12×12 marine word search tucked with WHALE, ORCA, RAY, SHARK, and SQUID.',
    words: ['WHALE', 'ORCA', 'RAY', 'SHARK', 'SQUID', 'MANATEE', 'DOLPHIN', 'WALRUS', 'NARWHAL', 'OCTOPUS'],
  },
  {
    date: '2026-12-22',
    seed: 115,
    slug: 'workshop-tools',
    title: 'Workshop Tools',
    description:
      'A workbench 12×12 craft word search featuring HAMMER, SAW, DRILL, FILE, and CLAMP.',
    words: ['HAMMER', 'SAW', 'DRILL', 'FILE', 'CLAMP', 'WRENCH', 'PLIERS', 'MALLET', 'LEVEL', 'VISE'],
  },
  {
    date: '2026-12-23',
    seed: 116,
    slug: 'country-picnic',
    title: 'Country Picnic',
    description:
      'A meadow 12×12 lunch word search hiding BASKET, NAPKIN, JUICE, BREAD, and GRAPE.',
    words: ['BASKET', 'NAPKIN', 'JUICE', 'BREAD', 'GRAPE', 'BLANKET', 'THERMOS', 'CHEESE', 'SALAD', 'MEADOW'],
  },
  {
    date: '2026-12-24',
    seed: 117,
    slug: 'wild-tracks',
    title: 'Wild Tracks',
    description:
      'A woodland-trail 12×12 wildlife word search featuring FOX, DEER, OTTER, BADGER, and HARE.',
    words: ['FOX', 'DEER', 'OTTER', 'BADGER', 'HARE', 'RACCOON', 'WOLF', 'LYNX', 'MOOSE', 'BOAR'],
  },
  {
    date: '2026-12-25',
    seed: 118,
    slug: 'studio-colors',
    title: 'Studio Colors',
    description:
      'A painter-palette 12×12 color word search tucked with INDIGO, OCHRE, TEAL, CORAL, and MAUVE.',
    words: ['INDIGO', 'OCHRE', 'TEAL', 'CORAL', 'MAUVE', 'CRIMSON', 'SIENNA', 'VERMILION', 'LILAC', 'BROWN'],
  },
  {
    date: '2026-12-26',
    seed: 119,
    slug: 'evening-tea',
    title: 'Evening Tea',
    description:
      'A soothing 12×12 teatime word search featuring KETTLE, STEEP, CUP, HONEY, and LEAVES.',
    words: ['KETTLE', 'STEEP', 'CUP', 'HONEY', 'LEAVES', 'MUG', 'BERGAMOT', 'STRAINER', 'INFUSION', 'GINGER'],
  },
  {
    date: '2026-12-27',
    seed: 120,
    slug: 'museum-visit',
    title: 'Museum Visit',
    description:
      'A gallery 12×12 exhibit word search hiding FOSSIL, RELIC, STATUE, FRAME, and MURAL.',
    words: ['FOSSIL', 'RELIC', 'STATUE', 'FRAME', 'MURAL', 'GALLERY', 'EXHIBIT', 'DOCENT', 'DISPLAY', 'CURATOR'],
  },
  {
    date: '2026-12-28',
    seed: 121,
    slug: 'riverbank',
    title: 'Riverbank',
    description:
      'A meandering 12×12 streamside word search featuring PEBBLE, EDDY, BANK, CANOE, and SEDGE.',
    words: ['PEBBLE', 'EDDY', 'BANK', 'CANOE', 'SEDGE', 'WILLOW', 'RAPID', 'CURRENT', 'OTTER', 'SHORE'],
  },
  {
    date: '2026-12-29',
    seed: 122,
    slug: 'weekend-crafts',
    title: 'Weekend Crafts',
    description:
      'A tabletop 12×12 maker word search tucked with FELT, THREAD, BEADS, PAPER, and GLUE.',
    words: ['FELT', 'THREAD', 'BEADS', 'PAPER', 'GLUE', 'RIBBON', 'SCISSORS', 'PAINT', 'STENCIL', 'FABRIC'],
  },
  {
    date: '2026-12-30',
    seed: 123,
    slug: 'sunny-orchard',
    title: 'Sunny Orchard',
    description:
      'A sunlit 12×12 fruit-tree word search featuring CHERRY, APRICOT, FIG, OLIVE, and GUAVA.',
    words: ['CHERRY', 'APRICOT', 'FIG', 'OLIVE', 'GUAVA', 'PEACH', 'PEAR', 'PLUM', 'MANGO', 'ALMOND'],
  },
];
