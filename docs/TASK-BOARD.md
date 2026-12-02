# PuzzleRamble task board

| ID | Objective | Priority | Owner | Dependencies | Implementation | Review |
| --- | --- | --- | --- | --- | --- | --- |
| PR-000 | Establish project baseline and validate the bridge | First | Codex | Supplied folder and MCP bridge | DONE | Verified empty baseline and successful read-only probe. Live onboarding tracked in PR-003. |
| PR-001 | Agree on the project source and architecture direction | First | Codex and product owner | PR-000 | DONE | Owner confirmed the directory and selected static-first |
| PR-002 | Record requirements and architecture and obtain approval | First | Codex | PR-001 | DONE | [Written design](superpowers/specs/2026-11-30-static-first-design.md) approved 2026-12-01 |
| PR-003 | Establish a committed baseline and verify live delegation | First | Codex | PR-002 and confirmed source | DONE | Clean baseline `dfcc73e` and successful project read-only probe |
| PR-004 | Implement and verify one word search vertical slice | First delivery | Antigravity | PR-002 and PR-003 or working shared handoff | DONE | Engine, page, both PDF flows, and mobile evidence recorded |
| PR-005 | Implement the independently testable word search validator | First delivery | Antigravity | PR-003 | DONE | Correction reviewed. 15 passing checks, including an independent 256-case corpus |
| PR-006 | Implement deterministic word search generation | First delivery | Antigravity | PR-005 | DONE | 22 checks passed, including the version 1 fixture and 256 repeatable puzzles |
| PR-007 | Implement gameplay and the prebuilt landing page | First delivery | Antigravity | PR-006 | DONE | PR-007A and PR-007B independently verified |
| PR-007A | Implement pure word selection and solution geometry | First delivery | Antigravity | PR-006 | DONE | Independent verification passed after fixing opposite words on the same path |
| PR-007B | Build the interactive Astro landing page | First delivery | Antigravity | PR-007A | DONE | Static build, keyboard, mouse, touch emulation, and local persistence verified |
| PR-008 | Produce matching puzzle and answer sheet PDFs | First delivery | Antigravity | PR-006 and PR-007A | DONE | All six print combinations and answer strokes independently verified |
| PR-009 | Connect browser-generated downloads and vetted publication | First delivery | Antigravity | PR-007B and PR-008 | DONE | Prepared and custom PDFs verified on desktop with physical mobile evidence |
| PR-009A | Build six prepared Woodland downloads | First delivery | Antigravity | PR-007B and PR-008 | DONE | Verified six static download responses and PDF parity |
| PR-009B | Connect browser-generated custom puzzles and downloads | First delivery | Antigravity | PR-009A | DONE | Chrome/WebKit generation and PDF parity, cancellation, fit errors and privacy verified |
| PR-009C | Verify the complete flow on physical devices | First delivery | Codex | PR-009A and PR-009B | DONE | Codex verified Android Chrome on Samsung and Redmi. Owner reported physical iPhone Safari pass |
| PR-010 | Build a reusable content manifest and first printable collection | Word search platform | Antigravity | PR-004 | DONE | Three verified puzzles, 18 tested PDFs and a static collection page |
| PR-011 | Expand the catalog and add large-print browsing | Word search platform | Antigravity | PR-010 | DONE | Verified 36 PDF links and 24 reused large-print links |
| PR-012 | Build the daily word search schedule and playable page | Word search platform | Antigravity | PR-011 | DONE | Six-playable-day pilot, New York rollover, and independent browser checks passed |
| PR-013 | Prepare 30 days of launch-ready daily puzzles | Word search platform | Antigravity and Codex | PR-012 | DONE | 30 consecutive dates and 120 new answer paths verified |
| PR-014 | Publish the first multi-puzzle Woodland pack locally | Puzzle packs | Antigravity and Codex | PR-013 | DONE | [Renderer and static release](superpowers/plans/2026-12-01-woodland-pack.md) |
| PR-014A | Render a pack with a combined answer section | Puzzle packs | Antigravity | PR-013 | DONE | 52 tests passed and sample page order and numbering verified |
| PR-014B | Add six prepared Woodland pack downloads | Puzzle packs | Antigravity | PR-014A | DONE | Six prebuilt downloads and static landing page verified |

| PR-015 | Build browser-customizable word search packs | Puzzle packs | Antigravity and Codex | PR-014 | DONE | [Approved design and implementation plan](superpowers/plans/2026-12-01-custom-word-search-pack.md) |
| PR-015A | Add optional answers to pack PDFs | Puzzle packs | Antigravity and Codex | PR-014 | DONE | Verified page counts, numbering, answers and defaults |
| PR-015B | Build the browser pack generator | Puzzle packs | Antigravity and Codex | PR-015A | DONE | Local build, browser privacy checks and Samsung performance passed. Physical iPhone download check tracked in PR-015C |
| PR-015C | Verify custom pack downloads on a physical iPhone | Puzzle packs | Codex and product owner | PR-015B | READY | Verify Save and Open in Safari on hardware |
| PR-016 | Add the homepage and printable word search catalog | Launch navigation | Antigravity and Codex | PR-015B | DONE | Static routes, 15 link targets and six puzzle fragments verified in Chromium and WebKit |
| PR-017 | Expand the printable catalog with four themes | Launch content | Antigravity and Codex | PR-016 | DONE | 16 puzzles, 102 PDFs and 42 legacy download paths verified |
| PR-018 | Generate the launch sitemap | Launch indexing | Antigravity and Codex | PR-017 | DONE | Verified both build modes and 13 matching canonical URLs |
| PR-019 | Add seven printable launch landing pages | Launch content | Antigravity and Codex | PR-018 | DONE | 20 sitemap URLs, 84 new PDFs and all 102 existing PDF paths verified |
| PR-020 | Refresh the homepage, printable catalog and pack editor UI | Launch design | Antigravity and Codex | PR-019 | DONE | Chromium and WebKit passed responsive layout and PDF workflow checks |
| PR-021 | Benchmark Solo, Pattern, and Bridges and record backend decisions | Hybrid pilot | Antigravity and Codex | Approved design and live bridge probe | BLOCKED | All three candidates passed independent uniqueness and local Android timing checks. Managed harness, linked runtime notices, and remaining device checks are open. [Evidence and recovery handoff](superpowers/plans/2026-12-02-hybrid-engine-benchmark.md). |
| PR-022 | Implement the Sudoku end-to-end pilot | Hybrid pilot | Antigravity and Codex | PR-021 | BACKLOG | Scope after backend review |
| PR-023 | Implement the Nonogram end-to-end pilot | Hybrid pilot | Antigravity and Codex | PR-022 | BACKLOG | Scope after Sudoku review |
| PR-024 | Implement the Bridges end-to-end pilot | Hybrid pilot | Antigravity and Codex | PR-023 | BACKLOG | Scope after Nonogram review |
| PR-021A | Turn the verified Solo prototype into a reproducible managed build | Hybrid pilot | Antigravity and Codex | Owner-approved Emscripten 4.0.20 | READY | Recover the reviewed draft in a managed checkout. Verify the Solo-only build, provenance and notices before product integration. |

Before assignment, expand the implementation task with its exact file scope, deliverables, acceptance criteria, required tests, exclusions, and blockers. Track implementation and review separately. Use BACKLOG → READY → ASSIGNED → IMPLEMENTING → REVIEW → TESTING → APPROVED → DONE for development work.
