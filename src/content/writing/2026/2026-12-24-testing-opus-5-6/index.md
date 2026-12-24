---
slug: opus-5-6-turned-my-website-into-a-radio
title: Opus 5.6 turned my website into a radio
date: 2026-12-24
excerpt: I spent three days testing Opus 5.6 on this website, my handwriting game and an old board game app. It went much further than I expected from a few short prompts.
tags: [ai, agentic-coding, product, design, learning, homegrown]
status: draft
category: AI in practice
---

I had been hearing rumours about Opus 5.6 for weeks before it came out, and most of them were about design and 3D. People on X were sharing demos they believed it had built entirely in code, like [3D scenes with no ready-made assets](https://x.com/chetaslua/status/2125253343480275008) and ["the most detailed pelican i have ever seen"](https://x.com/chetaslua/status/2125182766501564598). One tester called it ["quite a jump over Opus 5.5"](https://x.com/synthwavedd/status/2125018875217547382).

<figure class="content-figure">
<div style="container-type: inline-size; max-width: 550px; margin-inline: auto">
  <iframe src="https://platform.twitter.com/embed/Tweet.html?id=2125253343480275008&dnt=true&theme=light&conversation=none" title="Post on X by Chetaslua, with a video of 3D scenes made in code" loading="lazy" allowfullscreen style="display: block; width: 100%; height: calc(69cqw + 206px); margin: 0; border: 0"></iframe>
</div>
</figure>

Anthropic finally [launched Claude Opus 5.6](https://www.anthropic.com/news/claude-opus-5-6) (and Sonnet 5.6) on 21 December. I spent the next three days testing Opus on my own projects, to see how powerful the model really is:

| Test                                            | What I wanted to find out                      |
| ----------------------------------------------- | ---------------------------------------------- |
| Redesign this website                           | Can it come up with an original idea?          |
| Redesign 写写, my handwriting game              | Can it make something simpler and keep it fun? |
| Rebuild my app for The Resistance, a board game | Can it work from very little?                  |

## Test 1: Can it come up with an original idea?

I last redesigned this website in May, using Claude Opus 4.7 and [a design skill called Impeccable](/writing/code-first-design-ai-dlc-claude-design). The results were strong, but they took several rounds of direction.

This time I didn't use a design skill. My prompt was short and wide open:

> Take a chance to fundamentally redesign what the Jin website experience is like while keeping the writing posts unchanged. It should be memorable and WOW and unique.

About 16 minutes later, Opus had completely redesigned my website in the style of a retro radio. It had bold blocks of colour, big chunky headings, pictures made of printed dots, and a tuning dial across the homepage.

![This website's homepage before and after, from a plain green header with a photo to a halftone portrait above a tuning dial](./site-before-after.png 'The homepage before and after the redesign.')

The idea came from my own headline, "I track early signals, then build to understand them." Opus took "signals" literally and turned my projects into radio stations, on a dial that runs from 2012 to now. As you drag it, the picture breaks up into static, the colours shift, and the next project tunes in.

<figure class="content-figure">
<video controls muted loop playsinline preload="metadata" poster="/media/opus-5-6/radio-dial-poster.jpg" aria-label="Dragging the dial on the homepage. Each project breaks up into static before the next one tunes in.">
  <source src="/media/opus-5-6/radio-dial.mp4" type="video/mp4">
  <a href="/media/opus-5-6/radio-dial.mp4">Watch the homepage dial</a>.
</video>
<figcaption>Dragging the dial from now back through my older projects.</figcaption>
</figure>

It also drew a picture for each of my 22 projects, all made of dots and all moving. TimeMoo is a cow with a clock for a face. PromptPal is a speech bubble that is also a padlock. I didn't describe any of these in the prompt.

<figure class="content-figure">
<video controls muted loop playsinline preload="metadata" poster="/media/opus-5-6/signal-pictures-poster.jpg" aria-label="Twelve of the moving dot pictures that Opus 5.6 drew for my projects">
  <source src="/media/opus-5-6/signal-pictures.mp4" type="video/mp4">
  <a href="/media/opus-5-6/signal-pictures.mp4">Watch the project pictures</a>.
</video>
<figcaption>Twelve of the 22 project pictures. Each one is drawn in code.</figcaption>
</figure>

The same style carried through to the rest of the site, while all 16 posts stayed as they were.

![The projects page, a wall of brightly coloured tiles with a dotted picture for each project](./site-projects-page.png 'The projects page. Each picture moves when you point at it.')

### What I had to dial back

The first version already popped. Most of the work after that was turning things down:

- The portrait had a glowing moon behind it. I removed it.
- The introduction was cramped, and some of the text wasn't needed.
- One of the pictures was too noisy.
- The timeline of my career had too many lines and too much text on a phone. You also had to drag it, so I changed it to clicking a year.

In total, my new redesign went live about **four hours** after my first prompt. 😱

**What I learnt: a short prompt can now get you an original design.** Of the three tests, this one impressed me the most. In May, I needed a skill full of design rules to get past the generic look. This time, Opus 5.6 found an idea that belonged to my site and carried it through every page. My job moved from describing the design to editing it.

## Test 2: Can it simplify a game and keep it fun?

[写写 Xiě Xiě](/projects/xiexie) is where I practise writing Chinese, with a small ink drop called Momo for company. I [built it with Opus 5.5](/writing/building-without-a-spec-xiexie-opus-5-5) in October 2026. Less than three months later, the design already felt dated and a bit too squashed. I told Opus 5.6:

> Don't have risk aversion or loss aversion, you can delete code that needs to go to reach a better design.

It took me at my word. The clutter went, and so did the personality.

![Three versions of the 写写 home screen: the busy original, a sparse grey landscape, and the current colourful one](./xiexie-three-versions.png '写写 originally, after the redesign, and after my input.')

The app had more room, but it was bland, and useful things like the level and sign-in had become hard to find. All 97 tests were still passing.

When I said so, Opus agreed: "Stripping out the clutter also stripped out the personality and hid useful things." Its first fix gave Momo new lines, but something was still missing, so I asked it to compare them with the originals. It pointed out that the old lines spoke directly to adults who grew up doing 听写 (spelling tests), while a line like "Calm water today" could be from any app.

![Momo's lines in the original app, after the first attempt to fix it, and after my input](./momo-lines.png 'What Momo originally said, what was left after the first fix, and what came back after my input.')

The old jokes came back, and the new design got better too. The landscape behind Momo now grows as you learn.

![The 写写 landscape in eight steps, from pale hills to a colourful scene with a lotus, trees, a pagoda, snow and lanterns](./xiexie-growing-landscape.png 'The landscape gains colour and detail as you write more words, from none at all to the full 240 in Primary 1.')

**What I learnt: Opus 5.6 goes much further, and asks for my input less.** I suspect this comes from its reinforcement learning (RL), where a model is rewarded for finishing long tasks. It will work for much longer and complete much more by itself, but it can also take things too far. I only stepped in after the work was done, and by then it had made a lot of changes in the wrong direction. Next time, I'll say what must stay before it starts, and check in earlier.

## Test 3: Can it rebuild a game from almost nothing?

In 2013, I made a web app for [The Resistance](/projects/the-resistance), a board game about finding the spies among your friends. I built it with jQuery Mobile (remember the good old days of jQuery?). I used to play the game with my army friends, and the app meant we didn't need the cards. I have since lost the code. All I could give Opus was a short project page and two pictures.

**It had a playable game in 22 minutes.** 😱

![The Resistance web app on an older iPhone in 2013 beside the rebuilt version on a newer iPhone in 2026](./resistance-2013-2026.png "The 2013 app, which used the board game's box art, and the 2026 version with its own.")

The whole game runs on one phone that you pass around, so it has to keep secrets. You hold the screen to see your role, and let go to hide it. As each person locks in a choice, a window lights up in the city behind, without showing what they picked. Then a street lamp flickers, and everyone finds out together.

<figure class="content-figure">
<video controls muted playsinline preload="metadata" poster="/media/opus-5-6/resistance-poster.jpg" style="max-width: min(100%, 22rem); margin-inline: auto" aria-label="The Resistance on a phone: holding the screen to see a role, two players choosing in secret, and the result of the mission">
  <source src="/media/opus-5-6/resistance.mp4" type="video/mp4">
  <a href="/media/opus-5-6/resistance.mp4">Watch The Resistance being played</a>.
</video>
<figcaption>Holding to see a role, choosing in secret, and the result.</figcaption>
</figure>

I didn't give Opus the rules or a spec. I only described the outcome I wanted, which was a companion app for playing the game in person. It did its own research from there, checking the team sizes against two published rulebooks. Later, it looked up three expansion packs and built those too.

There was one surprise. Opus 5.6 wouldn't use The Resistance's name or roles, and made up its own. It told me it had made "an original game", but not why. I had to ask, then dig through its reasoning trace to see how it decided:

> I'll build an original game with its own name and look, since the game rules themselves can't be copyrighted. I'll state that up front and give it its own characters and role names instead of Avalon's or The Resistance's terms.

It didn't want to copy the published game's wording, which is a fair reason. But it settled this within seconds of reading my request, and never asked what I wanted. When I questioned it, it said: "That was my call, and I should have explained it more clearly."

So I asked Opus 5.6 to keep all the wording in one separate file, then switched to the older Opus 4.6 to put the familiar names back. The game itself is the work of Don Eskridge and Indie Boards & Cards, so if you enjoy it, buy the real thing.

**What I learnt, part 1: code is now abundant, and lost things are easy to recreate.** If something is well defined, like a board game, you almost don't need a spec. The agent can look up the rules, study what is left of the original, and "reverse engineer" the rest by itself.

**What I learnt, part 2: Opus 5.6 has its own sense of what is right, and what is good for me.** It was so focused on finishing the task that it made a big decision for me and only mentioned the result. At times, that felt almost arrogant. If something looks different from what you asked for, ask why, and read the reasoning trace if you can.

## Opus 5.6 is my new standard

For me, Opus 5.6 is clearly the new standard, and the biggest jump is visual. Anthropic says it improved [vision, spatial awareness and front-end work](https://www.anthropic.com/news/claude-opus-5-6). My guess is that it was trained on a lot more visual content, because the quality of what it can draw in plain code is so high. The radio, the dotted pictures and the 写写 landscape all came from the same model, and they look nothing alike.

I haven't even tested 3D. Other people have, and are going much further than I did:

- **Unreal Engine:** a [horror game](https://www.youtube.com/watch?v=ITE6gkPVJYI), and an [open world with 779 characters](https://ascii.jp/en/elem/000/004/463/4463270/), which its makers say took eight hours.
- **3D in the browser:** a [short film](https://github.com/RezAIT00/agent-demos/tree/main/prompts/creates-everything) running on a graphics engine that Opus wrote from scratch, and [a collection of playable games](https://vibegamer.io/model/claude-opus-5-6-games).
- **C++:** a [New York driving game](https://x.com/bijanbowen/status/2135418218961354909) in a single file of 75,000 lines, and [a ray tracer and water simulation](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/).

The new standard comes with a caveat: you have to deal with how much it wants to finish the task. It feels like working with a very smart colleague who doesn't ask for help. When they come back, the work is impressive, but it might not be what you wanted. In all three tests, knowing what to turn down, what to bring back and what to question was still my job.

You can try the results yourself. The radio is [right here on the homepage](/), and [写写 is live](https://xiexie.web.app), with Momo back to telling jokes.

## One more thing: clear out your old prompts

If you are moving to a newer model, look at your old instructions too. I asked Opus 5.6 to review the `AGENTS.md` file in [PromptPal](/projects/promptpal), the AI app I built at work. This file tells coding agents how to behave, and I suspected that much of it was outdated.

Opus agreed. So many rules were marked `MUST` that "none stands out", and it warned that newer models take rules like these very literally. We cut the file from 165 lines to 36.

![The shape of PromptPal's instruction file, from 165 lines with many marked MUST to 36 lines with none](./promptpal-agents-before-after.png "Each bar is a line in PromptPal's AGENTS.md. The red ones said MUST.")

Anthropic's own advice points the same way. Its [prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) suggests replacing "CRITICAL: You MUST use this tool when..." with a plain "Use this tool when...", and its [tips for Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/) say to check your `CLAUDE.md` for old writing rules.

I haven't measured whether agents work better with the shorter file. But instructions written for an older model's weaknesses can hold a newer one back, so they are worth reviewing each time you switch.
