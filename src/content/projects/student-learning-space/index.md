---
slug: student-learning-space
name: Student Learning Space
thread: public-platforms
year: 2020–2023
status: active
intent: Singapore's national online learning platform for students and teachers.
stack: [Product management, BDD, Gherkin, platform delivery]
links: [Official site::https://www.learning.moe.edu.sg/about/overview-of-sls/sls-designed-for-learning/, Video::https://www.youtube.com/watch?v=ht--L3Pj_yQ]
images: [./student-learning-space.jpg::Student Learning Space dashboard showing shortcuts to create lessons and assignments, alongside classwork and a calendar.]
---

## When the classroom moved home

I joined the Student Learning Space team in March 2020. When schools moved to home-based learning during the circuit breaker, the platform had to support students working on phones, tablets and shared computers, often with very different routines and levels of help at home. Teachers still needed enough room to design a lesson their own way.

SLS is where teachers can build and assign lessons, and where students find classwork and learning resources. The dashboard above shows how close those tasks sit together. A teacher can start making a lesson, go back to existing assignments or find material in the Community Gallery.

## Writing down how a lesson should behave

I started as a senior contributor and became a product co-lead. I shaped features, led backlog refinement and worked with design, engineering and QA on changes to the interface and platform behaviour. One practice I helped establish was writing requirements in Gherkin, using **Given**, **When** and **Then** to spell out what should happen. It gave us a common way to review a design and turn the same discussion into test scenarios.

Take an authoring question like what a student should see while a teacher is still editing a lesson. A screenshot of the editor can show the controls, but it takes a scenario to spell out which version the student can open and when it becomes visible. Questions like that made the link between the design and the platform’s behaviour clearer.

<iframe src="https://www.youtube-nocookie.com/embed/ht--L3Pj_yQ" title="Singapore Student Learning Space overview from ETDtogo" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>

In MOE’s [SLS Guide for English](https://file.go.gov.sg/slsenglishguide.pdf#page=4), a teacher introduces compound words with pictures, then asks students to respond in a discussion. Students explain their answers using text, drawings or audio. It’s one example of how a teacher can bring several activity types together in a single lesson.

![Figures from MOE’s SLS Guide for English showing the compound-word prompt and students’ written, drawn and audio responses.](./compound-words-discussion.png)

SLS taught me to think about authoring tools differently from a service with a fixed sequence. Teachers can arrange media, activities and feedback in many valid ways. Our job was to make the building blocks predictable enough that teachers could concentrate on the lesson they wanted to teach. [MOE’s subject guides show examples of how teachers use those tools](https://www.learning.moe.edu.sg/teachers/teaching-and-learning-on-sls/sls-guides/).
