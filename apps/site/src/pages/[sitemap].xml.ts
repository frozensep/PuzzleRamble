import type { APIRoute, GetStaticPaths } from 'astro';
import { PRINTABLE_CATALOG_COLLECTIONS } from '../content/printable-catalog.ts';

const MAIN_SITEMAP_ROUTES: readonly string[] = [
  '/',
  '/printables/',
  '/large-print/word-search/',
  '/printables/woodland-pack/',
  '/play/word-search/',
  '/play/crossword/',
  '/play/stop-the-press/',
  '/play/hangman/',
  '/play/word-ladder/',
  '/play/anagram/',
  '/play/letter-grid/',
  '/play/daily-guess/',
  '/word-searches/',
  '/daily/word-search/',
  '/generators/puzzle-pack/',
];

const XML_ESCAPE_MAP: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => XML_ESCAPE_MAP[character] ?? character);
}

function collectSitemapUrls(site: URL): readonly string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  const routes = [
    ...MAIN_SITEMAP_ROUTES,
    ...PRINTABLE_CATALOG_COLLECTIONS.map((collection) => collection.href),
  ];

  for (const route of routes) {
    const absoluteUrl = new URL(route, site).toString();
    if (!seen.has(absoluteUrl)) {
      seen.add(absoluteUrl);
      urls.push(absoluteUrl);
    }
  }

  return urls;
}

function buildSitemapXml(urls: readonly string[]): string {
  const entries = urls.map((url) => `  <url>\n    <loc>${escapeXml(url)}</loc>\n  </url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

export const getStaticPaths: GetStaticPaths = () => {
  return import.meta.env.SITE ? [{ params: { sitemap: 'sitemap' } }] : [];
};

export const GET: APIRoute = (context) => {
  if (!context.site) {
    return new Response(null, { status: 404 });
  }

  const urls = collectSitemapUrls(context.site);
  const xml = buildSitemapXml(urls);

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
