---
slug: gladden
name: Gladden
thread: homegrown
year: 2026
status: active
intent: A small daily journal for three things you are grateful for and the time you spend meditating.
stack: [JavaScript, HTML, CSS, Firebase, Firestore, PWA]
links: [Open Gladden::https://gladden.web.app, GitHub::https://github.com/jinnotgin/three-good-things]
images: [./gladden-today.png::Gladden Today page with three sample gratitude entries and a meditation session counter., ./gladden-looking-back.png::Gladden Looking back page showing sample streaks and a month calendar with a flower on each completed day.]
---

## Why it existed

I sometimes find it hard to feel grateful. Listing what I'm grateful for helps, so I wanted somewhere to do it every day.

Meditation is in there too. It has been immensely helpful to me in the past, but I don't always keep it up, and I wanted to get back to it.

Gladden puts both on one small page, with something to look back on.

## What was built

Each day has three lines for what you are grateful for. Below them, you tap once for every 10 minutes you meditated.

**Looking back** shows a month at a time, with your streaks and every past entry. If you missed yesterday, you can still fill it in.

Gladden installs on a phone or desktop like an app, and it keeps working offline. You sign in with Google so your entries follow you between devices. They are stored in Firebase, under rules that limit each account to its own entries.

## Keeping it small

Claude Opus 5 produced the first version. It is plain HTML, CSS and JavaScript, with no framework and no build step, and Firebase handles sign-in and storage.

It also waits before asking you to install it. The prompt appears after you finish the day's three lines, log a session, or come back for a third visit. If you say no, it leaves you alone for two weeks.

To start a page of your own, [open Gladden](https://gladden.web.app).
