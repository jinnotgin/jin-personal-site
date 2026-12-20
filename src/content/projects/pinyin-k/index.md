---
slug: pinyin-k
name: Pinyin K
thread: homegrown
year: 2025–2026
status: active
intent: A karaoke companion that shows Mandarin lyrics in time with the song, with pinyin above every character.
stack: [Vue 3, TypeScript, pinyin-pro, OpenCC, LRCLIB, IndexedDB, PWA]
links: [Open Pinyin K::https://pinyink.itsjin.com, GitHub::https://github.com/jinnotgin/chinese-pinyin-karaoke]
images: [./pinyin-k-cover.png::Pinyin K cover showing 跟我一起唱 with pinyin above each character over a city skyline., ./pinyin-k-player.png::Pinyin K player showing Mandarin lyrics with pinyin above each character and the current line highlighted.]
---

## Why it existed

My Chinese isn't great, and reading it takes me effort. That gets in the way when I want to sing a Mandarin song: by the time I have worked out one character, the song is on the next line.

Pinyin K removes that barrier. It puts the pronunciation above each character, so I can just sing.

## What was built

You play the music separately, and Pinyin K follows along with the lyrics. Tap the line being sung to sync it, or nudge the timing by half a second.

- **Search the way you remember it:** type Chinese characters, pinyin, initials or a near miss. Both `longjuanfeng` and `ljf` find 龙卷风.
- **Read it your way:** switch between Simplified and Traditional characters, and change the pinyin, text size and colours.
- **Fix a wrong reading:** some characters have more than one pronunciation, so you can correct the pinyin yourself.
- **Keep singing offline:** songs you have opened are saved in your browser, and the app can be installed on your phone.

There is no account to create. Lyrics come from [LRCLIB](https://lrclib.net), and song data comes from iTunes and MusicBrainz.

## From an AI model to a dictionary

The first version, in April 2025, could send lyrics to Gemini to add the pinyin, which meant bringing your own API key. I added local processing the same day.

The 2026 rebuild drops the model. A pinyin dictionary of about 19 MB runs inside the browser and looks up whole phrases, because the right reading of a character often depends on the characters around it. It needs no API key, and it works without a connection once the app has loaded.

To sing along, [open Pinyin K](https://pinyink.itsjin.com).
