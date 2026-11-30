import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../css/style.css', import.meta.url)), 'utf8');

test('alle Knöpfe sind mindestens 56px hoch', () => {
  const tooSmall = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim();
    if (!/\.btn\b/.test(selector)) continue;
    for (const h of m[2].matchAll(/min-height:\s*(\d+)px/g)) {
      if (Number(h[1]) < 56) tooSmall.push(`${selector}: ${h[1]}px`);
    }
  }
  assert.deepEqual(tooSmall, []);
});

test('das Namensband liegt nicht über den Flicken', () => {
  const rule = /\.quilt-names\s*\{([^}]*)\}/.exec(css)?.[1] || '';
  assert.doesNotMatch(rule, /position:\s*absolute/);
});
