// Start: Zauberwort, Decke, Türchen, Tabelle.
import { el, toast } from './dom.js';
import { parsePreview, doorState, dayLabel } from './schedule.js';
import { createStore, NS, NS_PREVIEW } from './storage.js';
import { getWord, saveWord, forgetWord, openedDays, getResults } from './state.js';
import { normalizeWord } from './crypto.js';
import { fetchIndex, openMeta, loadDoor, WrongWordError, DecryptError } from './data.js';
import { renderQuilt } from './quilt.js';
import { renderDoor } from './door.js';
import { renderTable } from './table.js';

const app = document.getElementById('app');
const preview = parsePreview(location.search);
const now = () => preview ?? new Date();

let backend = null;
try {
  backend = window.localStorage;
} catch {
  backend = null;
}
const store = createStore(preview ? NS_PREVIEW : NS, backend);

let index = null;
let key = null;
let meta = null;
let unlockMessage = '';

const WORD_CHANGED = 'Das Zauberwort hat sich geändert. Bitte das neue eingeben – es steht in der WhatsApp-Nachricht.';
const NOT_YET = 'Dieses Türchen wird gerade noch genäht – schaut später nochmal rein.';
const lockedText = (day) => `Geduld! Türchen ${day} öffnet am ${dayLabel(day)}.`;

// Index neu laden. Hat sich das Salz geändert (neues Zauberwort), wird der Schlüssel neu abgeleitet.
// Passt das gemerkte Wort nicht mehr: vergessen und WrongWordError weitergeben.
async function refreshIndex() {
  const next = await fetchIndex();
  const changed = next.salt !== index.salt || next.iterations !== index.iterations;
  index = next;
  if (changed) {
    try {
      ({ key, meta } = await openMeta(next, getWord(store)));
    } catch (e) {
      if (e instanceof WrongWordError) {
        forgetWord(store);
        key = null;
      }
      throw e;
    }
  }
  return key;
}

function showMessage(text, retry) {
  app.replaceChildren(
    el(
      'section',
      { class: 'card unlock' },
      el('p', { class: 'loading' }, text),
      retry ? el('button', { class: 'btn btn-primary', type: 'button', onclick: retry }, 'Nochmal versuchen') : null,
    ),
  );
}

function renderUnlock(errorText) {
  const input = el('input', {
    type: 'text',
    name: 'zauberwort',
    autocomplete: 'off',
    autocapitalize: 'none',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
    'aria-label': 'Zauberwort',
    placeholder: 'Zauberwort',
  });
  const button = el('button', { class: 'btn btn-primary btn-wide', type: 'submit' }, 'Öffnen');
  const error = el('p', { class: 'error', role: 'alert' }, errorText || '');

  const form = el('form', {}, input, button, error);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const word = normalizeWord(input.value);
    if (!word) {
      error.textContent = 'Bitte zuerst das Zauberwort eintippen.';
      return;
    }
    button.disabled = true;
    button.textContent = 'Einen Moment …';
    try {
      try {
        index = await fetchIndex(); // immer mit dem neuesten Stand prüfen
      } catch {
        /* offline: mit dem vorhandenen Index weiter */
      }
      ({ key, meta } = await openMeta(index, word));
      saveWord(store, word);
      route();
    } catch (e) {
      button.disabled = false;
      button.textContent = 'Öffnen';
      error.textContent =
        e instanceof WrongWordError
          ? 'Das war leider nicht das Zauberwort. Es steht in der WhatsApp-Nachricht.'
          : 'Da hat etwas nicht geklappt. Bitte nochmal versuchen.';
    }
  });

  // iPhone/iPad: Safari und das Home-Bildschirm-Icon haben getrennten Speicher.
  const iosHint =
    navigator.standalone === false
      ? el(
          'p',
          { class: 'story-hint' },
          'Tipp fürs iPhone oder iPad: Wenn ihr die Decke auf den Home-Bildschirm legen wollt, macht das am besten jetzt gleich (Teilen-Symbol → „Zum Home-Bildschirm“) und öffnet sie ab dann nur noch dort. Sonst fängt die Tabelle dort von vorne an.',
        )
      : null;

  app.replaceChildren(
    el(
      'section',
      { class: 'card unlock' },
      el('div', { class: 'mini-patch muster-stern' }),
      el('h1', {}, 'Hallo ihr zwei!'),
      el('p', {}, 'Hier wartet eure Adventsdecke. Bitte gebt einmal das Zauberwort ein – danach merkt sich das Gerät es.'),
      form,
      iosHint,
    ),
  );
}

// Umleitungen ersetzen den Verlaufseintrag – sonst landet „Zurück“ wieder auf der Umleitung.
function goHome() {
  if ((location.hash || '#/') === '#/') route();
  else location.replace('#/');
}

function tapDoor(day) {
  if (doorState(day, now(), index.days) === 'locked') toast(lockedText(day));
  else location.hash = `#/tuer/${day}`;
}

function showQuilt() {
  renderQuilt(app, {
    index,
    now: now(),
    opened: openedDays(store),
    family: meta.family,
    onTap: tapDoor,
    onTable: () => {
      location.hash = '#/tabelle';
    },
  });
}

async function showDoor(day) {
  const target = location.hash;
  let state = doorState(day, now(), index.days);
  if (state === 'invalid' || state === 'locked') {
    toast(state === 'locked' ? lockedText(day) : 'Dieses Türchen gibt es nicht.');
    goHome();
    return;
  }
  showMessage('Der Flicken wird aufgetrennt …');
  let door = null;
  try {
    if (state === 'missing') {
      await refreshIndex();
      state = doorState(day, now(), index.days);
    }
    if (state === 'open') door = await loadDoor(day, key, refreshIndex);
  } catch (e) {
    if (location.hash !== target) return;
    if (e instanceof WrongWordError) {
      renderUnlock(WORD_CHANGED);
    } else if (e instanceof DecryptError) {
      showMessage('Dieses Türchen klemmt gerade. Bitte gleich nochmal versuchen.', () => showDoor(day));
    } else {
      showMessage('Das Türchen konnte nicht geladen werden. Ist das Internet an?', () => showDoor(day));
    }
    return;
  }
  if (location.hash !== target) return; // inzwischen woanders hin getippt
  if (!door) {
    toast(NOT_YET);
    goHome();
    return;
  }
  renderDoor(app, door, { players: meta.players, family: meta.family, store, refresh: route });
}

// Zurück in die App (Tab oder Home-Bildschirm-App wieder aufgerufen): Stand auffrischen.
// Ein offenes Türchen wird nicht neu gezeichnet, damit kein Quiz- oder Notizstand verloren geht.
async function onResume() {
  if (!index || !key) return;
  const hash = location.hash || '#/';
  if (hash.startsWith('#/tuer/')) return;
  try {
    await refreshIndex();
  } catch (e) {
    if (!(e instanceof WrongWordError)) return;
    unlockMessage = WORD_CHANGED;
  }
  if ((location.hash || '#/') === hash) route();
}

function route() {
  if (!key) {
    renderUnlock(unlockMessage);
    unlockMessage = '';
    return;
  }
  const hash = location.hash || '#/';
  const door = /^#\/tuer\/(\d{1,2})$/.exec(hash);
  if (door) showDoor(Number(door[1]));
  else if (hash === '#/tabelle') renderTable(app, { players: meta.players, results: getResults(store) });
  else showQuilt();
}

async function boot() {
  if (preview) {
    const banner = document.getElementById('banner');
    const date = preview.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    banner.textContent = `Vorschau · simuliert: ${date} · nichts hier zählt für echt`;
    banner.hidden = false;
  }
  try {
    index = await fetchIndex();
  } catch {
    showMessage('Die Decke konnte nicht geladen werden. Ist das Internet an?', boot);
    return;
  }
  const word = getWord(store);
  if (word) {
    try {
      ({ key, meta } = await openMeta(index, word));
    } catch (e) {
      if (e instanceof WrongWordError) forgetWord(store);
    }
  }
  route();
}

window.addEventListener('hashchange', () => {
  if (index) route();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') onResume();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) onResume();
});
boot();
