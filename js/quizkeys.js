// Speicher-Schlüssel für Quizfragen. Sie hängen an der Nummer des Quiz im Türchen
// (0 = erstes Quiz), nicht an der Blockposition – ein später eingefügtes Foto verschiebt nichts.

export const quizKey = (ordinal, n) => `quiz${ordinal}-q${n}`;
export const bonusKey = (ordinal) => `quiz${ordinal}-bonus`;
export const isQuizKey = (key, ordinal) => key.startsWith(`quiz${ordinal}-`);

// Alte Schlüssel (b<Blockindex>q<n>, b<Blockindex>bonus) eines Tages auf das neue Schema umbenennen.
export function migrateLegacyKeys(results, day, blockIndex, ordinal) {
  const d = String(day);
  const entries = results[d];
  if (!entries) return results;
  const legacy = new RegExp(`^b${blockIndex}(q(\\d+)|bonus)$`);
  const next = {};
  let changed = false;
  for (const [key, value] of Object.entries(entries)) {
    const m = legacy.exec(key);
    if (!m) {
      next[key] = value;
      continue;
    }
    changed = true;
    const target = m[1] === 'bonus' ? bonusKey(ordinal) : quizKey(ordinal, Number(m[2]));
    if (!(target in entries)) next[target] = value;
  }
  return changed ? { ...results, [d]: next } : results;
}
