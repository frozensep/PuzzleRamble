# Verification

## Word search engine

Use Node 24 and built-in TypeScript stripping. Run from the project root.

```powershell
rtk proxy node --test packages/puzzle-engine/test/generate.test.mts packages/puzzle-engine/test/validate.test.mts
```

The validator fixtures cover placements in all directions, overlap, ambiguity, malformed inputs, and reversed palindrome paths. Generator tests pin a version 1 puzzle, verify deterministic output at seed boundaries, and distinguish invalid inputs from exhausted placement. Codex also verifies independent cases before integration.

Run all engine tests with `rtk proxy npm.cmd run test:engine`. For the browser page, build with `rtk proxy npm.cmd run build` and use the preview command in the README. Verify that the grid and instructions are present without JavaScript, that keyboard and pointer paths match, and that reveal and restart leave the correct progress state. Check touch at narrow widths in Chromium and WebKit, then verify on physical devices before milestone signoff.

Run the date and schedule tests with `rtk proxy node --test apps/site/test/daily-word-search.test.mts`. When recipes change, run `rtk proxy node tools/studio/prepare-daily.ts` and review the prepared JSON and schedule before committing. Pin a browser clock just before and after New York midnight to check rollover and the latest-puzzle fallback. Verify progress stays separate from the regular puzzle.

The PDF engine suite checks Letter and A4 across standard, large, and extra-large print sizes. It also verifies two-page output and rejection of invalid inputs, corrupt fonts, oversized grids, and overflowing footers. For print review, render both pages with Poppler and verify matching text positions, answer segment coordinates, printable bounds, and the embedded font.

## First slice release checks

Verify seeded generator repeatability and bounded failures. Verify page content in built HTML, keyboard/touch/mouse interaction, solution, and local privacy. Inspect both PDF pages, all six paper and text-size combinations, font embedding, and matching solution coordinates. Record physical iOS Safari and Android Chrome results before first-slice signoff. Record actual command output or device evidence in the development log. The task board is the authority for acceptance status.
