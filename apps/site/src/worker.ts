import inventory from './content/daily-prepared.json';
import { HOME_WORD_SEARCH_SLUGS } from './content/home-word-searches.ts';
import { formatDailyDateLabel, newYorkDate, selectDailyDate } from './lib/daily-date.ts';
import { collectGameMetric, type GameMetricsDatabase, type GameMetricsRateLimit } from './lib/collect-game-metric.ts';
import { metricsPath } from './lib/game-metrics.ts';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GAME_METRICS: GameMetricsDatabase;
  GAME_METRICS_RATE_LIMIT: GameMetricsRateLimit;
}

const archivePath = '/daily/word-search/';
const schedule = new Map(inventory.entries.map(({ date, title }) => [date, title]));
const dates = [...schedule.keys()];

function unavailable(message = 'Not found'): Response {
  return new Response(message, {
    status: 404,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function dynamicResponse(response: Response, method: string): Response {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store, no-transform');
  headers.delete('ETag');
  headers.delete('Content-Length');
  return new Response(method === 'HEAD' ? null : response.body, {
    status: response.status,
    headers,
  });
}

const site = {
  async fetch(request: Request, { ASSETS, GAME_METRICS, GAME_METRICS_RATE_LIMIT }: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === metricsPath) {
      return collectGameMetric(request, GAME_METRICS, GAME_METRICS_RATE_LIMIT);
    }
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname).replace(/\/{2,}/g, '/');
    } catch {
      return unavailable();
    }

    if (pathname === '/homepage-editions' || pathname.startsWith('/homepage-editions/')) return unavailable();
    if (pathname === '/index.html') return Response.redirect(new URL('/', url), 308);

    const today = newYorkDate(new Date());
    const home = pathname === '/';
    if (home || pathname === archivePath) {
      const selection = selectDailyDate(dates, today);
      const date = selection.status === 'upcoming' ? null : selection.date;
      const title = date ? schedule.get(date) : undefined;
      const rewriter = new HTMLRewriter();
      let assetPath = archivePath;
      if (home) {
        const slug = HOME_WORD_SEARCH_SLUGS[Math.floor(Math.random() * HOME_WORD_SEARCH_SLUGS.length)];
        assetPath = `/homepage-editions/${slug}/`;
        if (date && title && selection.status === 'today') {
          rewriter
            .on('[data-daily-kicker]', { element: (el) => { el.setInnerContent('Today’s Challenge'); } })
            .on('[data-daily-headline]', { element: (el) => { el.setInnerContent(`Daily Word Search: ${title}`); } })
            .on('[data-daily-play]', { element: (el) => { el.setAttribute('href', `${archivePath}${date}/`); } });
        }
      } else {
        rewriter
          .on('[data-daily-archive]', { element: (el) => { el.removeAttribute('hidden'); } })
          .on('[data-daily-archive-date]', { element: (el) => {
            if ((el.getAttribute('data-daily-archive-date') ?? '') >= today) el.remove();
          } });
        if (date && title) {
          const label = formatDailyDateLabel(date);
          const current = selection.status === 'today';
          rewriter
            .on('[data-daily-status]', { element: (el) => {
              el.setInnerContent(current ? `Today’s puzzle (${label}): ${title}.` : 'No puzzle is scheduled today. Play the most recent edition.');
            } })
            .on('[data-daily-action-wrap]', { element: (el) => { el.removeAttribute('hidden'); } })
            .on('[data-daily-action]', { element: (el) => {
              el.setAttribute('href', `${archivePath}${date}/`);
              el.setInnerContent(current ? `Play today’s puzzle: ${title}` : `Play the most recent puzzle: ${title}`);
            } });
        }
      }
      const asset = await ASSETS.fetch(new Request(new URL(assetPath, url)));
      return dynamicResponse(rewriter.transform(asset), request.method);
    }

    if (pathname === '/daily/word-search' || pathname === `${archivePath}index.html`) {
      return Response.redirect(new URL(archivePath, url), 308);
    }
    if (pathname.startsWith(archivePath)) {
      const date = pathname.slice(archivePath.length).match(/^(\d{4}-\d{2}-\d{2})(?:\/index\.html|\.html|\/)?$/)?.[1];
      if (!date || !schedule.has(date)) return unavailable();
      if (date > today) return unavailable('This puzzle has not been released yet.');
    }
    return ASSETS.fetch(request);
  },
};

export default {
  async scheduled(_event: unknown, { GAME_METRICS }: Env): Promise<void> {
    // ASVS 14.2.7: Purge raw events outside the longest reporting window.
    await GAME_METRICS.prepare('DELETE FROM game_metrics WHERE recorded_at < unixepoch() - 30 * 86400')
      .bind().run();
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const response = await site.fetch(request, env);
    const headers = new Headers(response.headers);
    // ASVS 3.4.1: Static asset header rules do not cover Worker-generated responses.
    headers.set('Strict-Transport-Security', 'max-age=31536000');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
