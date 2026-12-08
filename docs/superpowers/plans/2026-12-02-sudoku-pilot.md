# Sudoku pilot implementation plan

**Spec.** [Approved hybrid pilot](../specs/2026-12-02-hybrid-puzzle-platform-design.md)

## PR-022A · Solo adapter

Start from the verified Solo branch at `9a21012`. In the managed checkout, add only `packages/puzzle-engine/src/sudoku/solo.ts` and `packages/puzzle-engine/test/sudoku-solo.test.mts`. Keep the adapter usable by Node and browsers. It consumes the parsed JSON from the pinned headless bridge. It has no runtime imports, browser state, or generator dependency.

- Export `parseSoloSudoku(value: unknown, expectedSeed: number): SoloSudokuResult`. Reject invalid unsigned 32-bit seeds, unsuccessful or malformed responses, mismatched game, preset, seed or solved status, invalid descriptions, and invalid or contradictory solutions. Fail with `{ ok: false, reason: 'invalid-solo-output' }` for ordinary malformed data.
- Success returns `{ ok: true, puzzle, solution }`. The puzzle has `kind: 'sudoku'`, `schemaVersion: 1`, `engineVersion: 'solo-v1'`, `preset: '3x3db'`, numeric `seed`, `id: 'sudoku-solo-v1-3x3db-<seed>'`, `description` and `givens`. The description is the original upstream string. Givens and solution are separate readonly, row-major arrays of 81 integers. Zero denotes a blank given. The answer stays outside the puzzle envelope so its consumers can manage reveal separately.
- Accept decimal givens, upstream lowercase blank runs `a` through `z` and an underscore separator only between adjacent decimal givens. Decode an exact 9×9 board. Decode only a solve move made up of `S` followed by 81 comma-separated digits 1–9. Check rows, columns, boxes and agreement with all givens. Uniqueness remains a separate generation and publication check.
- Add a fixed bridge output fixture for seed 42 and rejection tests for malformed output, changed givens and invalid grids, solution mismatch, and canonical seed boundaries. Codex runs the adapter tests and applies the adapter to 100 real generated outputs from the approved build, then runs existing engine and daily tests. Keep the pending application and PDF work outside this assignment.

The first job (`9ea1ae41a7d94f878b715199ff8fe8fa`) timed out with a clean managed checkout. The narrowed retry (`10f4a3b7853b496c9471b6626d8c4da6`) delivered `solo.ts`. Codex added and ran the four independent fixture tests. The adapter accepted and normalized 100 generated outputs from the approved Solo build, rejected mismatched seed metadata, and produced 100 distinct IDs. All 54 existing engine and daily tests passed on the main checkout. The two verified files are on `puzzleramble/pr-022a-sudoku-adapter` at `499ab53`, which includes the Solo build baseline.

## PR-022B · Game rules and history

Use the verified adapter branch at `499ab53`. Antigravity adds only `packages/puzzle-engine/src/sudoku/gameplay.ts`. Codex adds independent tests in `packages/puzzle-engine/test/sudoku-gameplay.test.mts`.

- `createSudokuHistory(puzzle)` initializes the 81 values from givens, clears the 81 note masks, and starts with empty undo and redo histories. The same operation resets a game.
- `applySudokuMove(puzzle, history, move)` supports digit entry, note toggle and clear by zero-based cell index. Each note uses bit `digit - 1`. Reject given cells, invalid inputs, and notes on filled cells. Allow temporary digit conflicts so players can correct them. Digit entry and clear remove notes from the affected cell.
- `undoSudoku(history)` and `redoSudoku(history)` preserve immutable snapshots. No-op moves and empty undo or redo return the original history. A new valid move after undo discards redo.
- `isSudokuComplete(puzzle, progress)` checks all 81 digits, the givens, and each row, column and box. Completion uses entered values. The solution remains separate for reveal.
- Verify initial state, givens protection, invalid moves, toggling and clearing notes, branch history, reset, and rejection of incomplete, contradictory or malformed grids. Keep persistence, UI, generated input and PDFs outside this assignment.

Antigravity job `2410a18d0ed24ca6a46e0664ec3267c4` passed and delivered only `gameplay.ts`. Codex reviewed the file and added five independent tests. All nine Sudoku tests passed on the isolated branch and all 54 existing engine and daily tests passed on the main checkout. The reviewed source and tests are on `puzzleramble/pr-022b-sudoku-gameplay` at `e29287f`.

## PR-022C · Playable Sudoku page

Start at `e29287f`. Antigravity adds only `apps/site/src/pages/play/sudoku.astro` and `apps/site/src/scripts/sudoku.ts`. Parse the approved seed-42 sample with the Solo adapter during the Astro build. Serve static givens, playable instructions, page metadata and a home link.

Use the shared rules for digit entry, notes, erase, undo, redo, reset and completion. Include a reversible reveal display and preserve the player's board. The 9×9 board must have one keyboard Tab stop, arrow navigation, labels for givens and mutable cell state, and a visible selected state. Add labeled touch controls, 44 px keypad targets, visible focus and a live status. Preserve page scroll and browser zoom. Verify the board fits a 320 px viewport.

Store versioned progress per puzzle locally, including up to 100 recent snapshots across undo and redo combined. Check all snapshot values, notes, givens and bounds when restoring. Ignore corrupt, incompatible or oversize storage. Keep reveal outside storage. Codex builds the static page and tests keyboard, pointer, touch, restore, malformed storage, completion and reveal on desktop and available hardware.

The initial job `f95e8e6ebbe648de9dbe04757c0a905d` timed out after writing only the controller. Codex preserved it in the isolated seed repository. The page-only job `0ed168a9b7134d6f897bc9a9de369169` completed. Codex inspected both files, built all 51 static pages, and ran all 63 engine and daily tests. A separate storage round-trip check verified the combined cap and rejection of corrupt snapshots, wrong IDs, and oversize data.

Desktop Chrome 157 and Playwright WebKit 27.2 passed static HTML with JavaScript disabled, keyboard navigation and completion, pointer input, 320 px touch layout, reveal, and progress restoration. Chrome 158 on a physical Galaxy A53 passed touch dispatch, undo and redo after reload, and reveal. Physical iPhone Safari and integrated daily, custom generation, and print paths remain pending. The verified branch is `puzzleramble/pr-022c-sudoku-board` at `34d1d6e`.

## PR-022D · Private seeded generation

Start from the verified board at `34d1d6e`. Use separate managed workspaces for the non-overlapping file scopes.

- PR-022D1 adds only `apps/site/src/pages/engines/solo-v1/[asset].ts` and `apps/site/src/scripts/sudoku-generator.worker.ts`. When the build-only `PUZZLERAMBLE_SOLO_ARTIFACT_DIR` is configured, Astro validates the pinned build manifest and file hashes and copies the two approved Solo artifacts into static build output. The worker lazily loads those same-origin files and converts returned JSON via the existing adapter. The request is `{requestId, seed}` and the response echoes the ID with a puzzle and solution or a readable error. Seeds and puzzle data stay in the worker and page.
- PR-022D2 modifies only `apps/site/src/pages/play/sudoku.astro`. Enable the optional seed UI only in a configured build. Blank input uses browser randomness. Valid seeds run in a module worker with a ten-second deadline. Cancel or timeout terminates the worker and preserves the current board. A successful response replaces the board using the shared controller and the generated puzzle's versioned storage key.
- Verify the plain build omits the generator UI and engine assets, the configured build emits only the two approved artifacts, and altered bytes or manifest are rejected. Exercise seed zero and the maximum seed, malformed input, replay, cancel, asset errors, local history by puzzle ID, and requests that contain neither the custom seed nor player data. Check configured Chrome and WebKit and available physical Android.

To enable generation in a local build, set `PUZZLERAMBLE_SOLO_ARTIFACT_DIR` to the absolute artifacts directory from the managed Solo build and run the standard Astro build. The same static preview command then serves the prepared assets. A build with the variable unset keeps the sample board and omits the generator controls and Solo binaries.

The original generator page job timed out cleanly. Its markup retry passed, and the wiring follow-up saved its edits before timing out. The initial combined asset and worker job reported running beyond its deadline. Its two single-file replacements saved drafts, and the bridge also reported those jobs running beyond their deadlines. Codex requested cancellation for the overdue jobs. Their final cleanup status was unavailable. Codex reviewed the drafts in the isolated integration checkout, corrected the adapter call to pass the expected seed, checked the worker reply against the active puzzle ID, and kept error details out of player-facing messages.

Both static builds generated 51 pages. The configured build exposed only `solo.mjs` and `solo.wasm` under the engine path. Direct route checks verified actual bytes, MIME types, rejection of unsupported files and relative configuration. A full build with a modified WASM file failed on the SHA-256 check. All 63 tests passed. Chrome and WebKit passed lazy loading, invalid input, mid-load cancellation, seed replay, local progress restore, and no seed or player data in requests. Chrome also recovered from a blocked asset request. Physical Galaxy A53 Chrome passed touch generation for the maximum seed and a randomly chosen seed.

Three files are preserved on `puzzleramble/pr-022d-sudoku-generation` at `7bebbfd`. Chrome passed a separate elapsed ten-second timeout check with the WASM response held, preserved the current board, and generated successfully after retry. Physical iPhone Safari and the release notices remain unverified. No binary assets were deployed or committed.

## PR-022E · Daily Sudoku and prepared PDFs

Start at `7bebbfd`. Use the verified Solo build to prepare one puzzle each for December 3–9, 2026, using seeds 43–49. These seeds were in the independent uniqueness corpus. Store the puzzle and answer data at build time. Use New York calendar dates to select today, the latest edition after the schedule ends, or the first upcoming edition before the schedule begins.

- Antigravity assigns distinct file scopes for the immutable inventory in `apps/site/src/content/daily-sudoku.ts`, shared renderer in `packages/puzzle-engine/src/sudoku/pdf.ts`, hub and dated route in `apps/site/src/pages/daily/sudoku/`, and the static PDF endpoint in `apps/site/src/pages/downloads/sudoku/[date]/[variant].pdf.ts`.
- Codex integrates the dated and regular play pages using the same Sudoku layout and browser controller. Daily pages render without engine binaries or a custom generator. Each date has US Letter and A4 downloads in standard and large-print sizes, totaling 28 PDFs. Both pages in each PDF use the same puzzle ID and grid coordinates.
- Compare all seven archive boards and all 28 PDFs against the fixed inventory. Verify PDF page size, puzzle and answer digits, and inspect rendered pages for print layout. Check New York midnight rollover, pre-schedule and expired states, keyboard and touch play, page widths, and the existing custom generator after layout extraction.

Antigravity wrote the inventory (`3ac5b8749ca64decb3f016bb6077ec57`), renderer (`55ce304c2d4a4f268f1e25978870a7e4`), hub (`c09f0f4829594580a0b58bbb56db4412`), and dated route (`c9928a1a3ab64a9f9c3f61250b0c5f32`). The bridge reported those jobs running past their deadlines after they wrote their drafts. Codex reviewed the files and requested cancellation. Final bridge cleanup status was unavailable. The PDF endpoint's first job timed out cleanly and retry `fee363fff18c4e8bb6836df6d193b5cd` passed. During integration Codex extracted the shared layout, made the renderer enforce the unsigned 32-bit seed bound, and added PDF response headers.

Both plain and engine-configured builds generated 59 HTML pages. The plain build omitted the engine binaries and emitted the dated canonical with a test site URL. All 63 tests passed. Independent checks compared every dated board and 28 two-page downloads with Solo output, including page dimensions, text size, given and answer digits, and matched grid coordinates. Codex inspected eight Poppler renders covering both pages of all four print formats.

Chrome and WebKit passed the static archive, New York midnight rollover, pre-schedule and latest fallback, narrow touch input, date-specific progress, PDF retrieval, and regular generator regression. Physical Galaxy A53 Chrome passed archive navigation by tap, touch play, saved progress, and PDF retrieval. The seven integrated files are on `puzzleramble/pr-022e-daily-sudoku` at `96affbf`. No PDFs or binaries were committed or deployed.

## PR-022F · Browser-local Sudoku PDFs

Start at `96affbf`. Antigravity edits only `apps/site/src/layouts/SudokuPage.astro` in one managed checkout and adds `apps/site/src/scripts/sudoku-pdf.worker.ts` in another. The regular Sudoku page offers paper and print size controls. The existing renderer runs in an on-demand worker using the displayed puzzle's original givens and matching answer. Player entries and notes stay out of the PDF.

Expose Save and Open actions for the resulting PDF. Changing the puzzle or print options invalidates older links and pending work. Test cancellation, object URL cleanup, exact PDF content, and requests for regular and custom puzzles. The dated routes retain their prepared downloads.

Antigravity controls job `f220f07574fd434fbef62fddc5e73f5f` passed. Worker job `5c1a748901284d96854fd6c0a9665e31` wrote the scoped draft but the bridge kept reporting it as running after its deadline and after Codex requested cancellation. Codex reviewed both files and verified the worker's transferable output and malformed-input behavior.

Plain and engine-configured builds each produced 59 pages, and all 63 existing tests passed. Chrome and WebKit checked givens and answer digits against the board, Letter and A4 dimensions, Save filename, matching Save and Open Blob links, stale URL revocation, kept player entries, and same-origin requests without inputs. Chrome passed cancellation during worker loading and retry. Physical Galaxy A53 Chrome rendered and retrieved a custom PDF after scripted actions. Physical touch Save and Open on Android and iPhone Safari remain unverified. The verified files are on `puzzleramble/pr-022f-local-sudoku-pdf` at `661c741`.

## PR-022G · Sudoku signoff

Codex added the Sudoku third-party notice file and linked it from the shared layout. The configured 59-page build and all 63 engine and daily tests passed. Chrome and WebKit repeated the archive, New York rollover, touch, progress, and current-board PDF checks, including Save and stale URL revocation. The static preview served the notices.

Physical Galaxy A53 Chrome generated the custom PDF. CDP touch input hit both Save and Open links, and both produced trusted click events. The test did not find the expected file in Android Downloads or a new tab with the Blob URL, so these outcomes need a direct device check. No physical iPhone was attached. Keep `713c042` on the signoff branch until the remaining checks pass. Production deployment remains separate.
