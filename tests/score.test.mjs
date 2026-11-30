import test from 'node:test';
import assert from 'node:assert/strict';
import { recordResult, tally, leader, playedDays } from '../js/score.js';
import { createStore, NS } from '../js/storage.js';
import { saveResult, getResults } from '../js/state.js';

test('gleiche Frage zweimal gewertet zählt einmal', () => {
  let r = recordResult({}, 3, 'q0', 's', 1);
  r = recordResult(r, 3, 'q0', 's', 1);
  assert.deepEqual(tally(r), { s: 1, u: 0 });
});

test('Antwort korrigieren ersetzt die alte Wertung', () => {
  let r = recordResult({}, 3, 'q0', 's', 1);
  r = recordResult(r, 3, 'q0', 'u', 1);
  assert.deepEqual(tally(r), { s: 0, u: 1 });
});

test('beide bekommen Punkte, keiner bekommt keine', () => {
  let r = recordResult({}, 3, 'q1', 'b', 1);
  r = recordResult(r, 3, 'q2', 'k', 1);
  assert.deepEqual(tally(r), { s: 1, u: 1 });
});

test('Bonus und doppelte Punkte zählen', () => {
  let r = recordResult({}, 8, 'bonus', 's', 2);
  r = recordResult(r, 23, 'q0', 's', 2);
  r = recordResult(r, 23, 'q1', 'u', 2);
  assert.deepEqual(tally(r), { s: 4, u: 2 });
  assert.equal(playedDays(r), 2);
});

test('leader: Gleichstand ergibt null', () => {
  assert.equal(leader({ s: 2, u: 2 }), null);
  assert.equal(leader({ s: 3, u: 2 }), 's');
  assert.equal(leader({ s: 0, u: 1 }), 'u');
});

test('recordResult verändert die Eingabe nicht', () => {
  const before = {};
  recordResult(before, 1, 'q0', 's', 1);
  assert.deepEqual(before, {});
});

test('saveResult speichert über den Store', () => {
  const st = createStore(NS, null);
  saveResult(st, 1, 'b1q0', 's', 1);
  saveResult(st, 1, 'b1q0', 's', 1);
  assert.deepEqual(tally(getResults(st)), { s: 1, u: 0 });
});
