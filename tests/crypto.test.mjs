import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeWord, deriveKey, encryptJson, decryptJson, randomSaltB64 } from '../js/crypto.js';

test('normalizeWord ignoriert Groß-/Kleinschreibung und Rand-Leerzeichen', () => {
  assert.equal(normalizeWord('  Tannenbaum '), 'tannenbaum');
  assert.equal(normalizeWord('TANNENBAUM'), 'tannenbaum');
});

test('Roundtrip; Wort mit Großbuchstaben und Leerzeichen passt', async () => {
  const salt = randomSaltB64();
  const payload = await encryptJson({ a: 'Grüße', n: [1, 2] }, await deriveKey('probe', salt, 1000));
  assert.deepEqual(await decryptJson(payload, await deriveKey(' PROBE ', salt, 1000)), { a: 'Grüße', n: [1, 2] });
});

test('falsches Wort wirft', async () => {
  const salt = randomSaltB64();
  const payload = await encryptJson({ a: 1 }, await deriveKey('probe', salt, 1000));
  await assert.rejects(decryptJson(payload, await deriveKey('probe2', salt, 1000)));
});

test('2 MB Inhalt übersteht den Roundtrip', async () => {
  const salt = randomSaltB64();
  const key = await deriveKey('probe', salt, 1000);
  const big = 'x'.repeat(2_000_000);
  assert.equal(await decryptJson(await encryptJson(big, key), key), big);
});

test('gleicher Inhalt ergibt verschiedene Chiffrate', async () => {
  const key = await deriveKey('probe', randomSaltB64(), 1000);
  const a = await encryptJson('x', key);
  const b = await encryptJson('x', key);
  assert.notEqual(a.ct + a.iv, b.ct + b.iv);
});
