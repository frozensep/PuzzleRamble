# Launch sitemap implementation plan

The owner approved a static sitemap for the 13 main landing pages. The daily challenge hub is included. The 30 dated challenge pages remain browsable and are outside the sitemap inventory. Downloads are also outside the sitemap inventory.

- Antigravity may add `apps/site/src/pages/[sitemap].xml.ts` only. Use `getStaticPaths` to explicitly generate `/sitemap.xml` only with a configured origin. Build the list from the stable main routes and the existing printable collection registry. Emit absolute canonical URLs in UTF-8 sitemap XML using `Astro.site`. Preserve trailing slashes, escape XML values, and avoid duplicate entries. No dependencies or changes to canonicals, robots directives, or deployment configuration.
- Codex verifies both build modes, parses the XML independently, checks the exact 13 expected URLs and compares each with its built HTML canonical. Run the existing suite, integrate the reviewed file and document the build setting. Submission to search engines is outside this task.
