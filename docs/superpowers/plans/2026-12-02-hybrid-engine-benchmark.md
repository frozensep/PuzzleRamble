# Hybrid engine benchmark implementation plan

**Goal.** Determine which backend can support the approved Sudoku, Nonogram, and Bridges pilot.

**Architecture.** Exercise headless upstream engines through separate worker entry points in a disposable managed checkout. Inspect their portable data independently of the upstream drawing layer.

**Stack.** Node 24, TypeScript, upstream C, pinned Emscripten, and a browser worker.

**Spec.** [Approved hybrid design](../specs/2026-12-02-hybrid-puzzle-platform-design.md)

## PR-021 handoff for Antigravity

Use the managed checkout created from the committed handoff. In the read-only probe, return the root package name and workspace paths. Codex verifies the output and the clean checkout before opening an implementation job. If the bridge cannot dispatch, this brief is the manual handoff. Record how it was delivered.

**Allowed file scope.** Add files only in `tools/engine-benchmark/`. Use `README.md` for the runbook and dependency inventory, `build.ps1` for repeatable compilation, `bridge.c` for the headless bindings, `benchmark.html` and `worker.mjs` for the browser harness, and `fixtures.test.mjs` for independent checks. Write transient compiler outputs and upstream clones outside the repo. Leave app routes, Word Search, workspace manifests, and lockfiles outside the task. Leave benchmark scaffolding in the managed checkout for review.

- [ ] Review Solo, Pattern, Bridges, and the shared mid-end at `8291b0109dbc5d67042dea5b280dbb9905466bc1`. Record the compiler/runtime version, source paths, licenses, build commands, and available capabilities. Report missing tools to Codex. Obtain approval before introducing a major dependency into the product.
- [ ] Define one default preset per game and fixed seed cases covering zero, ordinary values, and the maximum unsigned 32-bit integer. Write assertions for byte-identical repeated output, canonical puzzles with independently checked solutions, and invalid input rejected without retaining previous state. Run the fixture tests before adding the bridge and record the missing implementation failure.
- [ ] Compile separate artifacts for the three games. Expose a headless generation action accepting a game preset and seed. Return a canonical description and structured data for givens and solution, clues and solution, or islands and solution edges. Return explicit errors for invalid arguments and failures. Test the same seeds in Node and in the browser. Record whether a per-game difficulty or uniqueness claim is supported by evidence.
- [ ] Run `rtk proxy node --test tools/engine-benchmark/fixtures.test.mjs` with the documented path to the compiled artifacts. Compare at least one representative generator or solver workload with an independent TypeScript reference where practical. Include timeouts, failed seeds, and discrepancies in the report.
- [ ] Measure cold per-game transfer and startup, generation latency, and main-thread long tasks. Use at least 30 runs per game and device for the p95. Report warm generation separately, identify memory metrics or gaps, and verify cancelling the worker discards a late result. Compare with the approved two-second p95 and 50 ms main-thread targets on a named midrange Android device. Record iPhone availability and browser evidence separately.
- [ ] Hand back changed files, commands and actual outcomes, source and dependency provenance, per-game backend recommendations, and blockers. Codex inspects the full diff before running trusted commands, repeats the measurements and fixture checks, and records disposition. A target miss or unresolved rights goes back to the owner before backend integration.

## Following assignments

Once PR-021 establishes the backend and its exact interface, Codex scopes PR-022 with the versioned puzzle envelope, first Sudoku engine adapter, browser board, daily inventory, and print path. It must pass the approved test corpus, accessibility, privacy, PDF parity, route regression, and device checks.

PR-023 then adds Nonogram clues, three-state moves, and game-specific drawing. PR-024 adds Bridges graph rules and drawing. Each gets its own file scope and acceptance checks before dispatch. Shared code comes from verified overlap with Sudoku. The final pilot review checks the three games and Word Search together, records supported capabilities and licenses, and confirms publishing remains a separate decision.

## Connection evidence

On December 2, 2026, the bridge was registered but unavailable as a tool in this chat. The local stdio fallback returned “Another orchestrator server is running” before session initialization. No workspace or job was created by the retry. Release the owning session and retry the probe, or use this brief for a manual managed-checkout handoff.
