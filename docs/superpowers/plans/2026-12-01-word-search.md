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

## Later tasks and acceptance gates

| Task | Dependency | Deliverable and verification |
| --- | --- | --- |
| PR-007B | PR-007A | Add the Astro landing page with vetted fixture, pointer and keyboard control, status announcements, local progress, and meaningful HTML before hydration. Verify built HTML and interaction. |
| PR-008 | PR-006 | Build shared vector PDF rendering and print geometry for six paper/type combinations. Test all layouts, embedded font, bounds, and matching answer coordinates. |
| PR-009 | PR-007B and PR-008 | Connect the generation and PDF worker, browser save/open UI, and minimal studio publication command. Verify limits and cancellation, matching artifacts, bundle privacy, and the complete flow on desktop plus physical Android Chrome and iOS Safari. |

Expand each later milestone into a reviewed file-scoped brief before assignment. The MVP expansion, daily schedule, and private AI studio have separate planning gates after the slice.
