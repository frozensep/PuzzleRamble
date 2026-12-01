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

## Later tasks and acceptance gates

| Task | Dependency | Deliverable and verification |
| --- | --- | --- |
| PR-006 | PR-005 | Add a seeded generator and stable generation request/result versions to the engine. Check repeatable output on fixed fixtures, validator success across a grid of seeds and directions, and controlled failure on infeasible input. |
| PR-007 | PR-006 | Add pure gameplay selection and reveal logic and the Astro landing page with vetted fixture, pointer and keyboard control, status announcements, local progress, and meaningful HTML before hydration. Verify built HTML and interaction. |
| PR-008 | PR-006 | Build shared vector PDF rendering and print geometry for six paper/type combinations. Test all layouts, embedded font, bounds, and matching answer coordinates. |
| PR-009 | PR-007 and PR-008 | Connect the generation and PDF worker, browser save/open UI, and minimal studio publication command. Verify limits and cancellation, matching artifacts, bundle privacy, and the complete flow on desktop plus physical Android Chrome and iOS Safari. |

Expand each later milestone into a reviewed file-scoped brief before assignment. The MVP expansion, daily schedule, and private AI studio have separate planning gates after the slice.
