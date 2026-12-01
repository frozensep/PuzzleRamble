# First Woodland printable pack

## PR-014A · Shared pack renderer

- Modify `packages/puzzle-engine/src/word-search/pdf.ts` and add `packages/puzzle-engine/src/word-search/pack-pdf.ts` and `packages/puzzle-engine/test/pack-pdf.test.mts`. Leave single-puzzle behavior and public API defaults intact.
- Add optional `pageNumbers: { puzzle: number; answer: number; total: number }` to `WordSearchPdfOptions`. Default to existing 1/2. Reject nonintegers, numbers below 1, numbers beyond total, or puzzle page at or after answer page using the existing invalid-options error. Use the supplied numbers in the measured footers.
- Export `renderWordSearchPackPdf(items, options): Promise<Uint8Array>`. Items are read-only array of `{title: string; puzzle: Puzzle}`. Options have `title`, `paper`, `profile` and `fontBytes` with the same meaning as single-puzzle options. Allow 2–10 items. Validate pack title as 1–80 trimmed printable ASCII characters. Reuse the existing renderer and errors, and use pdf-lib to assemble all puzzle pages first and matching answer pages afterward in source order. Each page has continuous pack numbering. Set PDF metadata to the pack title. No cover, generation UI or network calls in this step.
- Test out-of-range packs, invalid page numbering, bad puzzles, dimensions, page count, and metadata. Codex verifies single-puzzle compatibility and independently extracts page titles, numbers, grids, and answer geometry for the first pack.

## PR-014B · Static Woodland pack downloads

- Add a build-only pack helper, static PDF endpoint, and prebuilt landing page. Link from the Woodland collection. Use the three existing Woodland puzzles in catalog order. Ship six Letter/A4 and standard/large/extra-large variants, with all puzzles first, answers afterward, and no duplicate download routes.
- Codex checks all six files, 36 pages, answer paths, page ordering, format, keyboard focus, navigation without JavaScript, and render appearance.
