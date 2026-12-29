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
const pages = { 'index.html': { source: 'en', others: ['de', 'es'] }, 'plan.html': { source: 'de', others: ['en', 'es'] } };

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
  assert.equal(load({ browser: 'es-MX' }).language.current, 'es');
  assert.equal(load({ browser: 'fr-FR' }).language.current, 'en');
  assert.equal(load({ browser: 'de-DE', saved: 'en' }).language.current, 'en');
  assert.equal(load({ browser: 'en-GB', saved: 'nonsense' }).language.current, 'en');
});

test('switching translates text and attributes, there and back, and remembers the choice', () => {
  const heading = element('data-de', { 'data-de': 'Karte', 'data-es': 'Mapa' }, 'Map');
  const input = element('data-de-placeholder', { 'data-de-placeholder': 'Suchen', 'data-es-placeholder': 'Buscar', placeholder: 'Search' });
  const { language, documentElement, store } = load({ elements: [heading, input] });
  let calls = 0;
  language.onChange(() => { calls += 1; });
  language.set('de');
  assert.deepEqual([heading.textContent, input.getAttribute('placeholder'), documentElement.lang], ['Karte', 'Suchen', 'de']);
  assert.equal(store.get('journal-language'), 'de');
  language.set('es');
  assert.deepEqual([heading.textContent, input.getAttribute('placeholder'), documentElement.lang, language.locale], ['Mapa', 'Buscar', 'es', 'es-ES']);
  language.set('en');
  assert.deepEqual([heading.textContent, input.getAttribute('placeholder'), documentElement.lang], ['Map', 'Search', 'en']);
  assert.equal(calls, 3);
});

test('localize swaps in the translated block but keeps coordinates, and leaves German alone', () => {
  const entry = { title: 'Hallo', route_order: 3, location: { name: 'Nürnberg', lat: 49 }, en: { title: 'Hello', location: { name: 'Nuremberg' } }, es: { title: 'Hola', location: { name: 'Núremberg' } } };
  const english = load({ saved: 'en' }).language.localize(entry);
  assert.deepEqual([english.title, english.route_order, english.location.name, english.location.lat], ['Hello', 3, 'Nuremberg', 49]);
  const spanish = load({ saved: 'es' }).language.localize(entry);
  assert.deepEqual([spanish.title, spanish.location.name, spanish.location.lat], ['Hola', 'Núremberg', 49]);
  assert.equal(load({ saved: 'de' }).language.localize(entry).title, 'Hallo');
});

for (const [page, { source, others }] of Object.entries(pages)) {
  test(`${page}: offers all three languages in its bar and loads the shared script before the content`, async () => {
    const html = await read(page);
    const bar = html.match(/<header[\s\S]*?<\/header>/)[0];
    const menu = bar.match(/<select[^>]*id="language-select"[\s\S]*?<\/select>/)[0];
    assert.deepEqual([...menu.matchAll(/value="(\w+)"/g)].map(match => match[1]), ['de', 'en', 'es']);
    assert.ok(html.slice(0, html.indexOf('</head>')).includes('src="./language.js"'));
    assert.match(html, new RegExp(`<html lang="${source}">`));
  });

  for (const other of others) test(`${page}: no visible text or label is left without its ${other} version`, async () => {
    const html = await read(page);
    const body = html.slice(html.indexOf('<body>')).replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/g, '');
    const same = /^(?:\d+|[\s,.:()·–]*|München|Cádiz|Tarifa|8\. Feb\.|Benjamin Smith.*|Olivier Bruchez.*|Deutsch|English|Español|EN)$/;
    for (const [, tag, text] of body.matchAll(/(<[a-z][^>]*>)([^<]+)/g)) {
      if (same.test(text.trim())) continue;
      assert.match(tag, new RegExp(`\\bdata-${other}="[^"]+"`), `Not translated: ${text.trim()}`);
    }
    for (const [tag] of body.matchAll(/<[a-z][^>]*>/g)) {
      for (const name of ['alt', 'aria-label', 'placeholder']) {
        if (new RegExp(` ${name}="[^"]+"`).test(tag)) assert.match(tag, new RegExp(`data-${other}-${name}="[^"]+"`), tag);
      }
    }
  });
}

for (const [language, name, foreign] of [
  ['en', 'English', /[ßÄÖÜ]|(?<!\p{L})(?:und|der|die|das|mit|wir|ein|eine|von|vom|im|auf|für|nach|zum)(?!\p{L})/u],
  ['es', 'Spanish', /[ßÄÖ]|(?<!\p{L})(?:und|der|die|das|mit|wir|eine|vom|auf|für|nach|the|and|with|of|for)(?!\p{L})/u],
]) test(`every route stop has a complete ${name} version`, async () => {
  const route = JSON.parse((await read('plan.html')).match(/const ROUTE = (\[[\s\S]*?\]);/)[1]);
  for (const stop of route) {
    const text = stop[language];
    assert.ok(text?.name && text.desc && text.activities, `${stop.name} lacks ${name}`);
    assert.notEqual(text.desc, stop.desc);
    assert.ok(stop.wiki.startsWith('https://de.wikipedia.org/') && text.wiki.startsWith(`https://${language}.wikipedia.org/`), `${stop.name}: Wikipedia link in the wrong language`);
    assert.equal(text.activities.length, stop.activities.length, `${stop.name}: every idea needs its ${name} version`);
    const versions = [stop, stop.en, stop.es].filter(version => version !== text);
    for (const version of versions) {
      assert.notEqual(text.desc, version.desc);
      text.activities.forEach((idea, index) => assert.notEqual(idea, version.activities[index]));
    }
    assert.doesNotMatch(JSON.stringify([text.name, text.desc, text.activities]), foreign, `${stop.name}: another language left in the ${name} text`);
  }
});

// The sample post from the writing instructions, so the example there is checked as well.
async function examplePost() {
  return JSON.parse((await read('AGENTS.md')).match(/```json\n([\s\S]*?)```/)[1]);
}

async function validate(change) {
  const folder = await mkdtemp(join(tmpdir(), 'entries-'));
  try {
    await mkdir(join(folder, 'data'));
    await mkdir(join(folder, 'scripts'));
    await copyFile(fileURLToPath(new URL('scripts/validate-content.mjs', root)), join(folder, 'scripts/validate-content.mjs'));
    const data = JSON.parse(await read('data/entries.json'));
    data.entries = [await examplePost()]; // The journal itself may be empty.
    change(data);
    await writeFile(join(folder, 'data/entries.json'), JSON.stringify(data));
    return spawnSync(process.execPath, [join(folder, 'scripts/validate-content.mjs')], { encoding: 'utf8' });
  } finally {
    await rm(folder, { recursive: true });
  }
}

test('the content check rejects a post without complete text in all three languages', async () => {
  assert.equal((await validate(() => {})).status, 0);
  const broken = [
    data => { delete data.entries[0].en; },
    data => { delete data.entries[0].es; },
    data => { data.entries[0].es.body = data.entries[0].en.body; },
    data => { data.entries[0].es.highlights.pop(); },
    data => { delete data.trip.es; },
    data => { data.entries[0].en.title = ' '; },
    data => { data.entries[0].en.body.pop(); },
    data => { data.entries[0].en.body = data.entries[0].body; },
    data => { data.entries[0].en.highlights.pop(); },
    data => { data.entries[0].en.tags = []; },
    data => { delete data.entries[0].en.location; },
    data => { delete data.entries[0].en.location.region; },
    data => { data.entries[0].links = [{ label: 'Mehr', label_en: 'More', url: 'https://example.org' }]; },
    data => { delete data.trip.en; },
  ];
  for (const change of broken) assert.equal((await validate(change)).status, 1, change.toString());
});

test('the instructions for writing posts ask for all three languages', async () => {
  const guide = await read('AGENTS.md');
  assert.match(guide, /Every post is written in German, English, and Spanish/);
  const example = await examplePost();
  for (const language of ['en', 'es']) assert.ok(example[language].title && example[language].body.length === example.body.length);
  const schema = JSON.parse(await read('data/entries.schema.json'));
  assert.ok(['en', 'es'].every(language => schema.$defs.entry.required.includes(language)));
});
