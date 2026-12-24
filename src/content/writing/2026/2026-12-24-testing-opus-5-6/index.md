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

Anthropic finally [launched Claude Opus 5.6](https://www.anthropic.com/news/claude-opus-5-6) (and Sonnet 5.6) on 21 December 2026, just a few days before Christmas. As a little Christmas bonus, Anthropic also offered up to **2x the usual usage limits** on eligible paid plans until 3 January.

That gave me a good excuse to try something a little different. Earlier this month, I wrote about [modernising Now In Singapore with GPT 6.3 Astra](/writing/modernising-now-in-singapore-gpt-6-3-astra) and [getting Gemini 4 Neon to work on a couple of performance bottlenecks](/writing/performance-hill-climbing-gemini-4-neon). With Opus 5.6, I was particularly curious about the creative side of building software. If I left the design decisions largely up to it, what would it come up with?

I spent the next three days testing Opus 5.6 on three of my own projects.

| Test                                            | What I wanted to find out                      |
| ----------------------------------------------- | ---------------------------------------------- |
| Redesign this website                           | Can it come up with an original idea?          |
| Redesign 写写, my handwriting game              | Can it make something simpler and keep it fun? |
| Rebuild my app for The Resistance, a board game | Can it work from very little?                  |

In all three cases, I gave Opus 5.6 considerable freedom to decide how to get there. Perhaps a little too much...

## Test 1: Giving Opus 5.6 creative liberty to redesign my website

I last redesigned this website in May, using Claude Opus 4.7 and [a design skill called Impeccable](/writing/code-first-design-ai-dlc-claude-design). I was quite happy with how it turned out, although it took several rounds of prompting and refinement to get there.

This time I didn't use a design skill. I deliberately kept my prompt short and open-ended:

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

Opus 5.6 extended the same visual language across the rest of the site, leaving all my existing articles untouched.

![The projects page, a wall of brightly coloured tiles with a dotted picture for each project](./site-projects-page.png 'The projects page. Each picture moves when you point at it.')

### What I had to dial back

If anything, the first iteration was a little too visually loud. Most of my subsequent prompts were about toning things down.

- The portrait had a glowing moon behind it. I removed it.
- The introduction was cramped, and some of the text wasn't needed.
- The timeline of my career had too many lines and too much text on a phone. You also had to drag it, so I changed it to clicking a year.

In total, it took about **four hours** to go from my first prompt to shipping the redesigned website. 😳

**What I learnt about creative direction**

Of the three experiments, this was the one that impressed me the most. Just ten days earlier, I'd written about [how GPT 6.3 Astra drew 13 custom SVG illustrations for Now In Singapore](/writing/modernising-now-in-singapore-gpt-6-3-astra). Opus 5.6 went one step further. What struck me was how bold and fresh the whole site felt. Even the custom halftone animations for my 22 projects were unlike anything I'd had on the site before.

Even if I had come up with the radio concept myself, I wouldn't have had the design and animation skills to pull it off.

## Test 2: How much of 写写 could I strip away?

[写写 Xiě Xiě](/projects/xiexie) is my Chinese handwriting game, with an ink drop mascot called Momo. I [built it with Opus 5.5](/writing/building-without-a-spec-xiexie-opus-5-5) in October 2026. Less than three months later, the interface was already starting to feel a little dated, with too many elements competing for space on the screen. Having seen what Opus 5.6 could do with this website, I was quite happy to give it the same freedom with 写写. I even told it:

> Don't have risk aversion or loss aversion, you can delete code that needs to go to reach a better design.

I was so focused on decluttering the home screen that I hadn't given much thought to what I wanted to keep. (What could possibly go wrong?)

![Three versions of the 写写 home screen: the busy original, a sparse grey landscape, and the current colourful one](./xiexie-three-versions.png '写写 originally, after the redesign, and after my input.')

The new layout had a lot more breathing room, although I now had trouble finding my level and where to sign in. What bothered me most when I tried it was how little personality Momo had left.

I pointed this out and Opus 5.6 had another go at writing Momo's lines. One of the originals was _"No 听写 marks today. Just you, me and some strokes."_ If you grew up in Singapore doing 听写 (Chinese spelling tests) in primary school, you can probably appreciate why I liked that line.

After the first fix, I got _"Calm water today. Good for writing."_ 🤦

I was a little disappointed. I missed the feeling that Momo had sat through the same spelling tests I had.

![Momo's lines in the original app, after the first attempt to fix it, and after my input](./momo-lines.png 'What Momo originally said, what was left after the first fix, and what came back after my input.')

It was only after I asked Opus 5.6 to compare the two versions that it recognised what had been lost in the redesign. The original jokes resonated with people like me, adults trying to remember how to write Chinese characters we had long forgotten since primary school. So I made the call to bring them back.

The redesign did come with a lovely little addition, though. In the [new 写写](https://xiexie.web.app), the landscape behind Momo gradually comes to life as you practise.

Here's how it grows as you work your way through 240 words at Primary 1 level:

![The 写写 landscape in eight steps, from pale hills to a colourful scene with a lotus, trees, a pagoda, snow and lanterns](./xiexie-growing-landscape.png 'From a few pale hills to a landscape with trees, a pagoda and lanterns.')

**What I learnt about letting Opus 5.6 work for longer**

I found that Opus 5.6 could get a lot more done on its own, which turned out to be a double-edged sword. I suspect some of this comes from reinforcement learning (RL) aimed at getting agents to complete longer tasks independently. I liked being able to leave Opus 5.6 to get on with the work, but I also noticed it was checking in with me less often.

To be fair, I had explicitly encouraged it to delete things. What I hadn't anticipated was how much work it would have done by the time I realised we were heading in the wrong direction. I doubt I would have thought to put “retain Momo's sense of humour” in a spec. I'd have preferred Opus 5.6 to check in with me after the first iteration, though I realise that's at odds with wanting agents to work for longer without my input.

## Test 3: Rebuilding a game I wrote in 2013

In 2013, I built a web app using [jQuery Mobile](https://jquerymobile.com/) for [The Resistance](/projects/the-resistance), a board game designed by Don Eskridge where you try to figure out which of your friends are spies. With the app, my army friends and I could play whenever we felt like it, without anyone having to bring the game cards along.

Thirteen years later, I've lost the source code (I hadn't put it on GitHub back then). All I have left are some old screenshots.

So I pointed Opus 5.6 to those screenshots on the old project page and asked it to rebuild the app. **Just 22 minutes later, I had a playable version up and running.** 🤯

![The Resistance web app on an older iPhone in 2013 beside the rebuilt version on a newer iPhone in 2026](./resistance-2013-2026.png "The 2013 app, which used the board game's box art, and the 2026 version with its own.")

Granted, it's a small web app that runs on a single phone, but still, 22 minutes for a playable board game with its own look and art!

The whole game runs on a single phone, which players take turns passing around the table. This presents an interesting design challenge. How do you keep each player's identity a secret when everyone is looking at the same screen?

Opus 5.6 handled this with a simple interaction. You tap and hold on the screen to reveal your role, then release your finger to hide it before passing the phone to the next player.

I also liked the little visual touches during missions. Each vote lights up a window in the city skyline without giving away the player's choice. Once all the votes are in, a street lamp flickers and everyone finds out together whether the mission succeeded or failed.

<figure class="content-figure">
<video controls muted playsinline preload="metadata" poster="/media/opus-5-6/resistance-poster.jpg" style="max-width: min(100%, 22rem); margin-inline: auto" aria-label="The Resistance on a phone: holding the screen to see a role, two players choosing in secret, and the result of the mission">
  <source src="/media/opus-5-6/resistance.mp4" type="video/mp4">
  <a href="/media/opus-5-6/resistance.mp4">Watch The Resistance being played</a>.
</video>
<figcaption>Holding to see a role, choosing in secret, and the result. You can <a href="https://theresistance.pages.dev">play it here</a>.</figcaption>
</figure>

What you see above is the version I ended up with. The first version Opus 5.6 built had a rather interesting problem.

Opus 5.6 had gone to the trouble of cross-checking team sizes against two published rulebooks, yet it had taken the liberty of renaming the game and its characters. I'd asked for _The Resistance_ and somehow ended up with a game called _Curfew_.

![Curfew and The Resistance side by side. The Lookout became the Commander.](./resistance-role-comparison.png 'The title and one role card before and after I asked for the original names back.')

It was only when I asked why it had renamed the game that Opus 5.6 brought up copyright. When I dug through its reasoning trace, I found this entry from just seconds after it read my brief:

> I'll build an original game with its own name and look, since the game rules themselves can't be copyrighted. I'll state that up front and give it its own characters and role names instead of Avalon's or The Resistance's terms.

Opus 5.6 had gone ahead and changed the game without asking me. It simply told me what it had done and carried on.

Funnily enough, I had to turn to an older model to get the original names back. I asked Opus 5.6 to move all the wording into a single file, then switched to Opus 4.6 to look up the roles in The Resistance and match them to their counterparts in Curfew.

I certainly wasn't expecting this much _resistance_ from Opus 5.6. (Sorry, couldn't resist.)

**What I learnt:**

- **Code is becoming increasingly abundant.** In 22 minutes, Opus 5.6 rebuilt an app whose source code I had long since lost. In hindsight, a board game is quite an interesting case of [building without a spec](/writing/building-without-a-spec-xiexie-opus-5-5). The rulebook was already most of the spec.
- **Opus 5.6 has its own ideas about what's good for me.** At times, that felt almost arrogant. It had enough context to recognise that the change warranted an explanation, yet it went ahead and built the whole thing before I had a chance to weigh in.

## I haven't even tried 3D yet

Given what got me interested in Opus 5.6 in the first place, it's quite amusing that I spent all three days working in 2D. I've also been following what others have been trying with Opus 5.6, from building 3D worlds to rewriting an engine.

- **Unreal Engine:** someone is [rebuilding Constantinople as it was around 1150 AD](https://x.com/hsantanna/status/2135470192905920652), with GPT 6.3 Astra directing and Opus 5.6 as the 3D artist.
- **3D in the browser:** a [jet ski game set along the coast of Antalya, Türkiye](https://claude.ai/artifact/WkNYt3WWWHmYmSW2bU8Y1j). The [creator](https://www.reddit.com/r/ClaudeAI/comments/1yrhel0/opus_56_blew_my_mind_i_built_a_jet_ski_game_with/) even recreated the apartment blocks perched on the cliffs and the waterfall that drops into the sea.
- **Huge code rewrites:** Theo Browne had AI agents [port V8](https://github.com/t3dotgg/v8-rattle), the JavaScript engine that powers Chrome, to Rattle in just two days. (Yes, Anthropic apparently makes [programming languages](https://github.com/anthropics/rattle) now too, which is a whole other story in itself.)

## Opus 5.6 is my new standard

Opus 5.6 is now the model I reach for first when I have a fairly open-ended design problem. Anthropic [highlights improvements in vision, spatial awareness and front-end work](https://www.anthropic.com/news/claude-opus-5-6). What sold me was how often it came up with something I wouldn't have thought to ask for, like the radio dial or the landscape that grows behind Momo.

### How I use the three frontier models (as of Dec 2026)

- **Opus 5.6** is my pick for creative work, particularly prototyping, redesigning existing products and exploring visual ideas.
- **GPT 6.3 Astra** is still one of my favourites for day-to-day software engineering, particularly on enterprise products where there is less room for visual experimentation. It is very fast, can now [take audio and video as input](https://openai.com/index/introducing-gpt-6-3-astra/), and is often the model I use to orchestrate work across other agents.
- **Gemini 4 Neon** has become my workhorse for performance optimisation and other long-running engineering tasks. I also much prefer its writing style, so I often turn to it for documentation and refining UI copy.

I now run all three through [T3 Code](https://t3.codes), which brings models from different companies into one app. I can switch models in the middle of a conversation, or have one model hand work to another.

I've found it particularly useful to have one model independently review another's work. In one experiment to improve handwriting recognition in 写写, GPT 6.3 Astra spotted that Opus 5.6 had got the sample size wrong.

## Which decisions am I happy to delegate?

Working with Opus 5.6 sometimes feels like working with a very smart colleague who rarely asks for help. Half the time, I'm thinking, "Wow, I wouldn't have thought of doing that." The other half, I'm thinking, "Wait, who asked you to do that?"

I was delighted that Opus 5.6 took liberties with my website. I was a little less amused when it took the same liberties with Momo's lines, and by the time it renamed The Resistance, I was digging through its reasoning trace.

The irony is that the very thing that impressed me most about Opus 5.6 was also what frustrated me the most. I wanted it to take initiative, exercise judgement and surprise me. I just wanted it to know when to stop and ask.

I think it comes down to whether I already had something in mind. I had no idea what I wanted for my website, so almost anything was a nice surprise. With 写写 and The Resistance, there were things I wanted to keep, and I only realised it once they were gone.

I'm still figuring out how to describe that boundary. Then again, we haven't quite figured that out with human colleagues either. 🤷

---

**P.S.** When you switch to Opus 5.6 (or any newer model), please [review your existing steering files](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/), including `AGENTS.md`, `CLAUDE.md` and any `SKILL.md` files you've added. Instructions written for older models may be outdated and can hurt performance on newer ones.
