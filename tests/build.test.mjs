import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSite } from '../tools/build.mjs';
import { openMeta, WrongWordError } from '../js/data.js';
import { decryptJson } from '../js/crypto.js';

// 1×1-PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function writeJson(path, value) {
  await writeFile(path, JSON.stringify(value, null, 2));
}

async function fixture(doors) {
  const privateDir = await mkdtemp(join(tmpdir(), 'advent-private-'));
  await mkdir(join(privateDir, 'tueren'));
  await mkdir(join(privateDir, 'bilder'));
  await writeFile(join(privateDir, 'zauberwort.txt'), 'probe\n');
  await writeFile(join(privateDir, 'bilder', 'punkt.png'), PNG);
  await writeJson(join(privateDir, 'meta.json'), { players: { s: 'Testa', u: 'Testo' }, family: ['Testa', 'Testo'] });
  for (const door of doors) {
    await writeJson(join(privateDir, 'tueren', String(door.day).padStart(2, '0') + '.json'), door);
  }
  const outDir = await mkdtemp(join(tmpdir(), 'advent-data-'));
  return { privateDir, outDir };
}

const door1 = {
  day: 1,
  title: 'Eins',
  pattern: 'stern',
  blocks: [
    { type: 'text', body: 'Geheimtext für Testa' },
    { type: 'stories', prompts: [{ id: 'kennen', text: 'Wo habt ihr euch kennengelernt?' }] },
  ],
  stundenzettel: 'Eintrag eins',
};
const door2 = {
  day: 2,
  title: 'Zwei',
  pattern: 'herz',
  blocks: [{ type: 'image', src: 'punkt.png' }],
  stundenzettel: 'Eintrag zwei',
};
const door24 = {
  day: 24,
  title: 'Finale',
  pattern: 'stern',
  blocks: [{ type: 'recap' }, { type: 'memorybook' }],
};

test('buildSite verschlüsselt alles und das Zauberwort öffnet es wieder', async () => {
  const { privateDir, outDir } = await fixture([door1, door2, door24]);
  await writeFile(join(outDir, 'tuer-05.json'), '{}');

  const { days } = await buildSite({ privateDir, outDir, iterations: 1000 });
  assert.deepEqual(days, [1, 2, 24]);

  const index = JSON.parse(await readFile(join(outDir, 'index.json'), 'utf8'));
  assert.deepEqual(index.days, { 1: 'stern', 2: 'herz', 24: 'stern' });
  assert.equal(index.iterations, 1000);
  assert.equal(existsSync(join(outDir, 'tuer-05.json')), false);

  const { key, meta } = await openMeta(index, ' PROBE ');
  assert.equal(meta.players.s, 'Testa');
  await assert.rejects(openMeta(index, 'falsch'), WrongWordError);

  const read = async (day) =>
    decryptJson(JSON.parse(await readFile(join(outDir, `tuer-${String(day).padStart(2, '0')}.json`), 'utf8')), key);

  const d1 = await read(1);
  assert.equal(d1.blocks[0].body, 'Geheimtext für Testa');

  const d2 = await read(2);
  assert.match(d2.blocks[0].src, /^data:image\/png;base64,/);

  const d24 = await read(24);
  const recap = d24.blocks.find((b) => b.type === 'recap');
  assert.deepEqual(recap.entries, [
    { day: 1, text: 'Eintrag eins' },
    { day: 2, text: 'Eintrag zwei' },
  ]);
  const book = d24.blocks.find((b) => b.type === 'memorybook');
  assert.deepEqual(book.prompts, [{ day: 1, id: 'kennen', text: 'Wo habt ihr euch kennengelernt?' }]);

  for (const f of await readdir(outDir)) {
    assert.doesNotMatch(await readFile(join(outDir, f), 'utf8'), /Testa|Geheimtext|Eintrag/);
  }
});

test('buildSite bricht bei ungültigem Türchen mit Fehlerliste ab', async () => {
  const { privateDir, outDir } = await fixture([{ ...door1, day: 25 }]);
  await assert.rejects(buildSite({ privateDir, outDir, iterations: 1000 }), /day/);
});

test('buildSite meldet fehlendes Bild', async () => {
  const { privateDir, outDir } = await fixture([{ ...door2, blocks: [{ type: 'image', src: 'fehlt.jpg' }] }]);
  await assert.rejects(buildSite({ privateDir, outDir, iterations: 1000 }), /fehlt\.jpg/);
});

test('buildSite behält das Salz, solange das Zauberwort gleich bleibt', async () => {
  const { privateDir, outDir } = await fixture([door1]);
  await buildSite({ privateDir, outDir, iterations: 1000 });
  const first = JSON.parse(await readFile(join(outDir, 'index.json'), 'utf8'));
  await buildSite({ privateDir, outDir, iterations: 1000 });
  const second = JSON.parse(await readFile(join(outDir, 'index.json'), 'utf8'));
  assert.equal(second.salt, first.salt);
  // ein alter Schlüssel öffnet auch das neu gebaute Türchen
  const { key } = await openMeta(first, 'probe');
  const d1 = await decryptJson(JSON.parse(await readFile(join(outDir, 'tuer-01.json'), 'utf8')), key);
  assert.equal(d1.title, 'Eins');
});

test('buildSite nimmt bei neuem Zauberwort ein neues Salz', async () => {
  const { privateDir, outDir } = await fixture([door1]);
  await buildSite({ privateDir, outDir, iterations: 1000 });
  const first = JSON.parse(await readFile(join(outDir, 'index.json'), 'utf8'));
  await writeFile(join(privateDir, 'zauberwort.txt'), 'anders\n');
  await buildSite({ privateDir, outDir, iterations: 1000 });
  const second = JSON.parse(await readFile(join(outDir, 'index.json'), 'utf8'));
  assert.notEqual(second.salt, first.salt);
  await assert.rejects(openMeta(second, 'probe'), WrongWordError);
  assert.equal((await openMeta(second, 'anders')).meta.players.s, 'Testa');
});

test('buildSite warnt bei Türchen im Entwurf', async () => {
  const { privateDir, outDir } = await fixture([{ ...door24, entwurf: true }]);
  const { warnings } = await buildSite({ privateDir, outDir, iterations: 1000 });
  assert.ok(warnings.some((w) => /Türchen 24/.test(w) && /Entwurf/.test(w)));
});
