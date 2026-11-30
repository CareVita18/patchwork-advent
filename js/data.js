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

export async function fetchDoor(day, key, base = 'data/') {
  const res = await fetch(`${base}tuer-${String(day).padStart(2, '0')}.json`, { cache: 'no-cache' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Türchen ${day}: ${res.status}`);
  return decryptJson(await res.json(), key);
}
