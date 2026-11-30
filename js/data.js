// Lädt und entschlüsselt die Inhalte im Browser.
import { deriveKey, decryptJson } from './crypto.js';

export class WrongWordError extends Error {
  constructor() {
    super('Falsches Zauberwort');
    this.name = 'WrongWordError';
  }
}

export async function fetchIndex(base = 'data/') {
  const res = await fetch(`${base}index.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`index.json: ${res.status}`);
  return res.json();
}

export async function openMeta(index, word) {
  const key = await deriveKey(word, index.salt, index.iterations);
  try {
    return { key, meta: await decryptJson(index.meta, key) };
  } catch {
    throw new WrongWordError();
  }
}

// Der Schlüssel passt nicht (mehr) zur Datei – z. B. nach einem neuen Build mit neuem Zauberwort.
export class DecryptError extends Error {
  constructor(day) {
    super(`Türchen ${day} ließ sich nicht entschlüsseln`);
    this.name = 'DecryptError';
  }
}

export async function fetchDoor(day, key, base = 'data/') {
  const res = await fetch(`${base}tuer-${String(day).padStart(2, '0')}.json`, { cache: 'no-cache' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Türchen ${day}: ${res.status}`);
  const payload = await res.json();
  try {
    return await decryptJson(payload, key);
  } catch {
    throw new DecryptError(day);
  }
}

// Lädt ein Türchen. Passt der Schlüssel nicht, wird einmal ein frischer Schlüssel geholt
// (refresh lädt den Index neu) und erneut versucht. Fehler aus refresh gehen weiter.
export async function loadDoor(day, key, refresh, base = 'data/') {
  try {
    return await fetchDoor(day, key, base);
  } catch (e) {
    if (!(e instanceof DecryptError)) throw e;
    return fetchDoor(day, await refresh(), base);
  }
}
