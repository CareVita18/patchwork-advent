// Was auf dem Gerät gemerkt wird – alles über einen Store aus storage.js.
import { recordResult } from './score.js';

const perDay = (store, key) => store.get(key, {});

function setPerDay(store, key, day, id, value) {
  const all = perDay(store, key);
  const d = String(day);
  const entry = { ...(all[d] || {}) };
  if (value === undefined) delete entry[id];
  else entry[id] = value;
  store.set(key, { ...all, [d]: entry });
}

export const getResults = (store) => store.get('results', {});
export const replaceResults = (store, results) => store.set('results', results);
export function saveResult(store, day, qid, w, p) {
  store.set('results', recordResult(getResults(store), day, qid, w, p));
}

export const getNotes = (store) => perDay(store, 'notes');
export function saveNote(store, day, id, text) {
  const clean = String(text ?? '').trim();
  setPerDay(store, 'notes', day, id, clean ? clean : undefined);
}

export const getChecks = (store) => perDay(store, 'checks');
export function saveCheck(store, day, id, done) {
  setPerDay(store, 'checks', day, id, done ? true : undefined);
}

export const getDraws = (store) => perDay(store, 'draws');
export function saveDraw(store, day, id, value) {
  setPerDay(store, 'draws', day, id, value);
}

export function markOpened(store, day) {
  const days = new Set(store.get('opened', []));
  days.add(day);
  store.set('opened', [...days].sort((a, b) => a - b));
}
export const openedDays = (store) => store.get('opened', []);

export const getWord = (store) => store.get('word', null);
export const saveWord = (store, word) => store.set('word', word);
export const forgetWord = (store) => store.remove('word');
