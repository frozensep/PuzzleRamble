# Garden collection and large-print browsing

## PR-011

Add an editorial Garden collection with three precomputed puzzles and a static large-print page that reuses published links from both collections. Reuse the engine, print font, geometry, and catalog validation.

- Add `apps/site/src/content/garden-collection.ts`, `apps/site/src/components/PrintableCollection.astro`, `apps/site/src/pages/printables/garden.astro`, `apps/site/src/pages/large-print/word-search.astro`, and `apps/site/src/pages/downloads/garden/[variant].pdf.ts`.
- Modify `apps/site/src/pages/printables/woodland.astro` and `tools/studio/woodland-print.ts` to share collection rendering and print-variant construction. Preserve the original Woodland title, fixture, routes and all 18 existing PDF URLs. The existing Woodland endpoint and gameplay remain outside scope.
- Garden Flowers, Garden Herbs, and Garden Tools use the reviewed fixtures in the task handoff. Validate the Garden manifest with the existing rules and reject duplicate puzzle IDs across the published catalog. Generate 18 additional PDFs below `/downloads/garden/`; filenames retain the puzzle ID, print version, paper, and profile. Use the same font and renderer. No checked-in PDFs.
- Both collections are prebuilt HTML with distinct title and description, optional canonical via `Astro.site`, and links to each other, the playable puzzle, and the new large-print page. Reuse one simple themed collection component with no browser script.
- `/large-print/word-search/` lists the six distinct puzzles grouped by Woodland and Garden and links only to the large and extra-large variants for US Letter and A4. It references the same assets and does not generate additional copies. Provide visible keyboard focus and no horizontal overflow at 320 px.
- Codex confirms 36 unique PDFs, preserved Woodland paths, all Garden answer coordinates, 24 correctly filtered links on the large-print page, and static navigation with JavaScript disabled. No deployment.
