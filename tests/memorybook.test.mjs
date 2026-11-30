import test from 'node:test';
import assert from 'node:assert/strict';
import { bookEntries, bookText } from '../js/blocks/memorybook.js';

const prompts = [
  { day: 2, id: 'kennen', text: 'Wo habt ihr euch kennengelernt?' },
  { day: 2, id: 'date', text: 'Wie war das erste Date?' },
  { day: 11, id: 'urlaub', text: 'Schönster Urlaub?' },
];

test('bookEntries nimmt nur beantwortete Fragen, in Kalender-Reihenfolge', () => {
  const notes = { 11: { urlaub: 'Ostsee' }, 2: { kennen: 'Tanzschule' } };
  assert.deepEqual(bookEntries(prompts, notes), [
    { day: 2, text: 'Wo habt ihr euch kennengelernt?', answer: 'Tanzschule' },
    { day: 11, text: 'Schönster Urlaub?', answer: 'Ostsee' },
  ]);
});

test('bookEntries ohne Notizen ist leer', () => {
  assert.deepEqual(bookEntries(prompts, {}), []);
  assert.deepEqual(bookEntries(undefined, undefined), []);
});

test('bookText ergibt einen teilbaren Text', () => {
  const text = bookText([
    { day: 2, text: 'Wo habt ihr euch kennengelernt?', answer: 'Tanzschule' },
    { day: 11, text: 'Schönster Urlaub?', answer: 'Ostsee' },
  ]);
  assert.equal(
    text,
    'Unser Erinnerungsbuch – Advent 2026\n\n2. Dezember – Wo habt ihr euch kennengelernt?\nTanzschule\n\n11. Dezember – Schönster Urlaub?\nOstsee',
  );
});
