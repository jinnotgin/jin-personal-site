---
slug: promptpal
name: PromptPal
thread: applied-ai
year: 2023–now
status: active
intent: An internal Generative AI product for confidential, organisation-wide LLM access.
stack: [LLMs, RAG, multimodal files, product operations, data residency]
images: [./promptpal.png::PromptPal’s Classic view with a reference upload area, model picker, prompt editor and response pane.]
---

## A place to use AI on the work we actually do

I built PromptPal at Ufinity in 2023 because colleagues wanted to use LLMs on real project and customer material. A public chat tool was easy to open, but figuring out whether a given document could go into it was a decision each person had to make. I wanted staff to have a shared tool that fit our confidentiality and data residency requirements.

In the Classic view above, you attach reference files, pick a model and write a prompt, or start from a saved prompt for a recurring task. PromptPal handles PDFs, images, Office files, audio, video, code and text. Conversation history stays in the browser. The service processes uploaded files in private cloud infrastructure and purges them after use.

## The spreadsheet that grew after upload

A colleague uploaded an Excel file that passed our size check. The conversion to JSON produced over 11 MB of text, above the model service’s 7 MB limit per text file. In another test, a 40 KB spreadsheet produced nearly 9 MB because formatting extended across thousands of empty cells.

I changed the converter to strip empty content and split large results into parts that repeat the column headers. It also reports which sheet it’s processing, giving people a way to tell a slow upload from a stuck one. [I wrote about what else that upload exposed](/writing/one-bug-eight-fixes-cost-cognitive-debt).

![The PromptPal References panel shows a spreadsheet upload and the sheet currently being processed.](./spreadsheet-upload.png)

## Keeping long answers responsive

Long technical answers exposed another everyday problem. As new text arrived, the browser repeatedly parsed and updated the entire reply. I replaced the general-purpose DOM diff with a smaller updater and deferred syntax highlighting where it would interrupt streaming. Then I tested streamed output against a full render to catch changes in diagrams, code and prose. [The renderer write-up includes the benchmark and what the tests caught](/writing/performance-hill-climbing-gemini-4-neon).

Those two fixes changed what I pay attention to when operating an internal AI tool. The choice of model matters, and so does whether colleagues can tell what’s happening to their files and keep reading while a long answer comes in.
