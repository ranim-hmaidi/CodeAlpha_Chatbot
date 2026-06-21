# CodeAlpha_LanguageTranslator

A browser-based language translation tool built for the CodeAlpha Artificial Intelligence internship (Task 1).

## What it does

- Type or paste text, pick a source and target language, and get a live translation.
- Auto-detects script-based languages (Chinese, Japanese, Korean, Arabic, Hebrew, Russian, Thai, Hindi, Greek) from the input text.
- Swap source and target languages with one click.
- Copy the translated text to your clipboard.
- Listen to either the source text or the translation using your browser's built-in text-to-speech.
- Translates as you type (debounced), so there's no separate "translate" button to click.

## How it works

The app is plain HTML, CSS, and JavaScript — no build step, no framework, no API key.

Translation is powered by the free [MyMemory Translation API](https://mymemory.translated.net/doc/spec.php), called directly from the browser via `fetch`. MyMemory's anonymous tier allows up to 5,000 words/day per IP address, which is enough for demo and personal use.

```
GET https://api.mymemory.translated.net/get?q=<text>&langpair=<source>|<target>
```

## Running it

No installation needed — open `index.html` directly in a browser, or serve the folder locally:

```bash
cd CodeAlpha_LanguageTranslator
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Project structure

```
CodeAlpha_LanguageTranslator/
├── index.html   # markup
├── style.css    # the "open book" two-panel design
├── script.js    # language list, API calls, UI behavior
└── README.md
```

## Notes for graders / reviewers

- Built to satisfy Task 1 of the CodeAlpha AI internship: a UI to enter text, choose source/target languages, call a translation API, and display the result, plus the optional copy and text-to-speech features.
- Swapping out the translation provider (e.g. for Google Cloud Translate or Microsoft Translator) only requires editing `callTranslateAPI()` in `script.js` — the rest of the UI is provider-agnostic.
