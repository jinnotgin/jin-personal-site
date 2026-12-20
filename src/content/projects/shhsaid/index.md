---
slug: shhsaid
name: shhsaid
thread: applied-ai
year: 2026
status: active
intent: Private transcription for meetings, voice memos and videos, running entirely in your browser.
stack: [Vue 3, NVIDIA Parakeet, SenseVoice, Nemotron Diarization, ONNX Runtime Web, WebGPU, FFmpeg]
links: [Open shhsaid::https://shhsaid.web.app, GitHub::https://github.com/jinnotgin/promptpal-transcribe]
images: [./shhsaid-transcript.png::shhsaid showing a timestamped transcript with two labelled speakers and audio playback below., ./shhsaid-start.png::shhsaid start screen with the line What's said stays here above a box for dropping in an audio or video file.]
---

## Why it existed

I wanted private transcription to be as easy as opening a link. You should be able to transcribe a meeting without uploading the recording or installing an app.

## The friction it answered

Cloud services made transcription as simple as dropping in a file. But when the recording was a private conversation, I didn't want to upload it. A desktop app could keep the audio on my computer, but installing one felt like a lot of effort for a single transcript.

Running the speech models in the browser let me keep the same drag-and-drop experience while the audio stayed on my device.

## What was built

Drop in an audio or video file, or record from your microphone. The speech models download to your browser once, then the transcription happens on your own device.

- **English and Chinese:** transcribe either one, or a recording that mixes both.
- **Who said what:** speaker labels work for up to 8 people. You can go up to 26, but the labels become less accurate.
- **Check it against the audio:** every line has a timestamp, and playback sits with the transcript.
- **Take it with you:** copy the text, or download it as plain text, Markdown or subtitles.

Recordings and transcripts are saved only in your browser. The English model is a large download, from about 640 MB to 1.2 GB depending on your device, so shhsaid works best in Chrome on a computer.

## From PromptPal Transcribe to shhsaid

This started at work as PromptPal Transcribe, part of the [PromptPal](/projects/promptpal) family. In July 2026 I made it a standalone app, without the sign-in or anything else it shared with PromptPal.

Version 2, in October 2026, added Chinese and more speakers. It also got its own name: a hushed "shh", then "said". What's said stays here.

## What it left behind

This made one lesson clearer: "AI" is as broad a word as "transportation". A bicycle and a rocket are both transportation, but you would not reach for a rocket to solve a bicycle-sized problem. shhsaid *deliberately* uses smaller local models, WebGPU, and client-only browser technology. The right answer here was not a larger model in the cloud, but a lighter one running closer to the user and the data.

To try it on a recording, [open shhsaid](https://shhsaid.web.app).
