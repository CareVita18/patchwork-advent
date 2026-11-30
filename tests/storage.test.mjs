import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, NS, NS_PREVIEW } from '../js/storage.js';
import { markOpened, openedDays, saveNote, getNotes, saveWord, getWord, forgetWord } from '../js/state.js';

function fakeBackend() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('Namensräume für echt und Vorschau sind getrennt', () => {
  const b = fakeBackend();
  createStore(NS, b).set('results', { x: 1 });
  assert.equal(createStore(NS_PREVIEW, b).get('results', null), null);
  assert.deepEqual(createStore(NS, b).get('results', null), { x: 1 });
  assert.equal(b.getItem('patchwork:results'), '{"x":1}');
});

test('Speicher, der wirft, fällt auf Arbeitsspeicher zurück', () => {
  const broken = {
    getItem() { throw new Error('gesperrt'); },
    setItem() { throw new Error('gesperrt'); },
    removeItem() { throw new Error('gesperrt'); },
  };
  const s = createStore(NS, broken);
  s.set('word', 'probe');
  assert.equal(s.get('word', null), 'probe');
});

test('ohne Speicher funktioniert es trotzdem', () => {
  const s = createStore(NS, null);
  s.set('a', 1);
  assert.equal(s.get('a', 0), 1);
});

test('kaputtes JSON liefert den Ersatzwert', () => {
  const b = fakeBackend();
  b.setItem('patchwork:kaputt', '{nicht json');
  assert.equal(createStore(NS, b).get('kaputt', 'fb'), 'fb');
});

test('openedDays ist sortiert und eindeutig', () => {
  const st = createStore(NS, fakeBackend());
  markOpened(st, 3);
  markOpened(st, 1);
  markOpened(st, 3);
  assert.deepEqual(openedDays(st), [1, 3]);
});

test('leere Notiz entfernt den Eintrag', () => {
  const st = createStore(NS, fakeBackend());
  saveNote(st, 2, 'kennen', 'Tanzschule');
  assert.deepEqual(getNotes(st), { 2: { kennen: 'Tanzschule' } });
  saveNote(st, 2, 'kennen', '');
  assert.deepEqual(getNotes(st), { 2: {} });
});

test('Zauberwort merken und vergessen', () => {
  const st = createStore(NS, fakeBackend());
  assert.equal(getWord(st), null);
  saveWord(st, 'probe');
  assert.equal(getWord(st), 'probe');
  forgetWord(st);
  assert.equal(getWord(st), null);
});
