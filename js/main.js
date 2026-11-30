// Start: Zauberwort, Decke, Türchen, Tabelle.
import { el, toast } from './dom.js';
import { parsePreview, isUnlocked, dayLabel } from './schedule.js';
import { createStore, NS, NS_PREVIEW } from './storage.js';
import { getWord, saveWord, forgetWord, openedDays, getResults } from './state.js';
import { normalizeWord } from './crypto.js';
import { fetchIndex, openMeta, fetchDoor, WrongWordError } from './data.js';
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

  app.replaceChildren(
    el(
      'section',
      { class: 'card unlock' },
      el('div', { class: 'mini-patch muster-stern' }),
      el('h1', {}, 'Hallo ihr zwei!'),
      el('p', {}, 'Hier wartet eure Adventsdecke. Bitte gebt einmal das Zauberwort ein – danach merkt sich das Gerät es.'),
      form,
    ),
  );
}

function goHome() {
  location.hash = '#/';
}

function showQuilt() {
  renderQuilt(app, {
    index,
    now: now(),
    opened: openedDays(store),
    family: meta.family,
    onOpen: (day) => {
      location.hash = `#/tuer/${day}`;
    },
    onLocked: (day) => toast(`Geduld! Türchen ${day} öffnet am ${dayLabel(day)}.`),
    onTable: () => {
      location.hash = '#/tabelle';
    },
  });
}

async function showDoor(day) {
  if (!(day >= 1 && day <= 24) || !isUnlocked(day, now())) {
    toast(day >= 1 && day <= 24 ? `Geduld! Türchen ${day} öffnet am ${dayLabel(day)}.` : 'Dieses Türchen gibt es nicht.');
    goHome();
    return;
  }
  if (!index.days[day]) {
    toast('Dieses Türchen wird gerade noch genäht – schaut später nochmal rein.');
    goHome();
    return;
  }
  showMessage('Der Flicken wird aufgetrennt …');
  try {
    const door = await fetchDoor(day, key);
    if (!door) {
      toast('Dieses Türchen wird gerade noch genäht – schaut später nochmal rein.');
      goHome();
      return;
    }
    renderDoor(app, door, { players: meta.players, family: meta.family, store, refresh: route });
  } catch {
    showMessage('Das Türchen konnte nicht geladen werden. Ist das Internet an?', () => showDoor(day));
  }
}

function route() {
  if (!key) {
    renderUnlock();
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
boot();
