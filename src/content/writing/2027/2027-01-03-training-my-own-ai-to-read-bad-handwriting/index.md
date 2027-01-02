---
slug: training-my-own-ai-to-read-bad-handwriting
title: Training my own AI to read bad handwriting (but not too bad)
date: 2027-01-03
excerpt: Improving handwriting recognition in 写写 taught me that when AI agents can chase any number you give them, the harder part is deciding what to measure and knowing when to stop.
tags: [ai, agentic-coding, product, engineering, learning, applied-ai, homegrown]
status: published
category: AI in practice
---

When I built [写写 Xiě Xiě](/projects/xiexie), my Chinese handwriting practice app, I added a freehand writing mode so people wouldn't have to write like a primary school textbook. You can slant horizontal strokes upwards, join strokes together, and write in your own order, and the app judges the finished character.

Over 27 hours at the end of December, mostly from my phone, trying to make that handwriting checker better led me to train a small neural network on my laptop. It also showed me the flip side of [performance hill-climbing with AI agents](/writing/performance-hill-climbing-gemini-4-neon): measuring speed is fairly straightforward, whereas handwriting forces you to decide what a score should actually mean, and when to stop chasing it.

## Finding a real test

The existing freehand checker mostly worked, though not always. Occasionally it rejected a character any human could read at a glance, like a slightly slanted `生` ("life") I wrote on my phone. Other times it marked a character right before I had even finished the last stroke.

<figure class="content-figure" style="width: 100%; max-width: 340px; margin: 2rem auto; transform: none;">

![Phone screenshot of 写写 showing a slightly slanted handwritten 生 that was rejected, with Momo asking if you need a hand](./rejected-sheng-phone.png)

<figcaption>A readable 生 I wrote on my phone that the old freehand matcher rejected.</figcaption>
</figure>

On 30 December, I asked GPT 6.3 Astra from my phone to look at improving the checker, starting with a benchmark so we could measure progress. Its first test accepted 94% of normal writing, which sounded too good to be true. Looking at screenshots of the test data explained why: out of 151 cases, only 3 were real human handwriting. The other 148 were computer-generated variations of the app's own textbook strokes. 写写 was mostly grading itself on its own homework.

![Dot strip of 151 test samples: 148 pale dots for computer-generated samples and just 3 dark dots for handwritten ones.](./benchmark-real-vs-synthetic.png "Out of 151 test cases, only 3 were real handwriting.")

To test on real people's writing instead, I asked Astra to pull in [CASIA-OLHWDB](https://nlpr.ia.ac.cn/databases/handwriting/Online_database.html), a Chinese handwriting dataset from the Chinese Academy of Sciences that records real pen strokes.[^1] Against 1,020 real samples from 60 people, including some fairly rough ones, acceptance dropped from 94% to 62%.

## Why 100% was the wrong goal

Sourcing real handwriting still wasn't enough to make a good test. My first instinct was to tell the AI to push that 62% as close to 100% as possible, until I asked to see screenshots of the rejected characters.

One look changed my mind. Yes, 写写 was failing plenty of readable everyday writing. But some of the rejected samples were rushed, tangled scribbles that even a human would squint at. A learning app that accepts everything would be a terrible teacher.

![Four illustrated handwriting samples in a row. 少 ("few") and 吵 ("noisy") are labelled readable, a rushed 浮 ("float") is labelled borderline, and a tangled 校 ("school") is labelled too rough to pass.](./rejected-samples-mix.png "The rejections were a mix: some the app should have accepted, and some it was right to turn away.")

> Now that I see the benchmark, I'm not sure if we want to "ace" it given some of the writing is really bad...

Before changing any recognition code, we had to think carefully about what the test should reward. I switched over to Gemini 4 Neon in [T3 Code](https://t3.codes) and asked it to sort all 1,020 samples purely by legibility, without letting the graders see whether 写写 had passed or failed them. Neon ran 10 AI agents side by side to classify the dataset into four buckets: neat, casual, cursive, and messy.

![Three-step diagram. Step 1: 1,020 real samples with the app's pass or fail verdicts hidden. Step 2: 10 AI agents grade them side by side on legibility alone. Step 3: four buckets, each with a rule for how much the app should accept. Neat, 64 samples, near 100%. Casual, 482 samples, 90% or more. Cursive, 391 samples, optional. Messy, 83 samples, at most 40%.](./handwriting-buckets-explainer.png "The graders never saw whether the app had passed or failed a sample.")

Because the original checker already accepted roughly 39% of the messy samples, Neon suggested capping messy acceptance at around 40%. If everyday scores only went up because scribbles started passing too, the checker was just being looser, not smarter.

There was one more loophole to close before letting the optimiser run loose: characters sometimes passed *before I had finished writing them*. When Neon briefly hit a usage limit mid-way, I asked Claude Opus 5.6 to build an unfinished-writing check, creating 953 shortened examples by lopping the last one or two strokes off neat and casual characters and counting how often 写写 got fooled.

![Three practice squares showing 本 intact (Should pass), with its last stroke removed as dotted ghost ink (Should reject), and with its last two strokes removed (Should reject).](./unfinished-stroke-cut-test.png "Take the last stroke off 本 (book) and you get 木 (tree): a real character, but not the one you were asked to write.")

With those guardrails in place, Neon went to work on 写写's hand-written geometry rules, matching strokes one-to-one and handling natural slant better. Everyday writing jumped sharply, unfinished early passes dropped almost by half, and messy writing stayed safely below 40%.

## Moving from hand-written rules to a machine learning model

Even with those gains, the hand-written rules were starting to feel fragile. A rule-based checker tries to spell out every allowance explicitly: how much slant to forgive, how to pair strokes one-to-one, and how close a stroke needs to sit to a textbook template (from [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)). As we stacked tweak on top of tweak, I worried we were beginning to [overfit](https://en.wikipedia.org/wiki/Overfitting) to our 1,020 test characters.

It reminded me of a classic divide I learnt in university: hand-written rules versus machine learning models. Instead of trying to code every edge case manually, a machine learning model learns the patterns directly from real examples, which tends to hold up much better when the real world is messy. The same shift played out in computer vision, in [AlphaGo](https://en.wikipedia.org/wiki/AlphaGo), and in self-driving cars moving away from piles of hand-coded driving rules toward machine learning models.

So when Neon suggested training a small neural network instead, I asked it to set up an overfitting check first (a fresh batch of 1,500 characters from the same 60 test writers, which soon caught unfinished characters slipping past our guardrail again) and told it to go ahead and train its own model.

Neon trained a compact neural network on my Mac in about an hour, using CASIA's separate set of 240 writers (around 759,000 real training samples from 225 writers, 15 held back for checking, plus generated examples for characters missing from the dataset).[^2] It taught the model two jobs at once: *which character is this?* and *does it look finished?* Then it compressed the model down to 3.8 MB, about the size of one phone photo, designed to run offline on a phone. About 12 hours after my first prompt, it was up and running.[^3]

![Line chart across three stages: original, improved rules and neural net. Right character recognised rises from 58% to 82% to 96% (higher is better). Everyday writing accepted rises from 70% to 91% to 94% (higher is better). Messy writing accepted stays nearly flat at 39%, 37% and 37% (stay under 40%). Below it, unfinished characters accepted early falls from 8.0% to 4.6% to 2.8% (lower is better).](./matcher-three-stage-results.png "Acceptance tested on 546 everyday (neat and casual) samples and 83 messy samples; recognition on all 1,020 samples (out of 3,502 characters); unfinished checks on 953 shortened samples.")

What surprised me was how small the headline jump looked. On everyday acceptance alone, the neural network added just 3 percentage points over the improved rules, because the rules had already done most of the work and we kept messy writing pinned at 37%.

Where the machine learning model made a huge difference was telling characters apart and waiting for them to be finished. It guessed the right character first 96% of the time (up from 82%), cut unfinished early passes by more than a third (from 4.6% down to 2.8%), and checked each character in about 9 milliseconds on my laptop, five times faster than where we started. In plain terms, 写写 could now guess what I was trying to write and still ask me to finish writing it. Those are two quite different decisions.

On our fresh 1,500-sample overfitting check (sharing the same 60 test writers), the model held up too: 85% accepted overall, 96% recognised first, and unfinished early passes down to 4.8%. Better local recognition also meant relying less on outside help. When 写写 isn't sure about a character on its own, it can optionally ask Google's handwriting service for a second opinion, and in our tests the neural net cut those fallback calls to a quarter of what the improved rules needed.

## Knowing when to stop

The next morning, I ran into a different version of the same problem.

I was getting ready to launch 写写's daily challenge, 听写 (a five-word Chinese spelling test, named after the primary school dictation tests I grew up with in Singapore). The setup was simple: the player's phone marked right or wrong, and sent the handwriting to a server only to calculate the final score. To stop players from faking scores on their devices, I wondered if we could run our new neural network on Cloudflare's free servers too, where each request gets a strict 10-millisecond computing limit.[^4]

Our model started at 27 milliseconds per character there. I asked Neon to see how far it could push it. Because my laptop didn't have a systems compiler installed, Neon first wrote code that generated low-level machine instructions by hand, cutting a check down to about 5 milliseconds. When that looked too hard to maintain, it installed [Rust](https://www.rust-lang.org/), rewrote the handwriting engine cleanly, and got a single warmed-up check down to 4.8 milliseconds. Even so, in a full test including the database, typical checks ran about 6 milliseconds once warm, a fresh server still took 22 to 29 milliseconds, and 10 of 49 checks went over the limit.

I could have kept climbing. Instead, as Claude Opus 5.6 was wiring up all the extra moving parts (sending each character in its own background request, adding a new database table, maintaining a Rust build) just to launch a casual daily game, I paused and asked (quotes lightly edited for readability):

> Actually, take a step back. Is it important for the server to do right/wrong?

Opus gave me my favourite answer of the whole 27 hours:

> No, not for this launch. I'd leave it out, which reverses what I said earlier: I was working out how to do it, not whether you need it.

There was no leaderboard and no prizes, just an anonymous *"Better than x% of players"* comparison. Anyone faking a daily spelling score was mostly fooling themselves. So we shipped only the lightweight server speed-up and left the server-side right/wrong checker on the shelf. (The Rust engine did come back off the shelf a day later, just in the browser instead of the server, where it made checks several times faster.)

## What I walked away thinking about

Working through those 27 hours left me with two things I keep coming back to:

- **Decide what you don't want to pass.** AI agents are very good at pushing a number up. Setting a ceiling on messy writing, testing unfinished strokes, and checking for overfitting did more for 写写 than any single change to the code.
- **Ask whether you need it, not just whether it's possible.** When building something tricky takes hours instead of months, it's tempting to ship it just because it works. Sometimes it's better to leave good work on the shelf until you actually have a reason to use it.

In the end, the simpler launch won out. The upgraded Freehand mode (now the default for new learners) and the new daily 听写 are live on [写写](https://xiexie.web.app). Go write a few characters and tell me if Momo, the app's ink-drop mascot, is being too strict or too kind.

[^1]: Stroke-by-stroke coordinate recordings are called online handwriting data, distinct from flat scanned images (offline data).
[^2]: A 4-million-parameter [convolutional neural network (CNN)](https://en.wikipedia.org/wiki/Convolutional_neural_network) trained with [PyTorch](https://pytorch.org/) on Apple Silicon.
[^3]: Compressed with 8-bit integer [quantisation](https://huggingface.co/docs/optimum/concept_guides/quantization) (3.81 MB) and accelerated with a small [WebAssembly](https://webassembly.org/) kernel so it runs without a graphics card.
[^4]: [Cloudflare's free plan](https://developers.cloudflare.com/workers/platform/limits/) allows 10 ms of CPU time per request. Neon first hand-emitted [WebAssembly](https://webassembly.org/) Relaxed SIMD opcodes before rewriting the engine in Rust.
