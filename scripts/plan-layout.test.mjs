import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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
