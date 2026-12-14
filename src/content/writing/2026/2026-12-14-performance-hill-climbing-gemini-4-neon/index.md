---
slug: performance-hill-climbing-gemini-4-neon
title: Testing Gemini 4 Neon on performance hill-climbing
date: 2026-12-14
excerpt: Putting Gemini 4 Neon to work on two real performance bottlenecks showed why testing new models without prejudice, and giving them ambitious measurable goals, pays off.
tags: [ai, agentic-coding, engineering, learning, applied-ai, homegrown]
status: draft
category: AI in practice
---

When [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) came out in November, it was easy to overlook. Earlier Gemini models had left many developers sceptical about using Google models for serious agentic coding, where Claude Opus and OpenAI's models had become the default. Google also positioned Neon as a mid-tier model sitting between Hydrogen and Carbon, which did not exactly scream "drop everything and try this on your hardest engineering problems".

What made me pause was [Theo Browne (t3.gg)](https://www.youtube.com/watch?v=HQlk9RGx2dk). Theo had never been shy about criticising Google's earlier models, yet he was one of the first to actually test Gemini 4 Neon on punishing real work and praise it before the broader consensus shifted. In his video, *"Where was Google hiding this?"*, he pointed Neon at a TypeScript-to-Rust optimisation problem where other frontier models had stalled for days without a speedup. Given a clear benchmark to chase, Neon shrank the output roughly 6x and made it significantly faster in around 10 hours.

The idea behind that test also connects to something [Lauren Tan (`@poteto`)](https://x.com/poteto/status/2126754224843473374) (formerly at Cursor, now working on Grok Bot at SpaceX) wrote about shortly after: **"your prompts should feel a little delusional"**. Instead of asking an agent for a safe incremental tidy-up, you state an exaggerated goal ("make this 100x faster", "delete half the codebase without breaking anything") and pair it with a concrete way to measure progress. That forces the model out of cautious patching and into **hill-climbing**: try a structural change, measure it, keep what moves the metric, and push again.

That fits how I already prefer to evaluate new models: [play with them on real work](/writing/play-is-how-you-learn-what-isnt-settled) instead of taking benchmarks or Twitter reputation at face value. I tested [Claude Opus 5.5 by building 写写 from scratch](/writing/building-without-a-spec-xiexie-opus-5-5), and [GPT 6.3 Astra by modernising Now In Singapore](/writing/modernising-now-in-singapore-gpt-6-3-astra). To test Gemini 4 Neon without prejudice, I pointed it at two of my own projects where performance actually hurts when it is slow: [PixelPress](/projects/pixelpress) and [PromptPal](/projects/promptpal).

Spoiler: Neon is genuinely strong at performance hill-climbing when you give it a real metric and room to make bold cuts, though fast paths still need adversarial testing afterwards.

## Test 1: Pushing a browser-only PDF compressor (PixelPress)

[PixelPress](/projects/pixelpress) is my privacy-first PDF compressor. Everything runs locally inside a browser Web Worker using Pyodide (Python in WebAssembly), PyMuPDF, Pillow, and optional Tesseract OCR, with the Origin Private File System (OPFS) handling storage. Because nothing is uploaded to a server, every megabyte of memory and every second of CPU is paid directly by the user's browser tab.

I had already got PixelPress working reliably on everyday PDFs, including Figma exports. The harder question was how far I could push both its file-size ceiling and its compression speed inside WebAssembly's tight memory limits.

### Scaling up to 1 GB and keeping native PDFs intact

The first push started from real, bloated PDFs I threw at it: a 5-slide deck over 60 MB, a 16-page presentation, and a single-page working board weighing 482 MB with 205 embedded images. Before chasing raw speed, I wanted PixelPress to stop over-tiling normal slides at a fixed physical DPI and instead scale resolution to visible text detail (even letting Neon delegate part of that DPI work to a GPT 6.2 Sol subagent on a branch). Once that worked cleanly, I pushed the ceiling:

> *"try raising the size limit to 1gb. if 1gb requires optimisation, tell me what they are."*

Rather than rebuilding every file from scratch, the engine now optimises all-native and tagged PDFs in place so bookmarks, page labels, and accessibility tags survive intact. Under the hood, several targeted cuts made much larger files viable inside the browser:

- **Zero-decode image planning:** Reading image transforms and dimensions from page metadata instead of triggering expensive per-image lookups across every page.
- **Duplicate-stream caching:** Hashing image streams so shared assets are only recompressed once instead of over and over across slides.
- **Bounded memory passes:** Scanning pixel extrema in capped strips, using scratch files for oversized Acrobat page resizing, shrinking PyMuPDF's internal store, and using zero-copy transfers between the worker and the UI.

Together, those changes made it practical to raise PixelPress's upload limit up to **1 GB**.

### Climbing the speed hill inside WebAssembly

The bigger surprise came when I leaned directly into the "dream big" prompt for raw compression speed:

> *"are there other sort of optimisations that one can make for speed? think big and dream big - i want to aim for a 50% improvement in speed. i believe this can be done and you should try to do so too."*

I pointed Neon at my folder of real heavy PDFs and let it profile. Rather than settling for tiny Python micro-optimisations, it went straight after the real bottlenecks in the browser pipeline:

- **Zero-copy input via `WORKERFS`:** Mounting the user's `File` directly into Pyodide via `WORKERFS` (with OPFS staging as fallback), avoiding duplicating a multi-hundred-megabyte buffer before processing even begins.
- **sRGB Pillow fast paths:** Verifying `/ICCBased` colour profiles once with a 27-pixel probe so opaque and masked sRGB/Gray JPEGs (which made up nearly all images in the real Figma exports) go through Pillow's `libjpeg-turbo` encoder and integer-exact `Image.reduce()` downsampling instead of slower MuPDF and LCMS2 paths. When RGB channels are identical, grayscale is extracted directly during the initial strip scan.
- **Cheap pre-screening and fewer redundant passes:** Running a fast `zlib` level-1 strip check before spending time building a full lossless candidate PDF, analysing each page from a single `TextPage` and cached `DisplayList`, vectorising dark-stroke detection with a separable 3x3 rank filter, and skipping redundant `deflate_images` work on final save.
- **An adaptive multi-worker pool (without `SharedArrayBuffer`):** Pre-warming helper Web Workers wired over `MessageChannel` with a work-stealing scheduler (`runDynamicPool`) gated by CPU cores, `deviceMemory`, and job size. On a typical desktop, that scales up to 4 Pyodide workers (1 coordinator plus up to 3 helpers, pre-warmed during page analysis so the ~2.2-second helper boot overlaps with real work) to parallelise multi-page flattening, deduplicated image candidate encoding, and Tesseract OCR, while falling back cleanly to a single worker on smaller jobs or tighter devices, and without needing COOP/COEP headers.

When Neon came back reporting **55%–58% faster single-threaded** and **65%–70% faster with 3 workers**, I asked one sanity-check question: *"are these tests ran with pyodide environment?"* They were not. Because `pyodide` is deliberately omitted from `package.json` to keep it out of the bundle, Neon had run the Python tests and benchmarks in native CPython.

I pushed back (*"can u try a test using pyodide and give me numbers"*). Neon installed the pinned `pyodide@314.0.6` runtime outside the repo, verified the WASM unit test suite (`68 passed, 2 skipped` where the native Tesseract CLI is absent, zero WASM memory traps), and re-ran the full stage-by-stage benchmark inside real WebAssembly (`PyMuPDF 1.27.2.2` + `Pillow 12.2.0`) on the three real PDFs:

| Real PDF (Auto preset, excl. ~2.2 s boot) | Baseline (1W) | Optimised (1W) | Optimised (3W WASM) | Output size delta |
| --- | --- | --- | --- | --- |
| 5-slide deck (5p, 50 images, 60+ MB) | 15.84 s | 7.86 s (**-50.4%**) | 6.22 s (**-60.7%**) | -2.30% (7.21 → 7.04 MB) |
| 16-page presentation (16p, 94 images) | 35.35 s | 16.67 s (**-52.8%**) | 12.29 s (**-65.2%**) | -0.35% (15.52 → 15.47 MB) |
| Single-page working board (1p, 205 images, 482 MB) | 72.05 s | 35.30 s (**-51.0%**) | 23.20 s (**-67.8%**) | -2.95% (24.42 → 23.70 MB) |

![Stacked bar chart showing PixelPress compression time by pipeline stage inside Pyodide 314.0.6 WebAssembly across three real PDFs](./pixelpress-wasm-benchmark.png "Pyodide 314.0.6 WASM stage breakdown: single-thread codec and analysis fixes delivered 50%–53% speedup, and the 3-worker pool pushed total reduction to 60.7%–67.8%.")

What struck me almost as much as the speedup was how little steering it took: the entire speed sprint (from *"think big and dream big"* to a passing Pyodide WASM benchmark and commit `aacb66a`, 12 files, `+3,049 / -447` lines) took **6 prompts and roughly 80 minutes of active agent time** (~73 minutes for profiling, implementation, and native benchmarks, plus 7 minutes for the Pyodide WASM verification run). Most of the win (**50%–53% faster**) came from single-thread algorithmic and codec fixes before adding extra workers; the worker pool added another 10–17 percentage points on top, and the output files even came out slightly smaller.

One unexpected side-effect of making the pipeline much faster: when I tried the app myself, the progress bar felt stuck at the end (*"the 'saving pdf' now feels a bit stuck with no progress"*). Neon traced it to a hardcoded `saveBase: 25` ms assumption from earlier code. In reality, `pp_save_output()` runs `garbage=4`, `deflate`, `use_objstms`, Acrobat resizing, and re-open verification, which takes seconds inside WebAssembly. Proportional band splitting crushed the save stage to `[96, 96]` (0% width), so the bar literally could not move a single pixel while saving. Fixing that took a quick **5-prompt, 22-minute** follow-up (`137a4ed`, `+922 / -164` lines) splitting `pp_save_output` into three staged steps, reserving an 8–12% minimum save band, scaling timing estimates by file size and page count, and moving persistent storage requests to page load. Real performance wins often expose assumptions you forgot were baked into the UI.

## Test 2: Rewriting PromptPal's streaming markdown renderer

The second test was on [PromptPal](/projects/promptpal) (`vertex-gemini-chat-frontend`), our internal enterprise AI chat app. The session actually began with a smaller bug fix: when switching back to a background tab mid-stream, the renderer replayed the typing animation from the start instead of snapping to the buffered output (because browsers pause `requestAnimationFrame` in hidden tabs, so the visibility check never ran until the tab was already visible again).

Right after committing that `visibilitychange` fix, I pointed Gemini 4 Neon at a fresh git worktree and handed it the bigger performance problem. PromptPal's streaming markdown component (`StreamingMarkdownRenderer.vue`, 2,586 lines) was feeling sluggish on long, code-heavy responses, and the root causes were classic $O(N^2)$ scaling:

- On every stable block commit, it re-parsed the entire markdown prefix from index `0`, re-ran `highlight.js` on every earlier code block, and ran `DiffDOM` over the entire stable container while cloning already-rendered Mermaid SVGs.
- Every mounted message bubble allocated its own two `markdown-it` instances (one with math, one without), its own `highlight.js` reference, and its own `DiffDOM` instance.
- At the end of streaming, it mounted separate Vue `render()` and `TooltipProvider` subtrees for every code, table, and diagram toolbar, leaking them on teardown while leaving buttons as plain text mid-stream.
- A subtle throttle condition (`dt < 16ms && advanced < 2` instead of `||`) let 120Hz displays bypass throttling as soon as two characters arrived.

### Setting a measurable target and watching bold deletions happen

Here I leaned directly into the hill-climbing pattern upfront:

> *"using a worktree, i want you to try your best to optimise the renderer. specially, lets target a 50% reduction in cpu usage and 50% reduction in memory for when rendering markdown live. ideally, i also want to improve the rendering, such that i can use the live button straight away (have icon buttons rather than text icons). ideally, improve the gating logic, so that for a code block that is very long, we wont have rendering problems too."*

What stood out was how clearly the design shifted once I pushed it to treat the benchmark as a loop. Neon's initial implementation plan was fairly conservative: keep `DiffDOM`, keep the separate `mdWithoutMath` parser, and keep eager `highlight.js`, just lift them into module singletons. Right after approving the plan, I gave it a two-line nudge:

> *"please use performance evals and keep testing to see if you hit the performance targets. if you can exceed the performance targets, even better. be bold and explore. delete code if you need to... while maintaining functionality, that is."*

That combination of an explicit benchmark harness (`perf-eval.mjs` comparing the baseline commit across four workloads) and permission to delete code pushed the architecture into much bolder cuts:

1. **Deleting `diff-dom` altogether:** Replaced the ~30 KB general-purpose library with a 132-line in-place DOM morpher (`domMorph.js`) that skips intermediate patch lists and move/reorder heuristics while preserving rendered Mermaid SVGs, live HTML preview iframes, and copy-feedback state.
2. **Deleting the duplicate `markdown-it` instance:** Gated math rules through a render `env` flag on one shared singleton instead of compiling two parsers.
3. **Lazy syntax highlighting with size caps:** Loaded zero `highlight.js` grammars for pure-prose replies, defaulted to `highlight.js/lib/common`, upgraded to full `highlight.js` only when a rare language appeared, and skipped synchronous highlighting on huge or minified blocks (over 20,000 characters, 600 lines, or 2,000-character single lines) so they never freeze the main thread.
4. **True $O(\Delta)$ streaming paths:** Built an incremental CommonMark fence and boundary scanner (`streamingMarkdownEngine.js`), append-only `DocumentFragment` commits for completed blocks, bounded chunked `<span>` appends inside long open code fences with CSS `contain: layout style`, plus direct $O(\Delta)$ fast paths for plain prose (`Text.appendData`) and open streaming tables (splicing only trailing rows).
5. **Zero-leak live icon buttons:** Replaced the per-block Vue tooltip sub-apps with inline SVG Lucide icons and pure CSS tooltips, making copy and download buttons usable from the very first frame of streaming.

The benchmark results went well past the 50% target, delivered in **5 prompts and roughly 25 minutes of active agent time** (split across a brief overnight quota pause, landing in commit `98d2c857` across 11 files, `+4,349 / -1,077` lines):

| Workload | Baseline (CPU / Mem) | Optimised (CPU / Mem) | CPU delta | Memory delta | Wall time |
| --- | --- | --- | --- | --- | --- |
| Mixed long response (11,641 chars) | 570.8 ms / 59.84 MB | 41.2 ms / 9.81 MB | **-92.8%** | **-83.6%** | 412.8 ms to 15.2 ms (-96.3%) |
| Long code block + nested fence (109,247 chars) | 1,232.1 ms / 70.25 MB | 16.1 ms / 3.49 MB | **-98.7%** | **-95.0%** | 1,081.3 ms to 4.6 ms (-99.6%) |
| Large table & math (4,578 chars) | 882.2 ms / 63.68 MB | 63.3 ms / 26.04 MB | **-92.8%** | **-59.1%** | 704.8 ms to 27.5 ms (-96.1%) |
| Multi-turn retained heap (25 instances) | n/a / 22.05 MB | n/a / 0.18 MB | n/a | **-99.2%** | n/a |

![Two-panel chart showing PromptPal streaming markdown CPU time and heap memory reductions across four benchmark workloads](./promptpal-perf-benchmark.png "PromptPal perf-eval.mjs results comparing baseline 460ba95b against the incremental engine 98d2c857 across CPU execution time and heap allocation.")

### The catch: fast paths need adversarial testing

All 1,760 unit tests passed, typechecks were clean, and the numbers looked terrific. Still, custom incremental parsers and $O(\Delta)$ fast paths are notorious for hiding subtle edge cases that ordinary unit tests never exercise.

So after committing Neon's rewrite, I opened a separate thread with **Claude Opus 5.5** and asked it to review the diff for downsides. Opus immediately flagged the real verification gaps: `perf-eval.mjs` ran in Node against a hand-written DOM shim rather than a real browser, there had been no manual UI pass, and a 2,300-line rewrite of the hottest stateful component in the app was prime territory for subtle frame-boundary regressions.

That led to a natural follow-up: *"naturally, I'm worried about this new code being not robust enough. We have Haiku here. Is it possible to generate some kind of unit tests to ensure we do this correctly?"*

Opus designed an oracle-based **differential test suite**: for any markdown document and any streaming speed, rendering chunks at the scanner's committed boundaries must produce the exact same HTML as a one-shot `markdown-it` render. Because `markdown-it` itself acts as the oracle, nobody has to hand-write expected HTML, which meant **Claude Haiku 5.5** could safely generate 30 realistic, adversarial assistant responses without risking wrong assertions. Opus paired those with 400 seeded fuzz documents replayed across 5 streaming cadences (from 1 character per frame to random bursts).

The first fuzz sweep failed on roughly **1 in 100** random documents, immediately uncovering scanner bugs around indented text in lists, lazy continuation lines, stray backticks flipping display-math state, and space-then-tab indents.

I pushed Opus one step further: audit its own tests for overlap and blind spots, and bring in `happy-dom` to test the real Vue component. Opus ran **mutation analysis** by planting 27 deliberate bugs in the scanner one at a time. That revealed 10 of 18 hand-written cases and 13 of 30 Haiku fixtures were redundant (the 400 fuzz documents did most of the heavy lifting), while 9 planted bugs went uncaught. Extending coverage to the real component in `happy-dom` and testing the fast-path contracts directly (since finalisation wipes out mid-stream glitches that an end-to-end check cannot see) caught **5 more real bugs**, bringing the suite to **1,899 passing tests**:

- **Mermaid diagrams stopped rendering** on history load and finalised tails because a fast string check looked for `class="mermaid"`, missing `<pre class="mermaid p-0 ...">` (the most visible regression of the lot).
- **The plain-prose fast path glued words together** whenever the existing tail ended in whitespace.
- **Appending to a reference-definition-like line** (`[^1]:`) hid text mid-stream.
- **Tables with a mismatched separator** spliced new rows into the previous table instead of starting cleanly.
- **Subtle CommonMark scanner mismatches** around list content offsets, lazy continuation lines, tab indents, `$$` block-start rules, and fences nested inside list items.

None of those undermined the optimisation architecture, and all of them were quick to fix once surfaced. Interestingly, **verification took roughly four times longer than the rewrite itself**: about **105 minutes across 11 active prompts** with Opus 5.5 and Haiku 5.5 (`20a4bb24`, 39 files, `+3,372 / -44` lines) compared to Neon's 25-minute rewrite. Performance hill-climbing and correctness verification really are two different jobs.

## Session receipts: prompts, time, and model handoffs

Stepping back across both projects, the T3 Code session logs tell a clear story about where human steering and model handoffs actually went:

![Diagram summarizing prompts, active compute time, models, and commit receipts across PixelPress and PromptPal sessions](./hill-climbing-relay-timeline.png "Prompts, active agent time (excluding overnight pauses), model handoffs, and commit receipts across both performance hill-climbing experiments.")

| Workstream | Model(s) | Prompts | Active time | Diff | Headline result |
| --- | --- | --- | --- | --- | --- |
| PixelPress: Adaptive DPI & 1 GB ceiling | Gemini 4 Neon + GPT 6.2 Sol | 33 | Dec 3–6 (interactive) | +1,226 / -216 | Native PDFs preserved in place; 1 GB limit |
| PixelPress: 50% speed hill-climb + WASM audit | Gemini 4 Neon | 6 | ~80 min | +3,049 / -447 | **-60.7% to -67.8%** in Pyodide 314.0.6 WASM |
| PixelPress: Progress bar & persistence fix | Gemini 4 Neon | 5 | ~22 min | +922 / -164 | Fixed 0%-width save band; 3-stage save progress |
| PromptPal: Background tab catch-up fix | Gemini 4 Neon | 5 | ~65 min | +541 / -30 | `visibilitychange` defer-and-snap controller |
| PromptPal: Streaming markdown rewrite | Gemini 4 Neon | 5 | ~25 min | +4,349 / -1,077 | **-92.8% to -98.7%** CPU; **-59.1% to -99.2%** heap |
| PromptPal: Differential & mutation test suite | Claude Opus 5.5 + Haiku 5.5 | 11 | ~105 min | +3,372 / -44 | Caught 5+ real bugs (incl. Mermaid); 1,899 tests |

## What I walked away thinking about

Testing Gemini 4 Neon on two real performance-heavy codebases left me with a few lessons that go beyond any single model release.

- **Test new models without prejudice.** In AI, reputation lags behind reality by months. It was very easy to write off Gemini 4 Neon because of earlier Gemini coding experiences or its "mid-tier" label. Watching Theo ignore the consensus and put it through a brutal real test first reminded me how much value there is in trying things yourself before deciding what a model can or cannot do.
- **Slightly outrageous goals unlock structural solutions.** Lauren Tan's point about "delusional" prompts holds up in practice. Asking for a small tidy-up usually gets you cautious patches around the existing design. Telling Neon to "dream big", aim for 50%+ cuts, and delete code if needed gave it permission to drop `diff-dom`, mount files via `WORKERFS`, and rethink the hot path.
- **Hill-climbing needs a real hill, and you still have to audit the ruler.** Giving a model a reproducible benchmark harness (`perf-eval.mjs` or real PDFs) stops it from settling for the first plausible plan. Just make sure the benchmark measures the right environment: pushing Neon from native CPython into actual Pyodide WebAssembly, and recognising that PromptPal's Node DOM shim did not test real browser rendering, kept the numbers honest.
- **Pair aggressive optimisation with adversarial verification.** When a model climbs hard for performance, it invents clever fast paths, and green unit tests will not catch every semantic corner case those fast paths introduce. Using a three-model relay here (Neon to climb the performance hill, Opus 5.5 to critique and build mutation-tested differential suites, and Haiku 5.5 to generate adversarial markdown fixtures) turned an impressive benchmark win into something I actually trusted in production.
- **Each frontier model has a distinct feel on real work.** Opus 5.5 shone for me when exploring an open-ended idea, critiquing risk, and building rigorous verification suites; GPT 6.3 Astra stood out for speed and visual polish; Gemini 4 Neon surprised me most when handed a gnarly performance bottleneck and told to chase the numbers.

If you have been skipping a model family because of how it performed two generations ago, it is probably worth handing it one real, stubborn problem from your own backlog and seeing what happens. You might be surprised where the hill goes.
