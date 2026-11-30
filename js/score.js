// Gesamtwertung: pro Tag und Frage genau eine Wertung.
// w: 's' (erste Person), 'u' (zweite Person), 'b' (beide), 'k' (keiner)

export function recordResult(results, day, qid, w, p) {
  const key = String(day);
  return { ...results, [key]: { ...(results[key] || {}), [qid]: { w, p } } };
}

export function tally(results) {
  const t = { s: 0, u: 0 };
  for (const day of Object.values(results || {})) {
    for (const { w, p } of Object.values(day)) {
      if (w === 's' || w === 'b') t.s += p;
      if (w === 'u' || w === 'b') t.u += p;
    }
  }
  return t;
}

export function leader(t) {
  if (t.s === t.u) return null;
  return t.s > t.u ? 's' : 'u';
}

export function playedDays(results) {
  return Object.values(results || {}).filter((day) => Object.keys(day).length > 0).length;
}
