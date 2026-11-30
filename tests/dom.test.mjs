import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compact } from '../js/dom.js';

test('compact entfernt null, undefined und false – auch verschachtelt', () => {
  assert.deepEqual(compact([null, 'a', false, ['b', undefined, [null, 'c']], 0, '']), ['a', 'b', 'c', 0, '']);
});

// replaceChildren() schreibt null wörtlich als Text „null“ in die Seite.
// Darum darf kein Aufruf einen Zweig „… : null“ direkt übergeben – nur über compact().
function callArgs(source, name) {
  const calls = [];
  let i = source.indexOf(name);
  while (i !== -1) {
    let depth = 0;
    let j = i + name.length - 1;
    for (; j < source.length; j++) {
      if (source[j] === '(') depth++;
      else if (source[j] === ')' && --depth === 0) break;
    }
    calls.push(source.slice(i + name.length, j));
    i = source.indexOf(name, j);
  }
  return calls;
}

// Nur was direkt in replaceChildren(…) steht zählt; in el(…) verschachtelte Teile filtert el selbst.
function topLevel(args) {
  let depth = 0;
  let out = '';
  for (const ch of args) {
    if (ch === '(') depth++;
    if (depth === 0) out += ch;
    if (ch === ')') depth--;
  }
  return out;
}

test('kein replaceChildren() bekommt einen null-Zweig ohne compact()', () => {
  const root = fileURLToPath(new URL('../js/', import.meta.url));
  const files = [
    ...readdirSync(root).filter((f) => f.endsWith('.js')).map((f) => join(root, f)),
    ...readdirSync(join(root, 'blocks')).filter((f) => f.endsWith('.js')).map((f) => join(root, 'blocks', f)),
  ];
  const offenders = [];
  for (const file of files) {
    for (const args of callArgs(readFileSync(file, 'utf8'), '.replaceChildren(')) {
      if (/:\s*null\b/.test(topLevel(args.slice(1)))) offenders.push(file);
    }
  }
  assert.deepEqual(offenders, []);
});
