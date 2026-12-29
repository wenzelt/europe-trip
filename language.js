// The language of the site, shared by index.html and plan.html. Load it in <head>.
// Each page is written in the language of its <html lang>. The other one stands next to it:
//   <h2 data-de="Karte">Map</h2>   <input placeholder="Search" data-de-placeholder="Suchen">
// Posts and route stops hold German text and an "en" block with the same fields in English.
const siteLanguage = (() => {
  const STORAGE_KEY = 'journal-language';
  const ATTRIBUTES = ['alt', 'aria-label', 'placeholder'];
  const NAMES = { de: 'Deutsch', en: 'English' };
  const ZOOM_LABELS = { de: ['Vergrößern', 'Verkleinern'], en: ['Zoom in', 'Zoom out'] };
  const opposite = language => (language === 'de' ? 'en' : 'de');
  const root = document.documentElement;
  const source = root.lang;
  const listeners = [];

  function savedLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'de' || saved === 'en' ? saved : null;
    } catch {
      return null; // Storage can be blocked; the browser language decides then.
    }
  }

  let current = savedLanguage() ?? (navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en');
  root.lang = current;

  // Before the first change the original is kept in data-<source>, so it can come back.
  function translate(element, suffix, readValue, writeValue) {
    const original = `data-${source}${suffix}`;
    if (!element.hasAttribute(original)) element.setAttribute(original, readValue());
    writeValue(element.getAttribute(`data-${current}${suffix}`));
  }

  function labelZoomButtons() {
    ['in', 'out'].forEach((direction, index) => {
      const button = document.querySelector(`.leaflet-control-zoom-${direction}`);
      button?.setAttribute('title', ZOOM_LABELS[current][index]);
      button?.setAttribute('aria-label', ZOOM_LABELS[current][index]);
    });
  }

  // The button names the language it switches to, in that language.
  function labelToggle() {
    const button = document.getElementById('language-toggle');
    if (!button) return;
    const target = opposite(current);
    button.lang = target;
    button.setAttribute('aria-label', NAMES[target]);
    button.querySelector('.name-long').textContent = NAMES[target];
    button.querySelector('.name-short').textContent = target.toUpperCase();
  }

  function translatePage() {
    root.lang = current;
    const marker = `data-${opposite(source)}`;
    for (const element of document.querySelectorAll(`[${marker}]`)) {
      translate(element, '', () => element.textContent, text => { element.textContent = text; });
    }
    for (const name of ATTRIBUTES) {
      for (const element of document.querySelectorAll(`[${marker}-${name}]`)) {
        translate(element, `-${name}`, () => element.getAttribute(name), text => element.setAttribute(name, text));
      }
    }
    labelZoomButtons();
    labelToggle();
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
    if (current !== 'en' || !item.en) return item;
    const english = { ...item, ...item.en };
    return item.location ? { ...english, location: { ...item.location, ...item.en.location } } : english;
  }

  function start() {
    translatePage();
    document.getElementById('language-toggle').addEventListener('click', () => set(opposite(current)));
  }

  // Going back can restore a page as it was before the language was switched on the other page.
  addEventListener('pageshow', event => {
    const saved = savedLanguage();
    if (event.persisted && saved && saved !== current) show(saved);
  });

  return {
    get current() { return current; },
    get locale() { return current === 'de' ? 'de-DE' : 'en-GB'; },
    set, start, localize, labelZoomButtons,
    onChange(listener) { listeners.push(listener); },
  };
})();
