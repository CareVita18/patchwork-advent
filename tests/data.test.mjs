import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveKey, encryptJson, randomSaltB64 } from '../js/crypto.js';
import { fetchDoor, loadDoor, DecryptError } from '../js/data.js';

async function setup() {
  const salt = randomSaltB64();
  const oldKey = await deriveKey('probe', salt, 1000);
  const newKey = await deriveKey('probe', randomSaltB64(), 1000);
  const files = { 'data/tuer-01.json': await encryptJson({ day: 1, title: 'Neu' }, newKey) };
  globalThis.fetch = async (url) => {
    if (url.startsWith('offline/')) throw new TypeError('Failed to fetch');
    const body = files[url];
    return body
      ? { ok: true, status: 200, json: async () => body }
      : { ok: false, status: 404, json: async () => ({}) };
  };
  return { oldKey, newKey };
}

test('fetchDoor meldet einen falschen Schlüssel als DecryptError', async () => {
  const { oldKey } = await setup();
  await assert.rejects(fetchDoor(1, oldKey), DecryptError);
});

test('fetchDoor liefert null für ein noch nicht hochgeladenes Türchen', async () => {
  const { newKey } = await setup();
  assert.equal(await fetchDoor(2, newKey), null);
});

test('Netzwerkfehler bleibt ein Netzwerkfehler', async () => {
  const { newKey } = await setup();
  await assert.rejects(fetchDoor(1, newKey, 'offline/'), (e) => e instanceof TypeError && !(e instanceof DecryptError));
});

test('loadDoor holt bei veraltetem Schlüssel einmal einen neuen und versucht es erneut', async () => {
  const { oldKey, newKey } = await setup();
  let refreshed = 0;
  const door = await loadDoor(1, oldKey, async () => {
    refreshed += 1;
    return newKey;
  });
  assert.equal(door.title, 'Neu');
  assert.equal(refreshed, 1);
});

test('loadDoor gibt Fehler aus dem Auffrischen weiter (z. B. neues Zauberwort)', async () => {
  const { oldKey } = await setup();
  const boom = new Error('WrongWord');
  await assert.rejects(
    loadDoor(1, oldKey, async () => {
      throw boom;
    }),
    (e) => e === boom,
  );
});
