import type { APIRoute, GetStaticPaths } from 'astro';

import {
  GARDEN_PRINT_VARIANTS,
  getGardenPrintVariant,
  renderGardenPrintPdf,
} from '../../../../../../tools/studio/woodland-print.ts';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  GARDEN_PRINT_VARIANTS.map((entry) => ({
    params: { variant: entry.variant },
  }));

export const GET: APIRoute = async ({ params }) => {
  const variant = params.variant;
  const entry = variant ? getGardenPrintVariant(variant) : undefined;

  if (!entry) {
    throw new Error(`Unknown garden print variant requested during build: ${String(variant)}`);
  }

  const pdfBytes = await renderGardenPrintPdf(entry);

  return new Response(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${entry.filename}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
