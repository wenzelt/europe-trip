import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, copyFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const script = await read('language.js');
const pages = { 'index.html': { source: 'en', other: 'de' }, 'plan.html': { source: 'de', other: 'en' } };

// Just enough of a browser to run language.js.
function load({ saved = null, browser = 'en-GB', source = 'en', elements = [] } = {}) {
  const store = new Map(saved ? [['journal-language', saved]] : []);
  const documentElement = { lang: source };
  const context = {
    document: { documentElement, querySelectorAll: selector => elements.filter(el => selector === `[${el.hook}]`), getElementById: () => null, querySelector: () => null },
    navigator: { language: browser },
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
    addEventListener() {},
  };
  return { language: runInNewContext(`${script}; siteLanguage`, context), documentElement, store };
}

function element(hook, attributes, textContent = '') {
  const values = new Map(Object.entries(attributes));
  return {
    hook, textContent,
    hasAttribute: name => values.has(name),
    getAttribute: name => values.get(name) ?? null,
    setAttribute: (name, value) => values.set(name, value),
  };
}

test('the browser language decides until the visitor has chosen', () => {
  assert.equal(load({ browser: 'de-AT' }).language.current, 'de');
  assert.equal(load({ browser: 'fr-FR' }).language.current, 'en');
  assert.equal(load({ browser: 'de-DE', saved: 'en' }).language.current, 'en');
  assert.equal(load({ browser: 'en-GB', saved: 'nonsense' }).language.current, 'en');
});

test('switching translates text and attributes, both ways, and remembers the choice', () => {
  const heading = element('data-de', { 'data-de': 'Karte' }, 'Map');
  const input = element('data-de-placeholder', { 'data-de-placeholder': 'Suchen', placeholder: 'Search' });
  const { language, documentElement, store } = load({ elements: [heading, input] });
  let calls = 0;
  language.onChange(() => { calls += 1; });
  language.set('de');
  assert.deepEqual([heading.textContent, input.getAttribute('placeholder'), documentElement.lang], ['Karte', 'Suchen', 'de']);
  assert.equal(store.get('journal-language'), 'de');
  language.set('en');
  assert.deepEqual([heading.textContent, input.getAttribute('placeholder'), documentElement.lang], ['Map', 'Search', 'en']);
  assert.equal(calls, 2);
});

test('localize swaps in the English block but keeps coordinates, and leaves German alone', () => {
  const entry = { title: 'Hallo', route_order: 3, location: { name: 'Nürnberg', lat: 49 }, en: { title: 'Hello', location: { name: 'Nuremberg' } } };
  const english = load({ saved: 'en' }).language.localize(entry);
  assert.deepEqual([english.title, english.route_order, english.location.name, english.location.lat], ['Hello', 3, 'Nuremberg', 49]);
  assert.equal(load({ saved: 'de' }).language.localize(entry).title, 'Hallo');
});

for (const [page, { source, other }] of Object.entries(pages)) {
  test(`${page}: has the language button in its bar and loads the shared script before the content`, async () => {
    const html = await read(page);
    const bar = html.match(/<header[\s\S]*?<\/header>/)[0];
    assert.match(bar, /<button[^>]*id="language-toggle"/);
    assert.ok(html.slice(0, html.indexOf('</head>')).includes('src="./language.js"'));
    assert.match(html, new RegExp(`<html lang="${source}">`));
  });

  test(`${page}: no visible text or label is left without its ${other} version`, async () => {
    const html = await read(page);
    const body = html.slice(html.indexOf('<body>')).replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/g, '');
    const same = /^(?:Journal|\d+|[\s,.:()·–]*|München|Cádiz|Tarifa|8\. Feb\.|Benjamin Smith.*|Olivier Bruchez.*|Deutsch|English|DE|EN)$/;
    for (const [, tag, text] of body.matchAll(/(<[a-z][^>]*>)([^<]+)/g)) {
      if (same.test(text.trim())) continue;
      assert.match(tag, new RegExp(`\\bdata-${other}="[^"]+"`), `Not translated: ${text.trim()}`);
    }
    for (const [tag] of body.matchAll(/<[a-z][^>]*>/g)) {
      if (tag.includes('id="language-toggle"')) continue;
      for (const name of ['alt', 'aria-label', 'placeholder']) {
        if (new RegExp(` ${name}="[^"]+"`).test(tag)) assert.match(tag, new RegExp(`data-${other}-${name}="[^"]+"`), tag);
      }
    }
  });
}

test('every route stop has a complete English version', async () => {
  const route = JSON.parse((await read('plan.html')).match(/const ROUTE = (\[[\s\S]*?\]);/)[1]);
  for (const stop of route) {
    assert.ok(stop.en?.name && stop.en.desc && stop.en.activities, `${stop.name} lacks English`);
    assert.notEqual(stop.en.desc, stop.desc);
    assert.equal(stop.en.activities.length, stop.activities.length, `${stop.name}: every idea needs its English version`);
    stop.en.activities.forEach((idea, index) => assert.notEqual(idea, stop.activities[index]));
    assert.doesNotMatch(JSON.stringify(stop.en), /[ßÄÖÜ]|(?<!\p{L})(?:und|der|die|das|mit|wir|ein|eine|von|vom|im|auf|für|nach|zum)(?!\p{L})/u, `${stop.name}: German left in the English text`);
  }
});

async function validate(change) {
  const folder = await mkdtemp(join(tmpdir(), 'entries-'));
  try {
    await mkdir(join(folder, 'data'));
    await mkdir(join(folder, 'scripts'));
    await copyFile(fileURLToPath(new URL('scripts/validate-content.mjs', root)), join(folder, 'scripts/validate-content.mjs'));
    const data = JSON.parse(await read('data/entries.json'));
    change(data);
    await writeFile(join(folder, 'data/entries.json'), JSON.stringify(data));
    return spawnSync(process.execPath, [join(folder, 'scripts/validate-content.mjs')], { encoding: 'utf8' });
  } finally {
    await rm(folder, { recursive: true });
  }
}

test('the content check rejects a post without complete German and English text', async () => {
  assert.equal((await validate(() => {})).status, 0);
  const broken = [
    data => { delete data.entries[0].en; },
    data => { data.entries[0].en.title = ' '; },
    data => { data.entries[0].en.body.pop(); },
    data => { data.entries[0].en.body = data.entries[0].body; },
    data => { data.entries[0].en.highlights.pop(); },
    data => { data.entries[0].en.tags = []; },
    data => { delete data.entries[0].en.location; },
    data => { delete data.entries[0].en.location.region; },
    data => { data.entries[0].links = [{ label: 'Mehr', url: 'https://example.org' }]; },
    data => { delete data.trip.en; },
  ];
  for (const change of broken) assert.equal((await validate(change)).status, 1, change.toString());
});

test('the instructions for writing posts ask for German and English', async () => {
  const guide = await read('AGENTS.md');
  assert.match(guide, /Every post is written in German and in English/);
  const example = JSON.parse(guide.match(/```json\n([\s\S]*?)```/)[1]);
  assert.ok(example.en.title && example.en.body.length === example.body.length);
  const schema = JSON.parse(await read('data/entries.schema.json'));
  assert.ok(schema.$defs.entry.required.includes('en'));
});
