// Ein geöffnetes Türchen: Kopf, Blöcke, Stundenzettel, zurück zur Decke.
import { el } from './dom.js';
import { dayLabel } from './schedule.js';
import { markOpened } from './state.js';
import * as text from './blocks/text.js';
import * as image from './blocks/image.js';
import * as quiz from './blocks/quiz.js';
import * as stories from './blocks/stories.js';
import * as tasks from './blocks/tasks.js';
import * as draw from './blocks/draw.js';
import * as breathe from './blocks/breathe.js';
import * as trophy from './blocks/trophy.js';
import * as memorybook from './blocks/memorybook.js';
import * as recap from './blocks/recap.js';

export const RENDERERS = { text, image, quiz, stories, tasks, draw, breathe, trophy, memorybook, recap };

function backButton(label, extraClass) {
  return el(
    'button',
    {
      class: `btn ${extraClass}`,
      type: 'button',
      onclick: () => {
        location.hash = '#/';
      },
    },
    label,
  );
}

function stundenzettel(day, entry) {
  return el(
    'section',
    { class: 'card stundenzettel', 'aria-label': 'Stundenzettel' },
    el('div', { class: 'stundenzettel-head' }, el('span', {}, 'Stundenzettel 2026'), el('span', {}, `Eintrag ${day}`)),
    el('p', { class: 'stundenzettel-text' }, entry),
  );
}

export function renderDoor(container, door, ctx) {
  markOpened(ctx.store, door.day);

  const article = el(
    'article',
    { class: 'door' },
    el('div', { class: 'door-top' }, backButton('← Zur Decke', 'btn-ghost')),
    el(
      'header',
      { class: `door-head muster-${door.pattern}` },
      el(
        'div',
        { class: 'door-head-inner' },
        el('p', { class: 'door-kicker' }, `Türchen ${door.day} · ${dayLabel(door.day)}`),
        el('h1', {}, door.title),
      ),
    ),
  );

  const perType = {};
  door.blocks.forEach((block, blockIndex) => {
    // typeIndex: das wievielte Element dieses Typs (z. B. erstes Quiz = 0) – stabil, auch wenn davor ein Foto eingefügt wird
    const typeIndex = (perType[block.type] = (perType[block.type] ?? -1) + 1);
    const renderer = RENDERERS[block.type];
    if (!renderer) {
      console.warn('Unbekannter Block:', block.type);
      return;
    }
    article.append(
      el(
        'section',
        { class: `card block block-${block.type}` },
        renderer.render(block, { ...ctx, day: door.day, blockIndex, typeIndex }),
      ),
    );
  });

  if (door.stundenzettel) article.append(stundenzettel(door.day, door.stundenzettel));
  article.append(backButton('Zurück zur Decke', 'btn-primary btn-back'));

  container.replaceChildren(article);
  window.scrollTo(0, 0);
}
