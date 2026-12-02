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
];
