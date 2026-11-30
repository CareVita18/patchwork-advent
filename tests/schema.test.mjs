import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDoor, validateMeta } from '../tools/schema.mjs';

const validDoor = {
  day: 1,
  title: 'Willkommen',
  pattern: 'stern',
  blocks: [
    { type: 'text', body: 'Hallo' },
    { type: 'quiz', questions: [{ q: 'Frage?', a: 'Antwort' }] },
  ],
  stundenzettel: 'Eintrag',
};

test('gültiges Türchen hat keine Fehler', () => {
  assert.deepEqual(validateDoor(validDoor), []);
});

test('Tag außerhalb 1–24 ist ein Fehler', () => {
  assert.match(validateDoor({ ...validDoor, day: 25 }).join(), /day/);
});

test('unbekanntes Muster ist ein Fehler', () => {
  assert.match(validateDoor({ ...validDoor, pattern: 'pink' }).join(), /pattern/);
});

test('unbekannter Blocktyp wird genannt', () => {
  assert.match(validateDoor({ ...validDoor, blocks: [{ type: 'tanz' }] }).join(), /tanz/);
});

test('Quiz ohne Fragen ist ein Fehler', () => {
  assert.match(validateDoor({ ...validDoor, blocks: [{ type: 'quiz', questions: [] }] }).join(), /questions/);
});

test('Quizfrage ohne Antwort ist ein Fehler', () => {
  const door = { ...validDoor, blocks: [{ type: 'quiz', questions: [{ q: 'Frage?', a: '' }] }] };
  assert.match(validateDoor(door).join(), /\.a/);
});

test('Bonus nur an s oder u', () => {
  const door = { ...validDoor, blocks: [{ type: 'quiz', bonus: { to: 'x', points: 2 }, questions: [{ q: 'F', a: 'A' }] }] };
  assert.match(validateDoor(door).join(), /bonus/);
});

test('draw braucht id und mindestens zwei Optionen', () => {
  const door = { ...validDoor, blocks: [{ type: 'draw', options: ['nur eine'] }] };
  const errors = validateDoor(door).join();
  assert.match(errors, /id/);
  assert.match(errors, /options/);
});

test('meta braucht zwei Spieler und die Familie', () => {
  assert.deepEqual(validateMeta({ players: { s: 'A', u: 'B' }, family: ['A', 'B'] }), []);
  assert.match(validateMeta({ players: { s: 'A' }, family: [] }).join(), /players\.u/);
});
