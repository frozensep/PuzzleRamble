# PuzzleRamble product requirements and architecture

**Status:** Approved by the product owner on 2026-12-01.

## Product intent and scope

PuzzleRamble is a free English-language puzzle and activity site for casual adults, seniors, families, teachers, caregivers, and activity coordinators. Its value is in original puzzles that people can play, print, and customize. The United States is the primary market, with the United Kingdom, Canada, and Australia also in scope. PuzzleRamble remains a working name.

The first milestone is one complete word search at `/play/word-search/`. It has an editorially reviewed prebuilt landing page, a published puzzle users can play or print, and a compact local generator that demonstrates repeatable generation and a matching printable and answer sheet. It is usable with mouse, touch, and keyboard. Later word search milestones add difficulty and theme collections, large-print discovery, daily challenges, and packs. Launch targets remain 20–30 substantial landing pages, 100–200 validated assets, and at least 30 prepared daily puzzles. Other puzzle engines follow verification of the first slice and their own prioritization.

The public site must work when the owner's PC is off. Custom words, titles, and derived puzzle data stay on the visitor's device. Gameplay and custom generation require no AI calls or account. AI output must pass deterministic verification and editorial approval before publication. Initial ad configuration is disabled and PDFs contain no ads. Canonical pages must serve meaningful HTML, and the web experience targets WCAG 2.2 AA.

## Approaches considered

The owner selected a static-first site with prepared publication assets and browser generation for custom work. A hosted PDF endpoint could enforce a consistent server runtime, but it would require transmitting user inputs or designing a separate privacy-preserving flow, plus operating a service. A full backend brings persistence and personalization and would add operating complexity before usage establishes a need.

| Layer | Recommendation | Alternatives and trade-offs |
| --- | --- | --- |
| Website | Astro static output and TypeScript. Use a focused client component for the puzzle. Start with Astro scripts and browser APIs, with UI framework adoption left to a later need. | Next.js static export can serve the same pages and fits teams already committed to React, but commonly desired server features need a different deployment mode. Eleventy is suitable for static pages, with more integration work for interactive bundles and validated content. |
| PDF | pdf-lib with explicit PDF geometry and an embedded, redistributable font. Share the renderer across browser and Node. | jsPDF is a viable browser alternative and should be revisited if the PDF spike exposes compatibility or maintenance problems. Browser print CSS is useful for an optional print view but delegates pagination and printing defaults to the browser. A Python renderer would create a second implementation for identical layout requirements. |
| Hosting | Cloudflare Workers Static Assets in assets-only mode, with a preview deployment before release. The versioned output directory can move to another static host. | Cloudflare Pages or another static CDN can serve the same files. Start with a single deployment and add R2 or equivalent storage only when measured asset counts, build time, or deployment limits justify it. |

References consulted are [Astro islands](https://docs.astro.build/en/concepts/islands/), [Astro content collections](https://docs.astro.build/en/guides/content-collections/), [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports), [Eleventy](https://www.11ty.dev/docs/), [pdf-lib](https://pdf-lib.js.org/), [jsPDF](https://github.com/parallax/jsPDF), [Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/), and [Cloudflare hosting limits](https://developers.cloudflare.com/workers/platform/limits/).

## System boundaries

Use one Git repository and npm workspaces. The folder names below are proposed boundaries. The first slice creates only the directories it needs.

| System | Responsibilities |
| --- | --- |
| Public website, `apps/site` | Owns the Astro routes, browser controls, local progress storage, worker and file download adapters, SEO, and disabled-by-default ad slots. Ships the approved release and browser-safe shared modules. |
| Shared engine, `packages/puzzle-engine` | Owns versioned puzzle types, seeded generation, independent validation, pure gameplay transitions, and solution geometry. A separately imported PDF entry point owns paper profiles, print layout, and rendering. The core is free of Astro, DOM, filesystem, local storage, and network dependencies. |
| Private production studio, `tools/studio` | Eventually owns local research, AI vocabulary and theme drafting, batch generation, review, and release preparation. It runs the shared engine and PDF renderer in Node. Studio credentials, drafts, logs, and review UI stay outside deployed files. Start with the minimum local command needed to produce the validated sample. |

Only approved content and assets move from studio to site. The browser never imports studio code. Engine inputs and outputs use structured-clone-safe data, with portable PDF bytes at the renderer boundary. Mobile UI, storage, and sharing adapters can be built around these contracts later, with runtime-specific compatibility verified at that point.

## Puzzle correctness and browser behavior

- A versioned generation request specifies seed, normalized word list, dimensions, permitted directions, and generator version. Use a documented seeded integer PRNG, stable traversal, and deterministic operation budgets. The same valid request and engine version produce the same puzzle. Reject unsupported inputs and report infeasible placements clearly.
- The result carries a stable ID, seed and version, grid, normalized words, and placement coordinates. Use an independent validator that reads the finished grid and enumerates occurrences with its own scanning logic. Check grid shape, duplicate words, path bounds and direction, letter matches, and uniqueness of each occurrence. Count a palindromic path once across reverse traversals. Reject ambiguous layouts instead of silently dropping words. Review published vocabulary editorially.
- The first slice proposes English grid letters A–Z, trimming and folding ASCII case and giving explicit feedback for unsupported entries and duplicates. Set initial conservative limits after benchmarking fixed normal and adversarial fixtures on desktop and representative mobile devices. Document dimensions, word counts, text length, attempts, time, and memory observations. A deterministic budget controls generation. A browser watchdog cancels or replaces a stalled job without selecting a different puzzle. The builder owns initial benchmark thresholds subject to review.
- Run custom generation and PDF work in a dedicated worker, loaded on demand. Return progress or a busy status, allow cancellation, and ignore stale responses. Display validated published puzzle data without regenerating it. Persist play progress locally by puzzle ID and version, tolerate unavailable storage and stale records, and avoid retaining custom words by default.
- Word selection supports pointer drag and start/end taps, plus keyboard movement and selection. Announce word found and completion states, expose visible keyboard focus and non-color indicators, and keep controls usable with zoom and narrow screens. Reveal uses the validated answer geometry. Browsing copy and the published download link remain usable before JavaScript loads.

## Printable parity and device verification

Generate vector PDFs directly with fixed units and page geometry, embedded fonts, known line breaks, and explicit margins. Support US Letter and A4 crossed with standard, large, and extra-large profiles. Choose minimum grid and word-list sizes for each profile during print verification. Reject layout combinations that cannot meet the selected profile and show supported options. Keep puzzle and answer sheet separate for printing and available together in a two-page download for the first slice. The answer sheet uses the same grid, word list, and coordinates as the puzzle. Derive both from one validated versioned payload.

Verify page dimensions, page count, text/font presence, bounds, and decoded grid and answer alignment against fixtures. Compare rendered output with a trusted desktop renderer and verify download, preview, and opening on desktop, Android Chrome, and iOS Safari. The browser offers a PDF file and an explicit open action for browsers that show a viewer instead of saving directly. Consistency means equivalent layout and puzzle content across renderers, since viewer behavior and serialization metadata can vary. Browser automation is useful for regression checks and physical mobile coverage is required before claiming device support.

Codex owns mobile signoff and records the device, OS, browser, build, and results for play, reveal, and PDF opening or saving. Antigravity supplies automated regression checks. The first slice stays in testing if either physical mobile browser lacks evidence. If available tools cannot reach a device, Codex raises the specific device gap before milestone approval.

## Publication and discovery

1. The studio normalizes structured drafts, generates puzzle files and PDFs, validates both, and presents an editorial review of vocabulary, originality, layout, and metadata. Later AI steps use schema checks, bounded retries, quarantined failures, and logs. Analytics and keyword research remain private inputs. The AI receives no publishing credentials.
2. Promote only reviewed items to a versioned public manifest with schema version, stable slug and ID, metadata, tags, checksums, and versioned asset references. The build checks approval state, validates references, prevents slug/ID collisions and broken links, and rejects missing assets. Index editorial collections and useful individual pages based on unique intent. Custom puzzles and filter permutations have no generated public routes.
3. Prebuild pages with titles, canonical URLs, page-specific descriptions, crawlable navigation, and sitemap entries for indexable pages. Use one canonical destination per overlapping intent and publish useful collections before making individual puzzle pages indexable. Bundle only page-level puzzle data and keep large catalog details grouped by collection.
4. On change, regenerate only affected puzzles and print variants using hashes of input, engine version, layout version, and font. Cache immutable assets and initially rebuild public HTML in full. Record build time, asset count, and upload size. If the build or deployment approaches host limits, move immutable assets to object storage, use sharded manifests, and benchmark selective HTML builds if full builds become an issue. Upload assets before referencing them. Publish a verified release as one coherent version and retain prior references for rollback. The site reads the last successful release even while the studio is offline.
5. Build the daily schedule as a versioned map of New York calendar dates to published puzzle IDs. Derive the current date with `Intl.DateTimeFormat` in `America/New_York`, using the player's clock, and refresh across midnight or when returning to the tab. Test the date boundary in UTC and both daylight-saving transitions. Keep a dated archive and show the latest available puzzle clearly if the schedule expires. The design permits future entries to be discoverable in preloaded files. A future embargo could use hosted CI to deploy preapproved assets at rollover without the owner's PC.

## Scope boundaries and migration

Initial work excludes additional engines, accounts, server-side rendering, databases, production admin authentication, queues, and real ad delivery. Add a service only against a measured product need. Versioned puzzle IDs and progress records leave room for an optional sync adapter. A future PDF endpoint can run the same renderer, with an explicit opt-in data flow. Static HTML routes and canonical URLs remain portable if hosting changes. Hosting signup, purchases, and production deployment require separate authorization.

Before release, audit deploy output for studio files and credentials. Public analytics, if added, may collect aggregate gameplay and download events and must exclude custom content. Use disabled ad configuration until eligibility, consent, and owner approval are addressed. Public accessibility and performance claims need measured evidence.

## Delivery and acceptance

1. **Foundation.** Capture the approved Git baseline, confirm the bridge on this project with a read-only job, and establish the minimum build and test tools.
2. **First slice.** Antigravity delivers the engine and validator, then completes the browser page, PDF output, and minimal vetted publication workflow in dependency order. Independent checks verify deterministic fixtures and malformed grids, game input and reveal, PDF parity, the supported mobile flows, and built HTML. Use unit and seeded property tests for correctness, browser automation for interaction and prebuilt HTML checks, and device evidence for mobile compatibility.
3. **Word search platform.** Expand collections, large-print navigation, and daily schedules only after the slice passes. Add packs and inventory for launch in subsequent reviewed tasks. Layer in AI-assisted production and publishing automation as more volume justifies them.

Codex defines each task and checks actual changes and results. Antigravity implements bounded work in a managed checkout and receives corrections through the bridge. Codex runs independent tests before accepting or integrating changes. If live onboarding remains unavailable, use the recorded shared handoff until direct delegation is available.
