// Aus dem Nähkästchen: Erinnerungsfragen zum Erzählen, Stichworte optional fürs Erinnerungsbuch.
import { el } from '../dom.js';
import { getNotes, saveNote } from '../state.js';

function prompt(p, n, count, ctx) {
  const box = el('div', { class: 'story' });

  function render() {
    const saved = (getNotes(ctx.store)[ctx.day] || {})[p.id];
    const parts = [
      el('p', { class: 'quiz-progress' }, `Frage ${n + 1} von ${count}`),
      el('p', { class: 'story-q' }, p.text),
    ];
    if (saved) {
      parts.push(
        el(
          'div',
          { class: 'story-saved' },
          el('p', { class: 'story-saved-label' }, '📖 Im Erinnerungsbuch:'),
          el('p', { class: 'story-saved-text' }, saved),
        ),
        el('button', { class: 'btn btn-ghost', type: 'button', onclick: edit }, 'Ändern'),
      );
    } else {
      parts.push(el('button', { class: 'btn btn-ghost', type: 'button', onclick: edit }, '✏️ Stichworte aufschreiben'));
    }
    box.replaceChildren(...parts);
  }

  function edit() {
    const saved = (getNotes(ctx.store)[ctx.day] || {})[p.id] || '';
    const area = el('textarea', { rows: '3', 'aria-label': p.text, placeholder: 'Ein paar Stichworte …' });
    area.value = saved;
    // Sofort mitspeichern – wer nach dem Tippen einfach weitergeht, verliert nichts.
    area.addEventListener('input', () => saveNote(ctx.store, ctx.day, p.id, area.value));
    const save = el(
      'button',
      {
        class: 'btn btn-primary',
        type: 'button',
        onclick: () => {
          saveNote(ctx.store, ctx.day, p.id, area.value);
          render();
        },
      },
      'Fürs Erinnerungsbuch merken',
    );
    const cancel = el(
      'button',
      {
        class: 'btn btn-ghost',
        type: 'button',
        onclick: () => {
          saveNote(ctx.store, ctx.day, p.id, saved); // Abbrechen stellt den alten Text wieder her
          render();
        },
      },
      'Abbrechen',
    );
    box.replaceChildren(
      el('p', { class: 'quiz-progress' }, `Frage ${n + 1} von ${count}`),
      el('p', { class: 'story-q' }, p.text),
      area,
      el('div', { class: 'row' }, save, cancel),
    );
    area.focus();
  }

  render();
  return box;
}

export function render(block, ctx) {
  return el(
    'div',
    { class: 'stories' },
    el('h2', {}, block.title || 'Aus dem Nähkästchen'),
    el('p', { class: 'story-hint' }, 'Erzählt es euch! Wer mag, schreibt ein paar Stichworte auf – die landen in eurem Erinnerungsbuch.'),
    block.prompts.map((p, n) => prompt(p, n, block.prompts.length, ctx)),
  );
}
