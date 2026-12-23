---
slug: skills-framework-explorer
name: Skills Framework Explorer
thread: signals
year: 2026
status: active
intent: Compare the skills and proficiency levels that Singapore’s Skills Framework lists for different jobs.
stack: [Vue 3, TypeScript, Pinia, IndexedDB, SheetJS]
links: [Live app::https://job-skills-explorer.web.app/, GitHub::https://github.com/jinnotgin/skills-framework-explorer, Official workbooks::https://jobsandskills.swda.gov.sg/skills-frameworks]
images: [./compare-roles.png::Skills Framework Explorer comparing proficiency levels across three accountancy roles.]
---

## What would I need to learn for the next role?

Singapore’s Skills Framework describes what people do at work and which skills their roles call for. I wanted to ask a question that takes several workbook lookups to answer. If I moved into a different role, which skills would carry over, and where would I need to build proficiency?

## From picking roles to reading a skill

Start in **Roles** and pick the jobs you’re curious about, even across sectors. **Compare** puts each role in its own column, with a proficiency level wherever the framework lists that skill. In the accountancy example above, all three roles list Data Analytics at level 3, while Accounting and Tax Systems is listed at level 3 for the accountant and level 2 for the other two roles.

Filter to differences when you’re looking for gaps, or to matches when you’re mapping common training. Open a row to see which roles share a level and read the knowledge and abilities behind it. You can also start from **Skills** if you have a skill in mind, export a comparison, or save a set of roles as a workspace in your browser.

![The Accounting and Tax Systems skill reader groups the three selected roles by proficiency level and shows the knowledge and abilities for that level.](./skill-reader.png)

## Keeping the workbook behind the answer

The explorer comes with a bundled dataset. The Data files panel shows the version of each source workbook, and you can load the official spreadsheets yourself. The browser processes and stores the data locally.

I used LLMs to inspect the workbook structure and trace how roles, skill codes and proficiency levels fit together. The import code handles the joins. A skill code can appear at multiple levels, so I match on both code and proficiency and check each refresh for unresolved joins or roles that have lost all their skills. Those details matter when a reader is using the comparison to decide what to learn next.
