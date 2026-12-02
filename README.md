# PuzzleRamble

PuzzleRamble is a static-first puzzle and activity site in development. The first milestone is a word search players can solve online or download with a matching answer sheet.

## Run the local preview

Use Node 24 and npm from the project root.

```powershell
rtk proxy npm.cmd ci --ignore-scripts
rtk proxy npm.cmd run build
rtk proxy npm.cmd run preview --workspace=apps/site -- --host 127.0.0.1 --port 4327
```

Set `ASTRO_SITE` to the production origin before a release build to generate canonical URLs and `sitemap.xml`. Local builds without this setting omit the sitemap.

Open the [PuzzleRamble homepage](http://127.0.0.1:4327/) or browse the [printable catalog](http://127.0.0.1:4327/printables/). The [Woodland Word Search](http://127.0.0.1:4327/play/word-search/) supports keyboard, touch, mouse, solution reveal, and browser-local progress.

The [Woodland Printable Collection](http://127.0.0.1:4327/printables/woodland/) contains three puzzles. The static build validates the catalog and produces six two-page PDFs per puzzle.

The [printable catalog](http://127.0.0.1:4327/printables/) covers 30 puzzles across 13 themes, including Food, Travel, Holidays, Nostalgia, Sports, Music, and Dinosaurs. [Large-Print Word Searches](http://127.0.0.1:4327/large-print/word-search/) groups the large and extra-large editions from every theme.

The [Daily Word Search](http://127.0.0.1:4327/daily/word-search/) has 30 puzzles scheduled from December 1–30, 2026. It updates on New York time and offers the latest scheduled puzzle after December 30.

The [Woodland Word Search Pack](http://127.0.0.1:4327/printables/woodland-pack/) combines three puzzles and their answer sheets in one six-page PDF. Choose US Letter or A4 in standard, large, or extra-large print.

The [Custom Word Search Pack Generator](http://127.0.0.1:4327/generators/puzzle-pack/) previews and prints two or three puzzles using a separate word list for each. It runs in the browser and offers optional answer sheets.

Start with the [project status](docs/PROJECT-STATUS.md), [task board](docs/TASK-BOARD.md), and [approved requirements and architecture](docs/superpowers/specs/2026-11-30-static-first-design.md). [Agent instructions](AGENTS.md) describe supervision and handoff. See [testing](docs/TESTING.md) for commands and evidence requirements.
