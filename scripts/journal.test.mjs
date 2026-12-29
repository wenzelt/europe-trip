import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const html = await read('index.html');
const css = await read('design-system.css');

// The live counter is plain browser code in index.html; load it without a DOM.
const consts = html.match(/const TRIP_START[^\n]*\n(?:\s*const TRIP_(?:END|DAYS)[^\n]*\n)*/)?.[0] ?? '';
const fn = html.match(/function tripStatus[\s\S]*?\n    }\n/)?.[0] ?? '';
const tripStatus = new Function(`${consts}\n${fn}\nreturn tripStatus;`)();
const words = new Function(`${html.match(/const TEXTS = \{[\s\S]*?\n    \};/)?.[0] ?? ''}\nreturn TEXTS;`)();
const day = (y, m, d) => new Date(y, m - 1, d, 15);

test('live status speaks German too', () => {
  assert.equal(tripStatus(words.de, day(2027, 2, 1)), 'Abfahrt in 7 Tagen');
  assert.equal(tripStatus(words.de, day(2027, 2, 7)), 'Abfahrt in 1 Tag');
  assert.equal(tripStatus(words.de, day(2027, 2, 8)), 'Tag 1 von 76');
  assert.equal(tripStatus(words.de, day(2027, 4, 25)), 'Wieder zu Hause');
});

test('live status speaks Spanish too', () => {
  assert.equal(tripStatus(words.es, day(2027, 2, 1)), 'Salida en 7 días');
  assert.equal(tripStatus(words.es, day(2027, 2, 7)), 'Salida en 1 día');
  assert.equal(tripStatus(words.es, day(2027, 2, 8)), 'Día 1 de 76');
});

test('all languages offer the same words', () => {
  for (const language of ['de', 'es']) {
    assert.deepEqual(Object.keys(words[language]), Object.keys(words.en));
    assert.deepEqual(Object.keys(words[language].statuses), Object.keys(words.en.statuses));
  }
});

test('live status counts down to departure and is singular on the last day', () => {
  assert.equal(tripStatus(words.en, day(2027, 2, 1)), 'Departure in 7 days');
  assert.equal(tripStatus(words.en, day(2027, 2, 7)), 'Departure in 1 day');
});

test('live status shows Day N of 76 from 8 Feb to 24 Apr 2027', () => {
  assert.equal(tripStatus(words.en, day(2027, 2, 8)), 'Day 1 of 76');
  assert.equal(tripStatus(words.en, day(2027, 4, 24)), 'Day 76 of 76');
});

test('live status says Home again from 25 Apr 2027', () => {
  assert.equal(tripStatus(words.en, day(2027, 4, 25)), 'Home again');
  assert.equal(tripStatus(words.en, day(2028, 1, 1)), 'Home again');
});

test('hero keeps the title, the dates and a static live fallback without script', () => {
  assert.match(html, /<h1[^>]*id="trip-title"[^>]*>\s*Our Parental Leave\s+in Europe/);
  assert.match(html, /class="dates"[^>]*>8 Feb – 25 Apr 2027</);
  assert.match(html, /id="trip-live"[^>]*>[^<]+</);
});

test('the bar links to the route plan', () => {
  assert.match(html, /<a class="plan-link" href="\.\/plan\.html"/);
});

test('page loads tokens.css and fonts.css before its own stylesheet, with no inline palette', () => {
  const order = ['./tokens.css', './fonts.css', './design-system.css'].map(h => html.indexOf(`href="${h}"`));
  assert.ok(order.every(i => i > -1) && order[0] < order[1] && order[1] < order[2]);
  assert.doesNotMatch(html, /<style/i);
  assert.doesNotMatch(css, /@import/);
});

test('every image has alt text and explicit size; script-filled pictures record theirs on load', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\balt=/, tag);
    if (!/\bsrc="/.test(tag)) continue; // filled by script, see keepSize
    assert.match(tag, /\bwidth="\d+"/, tag);
    assert.match(tag, /\bheight="\d+"/, tag);
  }
  assert.match(html, /function keepSize[\s\S]*setAttribute\('width'[\s\S]*setAttribute\('height'/);
  assert.match(html, /keepSize\(image\)/);
});

test('every found picture shown on the page is credited in the footer', async () => {
  const credits = JSON.parse(await read('assets/found/credits.json'));
  const shown = new Set([...html.matchAll(/assets\/found\/([\w.-]+)/g)].map(m => m[1]));
  const imprint = html.match(/class="imprint"[\s\S]*?<\/p>/)?.[0] ?? '';
  assert.ok(shown.size >= 1);
  for (const file of shown) {
    await access(new URL(`assets/found/${file}`, root));
    const credit = credits.find(item => item.file.endsWith(file));
    assert.ok(credit, `${file} missing from credits.json`);
    const [author] = credit.creator.split(' from '); // Commons names some authors "X from Y"
    assert.ok(imprint.includes(author), `${author} not credited`);
    assert.ok(imprint.includes(credit.license), `${credit.license} not named for ${file}`);
  }
});

test('search and status filter stay hidden until there are enough stories to need them', () => {
  assert.match(html, /<div class="tools" id="tools"[^>]*\bhidden\b/);
  assert.match(html, /const TOOLS_FROM = \d+;/);
  assert.match(html, /getElementById\('tools'\)\.hidden = state\.entries\.length < TOOLS_FROM/);
});

test('journal keeps one of each: no statistics, preview pane, view switcher or decorative cards', () => {
  assert.doesNotMatch(html, /summary-row|class="preview"|view-switcher|class="slip|class="folder|postcard/);
  assert.equal(html.match(/<nav\b/g).length, 1);
});

test('newest story comes first in the list while the map keeps the travel order', () => {
  assert.match(html, /const newestFirst = entries => \[\.\.\.entries\]\.sort\(\(a, b\) => b\.route_order - a\.route_order\)/);
  assert.match(html, /const sorted = \[\.\.\.entries\]\.sort\(\(a, b\) => a\.route_order - b\.route_order\)/);
});

test('loading the data never starts an animated zoom that would override the fit to all stories', () => {
  const init = html.match(/async function init\(\)[\s\S]*?\n    }\n/)[0];
  assert.doesNotMatch(init, /setView/);
});

test('one finger scrolls the page over the journal map on touch screens', () => {
  assert.match(html, /dragging: !window\.matchMedia\('\(pointer: coarse\)'\)\.matches/);
});

test('reduced motion turns animation and transitions off', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce[\s\S]*animation:\s*none/);
});
