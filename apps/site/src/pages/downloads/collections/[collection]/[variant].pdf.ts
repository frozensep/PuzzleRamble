import type { APIRoute, GetStaticPaths } from 'astro';

import {
  EXPANSION_DOWNLOAD_ENTRIES,
  getExpansionDownloadEntry,
  renderExpansionPrintPdf,
  type ExpansionDownloadEntry,
} from '../../../../../../../tools/studio/expansion-print.ts';

export const prerender = true;

type RouteProps = {
  readonly download: ExpansionDownloadEntry;
};

export const getStaticPaths: GetStaticPaths = () =>
  EXPANSION_DOWNLOAD_ENTRIES.map((download) => ({
    params: {
      collection: download.collectionId,
      variant: download.variant.variant,
    },
    props: {
      download,
    } satisfies RouteProps,
  }));

export const GET: APIRoute<RouteProps> = async ({ params, props }) => {
  const collection = params.collection;
  const variant = params.variant;
  const download =
    props?.download ??
    (collection && variant ? getExpansionDownloadEntry(collection, variant) : undefined);

  if (!download) {
    throw new Error(
      `Unknown expansion print variant requested during build: ${String(collection)}/${String(variant)}`,
    );
  }

  if (collection !== download.collectionId || variant !== download.variant.variant) {
    throw new Error(
      `Mismatched expansion print route params: expected ${download.collectionId}/${download.variant.variant}, got ${String(collection)}/${String(variant)}`,
    );
  }

  const pdfBytes = await renderExpansionPrintPdf(download);

  return new Response(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${download.variant.filename}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
