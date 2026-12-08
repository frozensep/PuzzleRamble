# Hybrid pilot licensing register

This register covers the benchmark artifacts. Release approval is pending for all entries.

The owner approved Emscripten 4.0.20 as a build-only dependency for the Sudoku pilot. Release approval and approval for the other games are separate decisions.

| Component | Pinned source and role | License evidence and required action |
| --- | --- | --- |
| Solo, Pattern, Bridges, and linked helpers | Simon Tatham and contributors, upstream commit `8291b0109dbc5d67042dea5b280dbb9905466bc1`. Game source and `libhelpers.a`. | MIT. Preserve the complete upstream `LICENCE` with redistributed code and binaries. Record any source modifications and clear public game names separately. |
| Emscripten JavaScript glue and runtime stubs | Emscripten 4.0.20 Windows build `c387d7a7e9537d0041d2c3ae71b7538cc978104e`. Generated ES modules and `libstubs.a`. | Top-level license offers MIT or University of Illinois/NCSA terms. Use the MIT option and retain the applicable notices. Check file-level notices for linked runtime sources. |
| C library | Same SDK build, `libc.a` | Bundles musl under MIT. Retain `system/lib/libc/musl/COPYRIGHT` and applicable notices on linked Emscripten source. |
| Compiler runtime | Same SDK build, `libcompiler_rt.a` | Bundled Apache 2.0 with LLVM exceptions. Include the complete `system/lib/compiler-rt/LICENSE.TXT` and applicable attribution. |
| dlmalloc | Same SDK build, `libdlmalloc.a` | Source identifies Doug Lea's original allocator as public domain. Preserve provenance and applicable notices covering Emscripten changes. |

Codex inspected the link maps of all three game builds. Each referenced the archives listed above. This inventory is for the current link inputs. Before shipping, regenerate it from the final build and assemble a `THIRD_PARTY_NOTICES` file for the actual distributed artifacts. The compiler, SDK support tools, and browser benchmark dependencies stay development-only unless the shipping configuration changes. This review covers code provenance. Generated PDF content, fonts, and branding retain their separate review requirements.

The Sudoku signoff branch `puzzleramble/pr-022-sudoku-signoff` packages the notice texts at `apps/site/public/notices/THIRD_PARTY_NOTICES-SUDOKU.txt`. The Sudoku layout links to them in local preview. Codex checked the Solo linker map, preserved the upstream, Emscripten, musl, and compiler-rt texts, and included the installed Sudoku PDF worker dependency notices for pdf-lib, its standard font metrics and PNG helper, pako, and tslib. The build retains only the approved JS and WASM under the engine route. SDK files and the linker map stay outside the static output.
