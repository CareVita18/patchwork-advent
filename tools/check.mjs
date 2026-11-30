// Leak-Schutz: Stehen Namen, Zauberwort oder private Dateien in dem, was hochgeladen würde?
// Aufruf: npm run check   (vor jedem Push)
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATTERNS } from './schema.mjs';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function findLeaks(files, words) {
  const leaks = [];
  for (const word of words.map((w) => w.trim()).filter(Boolean)) {
    const re = new RegExp(`(?<!\\p{L})${escapeRe(word)}(?!\\p{L})`, 'iu');
    for (const f of files) if (re.test(f.content)) leaks.push({ path: f.path, word });
  }
  return leaks;
}

// Verschlüsselte Dateien werden nicht nach Wörtern durchsucht (Base64 trifft zufällig kurze
// Namen), sondern müssen genau die verschlüsselte Form haben.
export function checkDataShape(path, content) {
  const isDoor = /^data\/tuer-\d{2}\.json$/.test(path);
  const isIndex = path === 'data/index.json';
  if (!isDoor && !isIndex) return `${path}: unerwartete Datei in data/`;
  let json;
  try {
    json = JSON.parse(content);
  } catch {
    return `${path}: kein gültiges JSON`;
  }
  const isPayload = (p) => p && typeof p.iv === 'string' && typeof p.ct === 'string' && Object.keys(p).length === 2;
  if (isDoor) return isPayload(json) ? null : `${path}: nicht verschlüsselt`;
  const keys = Object.keys(json).sort().join(',');
  if (keys !== 'days,iterations,meta,salt,v') return `${path}: unerwartete Felder (${keys})`;
  if (!isPayload(json.meta)) return `${path}: meta nicht verschlüsselt`;
  if (!Object.values(json.days).every((p) => PATTERNS.includes(p))) return `${path}: unbekanntes Muster in days`;
  return null;
}

function main() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const wordsFile = join(root, 'private', 'geheim-woerter.txt');
  if (!existsSync(wordsFile)) {
    console.error('private/geheim-woerter.txt fehlt – ohne Wortliste keine Prüfung.');
    process.exitCode = 1;
    return;
  }
  const words = readFileSync(wordsFile, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  const wordFile = join(root, 'private', 'zauberwort.txt');
  if (existsSync(wordFile)) words.push(readFileSync(wordFile, 'utf8').trim());

  const paths = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split(/\r?\n/)
    .filter(Boolean);

  const problems = [];
  for (const p of paths) {
    if (p.startsWith('private/') || p.startsWith('docs/')) problems.push(`${p}: private Datei würde hochgeladen`);
  }
  const textFiles = [];
  for (const p of paths) {
    if (/\.(png|jpe?g|webp|gif|ico)$/i.test(p)) continue;
    const content = readFileSync(join(root, p), 'utf8');
    if (p.startsWith('data/')) {
      const problem = checkDataShape(p, content);
      if (problem) problems.push(problem);
    } else {
      textFiles.push({ path: p, content });
    }
  }
  // Auch die Texte der noch nicht hochgeladenen Commits sind nach dem Push öffentlich.
  let range = '@{u}..HEAD';
  try {
    execFileSync('git', ['rev-parse', '--verify', '@{u}'], { cwd: root, stdio: 'ignore' });
  } catch {
    range = 'HEAD';
  }
  const messages = execFileSync('git', ['log', range, '--format=%B'], { cwd: root, encoding: 'utf8' });
  textFiles.push({ path: `Commit-Nachrichten (${range})`, content: messages });

  for (const { path, word } of findLeaks(textFiles, words)) {
    problems.push(`${path}: enthält ein geheimes Wort (${word.slice(0, 2)}…)`);
  }

  if (problems.length) {
    console.error('LECK GEFUNDEN – nicht hochladen:\n' + problems.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('Keine Lecks gefunden.');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
