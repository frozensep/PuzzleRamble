export const gameLibrary = [
  { id: 'daily-word-search', title: 'Daily Word Search', href: '/daily/word-search/', motif: 'W O R D', tone: 'plum', description: 'Find ten hidden words in a fresh themed grid.' },
  { id: 'crossword', title: 'Crosswords', href: '/play/crossword/', motif: 'C + W', tone: 'blue', description: 'Follow the clues, fill the squares, and make the words meet.' },
  { id: 'hangman', title: 'Hangman', href: '/play/hangman/', motif: 'A _ E', tone: 'clay', description: 'Reveal a word letter by letter before six misses. Play daily or practise.' },
  { id: 'word-ladder', title: 'Word Ladder', href: '/play/word-ladder/', motif: 'A → B', tone: 'blue', description: 'Change one letter at a time to connect two words.' },
  { id: 'anagram', title: 'Anagram Challenge', href: '/play/anagram/', motif: 'B A C', tone: 'plum', description: 'Put a set of scrambled letters back in order.' },
  { id: 'letter-grid', title: 'Letter Grid', href: '/play/letter-grid/', motif: 'A • Z', tone: 'clay', description: 'Trace neighbouring letters to find words in a 4×4 board.' },
  { id: 'daily-guess', title: 'Daily Guess', href: '/play/daily-guess/', motif: '◆ ◐ ×', tone: 'plum', description: 'Deduce a secret five-letter word with clues after each guess.' },
] as const;

export type LibraryGame = typeof gameLibrary[number];
export type NewGame = Exclude<LibraryGame['id'], 'daily-word-search' | 'crossword'>;
