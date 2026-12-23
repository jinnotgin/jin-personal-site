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
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 400
    lineHeight: 1.62
spacing:
  gutter: "clamp(1.25rem, 4vw, 3.5rem)"
---

# Design System: Jin Personal Site

## 1. Overview

**Creative North Star: "The Receiver"**

The site takes Jin's own line literally: *I track early signals, then build to understand them.* The homepage is a radio dial that runs from 2012 to now. Between stations there is static. On a station, a project appears as a moving halftone picture, and the page takes that project's two colours. Writing is the opposite: warm paper, quiet greens, nothing moving.

**How it is built**
- `src/data/tones.ts`: one background and ink pair per project. Pairs must reach 4.5:1 (`tuner.test.ts`).
- `src/lib/signalArt.ts`: one small moving drawing per project, saying what the project does. **A new project needs a tone and a drawing**; the tests fail without them.
- `src/lib/halftone.ts`: the single shader that turns drawings into dots and mixes in static.
- `src/components/SignalReceiver.vue`: the homepage dial. `SignalStamp.vue`: the same picture at any size, anywhere else.
- `src/lib/chrome.ts`: lets the header wear the page's colours.

## 2. Colors

The site has two worlds, and each surface belongs to one of them.

**Signal surfaces** are the homepage dial, project headers and tiles, Tools, Contact, the 404 and the footer. Each uses exactly two colours: a ground and an ink. Text, dots, rules and buttons are all the ink. There are no tints and no third colour; hierarchy comes from size and weight.
- Each project owns a pair, taken from how the project itself looks where possible.
- Jin's own pair is `home-bg` and `home-ink`, the forest green at the "Now" end of the dial.
- Shelf spines use the same kind of pair, set in `ShelfView.vue`.

**Reading surfaces** are articles, the writing index, project write-ups and Journey. They sit on warm paper with green-tinted ink.
- **Moss** marks structure: list markers, quotes, focus outlines, categories.
- **River** means a link you can follow. Do not use it as decoration.
- **Sage** is a quiet fill for inline code, tags and hover.
- **Forest** is the ground for code blocks.
- **Clay** is an occasional warm note, never a brand colour.

Pure white and pure black are not used in either world. Every pair must reach 4.5:1.

## 3. Typography

- **Display** (`.display`): Bricolage Grotesque at its narrowest and heaviest. Page titles, project names, section headings.
- **Title**: the same face, smaller, for post titles and roles.
- **Interface**: Barlow, for the menu, buttons, labels, and intro lines.
- **Body**: Hanken Grotesk, for long-form reading (`--font-reading`).
- **Notes**: Source Serif 4 italic, only for Jin's own reflective notes: article excerpts, quotes and the Shelf.
- **Code**: monospace is for code only. It is not shorthand for "technical".

Labels are plain sentence case. Article metadata is the one place that keeps small tracked capitals.

## 4. Surfaces And Motion

- Signal surfaces are flat, square-cornered and ruled with 2px lines. Colour blocks sit edge to edge, without gaps, shadows or cards.
- Reading surfaces use hairlines, and small corner radii on images and code.
- No glass, blur panels or gradients.
- Motion comes from the signal: static clearing, or a drawing moving. Avoid separate entrance animations.
- Colour changes are eased, so sweeping the dial never strobes the page.
- With reduced motion, pictures are stills and stations change at once. Without WebGL, pages are flat colour and text. No information may exist only in a picture.

## 5. Components

### The Dial

A slider with one stop per project, oldest to newest, then Jin at "Now". Thick marks are projects with an app anyone can open; on phones the marks are all thin, without fine ticks or the drag label. Phones get one row, play then dial, with the arrows left to swiping (and screen readers) and no sound. The receiver never gets in the way of scrolling: vertical swipes always move the page, and on phones the next heading shows below it. It works by drag, swipe, arrow keys, the step buttons and Scan, which stays five seconds on each project and waits while its text is pointed at or focused. Swipes, the step buttons and Scan join the two ends of the dial; the knob stretches past an end and springs back, and the arrow keys stop there. On every arrival at the homepage, until the dial is used, it slips towards the last project and back every few seconds, to show that it can be tuned; the headline stays steady. A full scan never starts by itself. Sound is off until asked for.

### Pictures

Each drawing shows what the project does, not a generic icon, and has to read at about 30 dots across as well as full size. If one drawing can't do both, give it a bolder version for small pictures with the `coarse` flag, keeping the same idea and composition. Pictures move when they are the subject of the page or hovered; otherwise they are stills. On the dial each picture plays from its start on arrival, so a drawing should make sense from `t = 0`.

### Site Icon

One clear signal among static: a big dot beside small ones, in Jin's own pair. The tab icon (`favicon.svg`, `favicon.ico`) has five small dots, with every edge on a 32-pixel grid so they stay sharp on high-density screens, and the big dot lines up with their outer edges; the phone icon (`apple-touch-icon.png`) has room for the full diagonal field.

### Buttons And Focus

Buttons are square with a 2px border in the ink colour. The main action is filled with the ink, and hover swaps the two colours. Focus is a 2px outline, moss on paper and the ink colour elsewhere. Touch targets are at least 44px.

### Navigation

The nav is a short dial: fine ticks along its foot and a needle on the current page. Phones have room for three links beside Jin's name: Writing and Projects always, then Tools, or the current page if it would otherwise be hidden. “More” opens a full-screen menu of all six in Jin's own pair. Phones drop the ticks and underline the current page, so a page's own dial or timeline is the only ruler on screen. The header wears the colours of whatever is under it: on the homepage and project pages it eases from the dial's or project's pair to paper once that block has scrolled past, and back again.

### Project Wall

`/projects` is one wall of coloured tiles in three sizes, newest first, filterable by thread (`?thread=signals`). Tiles move on hover or focus. The sizes are set by hand to fill the grid; see `BIG` and `WIDE` in `ProjectListView.vue` when adding a project.

### Tools Page

`/tools` is a launcher written from the visitor's side: "I want to…" followed by one large line per app. The page takes the colours of the app being considered and shows its real screen. On narrow screens each app has its own full-width panel. Apps are listed in `src/data/apps.ts`, and each needs a matching project, an icon and a screenshot.

### Journey and Shelf

Journey keeps a scale of the years pinned under the header, with a bar over the role being read. Shelf is a row of spines that pull out to show Jin's note; on narrow screens they lie in a stack.

### Long-Form Prose

Articles keep generous line height, a 65-75ch measure, hairline-separated sections, moss list markers, river links and forest code blocks. Nothing on an article page moves.

## 6. Do's And Don'ts

### Do

- Lead with plain credibility, and let projects and writing carry the detail.
- Let visitors read who Jin is before asking them to play with anything.
- Give every new project a colour pair and a drawing.
- Keep status and category readable without colour.
- Keep articles calm.

### Don't

- Don't build generic portfolio heroes, resume templates or LinkedIn reformatted into cards.
- Don't use inflated AI or innovation language, neon AI motifs or hacker styling.
- Don't make every project tile the same size and weight.
- Don't add radio or static effects that say nothing about the work.
- Don't put a third colour on a signal surface.
