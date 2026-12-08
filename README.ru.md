<div align="center">

# 漢字 Kanji Master

**Интерактивный сайт в стиле киберпанк для изучения японских иероглифов**

[English](README.md) · [Қазақша](README.kk.md) · **Русский**

[![Открыть сайт](https://img.shields.io/badge/▶_Открыть_сайт-zhansaaya.github.io-00E5FF?style=for-the-badge)](https://zhansaaya.github.io/kanji-master/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No build](https://img.shields.io/badge/no_build-no_dependencies-9D4EDD)
![Languages](https://img.shields.io/badge/UI-KK_·_EN_·_RU-FF2E93)

<img src="docs/screenshots/dashboard-ru.jpg" alt="Главная страница Kanji Master" width="100%">

</div>

## О проекте

Kanji Master — веб-приложение для изучения кандзи от первых иероглифов до уровня JLPT N1. В базе **2995 кандзи**: чтения, примеры слов и предложений, анимация порядка черт, холст для письма с автоматической проверкой, интервальное повторение и игровые режимы. Прогресс сохраняется в браузере.

Интерфейс работает на трёх языках — **казахском** (по умолчанию), **английском** и **русском** — и переключается мгновенно, без перезагрузки страницы.

## Возможности

| | |
|---|---|
| 📚 **База кандзи** | 2995 кандзи: JLPT N5–N1 (2211), все Jōyō, Jinmeiyō и частые иероглифы вне официальных списков. Фильтры по статусу, избранному и сложным |
| 🈁 **Карточка кандзи** | Он/кун-чтения, сгруппированные по значению, примеры для каждого чтения, радикал, компоненты, частотность, слова и предложения |
| ✍️ **Writing Lab** | Анимация порядка черт (KanjiVG), пошаговое письмо и свободное письмо с проверкой положения, формы, направления и порядка черт |
| 🧠 **Интервальное повторение** | SRS на основе SM-2 (Again / Hard / Good / Easy) и ежедневная очередь повторения (今日の復習) |
| 🎯 **10 типов упражнений** | Значение, чтение, сопоставление, пропущенный кандзи, чтение слова, перевод, письмо по памяти, аудирование, чтение предложения |
| 🃏 **Smart Flashcards** | Колода собирается из повторений на сегодня, ошибок и новых кандзи твоего уровня |
| 🎧 **Аудирование** | Японская озвучка (Web Speech API), адаптивная сложность, похожие по звучанию чтения |
| 🎮 **Игровой режим** | Time Attack, Meaning Rush, Reading Hunter, Word Builder, Missing Piece, Memory Brush — комбо, рекорды и 12 достижений |
| 🧩 **Radical Lab** | 228 радикалов (RADKFILE): выбери несколько радикалов и найди все кандзи, в которых они есть |
| 📊 **Статистика** | Графики активности, точность по типам упражнений, прогресс по уровням, календарь, экспорт и импорт прогресса |
| 🌐 **Три языка** | Казахский, английский, русский — и интерфейс, и учебные материалы |
| ⚙️ **Настройки эффектов** | Свечение, скорость анимаций, анимированный фон, Reduce Motion, звуковые эффекты |

## Скриншоты

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/kanji-kk.jpg" alt="Карточка кандзи"><br><sub>Карточка кандзи — чтения, компоненты, частотность</sub></td>
    <td width="50%"><img src="docs/screenshots/writing-kk.jpg" alt="Writing Lab"><br><sub>Writing Lab — пошаговая проверка черт</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/levels-kk.jpg" alt="База кандзи"><br><sub>База кандзи по уровням с прогрессом</sub></td>
    <td><img src="docs/screenshots/quiz-kk.jpg" alt="Тренировка"><br><sub>Тренировка — 10 типов заданий</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/game-kk.jpg" alt="Игровой режим"><br><sub>Игровой режим — Meaning Rush</sub></td>
    <td><img src="docs/screenshots/stats-kk.jpg" alt="Статистика"><br><sub>Статистика и активность</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/kanji-en.jpg" alt="Английский интерфейс"><br><sub>Английский интерфейс</sub></td>
    <td><img src="docs/screenshots/dashboard-kk.jpg" alt="Казахский интерфейс"><br><sub>Казахский интерфейс</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/lang-menu.jpg" alt="Переключатель языка" width="62%">
  <br><sub>Переключатель языка в верхнем меню</sub>
</p>

<p align="center">
  <img src="docs/screenshots/mobile.jpg" alt="Мобильная версия" width="60%">
  <br><sub>Мобильная версия</sub>
</p>

## Мультиязычность

- Все тексты интерфейса — в файлах `js/locales/kk.js`, `en.js` и `ru.js`: **549 ключей**, одинаковый набор в каждом языке; жёстко прописанных строк в компонентах нет.
- Цепочка резервных языков (kk → en → ru, en → ru → kk, ru → en → kk) и встроенная проверка недостающих ключей.
- Выбранный язык сохраняется в `localStorage`; при смене текущая страница перерисовывается мгновенно.
- Учебные материалы — значения кандзи, переводы слов и предложений — хранятся на трёх языках. Японский текст, чтения и порядок черт не меняются.
- **Переводы не придумываются.** Если надёжного перевода нет, показывается другой язык с меткой `EN` / `RU` / `KK`, а материал попадает в список «Материалы, требующие проверки» на странице статистики (его можно скачать в CSV).

## Технологии

- **Vanilla JavaScript, HTML5, CSS3** — без фреймворков, сборки и зависимостей; открывается прямо через `index.html`, даже с `file://`
- **SVG + Canvas** — анимация черт, холст для письма, графики, анимированный фон
- **Web Speech API** — японская озвучка (обычная и медленная)
- **Web Audio API** — звуки интерфейса
- **localStorage** — прогресс, настройки, язык и кэш данных (после первой загрузки работает офлайн)
- Открытые данные, загружаемые во время работы: kanji-data (KANJIDIC2), KanjiVG, kanjiapi.dev (JMdict), Tatoeba, RADKFILE

## Запуск на компьютере

```bash
git clone https://github.com/Zhansaaya/kanji-master.git
cd kanji-master
# открой index.html в Chrome или Edge
```

При первом запуске нужен интернет: база кандзи, данные о чертах, слова и предложения загружаются и кэшируются.

## Структура проекта

```
index.html
css/style.css          — киберпанк-дизайн, анимации, адаптивная вёрстка
js/data.js             — ручные карточки, слова, предложения
js/ru.js, ru2.js       — русские значения кандзи и радикалов
js/kk-data.js          — казахские значения, радикалы, переводы слов и предложений
js/i18n.js             — система переводов, резервный язык, проверка ключей
js/locales/            — kk.js, en.js, ru.js — все тексты интерфейса
js/remote.js           — загрузка данных (KANJIDIC2, KanjiVG, JMdict, Tatoeba, RADKFILE), кэш, ромадзи
js/core.js             — прогресс, SRS, аудио
js/fx.js               — эффекты, анимированный фон, звуки
js/writing.js          — порядок черт и проверка письма
js/quiz.js, app.js, train.js, lab.js — страницы и режимы обучения
docs/screenshots/      — скриншоты для этого README
```

## Источники данных и лицензии

- **KANJIDIC2, JMdict, RADKFILE/KRADFILE** — © EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html), через kanji-data, kanjiapi.dev и пакет bushu
- **KanjiVG** — © Ulrich Apel, [CC BY-SA 3.0](https://kanjivg.tagaini.net/)
- **Названия радикалов** — Kanji alive, CC BY 4.0
- **Примеры предложений** — [Tatoeba](https://tatoeba.org), CC BY 2.0 FR
- Казахские и русские значения кандзи и радикалов переведены для этого сайта с английских значений KANJIDIC2. Казахские значения есть для N5–N3; на остальных уровнях показывается английское значение с меткой.

Уровни JLPT даны по учебной классификации: официального исчерпывающего списка кандзи для JLPT не существует.

## Автор

**[Zhansaaya](https://github.com/Zhansaaya)**
