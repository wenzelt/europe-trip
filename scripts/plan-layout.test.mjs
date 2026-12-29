import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('plan.html', root), 'utf8');
const css = await readFile(new URL('plan.css', root), 'utf8');

test('the stage list is on the page at load, not behind a button', () => {
  assert.match(html, /<section id="view-list"(?![^>]*\bhidden\b)[^>]*>/);
  assert.match(html, /<section id="view-stop"[^>]*\bhidden\b/);
  assert.doesNotMatch(html, /id="btn-plan"/);
});

test('map and panel sit side by side in the layout, so neither covers the other', () => {
  assert.match(css, /grid-template-areas:\s*"bar"\s*"map"\s*"panel"/);
  assert.match(css, /grid-template-areas:\s*"bar map"\s*"panel map"/);
  assert.doesNotMatch(css, /#panel\s*\{[^}]*position:\s*(?:absolute|fixed)/);
});

test('the planner leaves out the statistics bar, replay and fullscreen controls', () => {
  assert.doesNotMatch(html, /id="stats"|id="btn-replay"|id="btn-fs"|p-progress/);
});

test('a stage can be left, and stepped through, from its details', () => {
  assert.match(html, /<button[^>]*id="btn-all"[^>]*>[\s\S]*?Alle Etappen/);
  assert.match(html, /id="btn-prev"/);
  assert.match(html, /id="btn-next"/);
});

test('a stop without a night is labelled as a day stop, a longer one with its nights', () => {
  const source = html.match(/const nightsAt[\s\S]*?function stayLabel[\s\S]*?\n\}/)[0];
  const stayLabel = runInNewContext(`${source}; stayLabel`, { Intl, Date, siteLanguage: { current: 'de', locale: 'de-DE' } });
  const english = runInNewContext(`${source}; stayLabel`, { Intl, Date, siteLanguage: { current: 'en', locale: 'en-GB' } });
  assert.equal(stayLabel({ type: 'visit', arrival: '2027-03-04', departure: '2027-03-04' }), '4. März · Tagesstopp');
  assert.match(stayLabel({ type: 'drive', arrival: '2027-04-12', departure: '2027-04-13' }), /· 1 Nacht$/);
  assert.equal(english({ type: 'visit', arrival: '2027-03-04', departure: '2027-03-04' }), '4 Mar · Day stop');
  assert.match(english({ type: 'stay', arrival: '2027-02-21', departure: '2027-03-04' }), /· 11 nights$/);
});

test('the station, night and country counts in the text match the route', async () => {
  const route = JSON.parse(html.match(/const ROUTE = (\[[\s\S]*?\]);/)[1]);
  const llms = await readFile(new URL('llms.txt', root), 'utf8');
  const readme = await readFile(new URL('README.md', root), 'utf8');
  const count = route.length;
  const nights = (Date.parse(route.at(-1).arrival) - Date.parse(route[0].arrival)) / 86400000;
  assert.equal(html.match(/(\d+) Stationen/g).every(text => text === `${count} Stationen`), true);
  assert.match(html, new RegExp(`id="stop-count">${count}<`));
  assert.match(html, new RegExp(`id="country-count">${new Set(route.map(stop => stop.countryCode)).size}<`));
  const journal = await readFile(new URL('index.html', root), 'utf8');
  assert.match(journal, new RegExp(`See all ${count} stops`));
  assert.match(llms, new RegExp(`${count} stations and ${nights} nights`));
  assert.match(readme, new RegExp(`${count} Stationen, ${nights} Nächte`));
  for (const stop of route) {
    assert.ok(readme.includes(`| ${stop.arrival} | ${stop.departure} | ${stop.name} |`), `README table lacks ${stop.name}`);
  }
});
