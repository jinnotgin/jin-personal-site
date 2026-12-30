---
name: Jin Personal Site
description: A receiver for Jin's work. Projects come out of static as halftone pictures; writing stays quiet on paper.
colors:
  paper: "oklch(0.968 0.013 95)"
  paper-raised: "oklch(0.948 0.017 118)"
  sage: "oklch(0.922 0.022 135)"
  sage-deep: "oklch(0.886 0.026 138)"
  hairline: "oklch(0.852 0.02 132)"
  ink: "oklch(0.3 0.022 155)"
  ink-soft: "oklch(0.452 0.021 154)"
  ink-faint: "oklch(0.572 0.019 150)"
  moss: "oklch(0.52 0.087 150)"
  moss-deep: "oklch(0.424 0.078 152)"
  forest: "oklch(0.302 0.038 158)"
  forest-ink: "oklch(0.93 0.016 100)"
  forest-soft: "oklch(0.74 0.03 130)"
  river: "oklch(0.52 0.078 222)"
  river-deep: "oklch(0.438 0.072 224)"
  signal: "oklch(0.7 0.088 122)"
  clay: "oklch(0.582 0.082 52)"
  home-bg: "#1d3a2c"
  home-ink: "#e8f0d6"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.4rem, 1.6rem + 7.4vw, 8.5rem)"
    fontWeight: 800
    fontStretch: "75%"
    lineHeight: 0.9
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Bricolage Grotesque, Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.4rem + 2vw, 3.3rem)"
    fontWeight: 800
    fontStretch: "75%"
    lineHeight: 0.98
    letterSpacing: "-0.02em"
  interface:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 400
    lineHeight: 1.62
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.04rem, 1rem + 0.2vw, 1.16rem)"
    fontWeight: 400
    lineHeight: 1.74
spacing:
  gutter: "clamp(1.25rem, 4vw, 3.5rem)"
---

# Design System: Jin Personal Site

Visual tokens, surfaces, motion, and component behaviour. For audience, positioning, and content strategy, see [PRODUCT.md](PRODUCT.md).

## 1. Overview

**Creative North Star: "The Receiver"**

The site takes Jin's own line literally: *I track early signals, then build to understand them.* The homepage is a radio dial running from 2012 to now. Between stations there is static; on a station, a project resolves into a moving halftone picture and the page takes that project's two colours. Writing is the opposite: warm paper, quiet greens, nothing moving.

**Key files**

- `src/data/tones.ts` — One ground/ink pair per project, plus `HOME_TONE` and `PAPER_TONE`. Pairs must reach 4.5:1 (`tuner.test.ts`).
- `src/lib/signalArt.ts` — One small moving drawing per project, showing what it does. **Every new project needs a tone and a drawing**; unit tests fail without both.
- `src/lib/homeArt.ts` — The kite at "Now", laid out against the page rather than in a square.
- `src/lib/halftone.ts` — The WebGL shader that turns drawings into halftone dots and mixes in static.
- `src/components/SignalPortrait.vue`, `src/lib/signalPortrait.ts`, `src/lib/revealLoop.ts` — Jin's portrait on Journey: the picture, the dots that grow into the photo, and when they do.
- `src/lib/stampRenderer.ts` — Shared single WebGL context for small stamps across the site.
- `src/components/SignalReceiver.vue`, `ProjectStrip.vue` & `SignalStamp.vue` — The homepage dial, the strip that replaces it on phones, and the reusable stamp component.
- `src/lib/chrome.ts`, `src/lib/pageSwap.ts`, `src/composables/useHeaderOver.ts` — Keep the header in step with the active surface, easing to paper on scroll and holding colours across route swaps until the incoming page is ready.

## 2. Colors

Every surface belongs to one of two worlds. Pure white and pure black are never used, and every foreground/background pair must meet at least 4.5:1 contrast.

### Signal surfaces

Used for the homepage dial, project headers and tiles, the Tools picture panel, Contact, 404, and the footer.

- **Strictly two colours:** one ground and one ink (the phone homepage's strip shows each project in its own pair). Text, dots, rules, and buttons all use the ink—no tints, no third colour. Hierarchy comes from size and weight.
- **Project pairs:** Each project owns a pair in `src/data/tones.ts`, drawn from how the project itself looks where possible.
- **Jin's pair:** `home-bg` (`#1d3a2c`) and `home-ink` (`#e8f0d6`), used at the "Now" end of the dial, on Contact/404/footer, and in the mobile full-screen menu.
- **Shelf spines:** Use the same two-colour rule, defined in `ShelfView.vue`.

### Reading surfaces

Used for articles, the writing index, project write-ups, Tools, and Journey. Warm paper ground (`paper`) with green-tinted ink (`ink`).

- **Moss (`moss`, `moss-deep`):** Structure—list markers, quotes, focus outlines, active timeline bars, categories.
- **River (`river`, `river-deep`):** Followable links only. Never decorative.
- **Sage (`sage`, `sage-deep`):** Quiet fill for inline code, tags, hover states, and inactive timeline years.
- **Forest (`forest`, `forest-ink`):** Ground and text for code blocks and the skip link.
- **Clay (`clay`):** An occasional warm accent (e.g. archived status dot), never a brand colour.

## 3. Typography

- **Display (`.display`, `.page-head h1`):** Bricolage Grotesque at its narrowest and heaviest (`weight: 800`, `stretch: 75%`). Used for page titles, project names, and section headings.
- **Title:** Bricolage Grotesque, smaller, for post titles, role headings, and Shelf spines.
- **Interface (`--font-sans`):** Barlow, for navigation, buttons, labels, metadata, and intro copy.
- **Body (`--font-reading`):** Hanken Grotesk, for long-form reading in `.prose` and Journey summaries.
- **Notes (`.note-serif`):** Source Serif 4 italic, reserved for Jin's own reflective notes—article excerpts, blockquotes, and Shelf notes.
- **Code:** System monospace for code only; never used as shorthand for "technical".

Labels use plain sentence case. Article metadata, post-pager directions, and prose table headers are the only places that keep small tracked capitals.

## 4. Elevation, Surfaces, and Motion

- **Flat signal surfaces:** Square corners, 2px rules, and edge-to-edge colour blocks with no gaps, drop shadows, or cards.
- **Quiet reading surfaces:** 1px hairlines and small corner radii (`3px`–`10px`) on code blocks and media frames.
- **No glass, blur panels, or decorative gradients.** (Only subtle paper grain, loading sheen, and the footer's halftone dot transition use CSS gradients.)
- **Motion comes from the signal:** Static clearing or a project drawing moving. Avoid separate entrance animations.
- **Eased colour changes:** Colour transitions are eased so sweeping the dial or scrolling past a header never strobes the page.
- **Graceful fallbacks:** With `prefers-reduced-motion: reduce`, pictures render as stills (`STILL_TIME`) and stations change immediately. Without WebGL, surfaces remain flat colour and text. No information may exist only in a picture.

## 5. Components

### The Dial

The homepage receiver (`SignalReceiver.vue`) is a horizontal slider with one stop per project, oldest (2012) to newest, ending on Jin at "Now".

- **Desktop scale:** Thick marks indicate projects with a live public app; four fine ticks sit between each pair of stations. Controls include Scan, Previous/Next arrows, and Sound (off until requested).
- **Phone layout (`≤ 759px`):** A strip of small project pictures (`ProjectStrip.vue`), newest first, replaces the dial and its buttons. The thick line stays put and the pictures slide over it. Tap a picture to go to it, or pull the strip to tune through several. Below the readout text, static clears edge-to-edge so the text and strip sit on clean colour.
- **Start again (phones):** After the oldest picture, a replay icon and "Start again" sit on the empty ground, with no box, so they never look like another project or compete with "Why I built it". They are not a stop on the strip. The icon turns once on arriving. Tapping it runs the strip back to now in under two seconds, with static above it and the years counting up; only the kite tunes in, so the page never flashes through every colour. Reduced motion goes straight there.
- **Pulling past the end (phones):** Pulling on past the oldest project, on the picture or the strip, also starts again. The thick line stretches to the far side as the arrow turns once round; then the icon fills in, the words say "Let go", and letting go springs the strip back: off at full speed, then slowing, where a tap gathers speed first. Letting go sooner, or sliding back, does nothing. It only counts for a finger that goes down once the strip has been still at the oldest project for a quarter of a second, so the swipe that arrives there never sets it off.
- **Swiping on phones:** Swiping left goes back in time, the way the strip runs. The picture and words move with the finger while the signal breaks up, and the strip moves in step with them, one picture per project; halfway, in the static, the next project takes over and comes in from the other side.
- **Scrolling & discovery:** Vertical swipes always scroll the page, and the receiver fills the screen under the header. Until the dial is used, it periodically slips slightly toward the latest project and back while keeping the headline steady. On phones the strip slips a little too, but the picture only loosens and does not slide, so the next project is not given away. A full scan never starts on its own.
- **Controls & wrapping:** Supports drag, picture swipe, arrow/Page/Home/End keys, step buttons, and Scan (5 seconds per station; pauses while the readout is hovered or focused). Step buttons, Scan, and (on wider screens) swipes wrap around the ends; on phones a swipe past an end moves the words and the strip a little, together, and they spring back; dragging past an end stretches the knob and springs back; arrow keys stop at the ends.

### The Kite

At "Now" the picture is a small person flying a large two-tone kite: you cannot see the wind, so you build something that shows it to you. It replaced a halftone portrait, which felt like a memorial against the dark ground.

- **Poster-simple:** One person, one string, one kite. No ground line, scenery, or face.
- **Desktop:** The flyer stands 24px above the knob at "Now", facing left, with the kite up and to the left.
- **Phone:** The flyer stands 15px above the readout at the left, with the kite at the top right.
- **Tied to the dial:** The kite sways and the flyer leans as the needle leaves "Now", including during the idle slip, then both break into static. The flyer's feet stay put, and nothing moves while the dial is at rest.

### Pictures

Every drawing in `src/lib/signalArt.ts` depicts what the project does rather than a generic icon, and must read clearly both at full size and at ~30 dots across.

- Use the `coarse` flag (active below 56 dots across) when a drawing needs a bolder, simplified version at thumbnail sizes, preserving the same idea and composition.
- Pictures animate when they are the subject of the page or hovered/focused; otherwise they stay still.
- On the dial, each picture starts from `t = 0` once static clears, so every drawing should make sense from its opening frame.

### Site Icon

The heartbeat: a flat line that dips and then spikes, with the dip and the rise drawing a J, in Jin's own colour pair.

- **Tab icon (`public/favicon.svg`, `public/favicon.ico`):** A 4-unit line on a 32-unit canvas, with every straight edge on an even coordinate so it stays sharp at 16px. Rebuild `.ico` via `node scripts/build-ico.mjs`.
- **Phone icon (`public/apple-touch-icon.png`):** The same drawing at 180px with square corners, since phones round them.

### Buttons and Focus

- Square buttons with a 2px border in the ink colour; the primary action is filled with ink, and hover swaps ground and ink.
- Focus rings are a 2px outline (`moss` on paper, current ink elsewhere).
- Interactive touch targets are at least 44px.

### Navigation

- **Desktop:** A short dial—fine ticks along the bottom edge and a vertical needle under the active page.
- **Phone (`≤ 720px`):** Single 52px row with no ticks (so a page's own dial or timeline is the only ruler on screen) and an underline on the current page. Shows "Jin", **Writing**, **Projects**, a third slot (**Tools**, or the active page if it would otherwise be hidden), and **More**.
- **Full-screen menu:** Tapping "More" opens a `<dialog>` listing all six pages in fixed order in Jin's own colour pair, with a dot beside the current page and "Close" in place of "More". Locks background scroll, closes on Escape/Close/route change, and stays open until the incoming page is rendered.
- **Dynamic chrome:** Clicking "Jin" returns the homepage dial to "Now". The header wears the surface colours underneath it: on Home and Project Detail it eases to paper once the hero/title block scrolls past, and `pageSwap.ts` holds colours across navigations so the header and page swap in one frame.

### Project Wall

`/projects` is a 4-column (2-column on phones) wall of edge-to-edge coloured tiles in three sizes, newest first, filterable by thread (`?thread=signals`). Tiles animate on hover or focus. Sizes are tuned by hand to pack cleanly; update `BIG` and `WIDE` in `src/views/ProjectListView.vue` when adding a project. On a filtered wall the newest projects grow to fill any short row (`src/lib/projectWall.ts`), so colour always runs edge to edge.

### Thread Trails

The homepage's closing list (`ThreadTrails.vue`) shows every project under its thread as a flush row of small, unlabelled two-colour tiles. Pointing at or focusing a tile enlarges it, moves its picture, and shows the project's name, year and one-line intent under the tiles, in place of the related links. Phones and tablets have nothing to point with, so each project is a row with its picture, name and intent; a thread shows its three newest there, then a link to the rest.

### Project Detail

`/projects/:slug` opens with a two-colour title block carrying the thread, date, display title, one-line intent, actions (app launch + GitHub, or status), and a live halftone picture.

- The title block scales with viewport height—`min(clamp(30rem, 64svh, 44rem), calc(100svh - var(--header-height)))`—so screenshots peek above the fold on 1080p screens while staying capped at 704px on tall monitors.
- The write-up sits on warm paper below, followed by metadata, same-thread links, and edge-to-edge **Older / Newer** dial neighbour blocks flush with the footer.

### Tools Page

`/tools` is a visitor-framed launcher: *"I want to…"* followed by one large display line per public app. The page and header stay on paper; colour lives only in the picture panel, where a screenshot sits inset on the app's ground colour. On desktop, hovering or focusing an item wipes its panel into a sticky stage beside the list and dims the other items; on narrow screens (`≤ 860px`), each app has its own panel above its words. Apps live in `src/data/apps.ts` and each requires a matching active project, an icon, and a screenshot (`apps.test.ts`).

### Journey

`/journey` lists career roles newest-first from 2011, closing on ongoing personal projects ("All along").

- A small square portrait sits above the headline (168px, or 128px on phones). It rests as a halftone; every five seconds or so, part of the colour photo grows out of the dots from a random spot and fades again. Pressing and holding spreads the whole photo from the finger; letting go shrinks it back, and the glimpses carry on. It never turns into the full photo by itself. The loop stops off screen and with reduced motion, and without WebGL the photo shows by itself.
- A scale of the years stays pinned beneath the header, with a moss bar highlighting the role currently in view.
- Clicking any year jumps smoothly to its role; years without a job route to the nearest role (`src/lib/timeline.ts`).
- Personal projects alongside jobs have their own `∞` button at the right end of the scale.
- On phones (`≤ 760px`), the pinned timeline slims down so the header and timeline read as one compact bar while keeping 44px tap targets.

### Lost Pages

- **404 (`NotFoundView.vue`, `src/lib/lostKite.ts`):** The homepage's kite after its string has snapped. It drifts well away and keeps bobbing, while the flyer is left holding the end. There is no static, and one button leads home. The flyer stands where the footer's dots begin; on phones, on the headline. Unknown post and project addresses show the same page.
- **A project that didn't load:** Its own title block, colours and name, with its picture caught in a weak signal. Trying again drops it into static, and a successful load clears it.
- **A post or list that didn't load:** Words and a button on paper. Nothing moves.
- `LoadFailed.vue` holds the message and button for all of these. It tries again by itself when the connection returns.

### Shelf

`/shelf` renders books, people, and ideas as a row of coloured vertical spines that expand horizontally to reveal Jin's italic serif note and link. On narrow screens (`≤ 900px`), the spines stack horizontally and open downward.

### Long-Form Prose

Articles keep a 65–75ch reading measure (`shell--reading`), generous line height (`1.74`), hairline-separated `h2` sections, moss list markers, river links, serif italic blockquotes, and forest code blocks. Nothing on an article page moves.

## 6. Do's and Don'ts

### Do

- Lead with plain credibility and let projects and writing carry the detail.
- Let visitors understand who Jin is before asking them to interact with anything.
- Give every new project a colour pair (`tones.ts`) and a drawing (`signalArt.ts`).
- Keep status and categories readable without relying on colour.
- Keep reading pages calm.

### Don't

- Don't build generic portfolio heroes, resume templates, or LinkedIn cards.
- Don't use inflated AI/innovation copy, neon AI motifs, or hacker styling.
- Don't flatten every project tile to the same size and weight.
- Don't add radio or static effects that say nothing about the work.
- Don't introduce a third colour onto a signal surface.
