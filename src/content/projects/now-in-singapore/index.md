---
slug: now-in-singapore
name: Now In Singapore
thread: [applied-ai, signals]
year: 2024–now
status: active
intent: A curated pulse-check on what is happening across Singapore right now.
stack: [Vue 3, Tailwind CSS, OneMap, Gemini, GPT, Cloudflare D1, Cloudflare R2, PWA]
links: [Live site::https://nowinsg.com]
images: [./nowinsg-desktop.png::Now In Singapore desktop interface showing curated event listings., ./nowinsg-mobile.png::Now In Singapore mobile interface for browsing events on the go.]
---

## Why it existed

People often say there is nothing to do in Singapore, but the real problem is that gigs, markets, exhibitions, and pop-ups are scattered across too many sites.

## The friction it answered

Finding weekend plans meant too much searching, too many open tabs, and too many listings that either buried the details or pointed to generic roundup articles and mall homepages instead of the actual event page.

## What was built

<video controls playsinline preload="metadata" poster="/media/now-in-singapore/nowinsg-poster.png" aria-label="Now In Singapore promo video showing event browsing, details, saved shortlist, search, and desktop view">
  <source src="/media/now-in-singapore/nowinsg-promo-landscape.mp4" type="video/mp4">
  <a href="/media/now-in-singapore/nowinsg-promo-landscape.mp4">Watch the Now In Singapore promo video</a>.
</video>

Now In Singapore gathers what is on across the island, uses AI to summarise and categorise each listing, and puts everything into one feed you can scan in a minute.

- **Scan fast, dig in when curious:** a compact mobile feed and desktop card grid, with swipeable photo galleries, official event links, tickets, and social accounts tucked into the detail view.
- **Filter by time, mood, or map:** narrow listings by date, category, or keyword, or drop a radius pin on Singapore's [OneMap](https://www.onemap.gov.sg/) Grey tiles, which keep streets muted so event dots stay legible alongside coloured MRT lines.
- **Save a weekend shortlist:** star events as you browse to build a local shortlist in your browser with no account required; saved items clear themselves once their final day passes.
- **Installable like an app:** works as a lightweight PWA on mobile and desktop, with custom Singapore-themed illustrations in the header.

It started in 2024 as a small scraper writing a flat JSON feed and has since grown into a persistent event and venue registry on Cloudflare D1 with richer links and photo galleries. If you are curious about the later refresh, I wrote about it in [Testing GPT 6.3 Astra by modernising an old project](/writing/modernising-now-in-singapore-gpt-6-3-astra).

## What it left behind

Now In Singapore taught me how LLMs change data scraping, and where they should stop. Fetching pages is only the first step. The harder part is cleaning messy web content, keeping token use low, and deciding which parts belong in normal code versus LLM judgement. In 2024, uneven structured outputs meant adding checks, cleanup, and retries. Even with stronger models since, keeping the feed trustworthy still depends on deterministic code for deduplication, link scoring, and safe updates, leaving models to summarise listings and pick gallery photos.

Looking for something to do this weekend? [Browse Now In Singapore](https://nowinsg.com).
