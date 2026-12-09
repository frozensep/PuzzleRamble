# PuzzleRamble

PuzzleRamble is a static-first word puzzle site. Play free browser games including Daily Word Search, Crosswords, Hangman, Word Ladder, Anagram Challenge, Letter Grid, and Daily Guess.

All games are licence-safe, client-side, and work offline after first load. Daily puzzles and streaks are saved in your browser (localStorage).

## Games

- **Daily Word Search** — themed grids with 10 words
- **Crosswords** — classic clue-based puzzles
- **Hangman** — letter-by-letter reveal (daily or practice)
- **Word Ladder** — change one letter at a time
- **Anagram Challenge** — unscramble five-letter words
- **Letter Grid** — find words by connecting adjacent tiles (Boggle-style)
- **Daily Guess** — deduce a secret five-letter word

## Run the local preview

Use Node 24 and npm from the project root.

```powershell
rtk proxy npm.cmd ci --ignore-scripts
rtk proxy npm.cmd run build
rtk proxy npm.cmd run preview --workspace=apps/site -- --host 127.0.0.1 --port 4327
```

Set `ASTRO_SITE` to the production origin before a release build to generate canonical URLs and `sitemap.xml`. Local builds without this setting omit the sitemap.

Open the [PuzzleRamble homepage](http://127.0.0.1:4327/) to see the game library.

## Deploy

Build and deploy to Cloudflare Workers:

```bash
npm ci
npm run build
npx wrangler deploy
```

The site is served from Cloudflare with static assets + a Worker for dynamic daily selection.

Start with the [project status](docs/PROJECT-STATUS.md), [task board](docs/TASK-BOARD.md), and [approved requirements and architecture](docs/superpowers/specs/2026-11-30-static-first-design.md). [Agent instructions](AGENTS.md) describe supervision and handoff. See [testing](docs/TESTING.md) for commands and evidence requirements.
