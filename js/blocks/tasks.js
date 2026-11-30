// Auftrag: große Abhak-Zeilen, der Zustand bleibt gespeichert.
import { el } from '../dom.js';
import { getChecks, saveCheck } from '../state.js';

export function render(block, ctx) {
  const list = el('div', { class: 'tasks-list' });
  const done = el('p', { class: 'tasks-done', hidden: true }, '✔ Auftrag erledigt – sehr gut!');

  function draw() {
    const checks = getChecks(ctx.store)[ctx.day] || {};
    list.replaceChildren(
      ...block.items.map((item) => {
        const on = Boolean(checks[item.id]);
        return el(
          'button',
          {
            class: `task${on ? ' is-done' : ''}`,
            type: 'button',
            role: 'checkbox',
            'aria-checked': on ? 'true' : 'false',
            onclick: () => {
              saveCheck(ctx.store, ctx.day, item.id, !on);
              draw();
            },
          },
          el('span', { class: 'task-box', 'aria-hidden': 'true' }, on ? '✔' : ''),
          el('span', { class: 'task-text' }, item.text),
        );
      }),
    );
    done.hidden = !block.items.every((item) => checks[item.id]);
  }

  draw();
  return el('div', { class: 'tasks' }, el('h2', {}, block.title || 'Euer Auftrag'), list, done);
}
