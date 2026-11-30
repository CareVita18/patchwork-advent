import test from 'node:test';
import assert from 'node:assert/strict';
import { currentDay, isUnlocked, parsePreview, dayLabel } from '../js/schedule.js';

test('currentDay: vor dem 1.12.2026 ist 0, auch in früheren Jahren', () => {
  assert.equal(currentDay(new Date(2026, 10, 30, 23, 59)), 0);
  assert.equal(currentDay(new Date(2025, 11, 10)), 0);
});

test('currentDay: im Advent der Tag, ab 0:00 Uhr', () => {
  assert.equal(currentDay(new Date(2026, 11, 1, 0, 0)), 1);
  assert.equal(currentDay(new Date(2026, 11, 24, 9, 0)), 24);
});

test('currentDay: nach dem 24.12. und in späteren Jahren 25', () => {
  assert.equal(currentDay(new Date(2026, 11, 26)), 25);
  assert.equal(currentDay(new Date(2027, 0, 5)), 25);
});

test('isUnlocked schaltet um Mitternacht frei', () => {
  assert.equal(isUnlocked(3, new Date(2026, 11, 2, 23, 59)), false);
  assert.equal(isUnlocked(3, new Date(2026, 11, 3, 0, 0)), true);
});

test('parsePreview liest ?vorschau=2026-12-DD, sonst null', () => {
  assert.deepEqual(parsePreview('?vorschau=2026-12-03'), new Date(2026, 11, 3, 20, 0));
  assert.equal(parsePreview('?vorschau=quatsch'), null);
  assert.equal(parsePreview(''), null);
});

test('dayLabel nennt Wochentag und Datum', () => {
  assert.equal(dayLabel(1), 'Dienstag, 1. Dezember');
  assert.equal(dayLabel(24), 'Donnerstag, 24. Dezember');
});

import { doorState } from '../js/schedule.js';

test('doorState: gesperrt, fehlt, offen, ungültig', () => {
  const days = { 1: 'stern', 3: 'herz' };
  assert.equal(doorState(3, new Date(2026, 11, 2, 23, 59), days), 'locked');
  assert.equal(doorState(2, new Date(2026, 11, 2, 20, 0), days), 'missing');
  assert.equal(doorState(3, new Date(2026, 11, 3, 0, 0), days), 'open');
  assert.equal(doorState(0, new Date(2026, 11, 3), days), 'invalid');
  assert.equal(doorState(25, new Date(2026, 11, 26), days), 'invalid');
  assert.equal(doorState(Number('abc'), new Date(2026, 11, 3), days), 'invalid');
});
