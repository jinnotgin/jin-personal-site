# Product

Strategic context, positioning, information architecture, and content strategy for Jin's personal site. For the visual system and interaction behaviour, see [DESIGN.md](DESIGN.md).

## Register

brand

## Users

Recruiters, future collaborators, people considering working with Jin, and anyone looking him up to gauge his credibility, judgment, and point of view. Visitors often arrive with little context—from LinkedIn, GitHub, search, or a shared link—and need to read both professional substance and personal signal quickly.

## Product Purpose

Jin's personal site, project archive, and writing home. It shows what he does, how he thinks, what he has built, and what shaped his work—without opening like a resume or trophy case.

It takes his own line literally: *"I track early signals, then build to understand them."* The homepage is a receiver, and the projects are what it picks up.

Success means a visitor understands Jin's credibility within 60 seconds, then has clear paths to go deeper into his writing, tools, projects, and career story.

## Brand Personality

- **Public identity:** Jin. Use **Lin Jin** only where formal credentials require it.
- **Role:** Applied innovation that shapes digital and human systems.
- **Positioning:** Applied innovation, digital systems, human systems, GenAI in practice, and maker-led learning.
- **Tone:** Practical, systems-minded, humane, curious, and quietly playful.

Credible enough for senior stakeholders, direct enough for builders, and personal enough that it feels made by a real person.

## Anti-references

Avoid:

- Generic portfolio hero sections, resume templates, or LinkedIn reformatted into cards
- Inflated AI or innovation language, shallow futurism, or consultant gloss
- Decorative tech or hacker aesthetics that say nothing about how Jin actually works
- Uniform project grids that treat every piece of work as the same kind of object

## Design Principles

1. **Lead with plain credibility:** State the work and stakes directly before adding personality.
2. **Make the work the signal:** Structure the site around recurring threads and real artefacts so visitors can trace how Jin's projects, roles, writing, and influences connect.
3. **Balance human and technical:** Pair applied AI, product, and platform work with the practices and judgment that make teams healthier.
4. **Reward exploration:** Let visitors skim quickly, while giving curious people clear paths into writing, tools, projects, and notes.
5. **Keep the maker signal visible:** Show prototyping, GitHub work, and shipped experiments without letting the site feel chaotic.

## Information Architecture

- **Home (`/`):** The signal receiver dial, how Jin works, recent writing, public tools, and the recurring threads he returns to.
- **Writing (`/writing`):** Quiet, blog-first Markdown essays with category filters, pagination, and detail pages. Closer to Simon Willison's usefulness than portfolio-blog polish.
- **Tools (`/tools`):** Public apps anyone can open and use today.
- **Projects (`/projects`):** Write-ups of everything built since 2012, filterable by thread.
- **Journey (`/journey`):** Career timeline and the projects each role produced, closing on ongoing personal work.
- **Shelf (`/shelf`):** Books, people, and ideas that shaped Jin's thinking.
- **Contact (`/contact`):** Email, LinkedIn, and GitHub.

Recurring themes—defined in `src/data/threads.ts`—link projects, posts, and roles across the site.

## Content Strategy

- State Jin's current focus directly and show the terrain he has worked in.
- Let project and writing pages carry details, metrics, and credentials rather than putting them in a loud proof strip.
- Write each project entry around why it existed, what friction it answered, and what was built—with status, links, and real screenshots where available. Keep older projects in the archive when they show a recurring pattern of noticing friction and building around it.
- The homepage should say less than a resume, but connect to more than one.

## Accessibility & Inclusion

Target WCAG AA. Prioritise readable typography, strong contrast, keyboard navigation, reduced-motion support, and content that remains coherent without animation or WebGL. The site should scan cleanly on mobile and desktop and never rely on colour alone to communicate categories or status.
