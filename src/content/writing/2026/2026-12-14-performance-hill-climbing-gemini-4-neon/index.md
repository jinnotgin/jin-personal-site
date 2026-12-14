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

The first push focused on memory discipline and large-document handling. Rather than rebuilding every file from scratch, the engine now optimises all-native and tagged PDFs in place so bookmarks, page labels, and accessibility tags survive intact. Under the hood, several targeted cuts made much larger files viable inside the browser:

- **Zero-decode image planning:** Reading image transforms and dimensions from page metadata instead of triggering expensive per-image lookups across every page.
- **Duplicate-stream caching:** Hashing image streams so shared assets are only recompressed once instead of over and over across slides.
- **Bounded memory passes:** Scanning pixel extrema in capped strips, using scratch files for oversized Acrobat page resizing, shrinking PyMuPDF's internal store, and using zero-copy transfers between the worker and the UI.

Together, those changes made it practical to raise PixelPress's upload limit up to **1 GB**.

### Climbing the speed hill inside WebAssembly

The bigger surprise came when pushing hard on raw compression speed. Rather than settling for tiny Python micro-optimisations, the work went straight after the real bottlenecks in the browser pipeline:

- **Zero-copy input via `WORKERFS`:** Mounting the user's `File` directly into Pyodide via `WORKERFS` (with OPFS staging as fallback), avoiding duplicating a multi-hundred-megabyte buffer before processing even begins.
- **sRGB Pillow fast paths:** Detecting sRGB and sRGB-equivalent `/ICCBased` colour spaces so opaque and masked JPEGs go through Pillow's `libjpeg-turbo` encoder and `reduce()` downsampling instead of slower MuPDF paths. When RGB channels are identical, grayscale is extracted directly to skip LCMS2 colour conversion altogether.
- **Cheap pre-screening and fewer redundant passes:** Running a fast `zlib` level-1 strip check before spending time building a full lossless candidate PDF, analysing each page from a single `TextPage` and cached `DisplayList`, vectorising dark-stroke detection with a separable 3x3 rank filter, and skipping redundant `deflate_images` work on final save.
- **An adaptive multi-worker pool (without `SharedArrayBuffer`):** Pre-warming helper Web Workers wired over `MessageChannel` with a work-stealing scheduler (`runDynamicPool`) gated by CPU cores, `deviceMemory`, and job size. That lets PixelPress parallelise multi-page flattening, deduplicated image candidate encoding, and multi-worker Tesseract OCR, while falling back cleanly to a single worker on smaller jobs or tighter devices, and without needing COOP/COEP headers.

> **[Draft note: insert before/after compression timings on a real test PDF or Figma export here if you have recorded numbers.]**

One unexpected side-effect of making the pipeline much faster: the old progress bar broke down. Once image and page processing sped up, fast estimates crushed the slower in-WASM `save()` phase down to 0%, making the bar sit near the end with no feedback. Fixing that took a follow-up pass with minimum stage widths, cost-weighted progress ranges, and persistent storage requests on load. Real performance wins often expose assumptions you forgot were baked into the UI.

## Test 2: Rewriting PromptPal's streaming markdown renderer

The second test was on [PromptPal](/projects/promptpal) (`vertex-gemini-chat-frontend`), our internal enterprise AI chat app. Its streaming markdown component (`StreamingMarkdownRenderer.vue`, over 2,500 lines) was feeling sluggish on long, code-heavy responses, and the root causes were classic $O(N^2)$ scaling:

- On every stable block commit, it re-parsed the entire markdown prefix from index `0`, re-ran `highlight.js` on every earlier code block, and ran `DiffDOM` over the entire stable container while cloning already-rendered Mermaid SVGs.
- Every mounted message bubble allocated its own two `markdown-it` instances (one with math, one without), its own `highlight.js` reference, and its own `DiffDOM` instance.
- At the end of streaming, it mounted separate Vue `render()` and `TooltipProvider` subtrees for every code, table, and diagram toolbar, leaking them on teardown while leaving buttons as plain text mid-stream.
- A subtle throttle condition (`dt < 16ms && advanced < 2` instead of `||`) let 120Hz displays bypass throttling as soon as two characters arrived.

### Setting a measurable target and watching bold deletions happen

Here I leaned directly into the hill-climbing pattern: set an ambitious bar upfront (**at least 50% CPU and 50% memory reduction**) and build a reproducible benchmark harness (`perf-eval.mjs`) comparing the baseline renderer against every change across four workloads.

What stood out was how the design evolved once real benchmark numbers were in the loop. The initial implementation plan was fairly conservative: keep `DiffDOM`, keep the separate `mdWithoutMath` parser, and keep eager `highlight.js`, just share them as singletons. Once the benchmark started running, iterating against the numbers pushed the architecture into much bolder cuts:

1. **Deleting `diff-dom` altogether:** Replaced it with a 132-line in-place DOM morpher (`domMorph.js`) that preserves rendered Mermaid SVGs, live HTML preview iframes, and copy-feedback state without building a virtual DOM tree.
2. **Deleting the duplicate `markdown-it` instance:** Gated math rules through a render `env` flag on one shared singleton instead of compiling two parsers.
3. **Lazy syntax highlighting with size caps:** Loaded zero `highlight.js` grammars for pure-prose replies, defaulted to `highlight.js/lib/common`, upgraded to full `highlight.js` only when a rare language appeared, and skipped synchronous highlighting on huge or minified blocks (over 20,000 characters, 600 lines, or 2,000-character single lines) so they never freeze the main thread.
4. **True $O(\Delta)$ streaming paths:** Built an incremental CommonMark fence and boundary scanner (`streamingMarkdownEngine.js`), append-only `DocumentFragment` commits for completed blocks, bounded chunked `<span>` appends inside long open code fences with CSS `contain: layout style`, plus direct $O(\Delta)$ fast paths for plain prose (`Text.appendData`) and open streaming tables (splicing only trailing rows).
5. **Zero-leak live icon buttons:** Replaced the per-block Vue tooltip sub-apps with inline SVG Lucide icons and pure CSS tooltips, making copy and download buttons usable from the very first frame of streaming.

The benchmark results went well past the 50% target:

| Workload | Baseline (CPU / Mem) | Optimised (CPU / Mem) | CPU delta | Memory delta | Wall time |
| --- | --- | --- | --- | --- | --- |
| Mixed long response (11,641 chars) | 570.8 ms / 59.84 MB | 41.2 ms / 9.81 MB | **-92.8%** | **-83.6%** | 412.8 ms to 15.2 ms (-96.3%) |
| Long code block + nested fence (109,247 chars) | 1,232.1 ms / 70.25 MB | 16.1 ms / 3.49 MB | **-98.7%** | **-95.0%** | 1,081.3 ms to 4.6 ms (-99.6%) |
| Large table & math (4,578 chars) | 882.2 ms / 63.68 MB | 63.3 ms / 26.04 MB | **-92.8%** | **-59.1%** | 704.8 ms to 27.5 ms (-96.1%) |
| Multi-turn retained heap (25 instances) | n/a / 22.05 MB | n/a / 0.18 MB | n/a | **-99.2%** | n/a |

### The catch: fast paths need adversarial testing

All 1,760 unit tests passed, typechecks were clean, and the numbers looked terrific. Still, custom incremental parsers and $O(\Delta)$ fast paths are notorious for hiding subtle edge cases that ordinary unit tests never exercise.

Later that same day, I brought in **Claude Opus 5.5** to build an oracle-based **differential test suite**: 30 curated fixtures, 400 fuzz seeds, 5 streaming chunk cadences, plus component-level checks verifying that a streamed response produces the exact same DOM as a one-shot history load.

That suite immediately paid for itself. It caught a handful of real bugs lurking inside the fast paths:

- **Mermaid diagrams stopped rendering** on history load and finalised tails because a fast string check looked for `class="mermaid"`, missing `<pre class="mermaid p-0 ...">`.
- **The plain-prose fast path glued words together** whenever the existing tail ended in whitespace.
- **Appending to a reference-definition-like line** (`[^1]:`) hid text mid-stream.
- **Tables with a mismatched separator** spliced new rows into the previous table instead of starting cleanly.
- **Subtle CommonMark scanner mismatches** around list content offsets, lazy continuation lines, tab indents, `$$` block-start rules, and fences nested inside list items.

None of those undermined the optimisation architecture, and all of them were quick to fix once surfaced. What they did show is that performance hill-climbing and correctness verification are two different jobs.

## What I walked away thinking about

Testing Gemini 4 Neon on two real performance-heavy codebases left me with a few lessons that go beyond any single model release.

- **Test new models without prejudice.** In AI, reputation lags behind reality by months. It was very easy to write off Gemini 4 Neon because of earlier Gemini coding experiences or its "mid-tier" label. Watching Theo ignore the consensus and put it through a brutal real test first reminded me how much value there is in trying things yourself before deciding what a model can or cannot do.
- **Slightly outrageous goals unlock structural solutions.** Lauren Tan's point about "delusional" prompts holds up in practice. Asking for a small tidy-up usually gets you cautious patches around the existing design. Asking for a 50%+ cut, or pushing an in-browser WASM pipeline toward 1 GB files and multi-worker speed, gives the model permission to delete `diff-dom`, mount files via `WORKERFS`, and rethink the hot path.
- **Hill-climbing needs a real hill.** Giving a model a reproducible benchmark harness (`perf-eval.mjs`) changes how it works. Instead of guessing whether a refactor helped and stopping at the first plausible plan, it can measure, spot what still dominates CPU or heap, and keep cutting.
- **Pair aggressive optimisation with adversarial verification.** When a model climbs hard for performance, it invents clever fast paths, and green unit tests will not catch every semantic corner case those fast paths introduce. Using a second model (here, Opus 5.5) to write differential oracle tests against the original behaviour turned an impressive benchmark win into something I actually trusted in production.
- **Each frontier model has a distinct feel on real work.** Opus 5.5 shone for me when exploring an open-ended idea and generating synthetic tests; GPT 6.3 Astra stood out for speed and visual polish; Gemini 4 Neon surprised me most when handed a gnarly performance bottleneck and told to chase the numbers.

If you have been skipping a model family because of how it performed two generations ago, it is probably worth handing it one real, stubborn problem from your own backlog and seeing what happens. You might be surprised where the hill goes.
