---
slug: promptpal
name: PromptPal
thread: applied-ai
year: 2023–now
status: active
intent: An internal Generative AI product for confidential, organisation-wide LLM access.
stack: [LLMs, RAG, multimodal files, product operations, data residency]
images: [./promptpal.png::PromptPal’s Generate view with eight kinds of file attached (PDF; Word; PowerPoint; Excel; image; video; audio; code) beside one response that draws on them.]
---

## Why it existed

Back in 2023, some Ufinity staff wanted to use large language models on real work, including customer and project material. The blocker was not interest. The blocker was whether we could do it without leaking confidential data or violating data residency obligations.

## What made it hard

AI adoption was happening unevenly. Some people were already experimenting with public tools. Others were unsure what was allowed. The organisation needed a safe default so people did not have to rely on shadow tools.

## What was built

A production internal tool that gives staff access to LLMs within the organisation's confidentiality and residency constraints. PromptPal supports PDFs, images, audio, video, code, and text, with purpose-specific prompts for common work tasks. Conversation history stays local in the browser. Uploaded data is encrypted, isolated in private cloud infrastructure, not used for model training, and purged after use.

:::cols
![PromptPal Chat with past conversations listed on the left. The open one has a shorter client project update and two things to check.](./chat.png "**Generate or Chat.** Run a one-off task with your files beside it, or work through something in a conversation.")

![PromptPal transcript of a weekly check-in with four people. Each line is labelled with its speaker, and the recording’s waveform sits below for playback.](./transcribe.png "**Transcription.** Turn a recording into a transcript that accurately separates who said what, then play it back line by line.")
:::

Other things it can do:

- **Files and folders:** attach Office files too, or point it at a folder on your computer and let the model read what it needs.
- **Web search:** turn it on when an answer needs current information.
- **Cost and data warnings:** see what a response costs, and get a warning when a model processes data outside Singapore.
- **Take it with you:** download responses and conversations as Markdown or PDF.

:::cols
![PromptPal’s skills list with a requirements review skill open beside it. A colleague shared it, and its instructions list what to check before estimating.](./shared-skills.png "**Shared skills.** Save instructions you use often, then share them with a group or everyone at work.")

![PromptPal’s personal usage page for one month, with the total cost, number of generations and tokens, and a breakdown by model.](./usage.png "**Your own usage.** See what you have used and what it cost, month by month and model by model.")
:::

## What it left behind

PromptPal became a common place for employees to experiment with LLMs on real work. Each team no longer had to solve the same access and data questions on its own. It also taught me that enterprise LLM work is very different from consumer LLM usage. The product problem is not just "which model is smartest"; it is token cost, context management, file handling, data residency, auditability, and making the safe path easy enough for everyday use.
