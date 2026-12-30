# Jin Personal Site

Source code and content archive for [itsjin.com](https://itsjin.com)—Jin's writing, projects, public tools, and working ideas around emerging technology (including AI) and how it shapes people, organisations, and systems.

The 2026 revision is both a personal site and a small publishing archive for work that is still evolving. Older projects and essays remain part of the record even when priorities move on.

## Context Docs

Before changing product framing, visual direction, or content voice, read:

- **[PRODUCT.md](PRODUCT.md)** — Audience, positioning, information architecture, content strategy, and strategic principles.
- **[DESIGN.md](DESIGN.md)** — Visual tokens, surfaces, motion, and component behaviour.
- **[docs/ssg-hydration.md](docs/ssg-hydration.md)** — SSG route hydration and lazy content caching.

These files are active inputs for both humans and coding agents.

## Notes for AI Agents

Use this README for repo conventions that aren't obvious from reading code alone. For scripts, dependencies, routes, and components, inspect the source files directly.

This site is built with AI assistance (including Codex, Claude Code, and the [Impeccable](https://impeccable.style) skill). Human review still owns voice, factual claims, visual taste, privacy, and what gets published.

When making changes:

- Follow [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) rather than generic portfolio defaults.
- Preserve the author's wording when importing content.
- Keep unrelated refactors out of content updates.

## Content Conventions

Most updates start as content, not component changes.

- **Writing posts:** `src/content/writing/{year}/{date}-{slug}/index.md`
- **Projects:** `src/content/projects/{slug}/index.md`
- **Site profile & navigation:** `src/data/site.ts`
- **Public apps on `/tools`:** `src/data/apps.ts` (each entry must match an active project slug and have an icon + screenshot in `public/img/apps/`).

Folder names keep the archive tidy, while public URLs come from each file's frontmatter `slug`. Place supporting images beside the relevant `index.md` and reference them with relative paths (`./cover.jpg`, `./screenshot.png`).

A `scratchpad/` folder inside any writing folder holds private research and drafts. Git and the build both ignore it.

### Adding a New Project

A new project needs two extra pieces beyond its Markdown file (unit tests fail until both exist):

1. A two-colour pair (≥ 4.5:1 contrast) in `src/data/tones.ts`.
2. A halftone drawing in `src/lib/signalArt.ts` (with a `coarse` fallback if fine details blur at small sizes).

Optionally update `BIG` or `WIDE` in `src/views/ProjectListView.vue` so the project wall packs cleanly, and add an entry to `src/data/apps.ts` if it has a public web app.

If you edit `public/favicon.svg`, regenerate `public/favicon.ico` with `node scripts/build-ico.mjs`.

## Markdown Images

Keep writing images simple in source Markdown:

```md
![Descriptive alt text](./cover.jpg)
![Descriptive alt text](./inline-1.png "Optional visible caption")
```

- The optional title string renders as a visible caption below the image. Use it when the source has a real caption or needs explanation; omit it for cover images and self-explanatory visuals.
- Local `jpg`, `jpeg`, and `png` files under `src/content` are optimised automatically during `dev`, `test:unit`, and `build`. Generated assets are git-ignored.
- An image is only encoded again when its contents or the encoding settings change. To start over, delete `.generated/`.
- On Cloudflare Pages, encoded images are kept between deploys inside npm's cache folder. This needs **Settings > Build > Build cache** to be on for the Pages project. Without it, every deploy encodes all images. To check that it works, look for `Restored` and a number of image variants in a deploy log.

### Two-Column Images

Wrap exactly two images in `:::cols` to place them side by side on wider screens (they stack on small screens):

```md
:::cols
![First image alt](./first.png "Optional caption")

![Second image alt](./second.png "Optional caption")
:::
```

For three or more images, use separate `:::cols` pairs or keep them in normal article flow.
