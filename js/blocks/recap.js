// Abrechnung: alle Stundenzettel-Einträge und die Lohnabrechnung.
import { el } from '../dom.js';
import { formatText } from '../format.js';

const row = (label, value, extra = '') =>
  el('div', { class: `payslip-row ${extra}`.trim() }, el('span', { class: 'payslip-label' }, label), el('span', { class: 'payslip-value' }, value));

export function render(block) {
  const entries = block.entries || [];
  return el(
    'div',
    { class: 'recap' },
    el('h2', {}, block.title || 'Euer Stundenzettel 2026'),
    el(
      'ol',
      { class: 'recap-list' },
      entries.map((e) => el('li', {}, el('span', { class: 'recap-day' }, `Eintrag ${e.day}`), e.text)),
    ),
    el(
      'div',
      { class: 'payslip' },
      el('p', { class: 'payslip-head' }, 'Lohnabrechnung Dezember 2026'),
      row('Einträge', `${entries.length} (Stichprobe)`),
      row('Stundenlohn', 'unbezahlbar'),
      row('Gesamtbetrag', 'unbezahlbar', 'payslip-total'),
    ),
    block.body ? el('div', { class: 'text-body', html: formatText(block.body) }) : null,
  );
}
