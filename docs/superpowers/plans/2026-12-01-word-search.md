# Word Search Vertical Slice Implementation Plan

> **For agentic workers:** Use the Superpowers planning steps task by task. Antigravity implements through its managed checkout and Codex executes the review and integration steps.

**Goal:** Deliver one accessible word search with deterministic custom generation, matched printable output, and crawlable landing-page HTML.

**Architecture:** Astro consumes a portable TypeScript engine. A browser worker generates custom puzzles and print files. A minimal local studio builds approved sample assets using the same engine.

**Tech Stack:** TypeScript, Node's test runner for the initial engine task, Astro, pdf-lib, and browser automation.

**Spec:** [Approved static-first design](../specs/2026-11-30-static-first-design.md).

## Global constraints

Custom inputs stay on-device. Public output works while the owner’s PC is offline. Publish only reviewed and validated data. No additional engines, accounts, real ads, or runtime server in this slice. Codex inspects the managed checkout before running tests and separately verifies each task before integration.

## PR-005 · Independent word search validator

- **Scope:** `packages/puzzle-engine/src/word-search/{types,validate}.ts` and `packages/puzzle-engine/test/validate.test.mts` only.
- **Contract:** `Direction` is one of N, NE, E, SE, S, SW, W, NW. `Placement` has `word`, zero-based `row` and `column`, and `direction`. `Puzzle` has `rows`, `columns`, `allowedDirections`, `grid` (array of strings), `words`, and `placements`. Export `validatePuzzle(value: unknown): { valid: boolean; errors: string[] }`.
- [ ] Write Node tests for a valid placed word, disallowed placements, malformed data, duplicates, repeated occurrences, and palindrome path deduplication. A valid rectangular fixture is rows `CAT`, `XXX`, with word CAT placed east from row 0 column 0. A second CAT in the grid makes it ambiguous. A palindrome ABA with east and west allowed has one physical path.
- [ ] Run `node --test packages/puzzle-engine/test/validate.test.mts` to confirm the initial failure. Codex runs commands if the bridge prevents Antigravity from doing so.
- [ ] Validate structure, nonempty distinct allowed directions, uppercase A–Z rows and words, minimum two characters per word, all placement coordinates and matches, and exactly one occurrence per word within allowed directions. Scan the finished grid without generator dependencies. Treat reversed traversal of the same physical palindrome as one occurrence. Test corrupt inputs without throwing.
- [ ] Verify with the same test command and inspect the full change. Codex integrates and commits the tested change.

## PR-006 · Deterministic word search generation

- **Scope:** Add `packages/puzzle-engine/src/word-search/generate.ts` and `packages/puzzle-engine/test/generate.test.mts`. The existing validator and model files are outside scope.
- **Contract:** Export `generateWordSearch(request: GenerationRequest): GenerationResult`. Request fields are `seed` (unsigned 32-bit integer, including zero), `rows`, `columns`, `words`, and `allowedDirections`. Success is `{ ok: true, puzzle }`, where puzzle extends the existing Puzzle with `id`, `seed`, and `generatorVersion: 1`. Failure is `{ ok: false, reason: 'invalid-input' | 'placement-limit', message }`. Invalid requests and exhausted search must return without throwing for ordinary malformed data. Use readonly arrays in the request contract.
- **Limits:** Start with 2–20 rows/columns and 1–20 words. Trim and fold ASCII case. Reject non-ASCII letters, internal whitespace, duplicates after normalization, invalid or duplicate directions, and words too long to fit any allowed direction. These are provisional engine caps for this milestone. Browser limits will be verified on devices.
- **Algorithm:** Use a documented seeded integer PRNG and deterministic iteration. Place longest words first with stable ties. Track a fixed maximum number of attempts or placement checks. Fill blank cells from the PRNG and require the existing independent validator to accept every returned puzzle. Give the same request the same result across runs. Derive the ID deterministically from the version and normalized request. Avoid wall-clock, platform locale, global randomness, and dependencies.
- [ ] Add tests that cover exact repeatability and a pinned version-1 golden fixture, seed zero and the maximum seed, validation for a fixed corpus of seeds and direction sets, normalization and invalid input, and an infeasible puzzle such as a 2×2 east-only grid with three disjoint two-letter words.
- [ ] Run `node --test packages/puzzle-engine/test/*.test.mts` in the supervisor-selected runtime. Review returned puzzles with the existing validator and verify termination on tightly constrained fixtures.
- [ ] Codex reviews the full changed-file scope and commits passing output. Preserve the generator version and fixtures together.

## PR-007A · Pure word selection and solution geometry

- **Scope:** Add `packages/puzzle-engine/src/word-search/gameplay.ts` and `packages/puzzle-engine/test/gameplay.test.mts`. Existing engine files are read-only.
- Export `Cell` with readonly zero-based `row` and `column`, and `selectWord(puzzle: Puzzle, found: readonly string[], start: Cell, end: Cell)`. Return `{ status: 'found' | 'already-found' | 'miss', found: readonly string[], complete: boolean }`. Match endpoints of a verified placement in either order. Ignore hits that trace only part of a word or form a different path. Invalid endpoints miss. Use immutability and puzzle word order for new found lists. Treat found as possibly stale and count only distinct words actually in the puzzle.
- Export `revealSolution(puzzle: Puzzle): { word: string; cells: Cell[] }[]`. Return paths in puzzle word order, in the declared placement direction. Return fresh geometry and never modify playback state. The input puzzle has already passed independent validation.
- Test crossing words, reverse selection, diagonal and vertical geometry, partial and out-of-bounds selection, stale progress, idempotent replay, completion, and reveal. Run the full engine tests independently.

## PR-007B · Prebuilt woodland word search

- **Files:** Root `package.json`, root `.gitignore`, `apps/site/package.json`, `apps/site/tsconfig.json`, `apps/site/astro.config.mjs`, `apps/site/src/pages/play/word-search.astro`, `apps/site/src/content/woodland.ts`, and `apps/site/src/scripts/word-search.ts`. Codex generates the root lockfile after manifest review. Engine files are read-only. Root npm workspaces include `apps/site`. Pin Astro 7.4.13 in the site workspace and add build and preview scripts. Static directory output, no adapter and no external font or runtime service. Ignore dependency, Astro cache, and build output directories.
- **Published fixture:** Use the precomputed 7×7 woodland puzzle with ID `ws-v1-ed2db320c42b34ed`, seed 42, generator version 1, all eight directions, grid `FERNXGH/UFBTHIN/MAPLEEP/UCHHPGM/MMMSWAO/TLACBZS/EPNIDAS`, words MAPLE, FERN, ASPEN, ELM, MOSS, in that order. Zero-based placements start at (2,0) E, (0,0) E, (5,2) NE, (6,0) NE, and (3,6) S respectively. Validate the precomputed data during build and fail if it is corrupt. Use structural imports from the engine. Ship only this fixture.
- **Prebuilt content:** Static `/play/word-search/` includes site name, heading, a concise description, how-to-play instructions, the grid, and the word list in crawlable HTML. Give the page a descriptive title and meta description. Canonical host remains optional through the Astro site environment setting until a domain is approved. Render no placeholder navigation, ads, fake download link, or custom generator.
- **Page design:** A calm woodland print-editorial palette with deep evergreen text, light warm paper surface, muted accents, a serif heading, and readable system body type. Lead with “Woodland Word Search”. Put gameplay and the word list side by side on wide screens and stack them on narrow screens. Keep the puzzle usable at 320 px, let the page scroll when outside the game, and use clear non-color state indicators and visible focus.
- **Interaction:** Buttons with `data-row` and `data-column` and accessible labels identify cells. Provide one grid Tab entry with roving focus. Arrow keys move, Enter/Space select start and end, and Escape clears a pending selection. Support tap endpoints and mouse or touch drag while avoiding duplicate synthetic click processing. Provide a live status, reveal toggle without awarding progress, restart, and versioned browser-local progress keyed to puzzle ID. Ignore bad storage and stale state. Use shared `selectWord` and `revealSolution`.
- **Verification:** Codex reviews dependencies, creates the lockfile and runs npm install/build and engine tests. Inspect built HTML with JS disabled. Test keyboard, taps, drag, reveal, restart, refresh persistence, stale local storage, and layout at desktop and narrow mobile sizes. Device emulation is preliminary. PDF download and physical mobile signoff follow in PR-009.

## PR-008 · Shared puzzle and answer PDF

- **Scope:** Add `packages/puzzle-engine/package.json`, `packages/puzzle-engine/src/word-search/pdf.ts`, and `packages/puzzle-engine/test/pdf.test.mts`. Use the existing workspace entry and Adobe Source Sans 3 Regular 3.052R TTF and OFL license in `packages/puzzle-engine/assets`. Codex updates the root lockfile. Pin `pdf-lib` 1.17.1 and `@pdf-lib/fontkit` 1.1.1 in the engine workspace. Leave gameplay, validation, and the site unchanged.
- **Contract:** Export `renderWordSearchPdf(puzzle: Puzzle, options: WordSearchPdfOptions): Promise<Uint8Array>`. Options are `title: string`, `paper: 'letter' | 'a4'`, `profile: 'standard' | 'large' | 'extra-large'`, and required `fontBytes: Uint8Array`. The caller loads font bytes. The renderer is usable in browser and Node without DOM, network, filesystem, or Node APIs. Export `WordSearchPdfError` with `code: 'invalid-puzzle' | 'invalid-options' | 'layout-overflow' | 'invalid-font'`. Validate the puzzle and options before drawing. Report unsupported titles/layouts explicitly. Accept trimmed 1–80 printable ASCII title characters for this milestone.
- **Geometry:** Use portrait US Letter (612 × 792 pt) or A4 (595.28 × 841.89 pt), at least 36 pt margins, and one square-cell grid. Minimum grid text sizes are 14/18/22 pt and word-list sizes 11/14/18 pt for standard/large/extra-large respectively. Fit and center a measured title and word list within the page, wrapping where appropriate. Fail with layout-overflow when content cannot fit at the selected sizes. Use selectable text and vector drawing. Embed the supplied font, preferably subsetted. Avoid raster backgrounds, ink-heavy fills, and external assets.
- **Pages:** The combined download has a puzzle page followed by a clearly labeled answer sheet. Share computed grid coordinates, word list, and puzzle identity across both pages. Use revealSolution to mark each answer path from first to last cell center, behind readable letters. Show no answer marks on the first page. Add light rules and restrained headings. Distinguish pages in footer text.
- **Verification:** Add tests for all six combinations, US Letter/A4 page sizes, two-page PDF, bad inputs and fonts, and out-of-range fit. Codex extracts grid text and answer marks independently, renders and inspects both pages in Poppler, and verifies rejection before clipping. PR-009 adds the browser worker and download control. No UI or publication output changes in PR-008.

## PR-009A · Prepared Woodland downloads

- **Scope:** Add `tools/studio/woodland-print.ts`, `apps/site/src/pages/downloads/woodland/[variant].pdf.ts`, and modify `apps/site/src/pages/play/word-search.astro`. No runtime service, new dependency, browser PDF import or generated PDF checked into Git.
- **Build:** Use a static Astro endpoint enumerating six combinations. Share the same variant list with the page's server frontmatter. URLs are `/downloads/woodland/ws-v1-ed2db320c42b34ed-print-v1-{letter|a4}-{standard|large|extra-large}.pdf`. Generate each using the studio helper, the existing vetted `WOODLAND_PUZZLE`, approved font file, and renderer. Validate before publication via the renderer, and fail build on a generation error. Serve bytes with `application/pdf`. Read font using a module-relative path or Astro/Vite build-safe filesystem approach, with no path depending on shell cwd. Keep studio helper out of public JS.
- **Page:** Add one concise Printables section with two paper groups, three accessible download links per group, and clear note that page two is the answer sheet. Navigation and downloaded PDFs work with JavaScript disabled.
- **Verification:** Inspect physical PDF geometry and answer paths, direct links and response headers on the preview, and unchanged game interaction.

## PR-009B · Private browser generation and PDF

- **Scope:** Add `apps/site/src/components/CustomWordSearch.astro`, `apps/site/src/scripts/custom-word-search.ts`, and `apps/site/src/scripts/custom-word-search.worker.ts`; modify `apps/site/src/pages/play/word-search.astro` to include the component outside the published gameplay panel. No dependencies or engine edits. This slice provides a custom preview. Full customizable gameplay remains in the word search platform plan.
- **Inputs:** Provide title, comma/newline separated words, seed, grid size and print format. Default to seed 42 and a 7×7 grid, with a small fixed choice of 7, 9, and 11. Support 1–8 words at this UI milestone, validated by the shared generator. Use printable ASCII title, existing paper and profile enums, and full compass directions. Provide errors in a live status. Use labelled controls at minimum 16 px and no hidden overflow or zoom restrictions. Keep the form hidden until JS can initialize so submissions cannot send user inputs.
- **Generate:** On the first action create a same-origin module worker via `new Worker(new URL('./custom-word-search.worker.ts', import.meta.url), {type:'module'})`. Pass only structured data to it, and call `generateWordSearch`. Render letters and word list from the generated puzzle using DOM text, without HTML injection. A regenerated puzzle invalidates a prior download. Input editing invalidates stale results or tells the player to regenerate. No network request includes any custom data. No local persistence of custom input.
- **PDF:** In the worker lazy-import the renderer only when asked to prepare a PDF. Fetch the local versioned font asset inside the worker via a Vite-compatible URL import. Return bytes via transferable ArrayBuffer. On the page create a PDF Blob and show separate Save PDF and Open PDF links after preparation, so each action has a user gesture. Revoke object URLs on replacement/invalidation and cleanup. Use the exact generated puzzle, with answer page two. Make print fit and worker failures readable.
- **Cancellation:** Keep a cancellation action during both operations. Terminate worker on cancel or at a bounded deadline and ignore stale responses. Recreate on demand. Maintain a reliable idle state after errors. No worker, PDF library, or font download on the landing page until the relevant action. Keep the published board, links and saved progress unchanged.
- **Verification:** Browser tests cover worker generation and cancel, repeatability with fixed seed, custom submission remaining on device, exported grid and answer matching preview, fit errors, and Save/Open link state across surface changes. Physical device evidence is tracked in PR-009C.

## Later tasks and acceptance gates

| Task | Dependency | Deliverable and verification |
| --- | --- | --- |
| PR-009C | PR-009A and PR-009B | Verify the complete flow on desktop plus physical Android Chrome and iOS Safari. |

Expand each later milestone into a reviewed file-scoped brief before assignment. The MVP expansion, daily schedule, and private AI studio have separate planning gates after the slice.
