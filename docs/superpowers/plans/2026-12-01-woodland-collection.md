# Woodland Printable Collection Implementation Plan

**Goal:** Publish three vetted woodland puzzles in a prebuilt collection with matching answer sheets.

**Spec:** [Approved static-first design](../specs/2026-11-30-static-first-design.md).

## PR-010 · Woodland printable collection

- Add `apps/site/src/content/woodland-collection.ts` and `apps/site/src/pages/printables/woodland.astro`. Modify `tools/studio/woodland-print.ts` and `apps/site/src/pages/play/word-search.astro`. Leave the engine, endpoint, custom generator, dependencies and original playable fixture unchanged.
- Record three reviewed entries with ordered stable slugs, titles, short theme descriptions and immutable precomputed puzzle payloads. Reuse the published Woodland Word Search. Add Woodland Trees and Woodland Birds using the supplied version 1 fixture values. Export a catalog validation function. Fail the build on invalid or duplicate slugs, duplicate puzzle IDs, or a puzzle rejected by the shared validator.
- Reuse studio helper types and rendering. Keep `WOODLAND_PRINT_GROUPS` scoped to the original playable puzzle. Export per-entry print groups for the collection. Enumerate all 18 variants through the existing endpoint, preserve all original URLs and use versioned per-puzzle IDs for the two additions. Each PDF includes puzzle page 1 and answer sheet page 2. Font and geometry stay shared.
- Prebuild `/printables/woodland/` with a distinct title, meta description, optional canonical host via Astro.site, a clear heading, original short theme descriptions, and visible US Letter/A4 download links across the three sizes. Link to the original interactive puzzle and link from it back to the collection. Keep layout and type in the existing woodland palette. Use readable controls, visible focus, and static HTML links. Keep the collection readable at 320 CSS pixels.
- Codex builds and verifies 18 unique links and PDFs, original route stability, no-JavaScript navigation, keyboard focus, narrow layout, print dimensions, and matching word paths. No deployment or new puzzle types in this assignment.
