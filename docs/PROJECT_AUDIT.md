# Hybrid puzzle platform audit

## Existing baseline

Reviewed commit `99ea899` on `main`. Tracked files were clean and the supplied attachment directory was untracked. The existing commit serves as the review checkpoint.

Astro 7.4.13 builds a static site. The TypeScript word search engine separates generation, validation, gameplay, and PDF output. The site already has a browser worker for private custom generation and a separate local studio for prepared content. The daily schedule uses New York dates. The catalog, prepared packs, existing URLs, progress storage, and PDF download flows provide the regression baseline.

Codex ran the 46 engine tests and eight daily tests with Node 24.22.3. All passed. The installed Astro CLI built 50 HTML pages in 7.40 seconds. Local preview returned HTTP 200 for the homepage, Word Search, daily, printables, and pack generator. The npm launcher was absent from PATH, so the build used the installed CLI directly. This check used the default configuration without a production domain. Prior device evidence is in the development log. The task board still lists physical Safari testing for custom pack downloads.

The Antigravity MCP server is registered. Its tools were absent from this session, and a local MCP client could not open a second server because another session owns it. The earlier project probe remains the latest successful connection evidence.

## Engine options

| Approach | Benefit | Cost and risk |
| --- | --- | --- |
| A · Compile upstream C to WASM | Reuses three mature generators and solvers | Requires a pinned toolchain, a headless interface, separate game bundles, and mobile startup measurements |
| B · Adapt puzzles-web | Provides a working browser integration reference | Its drawing and state assumptions may add work for keyboard access, static HTML, and matched PDF exports |
| C · Independent TypeScript | Fits the current build and enables direct testing and debugging | Requires separate generators, solvers, and credible difficulty calibration for each game |
| D · Hybrid | Keeps the current TypeScript engine and lets each new game use a verified backend | Requires a versioned data boundary and evidence to justify supporting a second toolchain |

Recommend D. Evaluate upstream generation and solving first behind a narrow, data-only boundary. Use original Astro controls and shared PDF layout where the formats overlap. Render each game's own geometry. Keep the platform contract capability-based, with per-game rules, move validation, and completion. Persist versioned puzzle descriptions, solutions in prepared assets where appropriate, and player progress separately. Reuse the New York date helper and the published inventory pattern.

Source inspection found generation, description validation, solving, and print drawing hooks in all three C modules. The mid-end documents game IDs, state serialization, and undo/redo. Those code paths do not establish a browser-facing API for independent uniqueness, grading, or PDF export. Verify each capability separately before depending on it. [Upstream developer documentation](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/devel/)

## Rights and provenance

| Candidate | Evidence | Outstanding release work |
| --- | --- | --- |
| Simon Tatham and listed contributors | Read MIT terms from `LICENCE` at upstream commit `8291b0109dbc5d67042dea5b280dbb9905466bc1` | Track selected files, compiler runtime and linked components, preserve full notices, and review game naming and generated PDF rights |
| Mike Edmunds, puzzles-web | Read MIT terms from `LICENSE` at `28b1b76e4f8282d1e4e8931fa141f7026e5300aa` | Audit upstream subtree, bundled dependencies and assets independently if adopting any of them |
| Existing Astro and PDF toolchain, Source Sans 3, theme images | Installed dependency manifests and the bundled Source Sans 3 OFL file are available | Record transitive dependencies, font embedding notices and theme image provenance before publication |

MIT allows commercial use, modification, and distribution subject to preserving the copyright and permission notices. The register still needs naming clearance, separate asset records, and provenance for future word lists and clues. Record any unresolved trademark or patent questions for professional review. Publish notices for the actual shipped artifacts. [Upstream source](https://git.tartarus.org/simon/puzzles.git) · [puzzles-web license](https://github.com/medmunds/puzzles-web/blob/28b1b76e4f8282d1e4e8931fa141f7026e5300aa/LICENSE)

## Market and search

| Reference | Public offering |
| --- | --- |
| [BrainBashers](https://www.brainbashers.com/puzzles.asp) | Broad puzzle catalog and recurring content |
| [Puzzle Baron](https://www.puzzlebaron.com/) | Broad catalog spanning online play, printables, apps, and books |
| [Conceptis](https://www.conceptispuzzles.com/) | Logic puzzles, tutorials, recurring releases, and mobile apps |
| [Sudoku.com](https://sudoku.com/) | Focused Sudoku play with Daily Challenges, printables, and guides |
| [Puzzles to Print](https://www.puzzles-to-print.com/) | Classroom and home printables, plus paid puzzle books |
| [Puzzle Masyu](https://www.puzzle-masyu.com/) | Direct browser play with concise rules |
| [PuzzleKite](https://puzzlekite.com/) | Closest hybrid comparison, with daily logic puzzles, printables, and guides |
| [BestCrosswords](https://www.bestcrosswords.com/) | Recurring crossword inventory, archives, printing, and tournaments |
| [Jigsaw Planet](https://www.jigsawplanet.com/) | Discovery and creation centered on online jigsaws |

Semrush reported 695.81K estimated visits for October 2026. Independent measured traffic and verified keyword volumes are unavailable in this audit. Use the figure as a dated competitor estimate. Prioritize original tutorials, accessible controls, large-print PDFs and private customization. Preserve existing routes and publish static game pages with distinct search intent. Keep arbitrary generated states out of indexing. [Semrush estimate](https://www.semrush.com/website/brainbashers.com/overview/)

## Proposed proof of concept

1. Give Antigravity a read-only engine inventory after restoring bridge access. Then scope a disposable, pinned Tatham benchmark in a managed checkout. Measure separate game payloads, startup, generation, and worst observed latency on desktop and mobile. Compare against an independent TypeScript reference where practical. Decide whether the toolchain earns its place before integrating it.
2. Scope the shared puzzle format and one playable Sudoku slice. Include number entry, notes, and supported difficulty levels. Verify state restore and that the published, custom, daily and PDF entry points consume the same puzzle representation.
3. Assign Nonogram and Bridges as separate file-scoped tasks. Cover filled, blank and unknown marks for Nonogram. Cover single and double edges, crossings, island degree and connected completion for Bridges. Each game needs keyboard and touch controls, undo/redo, restart, resume and solution reveal.
4. Verify fixed seeds and cross-runtime round trips. Independently check validity and uniqueness for at least 100 puzzles per supported difficulty where practical. Test replay, reveal, invalid moves, and the New York rollover. Render US Letter and A4 PDFs with matching answers, including large-print variants. Verify existing Word Search URLs, assets and progress, and record real-device performance and accessibility evidence.

The architecture approach needs owner selection before writing the full design for approval. The book creator, payments and catalog expansion follow the proof of concept.
