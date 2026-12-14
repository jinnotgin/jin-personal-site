---
slug: performance-hill-climbing-gemini-4-neon
title: Testing Gemini 4 Neon on performance hill-climbing
date: 2026-12-15
excerpt: Putting Gemini 4 Neon to work on two real performance bottlenecks showed why testing models with an open mind, and giving them bold, measurable targets, pays off.
tags: [ai, agentic-coding, engineering, learning, applied-ai, homegrown]
status: published
category: AI in practice
---

When [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) launched in November, it was easy to overlook. Earlier Gemini releases had left many developers skeptical about using Google models for serious agentic coding, where Anthropic's Claude and OpenAI's models had become the default. Google also positioned Neon as a mid-tier model between Hydrogen and Carbon, so few people expected it to lead on hard software engineering tasks.

What made a lot of people (myself included) take a second look was a video from [Theo Browne](https://www.youtube.com/@theo), the developer YouTuber behind t3.gg who is usually pretty blunt about models he dislikes. Just two days after launch, he posted on X praising Neon while most developers were still brushing it off. In his video, [*"Where was Google hiding this?"*](https://www.youtube.com/watch?v=HQlk9RGx2dk), he put Neon to work on `ts-rust` (an experimental Rust port of the TypeScript compiler), trying to shrink the binary and make it faster without breaking type checking. GPT 6.2 Astra had spent over a week on it without getting a speedup (making the binary smaller but slower), and Claude Opus 5.5 and Fable took several days to get roughly 20% faster; given the same benchmark, Neon shrank the binary nearly 6x (from 47.44 MB to 7.97 MB) and roughly halved overall test suite runtime in under 10 hours.

<figure class="content-figure" style="width: 100%; max-width: 535px; margin: 2rem auto; transform: none;">

[![Theo Browne's post on X saying Gemini 4 Neon is an incredible model with his review video attached](./tweet-theo-neon.png)](https://x.com/theo/status/2123880652428988683)

<figcaption>Theo's post on X two days after Gemini 4 Neon launched.</figcaption>
</figure>

That test connects directly to something [Lauren Tan](https://x.com/poteto/status/2126754224843473374) (`@poteto`, formerly at Cursor and now working on Grok Bot at SpaceX) posted around the same time: **"your prompts should feel a little delusional"**. Instead of asking an agent for a safe incremental tidy-up, you set an ambitious goal ("make this 100x faster", "delete half the codebase without breaking anything") and pair it with something testable that the machine can measure on its own, like runtime, file size, or memory usage. That pushes the model out of cautious patching and into **hill-climbing**: try a structural change, measure it, keep what moves the number, and climb again.

<figure class="content-figure" style="width: 100%; max-width: 535px; margin: 2rem auto; transform: none;">

[![Lauren Tan's post on X saying your prompts should feel a little delusional](./tweet-poteto-delusional.png)](https://x.com/poteto/status/2126754224843473374)

<figcaption>Lauren Tan's post on using ambitious prompts to push coding agents further.</figcaption>
</figure>

I like to test new models by [playing with them on real work](/writing/play-is-how-you-learn-what-isnt-settled) instead of relying on benchmarks or social media reputation. I tested [Claude Opus 5.5 by building 写写 from scratch](/writing/building-without-a-spec-xiexie-opus-5-5), and [GPT 6.3 Astra by modernising Now In Singapore](/writing/modernising-now-in-singapore-gpt-6-3-astra). To test Gemini 4 Neon with an open mind, I handed it performance bottlenecks in two of my own projects: [PixelPress](/projects/pixelpress) and [PromptPal](/projects/promptpal).

Spoiler: when you give Neon a measurable target and room to make bold cuts, it climbs surprisingly fast.

## Test 1: Speeding up a browser-only PDF compressor (PixelPress)

[PixelPress](/projects/pixelpress) is my privacy-first PDF compressor for sensitive documents. Instead of uploading files to a cloud service, it shrinks PDFs entirely inside your browser using a Web Worker running [Pyodide](https://pyodide.org/) (Python in WebAssembly), [PyMuPDF](https://pymupdf.readthedocs.io/), [Pillow](https://python-pillow.org/), and optional [Tesseract OCR](https://github.com/tesseract-ocr/tesseract). That keeps documents on your device, though it also means every extra second of work happens right there in the user's browser tab.

I already had PixelPress handling heavy exports reliably, including a 5-slide deck over 60 MB, a 16-page presentation over 140 MB with 94 images, and a single-page FigJam-style working board weighing 482 MB with 205 embedded images. While compression works, big files take a long time to process. So I leaned straight into the "dream big" prompt:

> are there other sort of optimisations that one can make for speed? think big and dream big - i want to aim for a 50% improvement in speed. i believe this can be done and you should try to do so too.

I pointed Neon at my folder of real heavy PDFs and let it profile. In **6 prompts and roughly 80 active minutes**, it hit and passed the goal: cutting compression time by **50% to 53% on a single worker**, and **61% to 68% across three workers**, bringing processing time on the 482 MB working board down from **72.05 s to 23.20 s** while producing slightly smaller output files. Because Neon's first benchmark ran in native Python (faster to run locally since Pyodide runs in the browser), I asked it to re-run the numbers inside the actual Pyodide WebAssembly runtime to make sure the speedup held up for real users.

![Before-and-after horizontal bar chart showing PixelPress compression time inside Pyodide WebAssembly across three real PDFs](./pixelpress-hill-climb-results.png "PixelPress compression time before and after Neon's optimisations (6 prompts, ~80 min).")

Most of that speedup came from cutting wasted work on a single thread, even before adding parallel workers:

- **Stopped copying huge files into memory.** Instead of duplicating a multi-hundred-megabyte PDF before processing even starts, Neon mounted the file directly into Pyodide (using `WORKERFS`, with browser storage as a fallback).
- **Faster image encoding.** Standard colour and greyscale photos now go straight through Pillow's faster JPEG encoder instead of slower colour-conversion paths, and black-and-white images stored in colour format are saved directly as greyscale.
- **Skipped wasted passes.** Neon added a cheap check to rule out unpromising compression attempts before building full test PDFs, reused page analysis across steps, and stopped re-compressing already-compressed images on final save.
- **Added an adaptive worker pool.** While the main worker analyses the document, helper workers boot in the background (hiding their ~2.2-second startup behind real work) and split flattening, image encoding, and OCR across multiple workers on desktop (benchmarked at three workers, scaling up to four on higher-core machines), while staying single-threaded on smaller files or lighter devices.

## Test 2: Rewriting PromptPal's streaming markdown renderer

The second test was on [PromptPal](/projects/promptpal), an internal generative AI app I built at work so colleagues can use LLMs on confidential project and customer material without breaking data residency rules. Because people use it for long technical answers, reports, and code generation, its streaming markdown renderer gets hammered all day. Over time, that renderer had grown into a slightly embarrassing 2,586-line component (`StreamingMarkdownRenderer.vue`), and it was visibly sluggish on long replies: as new text streamed in, it kept re-parsing and diffing the whole response from the start, duplicating parsers across chat bubbles, and bogging down on long code blocks.

Here I set the hill-climbing target upfront in a fresh git worktree:

> using a worktree, i want you to try your best to optimise the renderer. specially, lets target a 50% reduction in cpu usage and 50% reduction in memory for when rendering markdown live. ideally, improve the gating logic, so that for a code block that is very long, we wont have rendering problems too.

What happened next showed the exact difference between an ordinary refactor prompt and a hill-climbing prompt. Neon's first plan was cautious: keep `diff-dom`, keep both markdown parsers, and keep highlighting code eagerly, just tidied up into shared instances. Right after approving the plan, I gave it a two-line nudge:

> please use performance evals and keep testing to see if you hit the performance targets. if you can exceed the performance targets, even better. be bold and explore. delete code if you need to... while maintaining functionality, that is.

That nudge shifted its whole approach. Neon built a reproducible Node benchmark (`perf-eval.mjs`) comparing the baseline renderer across four test workloads and kept iterating against it. In **5 prompts and roughly 25 active minutes**, it blew past the 50% goal: **92.8% to 98.7% less CPU** on streaming replies and **59.1% to 99.2% less memory** across all four workloads.

![Before-and-after horizontal bar charts showing PromptPal streaming markdown CPU time and heap memory reductions across four benchmark workloads](./promptpal-hill-climb-results.png "PromptPal streaming markdown CPU and memory before and after Neon's rewrite (5 prompts, ~25 min).")

Once it had permission to delete code and a benchmark to chase, Neon made much bolder changes:

- **Replaced `diff-dom` with a custom updater.** Neon swapped the general-purpose diffing library for its own 132-line updater that changes only what moved on screen while keeping rendered Mermaid diagrams, live HTML iframes, and copy-button states intact.
- **Removed the duplicate parser.** Instead of maintaining two separate markdown parsers, Neon merged them into one shared `markdown-it` instance that turns math formatting on only when a reply needs it.
- **Loaded code highlighting lazily.** Pure-prose replies load no highlighting rules at all, only common languages load by default, and giant pasted or minified code blocks skip instant highlighting so they never freeze the tab.
- **Switched to incremental streaming.** Completed paragraphs and code blocks are left untouched once finished, long streaming code blocks append new lines in chunks instead of redrawing from scratch, and plain prose and streaming tables update far more cheaply.
- **Simplified toolbar buttons.** Neon replaced heavy mini Vue components used for button tooltips with inline SVG icons and pure CSS tooltips, cutting memory leaks while making toolbar buttons usable right away.

Because Neon had replaced a well-tested library (`diff-dom`) with custom code and benchmarked it in Node rather than a real browser, I chose to invest in a much heavier test pass before shipping. Using Claude Opus 5.5 to help generate differential tests comparing streamed output against a full final render caught a handful of subtle edge cases, including a Mermaid diagram bug and a trailing-whitespace prose glitch, all quick to fix without touching Neon's core design.

## What I walked away thinking about

Putting Gemini 4 Neon through two stubborn performance problems left me with four practical lessons:

- **Test new models without prejudice.** Reputation in AI lags reality by months. It was easy to write off Gemini 4 Neon based on earlier Gemini coding experiences or its mid-tier positioning. Watching Theo ignore the skepticism and put it on a hard problem first reminded me how much you miss if you judge a model by its last generation.
- **Ambitious goals change what a model attempts.** Lauren Tan's point about "delusional" prompts played out almost word for word on PromptPal. Left to a normal refactor, Neon stayed cautious; once told to aim past 50% and delete code if needed, it replaced the bottleneck library with its own lightweight updater and cut CPU by over 90%.
- **Hill-climbing only works if you check the ruler.** A machine-measurable benchmark stops an agent from settling on its first plausible idea, but you still have to verify that the benchmark matches reality. Pushing Neon out of native Python into real Pyodide WebAssembly, and remembering that PromptPal's Node benchmark was not a real browser, kept the numbers honest.
- **Replacing a tested library with your own code means you need more tests.** When a model swaps out a well-tested third-party library for custom, faster code, you inherit all the edge cases that library used to handle quietly. The good news is that LLMs can help you write much stronger tests afterwards too, so you get to keep the speed without shipping silent bugs.

Gemini 4 Neon turned out to be genuinely solid and is now part of my daily arsenal of models. If there is a model family you have been ignoring because of how it felt two releases ago, hand it one stubborn problem from your own backlog and see what it does.

The faster [PixelPress](https://pixelpress.jinnotgin.com/) is live now if you have a bloated PDF to shrink.
