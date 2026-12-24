---
slug: how-much-should-i-let-opus-5-6-decide-for-me
title: How much should I let Opus 5.6 decide for me?
date: 2026-12-24
excerpt: I gave Opus 5.6 a free hand with my website, my Chinese handwriting game and a board game app I built in 2013. Some of my favourite ideas and my biggest frustrations came from decisions it made on its own.
tags: [ai, agentic-coding, product, design, learning, homegrown]
status: published
category: AI in practice
---

I had been hearing rumours about Opus 5.6 for weeks before it came out, and most of them were about design and 3D. People on X were sharing demos they believed it had built entirely in code, like [3D scenes with no ready-made assets](https://x.com/chetaslua/status/2125253343480275008) and ["the most detailed pelican i have ever seen"](https://x.com/chetaslua/status/2125182766501564598). One tester called it ["quite a jump over Opus 5.5"](https://x.com/synthwavedd/status/2125018875217547382).

<figure class="content-figure">
<div style="container-type: inline-size; max-width: 550px; margin-inline: auto">
  <iframe src="https://platform.twitter.com/embed/Tweet.html?id=2125253343480275008&dnt=true&theme=light&conversation=none" title="Post on X by Chetaslua, with a video of 3D scenes made in code" loading="lazy" allowfullscreen style="display: block; width: 100%; height: calc(69cqw + 206px); margin: 0; border: 0"></iframe>
</div>
</figure>

Anthropic finally [launched Claude Opus 5.6](https://www.anthropic.com/news/claude-opus-5-6) (and Sonnet 5.6) on 21 December.

Earlier this month, I wrote about [modernising Now In Singapore with GPT 6.3 Astra](/writing/modernising-now-in-singapore-gpt-6-3-astra) and [getting Gemini 4 Neon to work on a couple of performance bottlenecks](/writing/performance-hill-climbing-gemini-4-neon). With all the excitement around Opus 5.6, I was particularly curious to see how far it could go with the creative side of building software. If I left the design decisions largely up to it, what would it come up with?

Over the next three days, I put Opus 5.6 to work on three of my own projects.

| Test                                            | What I wanted to find out                      |
| ----------------------------------------------- | ---------------------------------------------- |
| Redesign this website                           | Can it come up with an original idea?          |
| Redesign 写写, my handwriting game              | Can it make something simpler and keep it fun? |
| Rebuild my app for The Resistance, a board game | Can it work from very little?                  |

## Test 1: Giving Opus 5.6 creative liberty to redesign my website

I last redesigned this website in May, using Claude Opus 4.7 and [a design skill called Impeccable](/writing/code-first-design-ai-dlc-claude-design). The results were strong, but they took several rounds of direction.

This time I didn't use a design skill. My prompt was short and wide open:

> Take a chance to fundamentally redesign what the Jin website experience is like while keeping the writing posts unchanged. It should be memorable and WOW and unique.

About 16 minutes later, Opus 5.6 had completely redesigned my website in the style of a retro radio. It had bold blocks of colour, big chunky headings, halftone illustrations, and a tuning dial across the homepage.

![This website's homepage before and after, from a plain green header with a photo to a halftone portrait above a tuning dial](./site-before-after.png 'The homepage before and after the redesign.')

The idea came from my own headline, "I track early signals, then build to understand them." Opus 5.6 took "signals" literally and turned my projects into radio stations, on a dial that runs from 2012 to now. As you drag it, the picture breaks up into static, the colours shift, and the next project tunes in.

<figure class="content-figure">
<video controls muted loop playsinline preload="metadata" poster="/media/opus-5-6/radio-dial-poster.jpg" aria-label="Dragging the dial on the homepage. Each project breaks up into static before the next one tunes in.">
  <source src="/media/opus-5-6/radio-dial.mp4" type="video/mp4">
  <a href="/media/opus-5-6/radio-dial.mp4">Watch the homepage dial</a>.
</video>
<figcaption>Dragging the dial from now back through my older projects. You can <a href="/">try it on the homepage</a>.</figcaption>
</figure>

It even generated 22 animated halftone illustrations in code, one for each of my projects. For PixelPress, my PDF compressor, a little printing press comes down and squashes a page. PromptPal is a speech bubble that is also a padlock. I didn't describe any of these in the prompt.

<figure class="content-figure">
<video controls muted loop playsinline preload="metadata" poster="/media/opus-5-6/signal-pictures-poster.jpg" aria-label="Twelve of the moving dot pictures that Opus 5.6 drew for my projects">
  <source src="/media/opus-5-6/signal-pictures.mp4" type="video/mp4">
  <a href="/media/opus-5-6/signal-pictures.mp4">Watch the project pictures</a>.
</video>
<figcaption>Twelve of the 22 project pictures. Each one is drawn in code.</figcaption>
</figure>

The same style carried through to the rest of the site, while my existing posts stayed as they were.

![The projects page, a wall of brightly coloured tiles with a dotted picture for each project](./site-projects-page.png 'The projects page. Each picture moves when you point at it.')

### What I had to dial back

If anything, the first iteration was a little too visually loud. Most of my subsequent prompts were about toning things down.

- The portrait had a glowing moon behind it. I removed it.
- The introduction was cramped, and some of the text wasn't needed.
- One of the pictures was too noisy.
- The timeline of my career had too many lines and too much text on a phone. You also had to drag it, so I changed it to clicking a year.

In total, it took about **four hours** to go from my first prompt to shipping the redesigned website. 😱

**What I learnt about creative direction**

Of the three experiments, this was the one that impressed me the most. Just ten days earlier, I'd written about how GPT 6.3 Astra drew 13 custom SVG illustrations for Now In Singapore after I asked for more variety in the site's header. In that case, I already had an idea of what I wanted to change. It would never have occurred to me to ask Opus 5.6 for a tuning dial.

Back in May, I was looking for a design skill that could help Claude get past its fairly generic first attempts. This time, Opus 5.6 had picked up on a single word in my introduction and worked out how someone could browse 14 years of my projects. I could tell Opus 5.6 what to tone down once I saw the design. Even if someone had suggested the radio idea to me, I couldn't have designed and animated the whole thing by hand myself.

## Test 2: How much of 写写 could I strip away?

[写写 Xiě Xiě](/projects/xiexie) is my Chinese handwriting game. Its mascot is an ink drop called Momo. I [built it with Opus 5.5](/writing/building-without-a-spec-xiexie-opus-5-5) in October 2026. Less than three months later, the design already felt dated and a bit too squashed. Having seen what Opus 5.6 could do with this website, I was quite happy to give it the same latitude with 写写. I even told it:

> Don't have risk aversion or loss aversion, you can delete code that needs to go to reach a better design.

I had been thinking about how cluttered the home screen looked. It hadn't occurred to me to be quite so specific about what I wanted to keep.

![Three versions of the 写写 home screen: the busy original, a sparse grey landscape, and the current colourful one](./xiexie-three-versions.png '写写 originally, after the redesign, and after my input.')

The new layout had a lot more breathing room, although I now had trouble finding my level and where to sign in. What bothered me most when I tried it was how little personality Momo had left.

I pointed this out and Opus 5.6 had another go at writing Momo's lines. One of the originals was _"No 听写 marks today. Just you, me and some strokes."_ If you grew up in Singapore doing 听写 (Chinese spelling tests) in primary school, you can probably appreciate why I liked that line.

After the first fix, I got _"Calm water today. Good for writing."_

I was a little disappointed. I missed the feeling that Momo had sat through the same spelling tests I had.

![Momo's lines in the original app, after the first attempt to fix it, and after my input](./momo-lines.png 'What Momo originally said, what was left after the first fix, and what came back after my input.')

It was only when I asked Opus 5.6 to compare the two sets of lines that it picked up on who the original jokes were written for. I built 写写 because, as an adult, I was struggling to write characters I had learnt in primary school.

We brought Momo's old lines back. One thing I particularly like about the [redesigned 写写](https://xiexie.web.app) is that you can now see how much Chinese you've practised just by looking at the landscape behind Momo.

Here's how it grows as you work your way through the 240 words in Primary 1.

![The 写写 landscape in eight steps, from pale hills to a colourful scene with a lotus, trees, a pagoda, snow and lanterns](./xiexie-growing-landscape.png 'From a few pale hills to a landscape with trees, a pagoda and lanterns.')

**What I learnt about letting Opus 5.6 work for longer**

I suspect some of what I was seeing comes from reinforcement learning (RL) aimed at getting agents to complete longer tasks independently. Whatever the reason, I found that Opus 5.6 got a lot further before asking for my input.

To be fair, I had explicitly encouraged it to delete things. What I hadn't anticipated was how much work it would have done by the time I realised we were heading in the wrong direction. I doubt I would have thought to put “retain Momo's sense of humour” in a spec. I would, however, have spotted the problem fairly quickly had I tried the first iteration earlier.

## Test 3: Rebuilding a game I wrote in 2013

In 2013, I made a web app for [The Resistance](/projects/the-resistance), a board game about finding the spies among your friends. I built it with [jQuery Mobile](https://jquerymobile.com/) (remember the good old days of jQuery?). I used to play the game with my army friends, and the app meant we didn't need the cards. I have since lost the code. All I had left of my implementation was a short project page and two pictures.

**Opus 5.6 had a playable version up and running in 22 minutes.** 😱

![The Resistance web app on an older iPhone in 2013 beside the rebuilt version on a newer iPhone in 2026](./resistance-2013-2026.png "The 2013 app, which used the board game's box art, and the 2026 version with its own.")

Granted, it's a small web app that runs on a single phone, but still, 22 minutes for a playable board game with its own look and art!

Because everyone passes the same phone around, the app has to keep secrets. You hold the screen to see your role, and let go to hide it. As each person locks in a choice, a window lights up in the city behind, without showing what they picked. Then a street lamp flickers, and everyone finds out together.

<figure class="content-figure">
<video controls muted playsinline preload="metadata" poster="/media/opus-5-6/resistance-poster.jpg" style="max-width: min(100%, 22rem); margin-inline: auto" aria-label="The Resistance on a phone: holding the screen to see a role, two players choosing in secret, and the result of the mission">
  <source src="/media/opus-5-6/resistance.mp4" type="video/mp4">
  <a href="/media/opus-5-6/resistance.mp4">Watch The Resistance being played</a>.
</video>
<figcaption>Holding to see a role, choosing in secret, and the result. You can <a href="https://theresistance.pages.dev">play it here</a>.</figcaption>
</figure>

I wanted a companion app we could use to play The Resistance in person. Opus 5.6 did its own research, even cross-checking team sizes against two published rulebooks. Later, it looked up three expansion packs and built those too.

What puzzled me was how closely Opus 5.6 had followed the rulebooks while taking quite a bit of liberty with the game itself. The first playable version was called _Curfew_, with the tagline _"After dark, trust no one at the table."_ I was dealing out roles like the Lookout and the Hunter.

![Nine screens from Curfew showing the title, the Lookout role, team selection, voting and mission results](./resistance-curfew-first-playable.png 'The first playable version, which Opus 5.6 called Curfew. The street lamps across the top track the five missions.')

I had asked Opus 5.6 to reimagine the companion app. I hadn't asked it to reimagine The Resistance itself.

By the time it showed me the first mock-ups, Opus 5.6 had already decided to give the game a new name and change the roles. It mentioned this in passing, as though we'd agreed on it. It hadn't asked me whether I wanted that change, and it gave no reason for departing from the brief. I had to ask why it couldn't just build The Resistance as I'd requested.

Only then did Opus 5.6 explain its concerns about copyright. What I found when I dug through its reasoning trace was that it had made the call within seconds of reading the brief.

> I'll build an original game with its own name and look, since the game rules themselves can't be copyrighted. I'll state that up front and give it its own characters and role names instead of Avalon's or The Resistance's terms.

The bit that caught my eye was _"I'll state that up front."_ I could understand the concern. But there’s quite a difference between asking me how I’d like to handle it and showing me three mock-ups where the decision has already been made. As it put it when I questioned it, "That was my call, and I should have explained it more clearly."

So I asked Opus 5.6 to keep all the wording in one separate file, then switched to the older Opus 4.6 to put the familiar names back. The game itself is the work of Don Eskridge and Indie Boards & Cards, so if you enjoy it, buy the real thing.

**What I learnt:**

- **Code is becoming increasingly abundant.** In 22 minutes, Opus 5.6 rebuilt an app whose source code I had long since lost. In hindsight, a board game is quite an interesting case of [building without a spec](/writing/building-without-a-spec-xiexie-opus-5-5). I didn't have to write one because, for much of the app, Don Eskridge had already done that for me when he wrote the rulebook.
- **Opus 5.6 has its own ideas about what's good for me.** At times, that felt almost arrogant. It had enough context to recognise that the change warranted an explanation, yet it went ahead and built the whole thing before I had a chance to weigh in. I would happily have waited another minute for it to ask.

## I haven't even tried 3D yet

Given what got me interested in Opus 5.6 in the first place, it's quite amusing that I spent all three days working in 2D. A few things other people have been trying caught my eye.

- **Unreal Engine:** someone is [rebuilding Constantinople as it was around 1150 AD](https://x.com/hsantanna/status/2135470192905920652), with GPT 6.3 Astra directing and Opus 5.6 as the 3D artist. Theo Browne's submarine game [Slopwater](https://games.tslop.org/) has an Opus 5.6 edition with an Unreal version to download.
- **3D in the browser:** a [short film](https://github.com/RezAIT00/agent-demos/tree/main/prompts/creates-everything) running on a graphics engine that Opus 5.6 wrote from scratch, and [a collection of playable games](https://vibegamer.io/model/claude-opus-5-6-games).
- **Huge code rewrites:** Theo also used Opus 5.6 to [rewrite the TypeScript compiler](https://x.com/theo/status/2135114423237067215) in Rattle, Anthropic's new programming language. He also had AI agents [port V8](https://github.com/t3dotgg/v8-rattle), the JavaScript engine inside Chrome, to Rattle in two days.

## Revisiting the instructions I give my agents

Having spent some time thinking about what I should have told Opus 5.6 before it started on 写写, I was curious about the opposite problem. How many instructions had I accumulated over time that I could now do away with?

I asked Opus 5.6 to review the `AGENTS.md` file in [PromptPal](/projects/promptpal), the AI app I built at work. This file tells coding agents how to behave when working on the project.

Opus 5.6 pointed out that so many rules were marked `MUST` that "none stands out", and it warned that newer models take rules like these very literally. We cut the file from 165 lines to 36.

![The shape of PromptPal's instruction file, from 165 lines with many marked MUST to 36 lines with none](./promptpal-agents-before-after.png "Each bar is a line in PromptPal's AGENTS.md. The red ones said MUST.")

Anthropic's own advice points the same way. Its [prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) suggests replacing "CRITICAL: You MUST use this tool when..." with a plain "Use this tool when...", and its [tips for Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/) say to check your `CLAUDE.md` for old writing rules.

I haven't measured whether agents work better with the shorter file. But instructions written for an older model's weaknesses can hold a newer one back, so they are worth reviewing each time you switch.

## Opus 5.6 is my new standard

Opus 5.6 is now the model I reach for first when I have a fairly open-ended design problem. Anthropic [highlights improvements in vision, spatial awareness and front-end work](https://www.anthropic.com/news/claude-opus-5-6). What sold me was seeing how differently it approached three projects of my own, from the static between radio stations to the windows lighting up as players cast their votes.

### How I use the three models today

- **Opus 5.6** is my pick for creative work, particularly prototyping, redesigning existing products and exploring visual ideas.
- **GPT 6.3 Astra** is still one of my favourites for day-to-day software engineering, particularly on enterprise products where there is less room for visual experimentation. It is fast, can now [take audio and video as input](https://openai.com/index/introducing-gpt-6-3-astra/), and is often the model I use to orchestrate work across other agents.
- **Gemini 4 Neon** has become my workhorse for performance optimisation and other long-running engineering tasks. I also much prefer its writing style, so I often turn to it for documentation and refining UI copy.

I now run all three through [T3 Code](https://t3.codes), which brings models from different companies into one app. I can switch models in the middle of a conversation, or have one model hand work to another. While improving how 写写 checks handwriting, for example, I had GPT 6.3 Astra review an experiment Opus 5.6 had run. It caught an error in the sample size Opus 5.6 had reported.

I sometimes find GPT 6.3 Astra better at seeing how the pieces fit together. Opus 5.6 helped me draft this post, and I switched to GPT 6.3 Astra in the same conversation to review it against my recent writing. It spotted the thread I'd missed. The very thing I loved about Opus 5.6 on my website was what frustrated me in the other two experiments. That observation changed both the title and how I told the story.

### Which decisions am I happy to delegate?

Working with Opus 5.6 sometimes feels like working with a very smart colleague who rarely asks for help. You go away for a while and come back to a surprisingly complete piece of work. Occasionally, you also find yourself wondering why they made a fairly significant decision without checking with you first.

I was delighted that Opus 5.6 took liberties with my website. I was a little less amused when it took the same liberties with Momo's lines, and by the time it renamed The Resistance, I was digging through its reasoning trace.

With earlier models, I spent a fair bit of time figuring out how much context and direction I needed to give them to get a good result. These days, I find myself wondering how a model would know that I'd happily let it redesign my entire website, but would quite like to be consulted before it rewrites a joke.
