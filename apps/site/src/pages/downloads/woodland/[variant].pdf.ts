import type { APIRoute, GetStaticPaths } from 'astro';

import {
  getWoodlandPrintVariant,
  renderWoodlandPrintPdf,
  WOODLAND_PRINT_VARIANTS,
} from '../../../../../../tools/studio/woodland-print.ts';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  WOODLAND_PRINT_VARIANTS.map((entry) => ({
    params: { variant: entry.variant },
  }));

export const GET: APIRoute = async ({ params }) => {
  const variant = params.variant;
  const entry = variant ? getWoodlandPrintVariant(variant) : undefined;

  if (!entry) {
    throw new Error(`Unknown woodland print variant requested during build: ${String(variant)}`);
  }

  const pdfBytes = await renderWoodlandPrintPdf(entry);

  return new Response(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${entry.filename}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
