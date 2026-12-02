# Printable catalog expansion

The owner approved ten puzzles across Ocean (3), Space (3), Weather (2), and Farm (2). Ship a useful landing page for each collection, six prepared PDF variants per puzzle, and discovery from the homepage, catalog, and large-print index. A shared static route and manifest make later additions possible without copying collection pages. Preserve all existing download URLs and the fixed Woodland pack edition.

## PR-017A · Prepared content

- Antigravity writes `tools/studio/expansion-recipes.ts`. Define stable collection IDs, useful theme descriptions and ten stable puzzle slugs, titles, descriptions, fixed distinct seeds, and four to six relevant words of three to seven ASCII letters each. All puzzles use 7×7 grids. Export `EXPANSION_RECIPES` with groups shaped as `{ id, title, description, puzzles: [{ slug, title, description, seed, words }] }`.
- Codex reviews vocabulary and runs the existing generator and independent validator to produce `apps/site/src/content/expansion-prepared.json`. This pinned public manifest uses the same group shape, with `puzzle` replacing `seed` and `words` on each entry. Reject any collision with Woodland and Garden IDs and slugs.

## PR-017B · Shared publication

- Antigravity builds a typed validated catalog registry in `apps/site/src/content/printable-catalog.ts`, reusing the existing content validator across all sixteen puzzles. A server-only adapter `tools/studio/expansion-print.ts` reuses the existing variant builder, approved font loader and PDF renderer. The new `/printables/[collection]/` and `/downloads/collections/[collection]/[variant].pdf` routes prebuild the four additional pages and sixty PDFs. Pass trusted build props from `getStaticPaths`.
- Update only the homepage, printable catalog, and large-print index to discover the six collections and derive counts. Retain their static navigation and existing links. Avoid new dependencies and public runtime generation.
- Codex independently checks all grids and solutions, page dimensions and format coverage, HTTP paths and fragments, metadata, keyboard navigation and 320px layout. Check that all 42 existing PDF paths persist and the build serves 102 PDFs. Run the existing automated suite before integration.
