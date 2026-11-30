// Die Tabelle im Stil einer Fußballtabelle.
import { el } from './dom.js';
import { tally, leader, playedDays } from './score.js';

export function renderTable(container, { players, results }) {
  const t = tally(results);
  const played = playedDays(results);
  const rows = [
    { key: 's', name: players.s, pts: t.s },
    { key: 'u', name: players.u, pts: t.u },
  ].sort((a, b) => b.pts - a.pts);
  const tie = rows[0].pts === rows[1].pts;
  const lead = leader(t);

  const line = played === 0
    ? 'Noch kein Spieltag gespielt – die Saison beginnt mit dem ersten Duell.'
    : lead
      ? `Tabellenführung: ${players[lead]}`
      : 'Gleichstand – alles offen!';

  container.replaceChildren(
    el(
      'div',
      { class: 'door-top' },
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => (location.hash = '#/') }, '← Zur Decke'),
    ),
    el(
      'section',
      { class: 'card' },
      el('h1', {}, 'Tabelle'),
      el('p', { class: 'quilt-sub' }, 'Dezember-Meisterschaft 2026'),
      el(
        'div',
        { class: 'table-wrap' },
        el(
          'table',
          { class: 'tabelle' },
          el('thead', {}, el('tr', {}, el('th', {}, 'Pl.'), el('th', {}, 'Name'), el('th', { class: 'num' }, 'Sp.'), el('th', { class: 'num' }, 'Pkt.'))),
          el(
            'tbody',
            {},
            rows.map((r, i) =>
              el(
                'tr',
                { class: i === 0 && !tie ? 'first' : '' },
                el('td', {}, `${tie ? 1 : i + 1}.`),
                el('td', {}, r.name),
                el('td', { class: 'num' }, String(played)),
                el('td', { class: 'num pts' }, String(r.pts)),
              ),
            ),
          ),
        ),
      ),
      el('p', { class: 'quiz-who' }, line),
      el('p', { class: 'table-note' }, 'Abgerechnet wird an Heiligabend. Es geht um die Meisterschale.'),
    ),
  );
  window.scrollTo(0, 0);
}
