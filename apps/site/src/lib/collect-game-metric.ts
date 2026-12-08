import { gameEvents, gameTypes, maxMetricSeconds } from './game-metrics.ts';

export interface GameMetricsDatabase {
  prepare(sql: string): { bind(...values: (string | number)[]): { run(): Promise<unknown> } };
}

export interface GameMetricsRateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

const requestLimit = 512;
const puzzleId = /^[a-z0-9][a-z0-9-]{0,119}$/;
const themeId = /^[a-z0-9][a-z0-9-]{0,48}$/;

export async function collectGameMetric(
  request: Request,
  database: GameMetricsDatabase,
  rateLimit: GameMetricsRateLimit,
): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' };
  const reply = (status: number) => new Response(null, { status, headers });

  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403);
  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') return reply(204);
  if (request.headers.get('Content-Type') !== 'application/json') return reply(415);
  const length = Number(request.headers.get('Content-Length'));
  if (!Number.isInteger(length) || length < 1 || length > requestLimit) return reply(400);

  let payload: unknown;
  try {
    const body = await request.text();
    if (body.length > requestLimit) return reply(400);
    payload = JSON.parse(body);
  } catch {
    return reply(400);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return reply(400);
  const { event, game, puzzle, theme = '', seconds = 0 } = payload as Record<string, unknown>;
  if (!gameEvents.some((value) => event === value) || !gameTypes.some((value) => game === value) ||
    typeof puzzle !== 'string' || !puzzleId.test(puzzle) ||
    typeof theme !== 'string' || (theme !== '' && !themeId.test(theme)) ||
    typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < 0 || seconds > maxMetricSeconds) {
    return reply(400);
  }
  if ((game === 'printables') !== (event === 'download')) return reply(400);

  try {
    // ASVS 2.4.1: Limit accepted events before writing to D1.
    const key = request.headers.get('CF-Connecting-IP') || 'unknown-client';
    if (!(await rateLimit.limit({ key })).success) {
      return new Response(null, { status: 429, headers: { ...headers, 'Retry-After': '60' } });
    }
    await database.prepare('INSERT INTO game_metrics (game, event, puzzle, theme, seconds) VALUES (?, ?, ?, ?, ?)')
      .bind(String(game), String(event), puzzle, theme, seconds).run();
  } catch {
    return reply(503);
  }
  return reply(204);
}
