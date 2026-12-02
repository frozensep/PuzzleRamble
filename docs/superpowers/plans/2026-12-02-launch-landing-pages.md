# Launch landing pages implementation plan

The owner approved seven additional printable collections, each with two puzzles. Food, Travel, Holidays, Nostalgia, Sports, Music, and Dinosaurs bring the main landing page inventory to 20 and the prepared PDF count to 186.

- Antigravity appends the seven collections to `tools/studio/expansion-recipes.ts` only. Give each puzzle a unique title, useful description, collection-prefixed slug, fixed seed, and four to six relevant words of three to seven letters. Keep the current recipes intact.
- Codex reviews vocabulary, generates and independently validates the pinned puzzles in `apps/site/src/content/expansion-prepared.json`, and uses the existing catalog, PDF renderer, static routes and sitemap. The prepared inventory must retain the original entries exactly.
- Verify the seven collection pages, both paper sizes and all three print sizes for each puzzle, matching answers and existing download URLs. Verify that the 20 sitemap URLs match their built canonicals and that the 30 dated daily pages remain available. Integrate only the reviewed recipes and prepared manifest, then update project records.
