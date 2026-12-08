# Word Search and Crossword

## PR-025 · Default 12×12 Word Search

Use the existing Word Search engine and select a verified, deterministic 12×12 Woodland puzzle for the main play page. Make 12×12 the default in the custom generator. Keep the existing 7×7, 9×9, and 11×11 choices. Preserve all existing Woodland puzzles, printable URLs, collection and pack content, and saved progress under their original IDs. Give the new board its own ID and matching PDFs for both paper sizes and all three print profiles.

Antigravity's scope is `apps/site/src/content/woodland.ts`, `apps/site/src/pages/play/word-search.astro`, `tools/studio/woodland-print.ts`, `apps/site/src/components/CustomWordSearch.astro`, and `apps/site/src/scripts/custom-word-search.ts`. Job `90f20e8860734703b6f78f28e50dc049` uses baseline `cff143a`. Codex verifies both grid dimensions, deterministic validation, legacy and new downloads, build and interaction, including narrow screens.

Antigravity completed all five scoped files. Codex verified the static build and 54 existing tests. Chrome and WebKit at 320 px verified both 144-cell boards, reveal, private custom PDF creation, six featured PDF responses, and the legacy download response. The validator accepted the featured puzzle and all 24 Woodland PDFs existed in the build. The verified changes are on `puzzleramble/pr-025-word-search-12x12` at `85ffc12`. The live main checkout was left as-is because it had existing local changes.

## PR-026 · Original 9×9 Crossword pilot

The owner chose a 9×9 board. Start with one hand-authored themed crossword, using an original grid and clues. Prebuild `/play/crossword/` with a numbered grid and separate Across and Down clue lists. Use one definition for play and print. Derive entry numbers and directions from the grid. Fail the static build if a clue is missing, an entry is invalid, or the grid is disconnected.

On a phone, tapping a clue selects its entry and lets the player type into the grid. On a keyboard, players can select a cell or clue, type letters, change direction, and erase entries. Show completion when the board matches the authored solution. Store progress locally against a versioned puzzle ID. Prepare US Letter and A4 PDFs with numbered blanks and clues and a separate matching answer page.

This first slice uses an original engine and original editorial content, with the site's existing dependency notices. The pilot leaves daily publication and automatic crossword construction for a later decision. The owner approved the written scope.

### PR-026A · Puzzle definition, original clues, and validation

Antigravity implements only `packages/puzzle-engine/src/crossword/puzzle.ts` in managed job `64806e38bbb441d4a74107290f206e4b` at baseline `85ffc12`. Codex prepares the original fixture and independent tests.

- `parseCrossword(source: unknown)` consumes a versionable slug, title, nine rows of nine uppercase letters or blocks, and a clue list keyed by row-major number and direction. Derive cells and answers from the grid. Reject malformed input, disconnected boards, isolated cells or entries, two-letter runs, and missing, duplicate, or unused clues.
- Validate the curated puzzle with an independent scan. Check that each entry's number, direction, answer, and cells match the board. Include failure cases for invalid dimensions, invalid letters, disconnected grids, duplicate clues, missing clues, and two-letter runs.
- The authored fixture lives in `apps/site/src/content/woodland-crossword.ts`. The independent tests live in `packages/puzzle-engine/test/crossword.test.mts`.

### PR-026B–D · Play and print

- PR-026B adds only `apps/site/src/pages/play/crossword.astro`. Prebuild the grid, clues and download links. Enable editing once the browser controller initializes. Verify the page and prepared downloads with JavaScript disabled.
- PR-026C adds only `apps/site/src/scripts/crossword.ts`. Implement letter entry, clue and direction selection, arrow navigation, clear, reset, completion and versioned local progress. Verify keyboard, narrow touch layouts and progress restore.
- PR-026D adds only `packages/puzzle-engine/src/crossword/pdf.ts`. Output numbered puzzle and answer grids in a paired US Letter or A4 download. Codex connects both static links in `apps/site/src/pages/downloads/crossword/[paper].pdf.ts` and verifies extracted digits, letters and clue text, page dimensions, and visual layout. No generation service or external clue data is required.

### Evidence

The follow-up at `ea1cfcf` keeps Crossword gameplay and one Download PDF link on the play page. The link opens `/printables/crossword/` for US Letter and A4. The static build produced 52 pages. Chrome and WebKit verified navigation with JavaScript disabled, both PDF responses, and gameplay at 320 px.

Antigravity supplied the validator draft in replacement job `1d531c112568408f8402ce0d899e2dda`, the page markup in `2a84e04044524de49e4d4a4524c2c69a`, and the PDF renderer in correction `91c0ca0c84bc4fd59135d3d9293bd8de`. The renderer job reached its timeout with a saved draft. The bridge reported the page and replacement validator jobs still running beyond their deadlines, and Codex requested cancellation after recovering the files. The two controller assignments (`e804fa9e63e747a1b3f2b3b1ba1ebad5` and `b098a30a1b494501a4f25a4b94f1c64f`) produced no files, so Codex completed the controller in the isolated integration checkout. Codex also authored the clues, reused the puzzle validator in the renderer, and connected the Word Search and Crossword pages.

The build rendered 51 pages with a test canonical host, and all 58 tests passed. Chrome and WebKit confirmed static clues and downloads without JavaScript, keyboard input and clue selection, touch at 320 px, direction changes, progress after reload, completion and reset. Galaxy A53 Chrome passed clue taps, letter entry, progress restore and PDF retrieval. Both paper formats contain all 13 clues and the intended answer letters. Poppler renders of both pages and sizes were visually checked. Physical iPhone Safari was unavailable. The verified combined branch is `puzzleramble/pr-026-crossword-pilot` at `7b6ad6b`, based on the 12×12 Word Search branch. The pilot was neither merged to main nor deployed.
