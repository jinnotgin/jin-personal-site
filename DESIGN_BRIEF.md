# Design Brief

The purpose, content model and strategy behind the site. For how it looks and behaves, see [DESIGN.md](DESIGN.md).

## Summary

A personal site that shows how Jin's work, projects, ideas and influences connect, without opening like a resume or trophy case. It takes his own line literally: "I track early signals, then build to understand them." The homepage is a receiver, and the projects are what it picks up.

## Primary Audience

The site is for recruiters, future collaborators, people considering working with Jin, and people who look him up to understand his credibility, judgment, and point of view.

## Identity And Positioning

- Public identity: Jin.
- Formal identity: Lin Jin, only where formal credentials require it.
- Positioning: applied innovation, digital systems, human systems, GenAI in practice, and maker-led learning.
- One-line role: Applied innovation | Shaping digital and human systems.
- Tone: practical, systems-minded, humane, curious, and quietly playful.

## Anti-References

Avoid generic portfolio hero sections, LinkedIn reformatted into cards, overblown AI branding, consultant gloss, decorative hacker aesthetics, and project grids that treat every item as the same kind of object.

## Information Architecture

- Home: the dial, how Jin works, recent writing, tools, and the threads he returns to.
- Writing: Markdown posts with list and detail routes.
- Tools: apps anyone can open and use.
- Projects: write-ups of everything built, filterable by thread.
- Journey: career timeline and the projects each role produced.
- Shelf: books, people and ideas shaping Jin's thinking.
- Contact: email, LinkedIn and GitHub.

Threads are the recurring themes that link projects, posts and roles. They live in `src/data/threads.ts`.

## Writing

Writing pages should be highly readable, quiet and blog-first. The reference is closer to Simon Willison's usefulness than portfolio-blog polish.

## Projects

Each write-up says why the project existed, what friction it responded to and what was built, with its status, links and real screenshots where available. Old projects stay in the archive where they show a recurring pattern of noticing friction and building around it.

## Content Strategy

- State Jin's current focus directly.
- Show the terrain he has worked in.
- Let project and writing pages carry details, metrics and context. Credentials belong there, not in a loud proof strip.
- The homepage should say less than a resume but connect to more than one.

## Accessibility

Target WCAG AA. Prioritize readable typography, strong contrast, keyboard navigation, reduced-motion support, and content that remains coherent without animation. Do not rely on color alone to communicate categories or status.
