// Verschlüsselung der Inhalte mit dem Zauberwort (PBKDF2 → AES-GCM).
// Läuft im Browser und in Node 24 (globalThis.crypto, btoa, atob).

export const ITERATIONS = 150000;

const subtle = () => globalThis.crypto.subtle;
const CHUNK = 0x8000;

function toB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

function fromB64(str) {
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function normalizeWord(word) {
  return String(word ?? '').normalize('NFC').trim().toLowerCase();
}

export function randomSaltB64() {
  return toB64(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

export async function deriveKey(word, saltB64, iterations) {
  const base = await subtle().importKey(
    'raw',
    new TextEncoder().encode(normalizeWord(word)),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(saltB64), iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptJson(value, key) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(value));
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, data));
  return { iv: toB64(iv), ct: toB64(ct) };
}

export async function decryptJson(payload, key) {
  const plain = await subtle().decrypt(
    { name: 'AES-GCM', iv: fromB64(payload.iv) },
    key,
    fromB64(payload.ct),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
