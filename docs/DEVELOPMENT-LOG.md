# Development log

## 2026-12-01 · Live onboarding and validator

- Committed the approved design and scoped plan on `main` at `dfcc73e`. Enabled live onboarding on the installed bridge and restarted its server. The local MCP client got a correct, read-only result from project probe `84638395227247e2978032d04d614512` and confirmed its checkout stayed clean.
- The first validator job `0051b6e65815443da9518c6ee247ee6e` timed out after writing the test suite. Codex reviewed the test file and ran it before implementation. The expected missing-module failure was observed. The tests were checkpointed on an isolated review source derived from `dfcc73e`.
- Antigravity produced the two scoped TypeScript files in job `c34f96d2f6204fe29ec67c366a1bcf10`. Codex reviewed file scope and source and ran the submitted and independent tests. One of 15 tests failed because an empty word list passed validation.
- Antigravity fixed the empty-word-list bug in correction job `84e67a20f2784545bf91dfdc02e79944`. Codex retested the managed checkout and then the integrated checkout. Both passed 15 tests with zero failures under Node 24.22.3. This included four independent test groups and 256 seeded grids checked against a separate occurrence oracle. The repo retains Antigravity's 11-test suite. The supervisor-only fixtures ran from a local temporary file.
- Antigravity checked its edits by reading them. Codex ran the automated tests because the bridge disallows agent shell commands. The next task is the deterministic generator.
