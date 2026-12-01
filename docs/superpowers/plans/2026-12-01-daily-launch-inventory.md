# Thirty-day daily word search inventory

## PR-013

Keep December 1–6 unchanged and prepare 24 precomputed puzzles for December 7–30, 2026. Retain versioned, validated assets in a checked-in data file. Daily routes read that file at build time.

- Add `tools/studio/daily-recipes.ts` and `tools/studio/prepare-daily.ts`. Modify `apps/site/src/content/daily-word-search.ts` and `apps/site/test/daily-word-search.test.mts`. Codex runs the studio command to create `apps/site/src/content/daily-prepared.json` in the managed checkout. No dependency, gameplay, printing, or browser changes.
- The studio command `node tools/studio/prepare-daily.ts` writes JSON at a module-relative location. Use schema version 1 and ordered entries with date, slug, title, concise editorial description, and the full versioned generated puzzle. Stable serialization, no timestamp, no network. Use the authored seed, 7×7 dimensions with all eight directions, and reviewed words. Independently validate each result with `validatePuzzle` and fail before writing if anything is invalid. Keep the supplied seeds. Compare two runs for identical output. Validate prepared rows again at build time using the existing catalog validator. Preserve puzzle IDs and progress IDs for December 1–6.
- Update tests for 30 consecutive dates, unique IDs, the first six unchanged, prepared-data schema, and representative regenerated fixtures. Codex independently scans all new grids, verifies the dated HTML pages, and tests rollover into the new inventory and the final fallback.

| Date | Seed | Theme | Target words |
| --- | --- | --- | --- |
| 2026-12-07 | 100 | Autumn Walk | ACORN AMBER LEAF PATH OAK |
| 2026-12-08 | 101 | Night Sky | MOON COMET STAR ORBIT NOVA |
| 2026-12-09 | 102 | Library Visit | BOOK INDEX PAGE SHELF NOVEL |
| 2026-12-10 | 103 | Seaside Finds | SHELL TIDE SAND KELP CRAB |
| 2026-12-11 | 104 | Winter Weather | SNOW FROST SLEET ICE WIND |
| 2026-12-12 | 105 | Kitchen Baking | FLOUR DOUGH YEAST OVEN CRUMB |
| 2026-12-13 | 106 | Mountain Trail | RIDGE SUMMIT ROCK SLOPE PEAK |
| 2026-12-14 | 107 | Morning Market | APPLE PEAR PEACH PLUM MELON |
| 2026-12-15 | 108 | Pond Life | FROG NEWT REED DUCK LOTUS |
| 2026-12-16 | 109 | Music Room | PIANO CELLO DRUM FLUTE HARP |
| 2026-12-17 | 110 | Cozy Evening | QUILT LAMP SOCKS COCOA CHAIR |
| 2026-12-18 | 111 | Desert Plants | CACTUS YUCCA AGAVE ALOE SOTOL |
| 2026-12-19 | 112 | Train Journey | TRAIN TRACK CABIN RAIL DEPOT |
| 2026-12-20 | 113 | Citrus Grove | LEMON LIME ORANGE POMELO ZEST |
| 2026-12-21 | 114 | Ocean Giants | WHALE ORCA RAY SHARK SQUID |
| 2026-12-22 | 115 | Workshop Tools | HAMMER SAW DRILL FILE CLAMP |
| 2026-12-23 | 116 | Country Picnic | BASKET NAPKIN JUICE BREAD GRAPE |
| 2026-12-24 | 117 | Wild Tracks | FOX DEER OTTER BADGER HARE |
| 2026-12-25 | 118 | Studio Colors | INDIGO OCHRE TEAL CORAL MAUVE |
| 2026-12-26 | 119 | Evening Tea | KETTLE STEEP CUP HONEY LEAVES |
| 2026-12-27 | 120 | Museum Visit | FOSSIL RELIC STATUE FRAME MURAL |
| 2026-12-28 | 121 | Riverbank | PEBBLE EDDY BANK CANOE SEDGE |
| 2026-12-29 | 122 | Weekend Crafts | FELT THREAD BEADS PAPER GLUE |
| 2026-12-30 | 123 | Sunny Orchard | CHERRY APRICOT FIG OLIVE GUAVA |
