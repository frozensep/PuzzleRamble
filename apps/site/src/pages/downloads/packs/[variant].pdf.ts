import type { APIRoute, GetStaticPaths } from 'astro';

import {
  getWoodlandPackVariant,
  renderWoodlandPackPdf,
  WOODLAND_PACK_VARIANTS,
} from '../../../../../../tools/studio/woodland-pack.ts';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  WOODLAND_PACK_VARIANTS.map((entry) => ({
    params: { variant: entry.variant },
  }));

export const GET: APIRoute = async ({ params }) => {
  const variant = params.variant;
  const entry = variant ? getWoodlandPackVariant(variant) : undefined;

  if (!entry) {
    throw new Error(`Unknown woodland pack variant requested during build: ${String(variant)}`);
  }

  const pdfBytes = await renderWoodlandPackPdf(entry);

  return new Response(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${entry.filename}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
