# Custom word search pack implementation plan

**Goal** Generate and print two or three custom word searches with independent word lists.

**Architecture** Use the existing Astro site, deterministic TypeScript engine, independent validator, Web Worker, and pdf-lib renderer. No new dependencies. Antigravity implements in managed checkouts and Codex verifies and integrates each task.

**Spec** [Custom word search pack design](../specs/2026-12-01-custom-word-search-pack.md).

## PR-015A · Optional answers in pack PDFs

- [ ] Add regression coverage to `packages/puzzle-engine/test/pack-pdf.test.mts` for a two- or three-puzzle pack without answers and for invalid option types.
- [ ] Update only `packages/puzzle-engine/src/word-search/pdf.ts` and `packages/puzzle-engine/src/word-search/pack-pdf.ts` to support `includeAnswers?: boolean`, defaulting to true. Render exactly one puzzle page per entry when false and number pages consecutively with the actual total. Avoid generating answer pages when omitted. Existing calls and prepared packs retain the current default output and validation.
- [ ] Run the engine and site tests. Independently extract PDF footers and verify actual page counts for both modes. Commit after review.

## PR-015B · Browser generator

- [ ] Add `apps/site/src/pages/generators/puzzle-pack.astro`, `apps/site/src/scripts/custom-word-search-pack.ts`, and `apps/site/src/scripts/custom-word-search-pack.worker.ts`. Add one discovery link in `apps/site/src/pages/printables/woodland-pack.astro`. Keep existing single-puzzle code and routes available.
- [ ] Reuse the single-puzzle flow's word-count and grid limits. Use distinct seeds per entry. Parse and validate all active lists. Report the affected puzzle on errors. Generate and independently validate all requested puzzles before exposing a preview. Use safe text rendering. The worker exports the exact same puzzles. Invalidate stale previews and download links when appropriate and revoke obsolete Blob URLs.
- [ ] Build the static site. Verify both pack sizes and answer modes, all six print options, PDF order and answer markings, narrow touch layout and keyboard flow, cancellation and stale outputs, and that requests and storage exclude private input. Measure the three-puzzle path on supported mobile browsers before treating the limit as release-ready. Record any physical-device evidence still needed.
