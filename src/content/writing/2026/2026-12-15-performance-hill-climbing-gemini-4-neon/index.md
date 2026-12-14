---
slug: performance-hill-climbing-gemini-4-neon
title: Testing Gemini 4 Neon on performance hill-climbing
date: 2026-12-15
excerpt: Putting Gemini 4 Neon to work on two real performance bottlenecks showed why testing models without prejudice, and giving them bold measurable targets, pays off.
tags: [ai, agentic-coding, engineering, learning, applied-ai, homegrown]
status: published
category: AI in practice
---

When [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) launched in November, it was easy to brush past. Earlier Gemini releases had left many developers sceptical about using Google models for serious agentic coding, where Claude Opus and OpenAI's models had become the default. Google also positioned Neon as a mid-tier model between Hydrogen and Carbon, so few people expected it to lead on hard engineering tasks.

What made me pause was [Theo Browne (t3.gg)](https://www.youtube.com/watch?v=HQlk9RGx2dk). Theo had never been shy about criticising Google's earlier models, yet he was one of the first to put Gemini 4 Neon through punishing real work and praise it before the wider consensus shifted. In *"Where was Google hiding this?"*, he pointed Neon at a TypeScript-to-Rust optimisation problem where other frontier models had stalled for days without a speedup. Given a clear benchmark to chase, Neon shrank the output roughly 6x and made it significantly faster in around 10 hours.

That test connects directly to something [Lauren Tan (`@poteto`)](https://x.com/poteto/status/2126754224843473374) (formerly at Cursor, now working on Grok Bot at SpaceX) wrote around the same time: **"your prompts should feel a little delusional"**. Instead of asking an agent for a polite incremental tidy-up, you set an ambitious goal ("make this 100x faster", "delete half the codebase without breaking anything") and pair it with a concrete metric. That pushes the model out of cautious patching and into **hill-climbing**: try a structural change, measure it, keep what moves the number, and climb again.

That fits how I like to evaluate new models: [play with them on real work](/writing/play-is-how-you-learn-what-isnt-settled) instead of relying on benchmarks or social media reputation. I tested [Claude Opus 5.5 by building 写写 from scratch](/writing/building-without-a-spec-xiexie-opus-5-5), and [GPT 6.3 Astra by modernising Now In Singapore](/writing/modernising-now-in-singapore-gpt-6-3-astra). To test Gemini 4 Neon without prejudice, I handed it two of my own slow, real-world bottlenecks: [PixelPress](/projects/pixelpress) and [PromptPal](/projects/promptpal).

Spoiler: when you give Neon a real benchmark and permission to tear things down, it climbs surprisingly fast, though you still have to audit what it is measuring and test its shortcuts afterwards.

## Test 1: Speeding up a browser-only PDF compressor (PixelPress)

[PixelPress](/projects/pixelpress) is my privacy-first PDF compressor for sensitive documents. Instead of uploading files to a cloud service, it shrinks PDFs entirely inside your browser using a Web Worker running Pyodide (Python in WebAssembly), PyMuPDF, Pillow, and optional Tesseract OCR. That keeps documents on your device, but it also means every second of CPU is paid directly by the user's browser tab.

I already had PixelPress handling heavy exports reliably, including a 5-slide deck over 60 MB, a 16-page presentation, and a single-page working board weighing 482 MB with 205 embedded images. Compression worked, but those big files took too long. So I leaned straight into the "dream big" prompt:

> *"are there other sort of optimisations that one can make for speed? think big and dream big - i want to aim for a 50% improvement in speed. i believe this can be done and you should try to do so too."*

I pointed Neon at my folder of real heavy PDFs and let it profile. Rather than settling for small Python tweaks, it went straight after the real bottlenecks in the browser pipeline:

- **Zero-copy file mounting:** Mounting the user's PDF directly into Pyodide via `WORKERFS` (with OPFS as fallback), avoiding duplicating a multi-hundred-megabyte file before processing even starts.
- **Faster sRGB image paths:** Routing standard sRGB and grayscale JPEGs through Pillow's `libjpeg-turbo` encoder and integer-exact downsampling instead of slower colour-conversion paths, and extracting grayscale directly whenever RGB channels match.
- **Cutting wasted passes:** Pre-screening lossless candidates cheaply before building full candidate PDFs, reusing page analysis structures across stages, and skipping redundant image re-deflation on final save.
- **An adaptive multi-worker pool (without `SharedArrayBuffer`):** Pre-warming helper Web Workers over `MessageChannel` during page analysis (hiding their ~2.2-second boot behind real work) and scheduling flattening, image encoding, and OCR across up to four workers on desktop, while falling back to a single worker on smaller files or constrained devices.

When Neon came back reporting **55% to 58% faster single-threaded** and **65% to 70% faster with 3 workers**, I asked one sanity-check question: *"are these tests ran with pyodide environment?"*

They were not. Because `pyodide` is kept out of `package.json` so it never enters the app bundle, Neon had run its benchmarks in native Python. I pushed back (*"can u try a test using pyodide and give me numbers"*). Neon installed the pinned Pyodide runtime outside the repo, verified the test suite inside WebAssembly (68 passed, zero memory traps), and re-ran the full stage-by-stage benchmark on all three real PDFs.

![Before-and-after horizontal bar chart showing PixelPress compression time inside Pyodide 314.0.6 WebAssembly across three real PDFs](./pixelpress-hill-climb-results.png "Pyodide 314.0.6 WebAssembly results across three real PDFs: single-thread fixes crossed the -50% goal on their own, and the 3-worker pool pushed total reduction to 60.7%–67.8% in 6 prompts (~80 active minutes).")

Even inside WebAssembly, the numbers held up: the 482 MB working board dropped from **72.05 s to 35.30 s** single-threaded (**-51%**) and **23.20 s** across three workers (**-67.8%**). Across all three files, output sizes even came out slightly smaller.

What struck me most was how little steering it needed. The entire sprint took **6 prompts and roughly 80 active minutes**, and most of the win (**50% to 53% faster**) came from single-thread algorithmic and codec fixes before adding extra workers.

## Test 2: Rewriting PromptPal's streaming markdown renderer

The second test was on [PromptPal](/projects/promptpal), an internal generative AI app I built at work so colleagues can use LLMs on confidential project and customer material without breaking data residency rules. Because people use it for long technical answers, reports, and code generation, its streaming markdown renderer gets hammered all day. Its 2,586-line renderer component (`StreamingMarkdownRenderer.vue`) was visibly sluggish on long, code-heavy replies, and the root causes were classic quadratic scaling:

- On every completed block, it re-parsed the entire response from the start, re-highlighted every earlier code block, and diffed the whole rendered container with `DiffDOM` while cloning already-rendered Mermaid diagrams.
- Every message bubble allocated two separate `markdown-it` parsers (one with math, one without), its own `highlight.js` reference, and its own `DiffDOM` instance.
- At the end of streaming, it mounted separate Vue tooltip subtrees for every code, table, and diagram toolbar, leaking them on teardown while leaving buttons as plain text mid-stream.
- A subtle throttle bug (`dt < 16ms && advanced < 2` instead of `||`) let 120Hz displays bypass throttling as soon as two characters arrived.

Here I set the hill-climbing target upfront in a fresh git worktree:

> *"using a worktree, i want you to try your best to optimise the renderer. specially, lets target a 50% reduction in cpu usage and 50% reduction in memory for when rendering markdown live. ideally, i also want to improve the rendering, such that i can use the live button straight away (have icon buttons rather than text icons). ideally, improve the gating logic, so that for a code block that is very long, we wont have rendering problems too."*

What happened next showed the exact difference between an ordinary refactor prompt and a hill-climbing prompt. Neon's first plan was cautious: keep `DiffDOM`, keep both markdown parsers, and keep eager syntax highlighting, just share them as singletons. Right after approving the plan, I gave it a two-line nudge:

> *"please use performance evals and keep testing to see if you hit the performance targets. if you can exceed the performance targets, even better. be bold and explore. delete code if you need to... while maintaining functionality, that is."*

Once Neon built a reproducible benchmark harness (`perf-eval.mjs`, comparing the baseline commit across four workloads) and had permission to delete code, the architecture changed completely:

- **Replaced `diff-dom` with a custom in-place updater:** Swapped out the general-purpose diffing library for its own 132-line DOM updater that updates nodes in place while preserving rendered Mermaid diagrams, live HTML iframes, and copy state.
- **Deleted the duplicate parser:** Gated math rules through a render flag on one shared `markdown-it` singleton instead of compiling two parsers.
- **Made syntax highlighting lazy and bounded:** Loaded zero grammars for pure-prose replies, defaulted to common languages only, and skipped synchronous highlighting on huge or minified blocks (over 20,000 characters, 600 lines, or 2,000-character lines) so they never freeze the tab.
- **Switched to incremental streaming:** Replaced full-document rescans with an incremental markdown scanner, append-only commits for completed blocks, chunked appends for long open code fences, and direct fast paths for plain prose and streaming tables.
- **Live icon buttons with zero Vue sub-apps:** Swapped per-block Vue tooltip trees for inline SVG icons and pure CSS tooltips, making copy and download buttons usable from the first frame.

In **5 prompts and roughly 25 active minutes**, Neon blew past the 50% target: **92.8% to 98.7% less CPU** and **59.1% to 99.2% less heap memory** across all four workloads.

![Before-and-after horizontal bar charts showing PromptPal streaming markdown CPU time and heap memory reductions across four benchmark workloads](./promptpal-hill-climb-results.png "PromptPal perf-eval.mjs before-and-after results: 5 prompts and ~25 active minutes of Gemini 4 Neon time cut CPU by 92.8%–98.7% and heap memory by 59.1%–99.2%.")

### Checking the shortcuts afterwards

All 1,760 existing unit tests passed, and the benchmark numbers were huge. Still, custom incremental parsers and streaming fast paths are notorious for hiding edge cases that ordinary unit tests miss, especially when the benchmark runs against a lightweight Node DOM shim rather than a real browser.

Before shipping, I ran a follow-up differential test pass (fuzzing hundreds of streamed documents against a one-shot `markdown-it` render and testing the real Vue component in `happy-dom`, with Claude Opus 5.5 helping write the suite). That pass caught a handful of real edge-case bugs tucked inside the fast paths, including a strict Mermaid class check, a trailing-whitespace prose glitch, and a few subtle markdown scanner quirks. None of them undermined Neon's design, and all were quick to fix once surfaced.

## What I walked away thinking about

Testing Gemini 4 Neon on two slow, real-world bottlenecks left me with four practical lessons:

- **Test new models without prejudice.** Reputation in AI lags reality by months. It was easy to write off Gemini 4 Neon based on earlier Gemini coding experiences or its mid-tier positioning. Watching Theo ignore the consensus and put it on a hard problem first reminded me how much you miss if you judge a model by its last generation.
- **Ambitious goals change what a model attempts.** Lauren Tan's point about "delusional" prompts played out almost word for word on PromptPal. Without the nudge, Neon proposed safe singletons; told to aim past 50% and delete code if needed, it replaced `diff-dom` with its own lightweight updater and cut CPU by over 90%.
- **Hill-climbing only works if you check the ruler.** A reproducible benchmark stops the agent from stopping at its first plausible idea, but you still have to verify that the benchmark matches reality. Pushing Neon out of native Python into real Pyodide WebAssembly, and remembering that PromptPal's Node shim was not a real browser, kept the numbers honest.
- **Aggressive fast paths still need edge-case testing.** When a model climbs hard for performance, it invents clever shortcuts that standard unit tests rarely exercise. Budget time at the end to fuzz those shortcuts against the original behaviour so you keep the speed without shipping quiet regressions.

The faster [PixelPress](https://pixelpress.jinnotgin.com/) is live now if you have a bloated PDF to shrink. And if there is a model family you have been ignoring because of how it felt two releases ago, it is worth handing it one stubborn problem from your own backlog and seeing what it does.
