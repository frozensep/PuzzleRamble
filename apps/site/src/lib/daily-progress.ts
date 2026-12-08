import { isValidCalendarDate } from './daily-date.ts';

export function readProgress(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function writeProgress(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Play remains available when storage is disabled.
  }
}

export function dailyStreak(game: string, today: string, solvedDay?: string): number {
  const key = `word-puzzle-games:solves:v1:${game}`;
  const stored = readProgress(key);
  const solved = new Set(Array.isArray(stored) ? stored.filter(
    (day): day is string => typeof day === 'string' && isValidCalendarDate(day),
  ) : []);
  if (solvedDay === today && !solved.has(today)) {
    solved.add(today);
    writeProgress(key, [...solved].sort().slice(-400));
  }
  const day = 86_400_000;
  let cursor = Date.parse(today);
  if (!solved.has(today)) cursor -= day;
  let count = 0;
  while (solved.has(new Date(cursor).toISOString().slice(0, 10))) {
    count++;
    cursor -= day;
  }
  return count;
}
