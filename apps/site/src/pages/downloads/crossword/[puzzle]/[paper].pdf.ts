import type { APIRoute, GetStaticPaths } from 'astro';

import { CROSSWORD_CATALOG } from '../../../../content/crossword-catalog.ts';
import { renderCrosswordPdf } from '../../../../../../../packages/puzzle-engine/src/crossword/pdf.ts';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  CROSSWORD_CATALOG.flatMap(({ puzzle }) =>
    (['letter', 'a4'] as const).map((paper) => ({
      params: { puzzle: puzzle.id, paper },
      props: { puzzle },
    })),
  );

export const GET: APIRoute = async ({ params, props }) => {
  const paper = params.paper;
  if (paper !== 'letter' && paper !== 'a4') {
    throw new Error('Unknown crossword paper size.');
  }

  const { puzzle } = props;
  const bytes = await renderCrosswordPdf(puzzle, paper);
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${puzzle.id}-${paper}.pdf"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
