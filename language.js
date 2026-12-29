// The language of the site, shared by index.html and plan.html. Load it in <head>.
// Each page is written in the language of its <html lang>. The other two stand next to it:
//   <h2 data-de="Karte" data-es="Mapa">Map</h2>
//   <input placeholder="Search" data-de-placeholder="Suchen" data-es-placeholder="Buscar">
// Posts and route stops hold German text and the same fields in an "en" and an "es" block.
const siteLanguage = (() => {
  const STORAGE_KEY = 'journal-language';
  const LOCALES = { de: 'de-DE', en: 'en-GB', es: 'es-ES' };
  const FALLBACK = 'en';
  const ATTRIBUTES = ['alt', 'aria-label', 'placeholder', 'content'];
  const ZOOM_LABELS = { de: ['Vergrößern', 'Verkleinern'], en: ['Zoom in', 'Zoom out'], es: ['Acercar', 'Alejar'] };
  const isLanguage = value => Object.hasOwn(LOCALES, value);
  const root = document.documentElement;
  const source = root.lang;
  const listeners = [];

  function savedLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return isLanguage(saved) ? saved : null;
    } catch {
      return null; // Storage can be blocked; the browser language decides then.
    }
  }

  function browserLanguage() {
    const language = navigator.language?.slice(0, 2).toLowerCase();
    return isLanguage(language) ? language : FALLBACK;
  }

  let current = savedLanguage() ?? browserLanguage();
  root.lang = current;

  // Before the first change the original is kept in data-<source>, so it can come back.
  function translate(element, suffix, readValue, writeValue) {
    const original = `data-${source}${suffix}`;
    if (!element.hasAttribute(original)) element.setAttribute(original, readValue());
    writeValue(element.getAttribute(`data-${current}${suffix}`) ?? element.getAttribute(original));
  }

  function labelZoomButtons() {
    ['in', 'out'].forEach((direction, index) => {
      const button = document.querySelector(`.leaflet-control-zoom-${direction}`);
      button?.setAttribute('title', ZOOM_LABELS[current][index]);
      button?.setAttribute('aria-label', ZOOM_LABELS[current][index]);
    });
  }

  function showChoice() {
    const select = document.getElementById('language-select');
    if (!select) return;
    select.value = current;
    document.getElementById('language-code').textContent = current.toUpperCase();
  }

  function translatePage() {
    root.lang = current;
    const marker = `data-${Object.keys(LOCALES).find(language => language !== source)}`;
    for (const element of document.querySelectorAll(`[${marker}]`)) {
      translate(element, '', () => element.textContent, text => { element.textContent = text; });
    }
    for (const name of ATTRIBUTES) {
      for (const element of document.querySelectorAll(`[${marker}-${name}]`)) {
        translate(element, `-${name}`, () => element.getAttribute(name), text => element.setAttribute(name, text));
      }
    }
    labelZoomButtons();
    showChoice();
  }

  function show(language) {
    current = language;
    translatePage();
    listeners.forEach(listener => listener());
  }

  function set(language) {
    try { localStorage.setItem(STORAGE_KEY, language); } catch { /* The choice then lasts for this page only. */ }
    show(language);
  }

  function localize(item) {
    const translation = item[current];
    if (!translation) return item;
    const localized = { ...item, ...translation };
    return item.location ? { ...localized, location: { ...item.location, ...translation.location } } : localized;
  }

  function start() {
    translatePage();
    document.getElementById('language-select').addEventListener('change', event => set(event.target.value));
  }

  // Going back can restore a page as it was before the language was switched on the other page.
  addEventListener('pageshow', event => {
    const saved = savedLanguage();
    if (event.persisted && saved && saved !== current) show(saved);
  });

  return {
    get current() { return current; },
    get locale() { return LOCALES[current]; },
    translations: Object.keys(LOCALES).filter(language => language !== 'de'), // Posts and stops have German outside these blocks.
    set, start, localize, labelZoomButtons,
    onChange(listener) { listeners.push(listener); },
  };
})();
