export const answers = 'ALERT APPLE BEACH BERRY BLEND BREAD BRICK CHAIR CHARM CLOUD CORAL CRANE DANCE DREAM FLAME FRESH GLOBE GRACE GRAPE GREEN HONEY HORSE LIGHT MAPLE METAL NIGHT OCEAN OLIVE PAINT PEACH PEARL PIANO PLANT PLATE QUART RIVER SHEEP SHINE SLATE SMILE SOLAR SPICE STONE STORM SUGAR TABLE THYME TIGER TOAST TRAIN TRAIL WATER WHEAT WORLD'.split(' ');
export const hangmanAnswers = 'ACORN ALBUM ANGEL APRON BADGE BASIL BLUSH BOARD BOOTS BROOM CANDY CEDAR CHESS CHIME COAST COCOA DIVER DOUGH EAGLE FEAST FLOUR FRUIT GHOST GLASS GRAIN HERON JELLY JUICE KNIFE LEMON LILAC LUNAR MANGO MEDAL MELON MOUSE MUSIC NOVEL OTTER PANSY PASTA PETAL PILOT POUCH RANCH ROBIN ROSES SHELL SKATE SNAIL SNOWY SOCKS SPRAY SWIRL TOWEL TULIP VIOLA WAGON WEAVE WHALE'.split(' ');
export const anagramAnswers = 'ACRES AMPLE ANGLE BAKER BEANS BEAST BISON BRAVE CAMEL CLEAT CLEAN CLEAR CREST CROWN DIARY DRAIN EARTH ENJOY FABLE FAINT FIELD FINCH FROST GIANT GLIDE GUARD HEART HIKER IVORY KNACK LAYER LEARN LODGE LOYAL MARCH MIGHT MINER MODEL MORAL NORTH OPERA OUTER PANEL PATCH PIVOT PLAIN PRIZE REACH ROAST SCARF SCORE SCOUT SHADE SHORE SLOPE SNAKE SPACE SPEAR STEAM SWEEP TEMPO TOWER TREAT TROUT VAPOR VOCAL YEAST ZEBRA'.split(' ');

export const ladders = [
  ['COLD', 'CORD', 'CARD', 'WARD', 'WARM'],
  ['HEAD', 'HEAL', 'TEAL', 'TELL', 'TALL', 'TAIL'],
  ['LOVE', 'LIVE', 'LIFE'],
  ['LEAD', 'LOAD', 'GOAD', 'GOLD'],
  ['FOOL', 'POOL', 'POLL', 'POLE', 'PALE', 'SALE', 'SAGE'],
  ['HARD', 'HARE', 'CARE', 'CORE', 'CORD', 'COLD'],
] as const;
export const grids = [
  'SNETRAWKCDDRKNIE', 'EIIGYRNOHNPAGSIO', 'TLLMDNNOUSNSLIII', 'LKRLRAUSBPDVISAN',
  'RLWIIISHLEETTSBE', 'OUPUHPOBPBRMIUST', 'CBASEORLCLFCINEC', 'OCEESTHSONHELELI',
  'ECEBPEYLBUWUBDIN', 'MNIBPHIECDNLMEKP', 'SDSUOPECLWIERALV', 'LTMUENATDAYRBUNB',
  'EISEIOUUBMAUBECC', 'ELEROHOHUOTHOTAB', 'SMDORRAPIDTOEOHA', 'SSODSAELPAHLEUSK',
  'SOIKNLUMURGRMLWE', 'HPMIBEKEOVOEIYPR', 'ALBADAMPVOMIATND', 'FISLEPIIENRASLLA',
  'EUHTONHKPUAAIVTA', 'THMMIOSNSCDILFPA', 'NHGTIPSMSCLRBLEE', 'TNLSOAAEKAEMOOUT',
  'YMYTETNEEIVLSSEC', 'TEOREWCNBIOMIIIT', 'UNRINILAILIMHCBN', 'YHLTVGUEIPPCVAIO',
  'NFHLPBKVOPDUASIL', 'EIEOIFHPMDLITMYK', 'UEIEPDKMNILALIUA', 'AOHHEDAESRLUHRES',
];

export function dailyIndex(day: string, size: number): number {
  const offset = Math.floor(Date.parse(day) / 86_400_000);
  return ((offset % size) + size) % size;
}

export function oneLetterApart(a: string, b: string): boolean {
  return a.length === b.length && [...a].filter((letter, index) => letter !== b[index]).length === 1;
}

export function signature(word: string): string {
  return [...word].sort().join('');
}

export type Clue = 'exact' | 'elsewhere' | 'absent';

export function scoreGuess(answer: string, guess: string): Clue[] {
  const remaining = [...answer];
  const clues: Clue[] = [...guess].map((letter, index) => {
    if (letter !== answer[index]) return 'absent';
    remaining[index] = '';
    return 'exact';
  });
  for (let index = 0; index < guess.length; index++) {
    if (clues[index] === 'exact') continue;
    const match = remaining.indexOf(guess[index]);
    if (match === -1) continue;
    remaining[match] = '';
    clues[index] = 'elsewhere';
  }
  return clues;
}

export function adjacent(a: number, b: number): boolean {
  return a !== b && Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) <= 1 && Math.abs(a % 4 - b % 4) <= 1;
}

export function validGridPath(path: number[]): boolean {
  return path.length >= 3 && path.length <= 5 && new Set(path).size === path.length &&
    path.every((tile, index) => Number.isInteger(tile) && tile >= 0 && tile < 16 && (!index || adjacent(path[index - 1], tile)));
}
