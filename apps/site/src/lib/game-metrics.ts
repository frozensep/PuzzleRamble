export const gameEvents = ['start', 'solve', 'loss', 'restart', 'reveal', 'next', 'download'] as const;
export const gameTypes = ['word-search', 'crossword', 'hangman', 'stop-the-press', 'printables'] as const;

export type GameEvent = typeof gameEvents[number];
export type GameType = typeof gameTypes[number];
export type GameMetric = {
  event: GameEvent;
  game: GameType;
  puzzle: string;
  theme?: string;
  seconds?: number;
};

export const metricsPath = '/api/game-metrics';
export const maxMetricSeconds = 86400;
