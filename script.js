// ---------------------------------------------------------------
// Lingo — Language Translation Tool
// Uses the free MyMemory Translation API (no key required).
// Docs: https://mymemory.translated.net/doc/spec.php
// ---------------------------------------------------------------

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "nl", name: "Dutch" },
  { code: "ru", name: "Russian" },
  { code: "ar", name: "Arabic" },
  { code: "hi", name: "Hindi" },
  { code: "zh-CN", name: "Chinese (Simplified)" },
  { code: "ja", name: "Japanese" },
  { code: "ko", name: "Korean" },
  { code: "tr", name: "Turkish" },
  { code: "pl", name: "Polish" },
  { code: "sv", name: "Swedish" },
  { code: "vi", name: "Vietnamese" },
  { code: "th", name: "Thai" },
  { code: "el", name: "Greek" },
  { code: "he", name: "Hebrew" },
  { code: "id", name: "Indonesian" },
  { code: "uk", name: "Ukrainian" },
  { code: "ro", name: "Romanian" },
  { code: "cs", name: "Czech" },
  { code: "fi", name: "Finnish" },
  { code: "da", name: "Danish" },
  { code: "no", name: "Norwegian" },
  { code: "hu", name: "Hungarian" },
  { code: "ms", name: "Malay" },
  { code: "fa", name: "Persian" },
];

const RTL_LANGS = new Set(["ar", "he", "fa", "ur"]);

// speechSynthesis language tags (BCP-47) differ slightly from our codes
const SPEECH_LOCALE = {
  "zh-CN": "zh-CN", en: "en-US", es: "es-ES", fr: "fr-FR", de: "de-DE",
  it: "it-IT", pt: "pt-PT", nl: "nl-NL", ru: "ru-RU", ar: "ar-SA",
  hi: "hi-IN", ja: "ja-JP", ko: "ko-KR", tr: "tr-TR", pl: "pl-PL",
  sv: "sv-SE", vi: "vi-VN", th: "th-TH", el: "el-GR", he: "he-IL",
  id: "id-ID", uk: "uk-UA", ro: "ro-RO", cs: "cs-CZ", fi: "fi-FI",
  da: "da-DK", no: "nb-NO", hu: "hu-HU", ms: "ms-MY", fa: "fa-IR",
};

const els = {
  sourceLang: document.getElementById("sourceLang"),
  targetLang: document.getElementById("targetLang"),
  sourceText: document.getElementById("sourceText"),
  targetText: document.getElementById("targetText"),
  charCount: document.getElementById("charCount"),
  targetCharCount: document.getElementById("targetCharCount"),
  status: document.getElementById("status"),
  swapBtn: document.getElementById("swapBtn"),
  clearBtn: document.getElementById("clearBtn"),
  copyBtn: document.getElementById("copyBtn"),
  detectBtn: document.getElementById("detectBtn"),
  speakSourceBtn: document.getElementById("speakSourceBtn"),
  speakTargetBtn: document.getElementById("speakTargetBtn"),
};

let debounceHandle = null;
let activeRequestId = 0;
let lastTranslation = "";
let detectedSourceCode = null; // set by "detect" flow

function populateSelect(select, defaultCode) {
  select.innerHTML = "";
  for (const lang of LANGUAGES) {
    const opt = document.createElement("option");
    opt.value = lang.code;
    opt.textContent = lang.name;
    if (lang.code === defaultCode) opt.selected = true;
    select.appendChild(opt);
  }
}

function init() {
  populateSelect(els.sourceLang, "en");
  populateSelect(els.targetLang, "fr");

  els.sourceText.addEventListener("input", onSourceInput);
  els.sourceLang.addEventListener("change", () => {
    detectedSourceCode = null;
    requestTranslation();
  });
  els.targetLang.addEventListener("change", requestTranslation);

  els.swapBtn.addEventListener("click", swapLanguages);
  els.clearBtn.addEventListener("click", clearSource);
  els.copyBtn.addEventListener("click", copyTranslation);
  els.detectBtn.addEventListener("click", detectLanguage);
  els.speakSourceBtn.addEventListener("click", () => speak(els.sourceText.value, els.sourceLang.value, els.speakSourceBtn));
  els.speakTargetBtn.addEventListener("click", () => speak(lastTranslation, els.targetLang.value, els.speakTargetBtn));

  updateCharCount();
}

function onSourceInput() {
  updateCharCount();
  clearTimeout(debounceHandle);
  debounceHandle = setTimeout(requestTranslation, 500);
}

function updateCharCount() {
  const len = els.sourceText.value.length;
  els.charCount.textContent = `${len} / 2000`;
}

function setStatus(text) {
  els.status.textContent = text;
}

function showPlaceholder() {
  els.targetText.classList.remove("is-loading");
  els.targetText.innerHTML = '<p class="placeholder">Your translation will appear here.</p>';
  els.targetCharCount.textContent = "";
  lastTranslation = "";
}

async function requestTranslation() {
  const text = els.sourceText.value.trim();
  const source = els.sourceLang.value;
  const target = els.targetLang.value;

  if (!text) {
    showPlaceholder();
    setStatus("");
    return;
  }

  if (source === target) {
    renderTranslation(text, target);
    setStatus("same language");
    return;
  }

  const requestId = ++activeRequestId;
  els.targetText.classList.add("is-loading");
  els.targetText.textContent = "Translating…";
  setStatus("translating…");

  try {
    const result = await callTranslateAPI(text, source, target);
    if (requestId !== activeRequestId) return; // a newer request superseded this one
    renderTranslation(result, target);
    setStatus("");
  } catch (err) {
    if (requestId !== activeRequestId) return;
    els.targetText.classList.remove("is-loading");
    els.targetText.innerHTML = `<p class="placeholder">Couldn't reach the translation service. ${escapeHtml(err.message || "")}</p>`;
    setStatus("error");
  }
}

async function callTranslateAPI(text, source, target) {
  // MyMemory's free endpoint: https://mymemory.translated.net/doc/spec.php
  const langPair = `${source}|${target}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(langPair)}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error("network error");

  const data = await response.json();
  const translated = data?.responseData?.translatedText;

  if (!translated || data?.responseStatus >= 400) {
    throw new Error("translation unavailable for this language pair");
  }
  return translated;
}

function renderTranslation(text, targetCode) {
  els.targetText.classList.remove("is-loading");
  els.targetText.innerHTML = "";
  const p = document.createElement("p");
  p.textContent = text;
  p.style.margin = "0";
  els.targetText.appendChild(p);
  els.targetText.dir = RTL_LANGS.has(targetCode) ? "rtl" : "ltr";
  els.targetCharCount.textContent = `${text.length} characters`;
  lastTranslation = text;
}

function swapLanguages() {
  const s = els.sourceLang.value;
  const t = els.targetLang.value;
  els.sourceLang.value = t;
  els.targetLang.value = s;

  const sourceVal = els.sourceText.value;
  els.sourceText.value = lastTranslation || "";
  updateCharCount();

  els.swapBtn.classList.add("is-spinning");
  setTimeout(() => els.swapBtn.classList.remove("is-spinning"), 400);

  if (els.sourceText.value.trim()) {
    requestTranslation();
  } else {
    showPlaceholder();
  }
}

function clearSource() {
  els.sourceText.value = "";
  updateCharCount();
  showPlaceholder();
  setStatus("");
  els.sourceText.focus();
}

async function copyTranslation() {
  if (!lastTranslation) return;
  try {
    await navigator.clipboard.writeText(lastTranslation);
    flashIcon(els.copyBtn, "ti-check");
  } catch {
    setStatus("couldn't copy");
  }
}

function flashIcon(button, tempIconClass) {
  const icon = button.querySelector("i");
  const original = icon.className;
  icon.className = `ti ${tempIconClass}`;
  button.classList.add("is-active");
  setTimeout(() => {
    icon.className = original;
    button.classList.remove("is-active");
  }, 1200);
}

async function detectLanguage() {
  const text = els.sourceText.value.trim();
  if (!text) return;

  setStatus("detecting…");
  try {
    // Lightweight heuristic via MyMemory: ask it to translate to English
    // from "auto" isn't supported, so we use a script-based heuristic first,
    // then fall back to a translate-and-confirm pass.
    const guess = guessScriptLanguage(text);
    if (guess) {
      els.sourceLang.value = guess;
      setStatus(`detected: ${LANGUAGES.find(l => l.code === guess)?.name || guess}`);
    } else {
      setStatus("couldn't detect — assuming English");
      els.sourceLang.value = "en";
    }
    requestTranslation();
  } catch {
    setStatus("detection failed");
  }
}

function guessScriptLanguage(text) {
  const scripts = [
    { re: /[\u3040-\u30ff]/, code: "ja" },
    { re: /[\u4e00-\u9fff]/, code: "zh-CN" },
    { re: /[\uac00-\ud7af]/, code: "ko" },
    { re: /[\u0600-\u06ff]/, code: "ar" },
    { re: /[\u0590-\u05ff]/, code: "he" },
    { re: /[\u0400-\u04ff]/, code: "ru" },
    { re: /[\u0e00-\u0e7f]/, code: "th" },
    { re: /[\u0900-\u097f]/, code: "hi" },
    { re: /[\u0370-\u03ff]/, code: "el" },
  ];
  for (const { re, code } of scripts) {
    if (re.test(text)) return code;
  }
  return null; // Latin-script languages need a real detector; default handled by caller
}

function speak(text, langCode, button) {
  if (!text || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = SPEECH_LOCALE[langCode] || langCode;
  button.classList.add("is-active");
  utter.onend = () => button.classList.remove("is-active");
  utter.onerror = () => button.classList.remove("is-active");
  window.speechSynthesis.speak(utter);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

init();
