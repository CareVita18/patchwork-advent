import test from 'node:test';
import assert from 'node:assert/strict';
import { quizKey, bonusKey, isQuizKey, migrateLegacyKeys } from '../js/quizkeys.js';

test('Quiz-Schlüssel hängen an der Quiz-Nummer, nicht an der Blockposition', () => {
  assert.equal(quizKey(0, 3), 'quiz0-q3');
  assert.equal(bonusKey(1), 'quiz1-bonus');
});

test('isQuizKey verwechselt quiz1 nicht mit quiz10', () => {
  assert.equal(isQuizKey('quiz1-q0', 1), true);
  assert.equal(isQuizKey('quiz1-bonus', 1), true);
  assert.equal(isQuizKey('quiz10-q0', 1), false);
  assert.equal(isQuizKey('quiz1-q0', 10), false);
});

test('migrateLegacyKeys benennt alte Schlüssel eines Tages um', () => {
  const results = {
    1: { b2q0: { w: 's', p: 1 }, b2bonus: { w: 's', p: 2 }, b5q0: { w: 'u', p: 1 } },
    3: { b2q0: { w: 'u', p: 1 } },
  };
  const out = migrateLegacyKeys(results, 1, 2, 0);
  assert.deepEqual(out[1], { 'quiz0-q0': { w: 's', p: 1 }, 'quiz0-bonus': { w: 's', p: 2 }, b5q0: { w: 'u', p: 1 } });
  assert.deepEqual(out[3], { b2q0: { w: 'u', p: 1 } });
  assert.deepEqual(results[1].b2q0, { w: 's', p: 1 }, 'Eingabe bleibt unverändert');
});

test('migrateLegacyKeys überschreibt keine neuen Schlüssel', () => {
  const results = { 1: { b2q0: { w: 's', p: 1 }, 'quiz0-q0': { w: 'u', p: 1 } } };
  assert.deepEqual(migrateLegacyKeys(results, 1, 2, 0)[1], { 'quiz0-q0': { w: 'u', p: 1 } });
});
