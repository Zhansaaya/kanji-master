<div align="center">

# 漢字 Kanji Master

**An interactive cyberpunk-styled website for learning Japanese kanji**

**English** · [Қазақша](README.kk.md) · [Русский](README.ru.md)

[![Live demo](https://img.shields.io/badge/▶_Live_demo-zhansaaya.github.io-00E5FF?style=for-the-badge)](https://zhansaaya.github.io/kanji-master/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No build](https://img.shields.io/badge/no_build-no_dependencies-9D4EDD)
![Languages](https://img.shields.io/badge/UI-KK_·_EN_·_RU-FF2E93)

<img src="docs/screenshots/dashboard-kk.jpg" alt="Kanji Master home page" width="100%">

</div>

## About

Kanji Master is a single-page web app for studying kanji from the very first characters up to JLPT N1. It has **2,995 kanji** with readings, example words, example sentences, stroke-order animation, a handwriting canvas with automatic checking, spaced repetition and game modes. Progress is saved in the browser.

The interface is available in three languages — **Kazakh** (default), **English** and **Russian** — and switches instantly without reloading the page.

## Features

| | |
|---|---|
| 📚 **Kanji database** | 2,995 kanji: JLPT N5–N1 (2,211), all Jōyō, Jinmeiyō and common kanji outside the official lists. Filters by status, favourites and difficult kanji |
| 🈁 **Kanji card** | On/Kun readings grouped by meaning, examples for every reading, radical, components, frequency rank, words and sentences |
| ✍️ **Writing Lab** | KanjiVG stroke-order animation, step-by-step tracing and free writing with checking of stroke position, shape, direction and order |
| 🧠 **Spaced repetition** | SM-2–based SRS with Again / Hard / Good / Easy and a daily review queue (今日の復習) |
| 🎯 **10 exercise types** | Meaning, reading, matching, missing kanji, word reading, translation, writing from memory, listening, sentence reading |
| 🃏 **Smart Flashcards** | The deck is built from due reviews, mistakes and new kanji of your level |
| 🎧 **Listening** | Japanese speech (Web Speech API), adaptive difficulty, similar-sounding readings |
| 🎮 **Game mode** | Time Attack, Meaning Rush, Reading Hunter, Word Builder, Missing Piece, Memory Brush — combos, records and 12 achievements |
| 🧩 **Radical Lab** | 228 radicals (RADKFILE): pick several radicals and find every kanji that contains them |
| 📊 **Statistics** | Activity charts, accuracy by exercise type, progress by level, activity calendar, progress export/import |
| 🌐 **Three languages** | Kazakh, English, Russian — interface and learning materials |
| ⚙️ **Effects settings** | Glow intensity, animation speed, animated background, Reduce Motion, sound effects |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/kanji-kk.jpg" alt="Kanji card"><br><sub>Kanji card — readings, components, frequency</sub></td>
    <td width="50%"><img src="docs/screenshots/writing-kk.jpg" alt="Writing Lab"><br><sub>Writing Lab — step-by-step stroke checking</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/levels-kk.jpg" alt="Kanji database"><br><sub>Kanji database by level with progress</sub></td>
    <td><img src="docs/screenshots/quiz-kk.jpg" alt="Practice"><br><sub>Practice — 10 exercise types</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/game-kk.jpg" alt="Game mode"><br><sub>Game mode — Meaning Rush</sub></td>
    <td><img src="docs/screenshots/stats-kk.jpg" alt="Statistics"><br><sub>Statistics and activity</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/kanji-en.jpg" alt="English interface"><br><sub>English interface</sub></td>
    <td><img src="docs/screenshots/dashboard-ru.jpg" alt="Russian interface"><br><sub>Russian interface</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/lang-menu.jpg" alt="Language switcher" width="62%">
  <br><sub>Language switcher in the top menu</sub>
</p>

<p align="center">
  <img src="docs/screenshots/mobile.jpg" alt="Mobile version" width="60%">
  <br><sub>Mobile version</sub>
</p>

## Multilingual system

- All interface strings live in `js/locales/kk.js`, `en.js` and `ru.js` — **549 keys** with identical sets in every language; nothing is hard-coded in components.
- A fallback chain (kk → en → ru, en → ru → kk, ru → en → kk) and a built-in audit of missing keys.
- The chosen language is saved in `localStorage`; switching re-renders the current page instantly.
- Learning materials — kanji meanings, word and sentence translations — are stored in three languages. Japanese text, readings and stroke order never change.
- **Translations are never invented.** If a reliable translation is missing, another language is shown with an `EN` / `RU` / `KK` tag, and the item is added to the *Materials that need review* list on the Statistics page (downloadable as CSV).

## Tech stack

- **Vanilla JavaScript, HTML5, CSS3** — no frameworks, no build step, no dependencies; opens straight from `index.html`, even via `file://`
- **SVG + Canvas** — stroke animation, handwriting canvas, charts, animated background
- **Web Speech API** — Japanese pronunciation (normal and slow)
- **Web Audio API** — interface sound effects
- **localStorage** — progress, settings, language and a data cache (works offline after the first load)
- Open-data APIs loaded at runtime: kanji-data (KANJIDIC2), KanjiVG, kanjiapi.dev (JMdict), Tatoeba, RADKFILE

## Run locally

```bash
git clone https://github.com/Zhansaaya/kanji-master.git
cd kanji-master
# open index.html in Chrome or Edge
```

An internet connection is needed on the first launch (the kanji database, stroke data, words and sentences are downloaded and cached).

## Project structure

```
index.html
css/style.css          — cyberpunk design, animations, responsive layout
js/data.js             — hand-made cards, words, sentences
js/ru.js, ru2.js       — Russian meanings of kanji and radicals
js/kk-data.js          — Kazakh meanings, radicals, word and sentence translations
js/i18n.js             — translation system, fallback language, key audit
js/locales/            — kk.js, en.js, ru.js — all interface strings
js/remote.js           — data loading (KANJIDIC2, KanjiVG, JMdict, Tatoeba, RADKFILE), cache, romaji
js/core.js             — progress, SRS, audio
js/fx.js               — effects, animated background, sounds
js/writing.js          — stroke order and handwriting check
js/quiz.js, app.js, train.js, lab.js — pages and learning modes
docs/screenshots/      — screenshots for this README
```

## Data sources and licenses

- **KANJIDIC2, JMdict, RADKFILE/KRADFILE** — © EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html), via kanji-data, kanjiapi.dev and the bushu package
- **KanjiVG** — © Ulrich Apel, [CC BY-SA 3.0](https://kanjivg.tagaini.net/)
- **Radical names** — Kanji alive, CC BY 4.0
- **Example sentences** — [Tatoeba](https://tatoeba.org), CC BY 2.0 FR
- Kazakh and Russian kanji and radical meanings were translated for this site from the English KANJIDIC2 meanings. Kazakh meanings cover N5–N3; for the remaining levels the English meaning is shown with a tag.

JLPT levels follow a study classification: there is no official exhaustive kanji list for the JLPT.

## Author

**[Zhansaaya](https://github.com/Zhansaaya)**
