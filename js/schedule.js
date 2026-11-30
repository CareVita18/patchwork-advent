// Welcher Adventstag ist heute? Alles nach der Uhr des Geräts.

const YEAR = 2026;
const DECEMBER = 11;
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export function currentDay(now) {
  const start = new Date(YEAR, DECEMBER, 1);
  const end = new Date(YEAR, DECEMBER, 25);
  if (now < start) return 0;
  if (now >= end) return 25;
  return now.getDate();
}

export function isUnlocked(day, now) {
  return currentDay(now) >= day;
}

// Was passiert beim Tippen auf Türchen `day` – jetzt, nicht beim Zeichnen der Decke.
export function doorState(day, now, days) {
  if (!Number.isInteger(day) || day < 1 || day > 24) return 'invalid';
  if (!isUnlocked(day, now)) return 'locked';
  return days && days[day] ? 'open' : 'missing';
}

export function parsePreview(search) {
  const value = new URLSearchParams(search || '').get('vorschau');
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 20, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dayLabel(day) {
  const date = new Date(YEAR, DECEMBER, day);
  return `${WEEKDAYS[date.getDay()]}, ${day}. Dezember`;
}
