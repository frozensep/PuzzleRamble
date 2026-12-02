export interface ExpansionPuzzleRecipe {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly seed: number;
  readonly words: readonly string[];
}

export interface ExpansionCollectionRecipe {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly puzzles: readonly ExpansionPuzzleRecipe[];
}

export const EXPANSION_RECIPES: readonly ExpansionCollectionRecipe[] = [
  {
    id: 'ocean',
    title: 'Ocean Collection',
    description:
      'Three coastal and deep-sea word searches covering reef life, ocean animals, and shoreline finds.',
    puzzles: [
      {
        slug: 'ocean-reef-life',
        title: 'Ocean Reef Life',
        description:
          'A coral-reef word search featuring CORAL, KELP, CLAM, SPONGE, and URCHIN.',
        seed: 201,
        words: ['CORAL', 'KELP', 'CLAM', 'SPONGE', 'URCHIN'],
      },
      {
        slug: 'ocean-animals',
        title: 'Ocean Animals',
        description:
          'An open-water marine life word search hiding DOLPHIN, WHALE, SHARK, SEAL, and TURTLE.',
        seed: 202,
        words: ['DOLPHIN', 'WHALE', 'SHARK', 'SEAL', 'TURTLE'],
      },
      {
        slug: 'ocean-shore',
        title: 'Ocean Shore',
        description:
          'A coastal shoreline word search tucked with BEACH, DUNE, SHELL, TIDE, and GULL.',
        seed: 203,
        words: ['BEACH', 'DUNE', 'SHELL', 'TIDE', 'GULL'],
      },
    ],
  },
  {
    id: 'space',
    title: 'Space Collection',
    description:
      'Three astronomy word searches exploring solar-system planets, space flight, and the night sky.',
    puzzles: [
      {
        slug: 'space-planets',
        title: 'Space Planets',
        description:
          'A solar-system word search featuring VENUS, EARTH, MARS, JUPITER, and SATURN.',
        seed: 204,
        words: ['VENUS', 'EARTH', 'MARS', 'JUPITER', 'SATURN'],
      },
      {
        slug: 'space-flight',
        title: 'Space Flight',
        description:
          'A mission-control word search hiding ROCKET, LAUNCH, ORBIT, PROBE, and CREW.',
        seed: 205,
        words: ['ROCKET', 'LAUNCH', 'ORBIT', 'PROBE', 'CREW'],
      },
      {
        slug: 'space-night-sky',
        title: 'Space Night Sky',
        description:
          'A stargazing word search tucked with STAR, MOON, COMET, METEOR, and GALAXY.',
        seed: 206,
        words: ['STAR', 'MOON', 'COMET', 'METEOR', 'GALAXY'],
      },
    ],
  },
  {
    id: 'weather',
    title: 'Weather Collection',
    description:
      'Two sky-watching word searches featuring cloud formations and stormy weather.',
    puzzles: [
      {
        slug: 'weather-clouds',
        title: 'Weather Clouds',
        description:
          'A sky-gazing cloud word search featuring CUMULUS, CIRRUS, NIMBUS, MIST, and FOG.',
        seed: 207,
        words: ['CUMULUS', 'CIRRUS', 'NIMBUS', 'MIST', 'FOG'],
      },
      {
        slug: 'weather-storms',
        title: 'Weather Storms',
        description:
          'A brisk storm-watching word search hiding THUNDER, GALE, SQUALL, HAIL, and GUST.',
        seed: 208,
        words: ['THUNDER', 'GALE', 'SQUALL', 'HAIL', 'GUST'],
      },
    ],
  },
  {
    id: 'farm',
    title: 'Farm Collection',
    description:
      'Two countryside word searches highlighting farm animals and field crops.',
    puzzles: [
      {
        slug: 'farm-animals',
        title: 'Farm Animals',
        description:
          'A barnyard word search tucked with HORSE, SHEEP, GOAT, DUCK, and CHICKEN.',
        seed: 209,
        words: ['HORSE', 'SHEEP', 'GOAT', 'DUCK', 'CHICKEN'],
      },
      {
        slug: 'farm-crops',
        title: 'Farm Crops',
        description:
          'A harvest-field word search featuring WHEAT, BARLEY, CORN, OATS, and RYE.',
        seed: 210,
        words: ['WHEAT', 'BARLEY', 'CORN', 'OATS', 'RYE'],
      },
    ],
  },
  {
    id: 'food',
    title: 'Food Collection',
    description:
      'Two kitchen and market word searches celebrating fresh orchard fruit and homemade baking.',
    puzzles: [
      {
        slug: 'food-orchard-fruit',
        title: 'Orchard Fruit',
        description:
          'A bright produce-stand word search inspired by crisp orchard harvests and sweet seasonal fruit.',
        seed: 211,
        words: ['APPLE', 'PEACH', 'MANGO', 'PLUM', 'CHERRY'],
      },
      {
        slug: 'food-home-baking',
        title: 'Home Baking',
        description:
          'A cozy kitchen word search centered on warm ovens, pantry staples, and fresh-baked loaves.',
        seed: 212,
        words: ['FLOUR', 'YEAST', 'DOUGH', 'OVEN', 'LOAF'],
      },
    ],
  },
  {
    id: 'travel',
    title: 'Travel Collection',
    description:
      'Two journey-themed word searches exploring scenic rail travel and open-highway road trips.',
    puzzles: [
      {
        slug: 'travel-rail-journeys',
        title: 'Rail Journeys',
        description:
          'A classic train-travel word search evoking station platforms, iron tracks, and scenic rail lines.',
        seed: 213,
        words: ['TRAIN', 'TRACK', 'DEPOT', 'COACH', 'TICKET'],
      },
      {
        slug: 'travel-road-trips',
        title: 'Road Trips',
        description:
          'An open-highway word search built around roadside stops, paper maps, and long scenic drives.',
        seed: 214,
        words: ['ROUTE', 'MOTEL', 'HIGHWAY', 'MAP', 'CRUISE'],
      },
    ],
  },
  {
    id: 'holidays',
    title: 'Holidays Collection',
    description:
      'Two festive word searches celebrating cozy winter gatherings and joyful New Year traditions.',
    puzzles: [
      {
        slug: 'holidays-winter-celebrations',
        title: 'Winter Celebrations',
        description:
          'A seasonal word search filled with glowing hearthside traditions, evergreen decor, and winter cheer.',
        seed: 215,
        words: ['WREATH', 'CANDLE', 'GARLAND', 'CAROL', 'FEAST'],
      },
      {
        slug: 'holidays-new-year',
        title: 'New Year Traditions',
        description:
          'A midnight-countdown word search highlighting celebratory toasts, bright wishes, and fresh beginnings.',
        seed: 216,
        words: ['CLOCK', 'TOAST', 'CHIME', 'WISH', 'BALLOON'],
      },
    ],
  },
  {
    id: 'nostalgia',
    title: 'Nostalgia Collection',
    description:
      'Two throwback word searches revisiting classic arcade games and old-fashioned neighborhood pastimes.',
    puzzles: [
      {
        slug: 'nostalgia-retro-games',
        title: 'Retro Games',
        description:
          'A classic-arcade word search recalling glowing cabinets, pixel adventures, and pocketfuls of quarters.',
        seed: 217,
        words: ['ARCADE', 'PIXEL', 'TOKEN', 'SCORE', 'QUEST'],
      },
      {
        slug: 'nostalgia-classic-pastimes',
        title: 'Classic Pastimes',
        description:
          'A leisurely throwback word search celebrating parlor tables, backyard hobbies, and timeless afternoon play.',
        seed: 218,
        words: ['MARBLES', 'JIGSAW', 'QUILT', 'KITE', 'DOMINO'],
      },
    ],
  },
  {
    id: 'sports',
    title: 'Sports Collection',
    description:
      'Two court-sports word searches highlighting fast-paced tennis rallies and championship basketball play.',
    puzzles: [
      {
        slug: 'sports-tennis',
        title: 'Tennis Rally',
        description:
          'A baseline-to-net word search capturing crisp serves, long rallies, and match-point tension.',
        seed: 219,
        words: ['SERVE', 'VOLLEY', 'RACKET', 'DEUCE', 'COURT'],
      },
      {
        slug: 'sports-basketball',
        title: 'Basketball Hoops',
        description:
          'A hardwood-court word search built around fast breaks, sharp passes, and swishing jump shots.',
        seed: 220,
        words: ['DRIBBLE', 'REBOUND', 'LAYUP', 'HOOP', 'DUNK'],
      },
    ],
  },
  {
    id: 'music',
    title: 'Music Collection',
    description:
      'Two melodic word searches exploring musical rhythm and concert-stage instruments.',
    puzzles: [
      {
        slug: 'music-rhythm',
        title: 'Musical Rhythm',
        description:
          'A tempo-driven word search tuned to steady beats, lively cadences, and keeping time in song.',
        seed: 221,
        words: ['TEMPO', 'CADENCE', 'PULSE', 'BEAT', 'METER'],
      },
      {
        slug: 'music-instruments',
        title: 'Concert Instruments',
        description:
          'An ensemble word search spotlighting strings, brass, woodwinds, and percussion heard on stage.',
        seed: 222,
        words: ['VIOLIN', 'TRUMPET', 'FLUTE', 'CELLO', 'DRUM'],
      },
    ],
  },
  {
    id: 'dinosaurs',
    title: 'Dinosaurs Collection',
    description:
      'Two prehistoric word searches uncovering museum fossils and remarkable dinosaur traits.',
    puzzles: [
      {
        slug: 'dinosaurs-fossils',
        title: 'Fossil Discoveries',
        description:
          'A field-dig word search exploring ancient stone layers, preserved remains, and paleontology finds.',
        seed: 223,
        words: ['FOSSIL', 'AMBER', 'STRATA', 'BONE', 'QUARRY'],
      },
      {
        slug: 'dinosaurs-traits',
        title: 'Dinosaur Traits',
        description:
          'A prehistoric anatomy word search highlighting armored plates, sharp talons, and towering frames.',
        seed: 224,
        words: ['CLAW', 'CREST', 'SCALES', 'PLATES', 'TAIL'],
      },
    ],
  },
];
