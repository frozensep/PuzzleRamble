# Verification

## Word search engine

Use Node 24 and built-in TypeScript stripping. Run from the project root.

```powershell
rtk proxy node --test packages/puzzle-engine/test/generate.test.mts packages/puzzle-engine/test/validate.test.mts
```

The validator fixtures cover placements in all directions, overlap, ambiguity, malformed inputs, and reversed palindrome paths. Generator tests pin a version 1 puzzle, verify deterministic output at seed boundaries, and distinguish invalid inputs from exhausted placement. Codex also verifies independent cases before integration.

## First slice release checks

Verify seeded generator repeatability and bounded failures. Verify page content in built HTML, keyboard/touch/mouse interaction, solution, and local privacy. Inspect both PDF pages, all six paper and text-size combinations, font embedding, and matching solution coordinates. Record physical iOS Safari and Android Chrome results before first-slice signoff. Record actual command output or device evidence in the development log. The task board is the authority for acceptance status.
