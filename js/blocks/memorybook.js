// Erinnerungsbuch: alle aufgeschriebenen Nähkästchen-Antworten – zum Lesen und Teilen.
import { el, toast } from '../dom.js';
import { getNotes } from '../state.js';

export function bookEntries(prompts, notes) {
  return (prompts || [])
    .map((p) => ({ day: p.day, text: p.text, answer: ((notes || {})[p.day] || {})[p.id] }))
    .filter((e) => e.answer)
    .sort((a, b) => a.day - b.day);
}

export function bookText(entries) {
  return ['Unser Erinnerungsbuch – Advent 2026', ...entries.map((e) => `${e.day}. Dezember – ${e.text}\n${e.answer}`)].join(
    '\n\n',
  );
}

async function share(text) {
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Unser Erinnerungsbuch', text });
      return;
    }
  } catch (e) {
    if (e?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Kopiert! Jetzt einfach in WhatsApp einfügen.');
  } catch {
    toast('Teilen klappt hier leider nicht – macht am besten ein Foto vom Bildschirm.');
  }
}

export function render(block, ctx) {
  const entries = bookEntries(block.prompts, getNotes(ctx.store));
  const body = entries.length
    ? [
        el(
          'div',
          { class: 'book' },
          entries.map((e) =>
            el(
              'div',
              { class: 'book-entry' },
              el('p', { class: 'book-q' }, `${e.day}. Dezember – ${e.text}`),
              el('p', { class: 'book-a' }, e.answer),
            ),
          ),
        ),
        el(
          'button',
          { class: 'btn btn-primary btn-wide', type: 'button', onclick: () => share(bookText(entries)) },
          '📖 Erinnerungsbuch teilen',
        ),
      ]
    : [el('p', {}, 'Ihr habt alles mündlich erzählt – auch schön. Dann steht euer Erinnerungsbuch eben in euren Köpfen.')];

  return el('div', { class: 'memorybook' }, el('h2', {}, block.title || 'Euer Erinnerungsbuch'), body);
}
