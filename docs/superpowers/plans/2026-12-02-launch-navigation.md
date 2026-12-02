# Launch navigation implementation plan

The owner approved separate static homepage and catalog pages. A combined page would initially be faster to build and would grow crowded as themes are added.

## PR-016

- Add `apps/site/src/pages/index.astro` and `apps/site/src/pages/printables/index.astro`. The homepage links to today’s challenge, the online word search, the printable catalog and the custom pack generator. The catalog groups Woodland and Garden collections, large-print browsing and the prepared Woodland pack. Show the six puzzle titles with direct fragment links to their collection entries, using the existing manifests. Link the catalog to the homepage. All discovery links work without JavaScript.
- Give both pages a unique title and description, semantic landmarks, visible keyboard focus, a single H1, and a canonical URL when `Astro.site` is configured. Match the existing visual style and support a 320 CSS pixel viewport. Use public content only and keep target URLs stable.
- Antigravity owns the two page files. Codex checks scope and source, builds in the managed checkout, verifies links and fragments against the static output, and checks keyboard navigation and the narrow layout with JavaScript disabled before integration. Catalog content expansion and production sitemap setup have separate scope.
