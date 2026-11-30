import test from 'node:test';
import assert from 'node:assert/strict';
import { findLeaks, checkDataShape } from '../tools/check.mjs';

test('findLeaks findet Namen unabhängig von Groß-/Kleinschreibung', () => {
  assert.deepEqual(findLeaks([{ path: 'a.html', content: 'Hallo TESTA!' }], ['Testa']), [
    { path: 'a.html', word: 'Testa' },
  ]);
});

test('findLeaks ignoriert Wortteile', () => {
  assert.deepEqual(findLeaks([{ path: 'a.html', content: 'Testanlage und Bestesta' }], ['Testa']), []);
});

test('findLeaks findet Namen mit Umlaut', () => {
  assert.deepEqual(findLeaks([{ path: 'b.js', content: "const n = 'Jürgen';" }], ['jürgen']), [
    { path: 'b.js', word: 'jürgen' },
  ]);
});

test('findLeaks ignoriert leere Wörter', () => {
  assert.deepEqual(findLeaks([{ path: 'a.html', content: 'irgendwas' }], ['', '  ']), []);
});

test('checkDataShape: verschlüsseltes Türchen ist ok, Klartext nicht', () => {
  assert.equal(checkDataShape('data/tuer-01.json', '{"iv":"a","ct":"b"}'), null);
  assert.match(checkDataShape('data/tuer-01.json', '{"title":"Hallo"}'), /nicht verschlüsselt/);
});

test('checkDataShape: index.json nur mit erwarteten Feldern', () => {
  const ok = { v: 1, salt: 's', iterations: 1, meta: { iv: 'a', ct: 'b' }, days: { 1: 'stern' } };
  assert.equal(checkDataShape('data/index.json', JSON.stringify(ok)), null);
  assert.match(checkDataShape('data/index.json', JSON.stringify({ ...ok, names: ['x'] })), /unerwartete Felder/);
  assert.match(checkDataShape('data/index.json', JSON.stringify({ ...ok, meta: { players: 'x' } })), /meta/);
});

test('checkDataShape: fremde Datei in data/ fällt auf', () => {
  assert.match(checkDataShape('data/notizen.txt', 'hallo'), /unerwartete Datei/);
});
