# Custom word search pack design

The owner approved one independent word list per puzzle. The shared-list alternative would reduce typing for repeat worksheets but restrict what can go in a single pack. Visitors can repeat a list in separate fields to make different grids for the same words.

The first release supports two or three word searches. Visitors enter each list, choose a shared grid size, preview the generated puzzles, and prepare a PDF. Print options cover US Letter and A4, three print sizes, and optional answer sheets that default to included. The initial three-puzzle limit is provisional pending mobile performance checks. Theme presets and cover pages are follow-up work.

The static `/generators/puzzle-pack/` page loads a worker on demand. The worker generates puzzles from distinct seeds, validates each puzzle, and renders the exact previewed puzzles under the selected print settings. Words stay in browser memory. Only static code and font assets are fetched. Cancellation, timeouts, and stale-result handling follow the existing single-puzzle flow. Save and Open links use a local PDF Blob and a direct user gesture.
