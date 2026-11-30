import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, formatText } from '../js/format.js';

test('escapeHtml maskiert HTML', () => {
  assert.equal(escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

test('formatText maskiert Skripte', () => {
  assert.equal(formatText('<script>'), '<p>&lt;script&gt;</p>');
});

test('formatText kennt fett, Zeilenumbruch und Absätze', () => {
  assert.equal(formatText('a **b**\nc\n\nd'), '<p>a <strong>b</strong><br>c</p><p>d</p>');
});

test('formatText ohne Text ist leer', () => {
  assert.equal(formatText(''), '');
});
