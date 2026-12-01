# Verification

## Word search validator

Use Node 24 and built-in TypeScript stripping. Run from the project root.

```powershell
rtk proxy node --test packages/puzzle-engine/test/validate.test.mts
```

The validator fixtures cover correct placements across all directions, overlap, ambiguity, malformed inputs, and reversed palindrome paths. Codex also verifies independently generated cases before integration.

## First slice release checks

Verify seeded generator repeatability and bounded failures. Verify page content in built HTML, keyboard/touch/mouse interaction, solution, and local privacy. Inspect both PDF pages, all six paper and text-size combinations, font embedding, and matching solution coordinates. Record physical iOS Safari and Android Chrome results before first-slice signoff. Record actual command output or device evidence in the development log. The task board is the authority for acceptance status.
