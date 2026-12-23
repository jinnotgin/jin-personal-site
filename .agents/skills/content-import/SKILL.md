---
name: content-import
description: Use this skill whenever the user wants to import existing content — exported docs, LinkedIn articles, notes, drafts — into the jin-personal-site repo as a writing post or project entry. Triggers on requests like "import this into my site", "add this to my site", "convert this to a post", "create a project entry for X", or any time the user points at a folder or file and wants it published as content. The skill handles format conversion to Markdown, frontmatter generation, thread tagging, and file placement — without touching the original writing.
---

# Content Import

Import existing content into Jin's personal site as Markdown with YAML frontmatter in one of two locations:

- **Writing posts:** `src/content/writing/{year}/{date}-{slug}/index.md`
- **Projects:** `src/content/projects/{slug}/index.md`

Work relative to the active `jin-personal-site` repository root.

**The goal is faithful conversion, not editing.** Preserve the source text verbatim—wording, structure, tone, and sentence length. Produce clean Markdown and accurate frontmatter without rewriting the author's prose.

---

## Step 1 — Read the source material

Read everything in the folder or files the user provides: exported docs, raw text, HTML, links, and image filenames. If the folder doesn't exist or is empty, tell the user and stop.

---

## Step 2 — Clarify content type and thread(s)

Ask for anything that isn't obvious from the source (combine into one message):

1. **Type:** **Writing post** (essay, article, reflection) or **project** (built tool, product, system)?
2. **Thread(s):** One or more of the five threads in `src/data/threads.ts`:
   - `applied-ai` — Applied AI in practice (AI tools, workflows, constraints, agentic coding)
   - `public-platforms` — Public platforms (civic or public-sector systems)
   - `signals` — Sensemaking tools (research, surfacing patterns from messy data)
   - `human` — Commercial workflows (client and enterprise operations)
   - `homegrown` — Personal builds (side projects, utilities, experiments)

Suggest the obvious answers instead of asking unnecessarily.

---

## Step 3 — Convert and assemble the file

### Writing post

```yaml
---
slug: {slug}
title: {title — verbatim from source}
date: {publication date from source, or today in YYYY-MM-DD if unknown}
excerpt: {1–2 sentence excerpt — verbatim from source if possible}
tags: [{descriptive tags}, {thread-id(s)}]
status: published
category: {category}
source: {URL if originally published elsewhere, e.g. LinkedIn}
---
```

- **Slug:** Concise kebab-case from the title (drop filler words like "the", "a").
- **Title:** Verbatim from the source.
- **Excerpt:** Pull an opening line or summary directly from the source; only draft one if nothing suitable exists.
- **Tags:** 3–6 descriptive subject tags, with the thread ID(s) appended at the end so the post links into homepage threads.
- **Category:** Reuse an existing category where it fits (`AI in practice`, `Learning and judgment`); fall back to `Notes`.
- **Source:** Include only if originally published elsewhere; omit otherwise.
- **Body:** Convert formatting (headings, bold, italics, lists, blockquotes, links) to clean Markdown while preserving the text verbatim.

### Project

```yaml
---
slug: {slug}
name: {display name}
thread: [{thread-id}, ...]
year: {e.g. 2024 or 2023–now}
status: {active or archived}
intent: {one sentence — verbatim from source if possible}
stack: [{technology, approach, or domain tags}]
links: [{Label::https://url}, ...]
images: [./{image-filename}.png::{descriptive alt text}]
---
```

- **Slug:** Short, lowercase, hyphenated (usually the project name).
- **Thread:** Single thread ID or array of thread IDs.
- **Intent:** Pull a one-line description from the source if one exists.
- **Stack:** Meaningful technical or domain elements from the source.
- **Links:** `Label::URL` format; omit if there are no public links.
- **Images:** `./{image-filename}.png::{alt text}` format, colocated beside `index.md`. Put only descriptive alt text after `::` (no caption syntax). Omit if there are no images and note it to the user.
- **Body:** Preserve the source text verbatim in clean Markdown, following the media rules below.

### Media rules (writing posts and projects)

- **Local images:** Copy image files into the same folder as `index.md` and reference them with `./filename.ext`. Keep remote URLs as-is and flag them so the user can decide whether to host locally.
- **Captions (writing posts):** Use the optional Markdown title string for visible captions: `![alt text](./image.png "Caption text")`. Preserve source caption wording verbatim in straight double quotes; omit the title field when there is no caption (e.g. cover images).
- **Two-column images:** Wrap exactly two paired/comparison images in `:::cols`:
  ```md
  :::cols
  ![First image alt](./first.png "Optional caption")

  ![Second image alt](./second.png "Optional caption")
  :::
  ```
  Do not use `:::cols` for single images or groups of three or more.
- **Links:** Preserve all URLs verbatim as `[text](url)`.
- **Videos:** Embed YouTube links with a privacy-enhanced iframe:
  ```html
  <iframe
  	src="https://www.youtube-nocookie.com/embed/{VIDEO_ID}"
  	title="{title}"
  	allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  	allowfullscreen
  ></iframe>
  ```
  For local promo clips, place files in `public/media/{slug}/` and use a `<video controls playsinline preload="metadata">` element. For other external videos, fall back to a plain link and flag it.

---

## Step 4 — Write the file and confirm

Write to the target path, then show the user the frontmatter (not the full body unless asked) to confirm.

---

## Step 5 — Follow-up checklist

- **Images:** Note any relative image paths the frontmatter or body expects so the user knows which files belong beside `index.md`.
- **New projects only:** Unit tests (`tuner.test.ts`) require every project to also have:
  1. A two-colour pair (≥ 4.5:1 contrast) in `src/data/tones.ts`
  2. A halftone drawing in `src/lib/signalArt.ts`
  
  Also flag whether the project should be added to `BIG` or `WIDE` in `src/views/ProjectListView.vue`, or to `src/data/apps.ts` if it is a public tool on `/tools`.
