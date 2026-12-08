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

After the owner authorized closing the old bridge session, Codex connected through the local MCP client. Antigravity CLI 1.5.21 passed read-only job `f448d4c7258d4d8d856ce4def4bbafb2` in managed workspace `13a11de979334266ac88dcbc1ebea6a7`. Codex verified the returned package name and workspace paths and confirmed an empty diff at baseline `e1cd7cb`.

## Implementation and independent review

- Job `f54ab639e0ea437faa3aabd065136f9a` timed out after 600 seconds, leaving only `bridge.c` and `build.ps1`. Codex reviewed both files and preserved the original checkout. Its changed fingerprint made it ineligible for the bridge retry.
- Independent fixtures job `6e02e69858dd498c89b12b1b74fbe791` and its smaller Sudoku-only retry `39f96185a742405b951cd201c1c384d6` timed out after 150 and 120 seconds. Their managed checkout remained clean.
- Codex corrected the declaration of `ver` to match upstream and replaced the unavailable PowerShell hash cmdlet in a temporary review copy. A clean invocation of the corrected script against the pinned upstream checkout completed with portable Emscripten 4.0.20 and wrote the manifest. The gzip totals for the module and its WASM were 45,053 bytes for Solo, 34,200 for Pattern, and 40,020 for Bridges.
- Node 24 smoke checks passed for seeds 0, 42, and 4294967295 on each upstream default preset. Each seed returned byte-identical JSON on replay and reported upstream solved status. Seed 4294967296 was rejected. These checks do not independently establish validity or uniqueness. The script's displayed Solo and Pattern preset metadata differs from the upstream defaults exercised in smoke testing.
- A Galaxy A53 was visible over ADB. No browser or on-device timing ran. The structured worker, browser harness, independent fixtures, toolchain notices, and backend recommendation remain open. No benchmark code was integrated into the source repo.

For the manual Antigravity handoff, start from the preserved two-file draft in managed workspace `13a11de979334266ac88dcbc1ebea6a7`. Carry over the two reviewed corrections, match preset metadata to the actual measured presets, and implement the independent fixture and browser tasks as separate bounded changes. Codex will verify each change before drawing any backend conclusion.

## Sudoku follow-up measurements

Codex used a temporary independent verifier and browser harness beside the corrected Emscripten 4.0.20 artifacts. For the Solo `3x3db` preset, all 100 seeds (0–98 and 4294967295) replayed byte-for-byte. All returned solutions agreed with the givens and passed row, column and box checks. A separate backtracking solver counted exactly one solution for every puzzle and correctly stopped at two on an empty board. The out-of-range seed was rejected. Warm Node generation took 0.93 ms p95.

| Browser | Runs | Worker start through result, p95 | Maximum | Main-thread long tasks observed |
| --- | ---: | ---: | ---: | ---: |
| Windows headless Chrome 157 | 30 | 17.9 ms | 30.3 ms | 0 |
| Galaxy A53, Chrome 158 | 30 | 148.6 ms | 178.4 ms | 0 |

Each timed sample created and terminated a fresh worker and used seeds 0–29. Assets were served over local HTTP with `Cache-Control: no-store`; the Galaxy used USB forwarding. These are local fresh-worker timings. They do not establish real-network latency or exclude browser-internal code caching. An initial desktop attempt using headless virtual time timed out and was excluded from the wall-clock run. The harness checked upstream solved status across the browser samples. Exact browser-to-Node output equality, cancellation under an in-flight request, memory, and iPhone evidence remain open.

The tested Solo preset meets the provisional Android latency and main-thread targets under these conditions. Recommend Solo WASM as the Sudoku pilot candidate, subject to runtime and notice review and the remaining integration checks. Pattern and Bridges still need independent rule and uniqueness checks and browser measurements before a backend decision. The temporary scripts (`verify-solo.mjs`, `solo-worker.mjs`, `solo-benchmark.html`, and `bench-server.cjs`) are under the benchmark artifacts directory outside the repo.

## Nonogram and Bridges follow-up

Codex independently checked 100 seeds per preset (0–98 and 4294967295) for Pattern `15x15` and Bridges `7x7i30e10m2d0`. All replayed byte-for-byte and each had one solution under the independent verifier. For Nonogram, the verifier compared row and column clues with the answer, then searched possible line patterns with cell consistency checks. For Bridges, it checked nearest-neighbor links, edge multiplicity, crossings, island degrees and connectedness, then counted valid connected assignments. Both engines rejected seed 4294967296. Warm Node p95 generation was 0.33 ms for Pattern and 0.25 ms for Bridges.

| Game | Desktop Chrome 157 p95 | Galaxy A53 Chrome 158 p95 |
| --- | ---: | ---: |
| Sudoku | 15.1 ms | 153.1 ms |
| Nonogram | 8.7 ms | 192.9 ms |
| Bridges | 8.9 ms | 152.3 ms |

The second browser run used 30 fresh workers per game and device over local HTTP with no-store responses and USB forwarding on Android. Every result for seeds 0–29 matched the Node result byte-for-byte, and no main-thread long tasks were reported. Terminating a worker immediately after posting a request produced no late message in any game on either browser. The test covers early cancellation. Cancellation after generation has demonstrably started, device memory, iPhone Safari, real-network latency, and a TypeScript reference performance comparison remain unverified.

Recommend the three pinned WASM engines as pilot candidates under the tested presets. Before integration, obtain approval for the pinned toolchain and audit the runtime components actually linked into the shipping artifacts. The temporary combined harness and independent verifier are stored beside the previous benchmark artifacts. The managed Antigravity harness and its production handoff remain incomplete.

## Build reproducibility and runtime inventory

Codex rebuilt the corrected benchmark twice into separate temporary output directories with Emscripten 4.0.20. All six JavaScript and WebAssembly files had matching SHA-256 hashes across the two builds. This establishes reproducibility on the tested Windows host. It does not establish cross-platform reproducibility or a managed shipping build.

The three linker maps identify the upstream helper archive and the Emscripten system libraries `libc.a`, `libcompiler_rt.a`, `libdlmalloc.a`, and `libstubs.a`. The [licensing register](../../LICENSING_REGISTER.md) records the corresponding notice requirements and remaining release checks. Toolchain approval and a checked-in managed build remain pending.

## PR-021A managed Sudoku build

The owner approved Emscripten 4.0.20 for Sudoku build-time use. Codex supplies the corrected temporary draft as a committed seed in an isolated repository. Antigravity edits only `tools/engine-benchmark/build.ps1` and adds `tools/engine-benchmark/README.md` in the bridge-managed copy. The seed C bridge is in scope for Codex review as part of the resulting patch.

- Require Emscripten 4.0.20 and the recorded upstream commit. Build Solo only and retain the linker map, artifacts and manifest outside the repo. Use an existing clean upstream checkout by default and avoid forced checkout. Record the SDK pin, actual Solo preset `3x3db`, and SHA-256 hashes of the emitted JavaScript and WASM in the manifest.
- Document the SDK and upstream setup, exact build invocation, outputs, and required notice sources. Leave app code, dependency manifests, compiled artifacts, and the other two games outside this task.
- Codex compares the complete patch with the project baseline and runs the corrected build twice using separate output directories. Compare SHA-256 hashes, check the link map and manifest, and run the independent 100-seed Solo verifier against the managed output. Codex records actual outcomes before any product integration.

Antigravity implementation job `8aebd5ec821b41c58d5d9fc8dcca8a5f` and correction `0689db4d218040a5b81e9e1c2512cbc0` completed in workspace `1394578c81604b68a27b5b050bfa0a8b`. The first build rejected the approved SDK because the compiler reports `4.0.20-git`. Antigravity pinned the exact version and compiler source commit. Codex then corrected native Git exit handling by capturing the exit code before processing the output.

Two Windows builds passed from the corrected files into different output directories. The manifest hashes matched all artifacts, and the delivered JavaScript and WASM hashes matched each other across runs and matched the previous benchmark. Both linker maps contained the five previously recorded libraries. Both builds passed the independent 100-seed verifier. The existing 54 project tests passed. The three build source files are preserved on `puzzleramble/pr-021a-solo-build` at `9a21012`. No compiled assets were added to Git. The main checkout contains an untracked supplied attachment and was left at the documentation baseline for integration.
