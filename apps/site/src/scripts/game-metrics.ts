import { maxMetricSeconds, metricsPath, type GameMetric } from '../lib/game-metrics.ts';

export const metricsOptOutKey = 'word-puzzle-games:metrics-opt-out';

export function recordGameMetric(metric: GameMetric): void {
  if (navigator.doNotTrack === '1' || ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true)) return;
  try {
    if (localStorage.getItem(metricsOptOutKey) === '1') return;
  } catch {
    return;
  }
  void fetch(metricsPath, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metric),
    keepalive: true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  }).catch(() => {});
}

export function trackGameRound(puzzle: () => Pick<GameMetric, 'game' | 'puzzle' | 'theme'>) {
  let startedAt: number | undefined;
  let finished = false;

  return {
    start() {
      if (startedAt !== undefined || finished) return;
      startedAt = performance.now();
      recordGameMetric({ ...puzzle(), event: 'start' });
    },
    finish(event: 'solve' | 'loss') {
      if (finished) return;
      finished = true;
      if (startedAt === undefined) return;
      const seconds = Math.min(maxMetricSeconds, Math.round((performance.now() - startedAt) / 1000));
      recordGameMetric({ ...puzzle(), event, seconds });
    },
    action(event: 'restart' | 'reveal' | 'next') {
      recordGameMetric({ ...puzzle(), event });
    },
    reset() {
      startedAt = undefined;
      finished = false;
    },
  };
}
