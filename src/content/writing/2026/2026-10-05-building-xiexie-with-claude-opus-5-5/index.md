---
slug: building-without-a-spec-xiexie-opus-5-5
title: Building without a spec: notes from making 写写 with Opus 5.5
date: 2026-10-05
excerpt: I wanted somewhere to practise Chinese handwriting again. Building 写写 with Claude Opus 5.5 made me rethink how software gets shaped—from specs and mockups to testing and taste.
tags: [ai, agentic-coding, product, learning, applied-ai, homegrown]
status: published
category: AI in practice
---

Writing Chinese has always been difficult for me, even though I did relatively well in Chinese exams at school. I can speak it, but reading takes more effort, and writing is where I really struggle.

My parents are from China, and I have a very Chinese-sounding, two-word full name: “Lin Jin”. You might expect my Chinese to be better than it is, and so did many people I met. I wanted somewhere to practise, starting again with characters I learnt in primary school. That was how [写写 Xiě Xiě](/projects/xiexie) began.

With models like [Claude Opus 5.5](https://www.anthropic.com/claude-opus-5-5) and [GPT 6 Astra](https://openai.com/index/gpt-6-astra/), building something like this feels different from the usual software playbook. I did not start with Figma screens, a written spec, or a formal test plan. I started with a rough idea and talked it through as we went, while the model handled more of the building, testing, and checking. It made small, niche tools feel within reach—and left me questioning a few assumptions about how we build products.

## It started with wanting somewhere to practise

My [first prompt in Claude Artifacts](https://claude.ai/share/a275cbc9-9cd3-434b-80c9-196e3e572d14) began:

> I want a web app (for learning, a bit light, a bit whimsical, a bit fun) for practicing how to write Chinese characters.

I explained that I was a Singaporean who had learnt Chinese in school but had forgotten how to write many characters. The app would show an English meaning and pinyin, and I would try to write the character from memory.

I suggested using Singapore school levels as a starting point. For storage, I asked for progress to be saved in the browser first, with Firebase login and storage to come later.

What surprised me was how quickly Claude found and assembled the resources it needed. I had described what I wanted to do, without telling it which handwriting library to use or how to put the app together. It came back with something I could actually play with: a handwriting grid, stroke checking, hints, animations, grading, and spaced review. It also gave the app an ink-drop mascot called Momo.

The word list was one of the first things I asked about. Claude said its initial selection was its own, rather than an official MOE list, so I asked it to research more grounded sources before changing the code. Very quickly, it found sources for the official MOE 欢乐伙伴 character lists, along with China's list of 3,500 everyday characters. We used these to expand the coverage, with the MOE lists as the basis for primary levels and the remaining characters from China's list grouped by frequency for secondary levels. Building the interface had taken minutes; making sure the curriculum was actually grounded took a bit of digging.

<figure class="content-figure" style="width: 100%; max-width: 535px; margin: 2rem auto; transform: none;">

[![The archived HTML prototype with level selection, tracing and strict-order toggles, and XP](./prototype.jpg)](https://claude.ai/artifact/RRJJgdgUbh4Dpvwg823Lf2)

<figcaption>The standalone HTML prototype Claude created.</figcaption>
</figure>

## Then I sent the link to other people

The [prototype Claude created in Artifacts](https://claude.ai/artifact/RRJJgdgUbh4Dpvwg823Lf2) used [Hanzi Writer](https://hanziwriter.org), an open-source JavaScript library that animates Chinese characters and checks each stroke as people practise writing them. It was excellent at guiding someone through a character. The app expected users to write one stroke at a time, in textbook order.

<figure class="content-figure" style="width: 100%; max-width: 360px; margin: 2rem auto; transform: none;">

![字 drawn one stroke at a time in textbook order](./stroke-by-stroke.gif)

<figcaption>How the app expected users to write 字: one stroke at a time, in textbook order, with no joined strokes.</figcaption>
</figure>

Instead of sketching flows in Figma, I shared the working Artifact link for guerrilla testing. That mattered almost immediately. A static screen would not have shown me how people actually write on glass; watching them use a live canvas did. Many wanted to write quickly. They were less concerned with textbook stroke order: they joined strokes together, wrote in a different sequence, and expected a recognisable character to count. Checking each stroke got in the way of how they wanted to practise.

<figure class="content-figure" style="width: 100%; max-width: 360px; margin: 2rem auto; transform: none;">

![A looping animation of 字 written with four joined-up pen strokes](./joined-handwriting.gif)

<figcaption>How a user wrote 字 during testing, with several strokes joined together.</figcaption>
</figure>

With that feedback in mind, I brought the prototype into Claude Code to continue developing it into an app I could keep using and share with others.

## Could it let us write a little more naturally?

I asked Claude about handwriting tools that could accept much more cursive writing (e.g. [Pleco Chinese Dictionary](https://www.pleco.com/)), and whether it could build something similar for 写写. One helpful observation was that our app already knew which character the learner was supposed to write. That made the problem more manageable than recognising any character someone might enter.

Claude proceeded to write a custom checker for this "relaxed" writing mode, which looks at the finished character and allows strokes in any order or direction, including joined strokes. I supplied handwriting samples, and we worked through the cases where it rejected writing that looked right to me, or accepted a character before I had finished it.

I could bring a screenshot and ask, “Why doesn't this match?” Claude would investigate the checker and try fixes. I found that quite remarkable, even when I needed help understanding the explanation.

## It even made handwriting samples to test with

I was also surprised by how much handwriting test data Claude could create. My own samples covered only a few cases. Claude generated many simulated variations, including distorted strokes, joined-up writing, and characters with a stroke left out. We could then see how a proposed change behaved across a wider set of examples.

![Four renderings of 字 showing reference strokes, a joined-up phone trace, simulated wobble, and a missing stroke](./handwriting-samples.png "Examples of the simulated character handwriting test data, generated by Opus 5.5.")

We wanted the app to accept messy handwriting, but still notice when someone had forgotten a stroke. To test that, Claude created joined-up versions of 40 characters, then versions with a stroke missing. We could try a change against both sets and see whether it made the checker more forgiving without also letting unfinished characters pass.

I had expected Opus 5.5 to help write the code. What I didn't expect was how much it could help with creating the "visual" material needed to test that code, running experiments, and revising an approach when the results were poor. Opus 5.5 also reached for test-driven development by default. Oddly, watching it generate edge cases and run its own checks gave me a different kind of assurance than a manual QA checklist ever has—I could focus on the behaviour I wanted without spelling out every test case.

Of course, those samples were still simulated. They helped us investigate particular problems, but I kept coming back to the app and trying it myself. How it felt to write on the pad mattered too.

## How forgiving should a practice app be?

I wanted people to feel encouraged to keep practising and able to trust the feedback. Yet, around the same time, I noticed that relaxed mode was giving out 优, or “perfect”, a little too easily. A borderline attempt could pass and get the same reward as a clean one.

That did not feel quite right to me. We tightened what counted as a clean pass and revisited the mastery threshold. I also asked for practice attempts to stay out of mastery statistics, since someone might have just seen the character before writing it.

Claude could explain the trade-offs and implement the rules, but it could not decide what “perfect” or “mastered” ought to feel like. I only noticed the frustration of a false rejection—and the unease of an undeserved “perfect”—by using the app myself. Those are not specs I could have written upfront.

## Making it easier to come back and practise

Alongside the handwriting work, there were all the everyday things that would make 写写 easier to keep using and sharing: syncing progress across devices, better mobile support, and installation on a phone as an app.

I liked being able to move between questions about the experience and questions about the implementation. If someone practised on a new device and then signed in, what should happen to the progress they had just made? We could talk through that situation, consider the conflicts, and then work on the code that handled it.

There was also plenty of taking things away from the original prototype. I removed the concept of XP, the tracing option, and some text that made the screens feel busy. When adding features costs almost nothing, restraint becomes the real work. I still had to use the app and decide what deserved to stay.

Its browser use impressed me too. It could open a browser to verify its work, run practice rounds in both modes, and check layouts at different widths. Screenshots gave us something concrete to discuss when wrapping or spacing looked wrong.

![Onboarding offers animated examples of 起 in stroke-by-stroke and relaxed writing modes](./onboarding.png "The onboarding screen, shown here in a fresh render. Opus 5.5 took screenshots like this to check its work, make adjustments, and share the result with me for review.")

## Then I wondered if it could make a video

I had seen people online talking about [the videos Opus 5.5 could make](https://www.reddit.com/r/singularity/comments/1worlfs/opus_55_is_insane_at_making_videos/), and I wanted to try it for myself. So, I attempted to create a promotional video for 写写, built entirely in HTML using Opus 5.5.

Once again, I was surprised by how far it got. The video used the same handwriting grids, character strokes, cards, and Momo that appeared in the app. The animation ran in a browser page and was then rendered into an MP4. We ended up with a 60fps version with music:

<figure class="content-figure">
<video controls playsinline preload="metadata" poster="/media/xiexie/xiexie-poster.png" aria-label="写写 demo reel built using HTML">
  <source src="/media/xiexie/xiexie-reel.mp4" type="video/mp4">
  <a href="/media/xiexie/xiexie-reel.mp4">Watch the 写写 demo reel</a>.
</video>
</figure>

It's interesting to "edit" a video that is made in HTML. I could point to a "timestamp" and ask for edits (e.g. for the card to flip a little more slowly, give the review timeline more space, or stop a jumping card from bumping into the words above it). At one point, I questioned whether a dramatic 3D breakdown of the interface really helped explain the app. With each refinement request, Opus 5.5 kept going, producing version after version for my review.

I tried it out of curiosity about the hype, and walked away with a usable demo reel—and a quiet jolt at how far a "text-based" model can now reach into visual craft.

## Taking a step back to review the code

After many small changes, I started to wonder whether the code was getting messy. I asked Opus 5.5 to review the app, and it found that much of the complexity had collected in the practice screen. Handwriting checks, grading, timers, and layout behaviour were all being handled together.

We worked through the review bit by bit, moving responsibilities into smaller pieces, removing unused code, and adding tests around the more complicated decisions. Opus 5.5 then tried the practice flows in the browser to check that the refactoring still behaved as expected.

We had also modified Hanzi Writer to make stroke-by-stroke mode more forgiving about where a stroke landed (from another round of user testing), while still checking its order and direction. Those changes went into the library itself, so I asked Claude to keep an original copy and clearly mark our patches. That would make it easier to understand what we had changed and restore the original behaviour if needed.

## What building this made me rethink

I started 写写 wanting a small tool for myself, and walked away with more questions about how software gets made when AI is in the loop.

* **Is writing specs upfront still the right starting point?** Spec-driven workflows make sense when the problem is already well understood. Here, almost every meaningful decision—from MOE word lists to cursive matching to what counts as "perfect"—came from discovery and refinement along the way. Writing a detailed spec at the start would mostly have locked in my early guesses.
* **Prototyping early beats staring at screens.** Static mockups in Figma can test layout and copy, but they cannot tell you how a handwriting pad feels when someone rushes a character. When a working prototype takes minutes to spin up, putting something real in front of users early feels like a better default than polishing static screens.
* **Some things only show up when you feel them.** You cannot easily describe "an undeserved perfect" or "a slightly too strict stroke checker" in a ticket. You notice it in use, then work backwards to define the rule.
* **What does QA mean now?** Between test-driven development, 40 synthetic handwriting edge cases, and an agent clicking through the app in a real browser, I felt surprisingly assured—in some ways more assured than after a round of manual QA. Yet those checks still could not tell me whether the app *felt* right. Perhaps agentic testing takes over verification, while human testing narrows in on judgement and feel.
* **Intention and research become the bottleneck.** When engineering slows down less, the hard part is no longer getting something built. It is knowing what is worth building, verifying the underlying domain (like finding the right curriculum), and having the discipline to remove features the model added too eagerly.

None of this means process disappears—especially on larger teams or higher-stakes systems. Still, building 写写 made me wonder how much of our usual software lifecycle was designed around a world where writing code was the most expensive step.

For now, I have some Chinese handwriting to practise. If yours is a little rusty too, [give 写写 a try](https://xiexie.web.app).
