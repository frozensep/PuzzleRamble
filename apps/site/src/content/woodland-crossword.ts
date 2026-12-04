import { parseCrossword } from '../../../../packages/puzzle-engine/src/crossword/puzzle.ts';

export const WOODLAND_CROSSWORD = parseCrossword({
  id: 'woodland-trail-crossword-v1',
  title: 'Along the Woodland Trail',
  grid: [
    'S#M#DUSK#',
    'LEAF##H#B',
    'O#P#L#A#R',
    'P#L#O#D#A',
    'EVERGREEN',
    '###I####C',
    'POND#RUSH',
    '###G###A#',
    'PINE###P#',
  ],
  clues: [
    { number: 1, direction: 'down', text: 'Land that rises or falls at an angle' },
    { number: 2, direction: 'down', text: "Tree whose leaf appears on Canada's flag" },
    { number: 3, direction: 'across', text: 'Fading light after sunset' },
    { number: 4, direction: 'down', text: 'Cool patch beneath a wide tree' },
    { number: 5, direction: 'across', text: 'Part of a tree you might press between book pages' },
    { number: 6, direction: 'down', text: 'Tree limb that can hold a nest' },
    { number: 7, direction: 'down', text: 'Fallen trunk used as a makeshift bench' },
    { number: 8, direction: 'across', text: 'Tree that stays green through winter' },
    { number: 9, direction: 'down', text: 'Long, narrow crest of a hill' },
    { number: 10, direction: 'across', text: 'Small body of still water' },
    { number: 11, direction: 'across', text: "Grasslike plant at a pond's edge" },
    { number: 12, direction: 'down', text: 'Liquid tapped from a maple' },
    { number: 13, direction: 'across', text: 'Tree with needles and cones' },
  ],
});
