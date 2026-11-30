// Baut die öffentlichen, verschlüsselten Daten (data/) aus den privaten Inhalten (private/).
// Aufruf: npm run build
import { readFile, writeFile, readdir, mkdir, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ITERATIONS, randomSaltB64, deriveKey, encryptJson, decryptJson } from '../js/crypto.js';
import { validateDoor, validateMeta } from './schema.mjs';

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const pad = (day) => String(day).padStart(2, '0');

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (e) {
    throw new Error(`${path}: ${e.message}`);
  }
}

async function imageData(privateDir, name) {
  const mime = MIME[extname(name).toLowerCase()];
  if (!mime) throw new Error(`Bild ${name}: Format nicht unterstützt (jpg, png, webp)`);
  for (const dir of [join(privateDir, 'bilder', 'klein'), join(privateDir, 'bilder')]) {
    const path = join(dir, name);
    if (existsSync(path)) return `data:${mime};base64,${(await readFile(path)).toString('base64')}`;
  }
  throw new Error(`Bild ${name} fehlt in private/bilder`);
}

// Gleiches Salz wie im letzten Build, solange das Zauberwort gleich bleibt:
// So bleibt der Schlüssel gleich, und schon geöffnete Seiten können neue Türchen weiter lesen.
async function previousSalt(outDir, word, iterations) {
  try {
    const prev = JSON.parse(await readFile(join(outDir, 'index.json'), 'utf8'));
    if (prev.iterations !== iterations) return null;
    await decryptJson(prev.meta, await deriveKey(word, prev.salt, prev.iterations));
    return prev.salt;
  } catch {
    return null;
  }
}

async function readDoors(privateDir) {
  const dir = join(privateDir, 'tueren');
  const files = existsSync(dir) ? (await readdir(dir)).filter((f) => /^\d{2}\.json$/.test(f)).sort() : [];
  const doors = [];
  for (const f of files) doors.push({ file: f, door: await readJson(join(dir, f)) });
  return doors;
}

export async function buildSite({ privateDir, outDir, iterations = ITERATIONS }) {
  const word = (await readFile(join(privateDir, 'zauberwort.txt'), 'utf8')).trim();
  if (!word) throw new Error('private/zauberwort.txt ist leer');
  const meta = await readJson(join(privateDir, 'meta.json'));
  const loaded = await readDoors(privateDir);

  const errors = [...validateMeta(meta)];
  const seen = new Set();
  for (const { file, door } of loaded) {
    errors.push(...validateDoor(door));
    if (Number.isInteger(door?.day)) {
      if (file !== `${pad(door.day)}.json`) errors.push(`${file}: Dateiname passt nicht zu day ${door.day}`);
      if (seen.has(door.day)) errors.push(`Türchen ${door.day}: doppelt vorhanden`);
      seen.add(door.day);
    }
  }
  if (errors.length) throw new Error('Ungültige Inhalte:\n' + errors.join('\n'));

  const doors = loaded.map((l) => l.door).sort((a, b) => a.day - b.day);
  const warnings = [
    ...doors.filter((d) => d.day < 24 && !d.stundenzettel?.trim()).map((d) => `Türchen ${d.day}: kein Stundenzettel-Eintrag`),
    ...doors.filter((d) => d.entwurf).map((d) => `Türchen ${d.day}: noch im Entwurf – vor dem ${d.day}.12. freigeben lassen`),
  ];

  const entries = doors
    .filter((d) => d.day < 24 && d.stundenzettel?.trim())
    .map((d) => ({ day: d.day, text: d.stundenzettel }));
  const prompts = doors.flatMap((d) =>
    d.blocks
      .filter((b) => b.type === 'stories')
      .flatMap((b) => b.prompts.map((p) => ({ day: d.day, id: p.id, text: p.text }))),
  );

  for (const d of doors) {
    for (const b of d.blocks) {
      if (b.type === 'image') b.src = await imageData(privateDir, b.src);
      if (b.type === 'quiz') {
        for (const q of b.questions) if (q.image) q.image = await imageData(privateDir, q.image);
      }
      if (b.type === 'recap') b.entries = entries;
      if (b.type === 'memorybook') b.prompts = prompts;
    }
  }

  await mkdir(outDir, { recursive: true });
  const salt = (await previousSalt(outDir, word, iterations)) || randomSaltB64();
  const key = await deriveKey(word, salt, iterations);

  const index = { v: 1, salt, iterations, meta: await encryptJson(meta, key), days: {} };
  for (const d of doors) {
    index.days[d.day] = d.pattern;
    await writeFile(join(outDir, `tuer-${pad(d.day)}.json`), JSON.stringify(await encryptJson(d, key)));
  }
  const keep = new Set(doors.map((d) => `tuer-${pad(d.day)}.json`));
  for (const f of await readdir(outDir)) {
    if (/^tuer-\d{2}\.json$/.test(f) && !keep.has(f)) await unlink(join(outDir, f));
  }
  await writeFile(join(outDir, 'index.json'), JSON.stringify(index));

  return { days: doors.map((d) => d.day), warnings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  buildSite({ privateDir: join(root, 'private'), outDir: join(root, 'data') })
    .then(({ days, warnings }) => {
      for (const w of warnings) console.warn('Warnung: ' + w);
      console.log('Gebaut: ' + (days.length ? days.join(', ') : 'nichts'));
    })
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    });
}
