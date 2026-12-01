# PuzzleRamble task board

| ID | Objective | Priority | Owner | Dependencies | Implementation | Review |
| --- | --- | --- | --- | --- | --- | --- |
| PR-000 | Establish project baseline and validate the bridge | First | Codex | Supplied folder and MCP bridge | DONE | Verified empty baseline and successful read-only probe. Live onboarding tracked in PR-003. |
| PR-001 | Agree on the project source and architecture direction | First | Codex and product owner | PR-000 | DONE | Owner confirmed the directory and selected static-first |
| PR-002 | Record requirements and architecture and obtain approval | First | Codex | PR-001 | DONE | [Written design](superpowers/specs/2026-11-30-static-first-design.md) approved 2026-12-01 |
| PR-003 | Establish a committed baseline and verify live delegation | First | Codex | PR-002 and confirmed source | BACKLOG | Clean baseline and successful project read-only probe |
| PR-004 | Implement and verify one word search vertical slice | First delivery | Antigravity | PR-002 and PR-003 or working shared handoff | BACKLOG | Approved task scope, engine and validator, accessible gameplay, matched PDF and answer sheet, independent desktop/mobile verification |
| PR-005 | Implement the independently testable word search validator | First delivery | Antigravity | PR-003 | BACKLOG | [Scoped plan and test command](superpowers/plans/2026-12-01-word-search.md) |

Before assignment, expand the implementation task with its exact file scope, deliverables, acceptance criteria, required tests, exclusions, and blockers. Track implementation and review separately. Use BACKLOG → READY → ASSIGNED → IMPLEMENTING → REVIEW → TESTING → APPROVED → DONE for development work.
