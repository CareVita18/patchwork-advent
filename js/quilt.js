// Die Startseite: eine Decke aus 24 Flicken.
import { el } from './dom.js';
import { currentDay, isUnlocked, dayLabel } from './schedule.js';
// Ob ein Türchen beim Tippen offen ist, entscheidet main.js zum Zeitpunkt des Tippens (doorState).

function note(today, visitedToday, todayReady) {
  if (today === 0) return 'Am 1. Dezember geht’s los – bis dahin bleibt die Decke zugeklappt.';
  if (today === 25) return 'Die Decke ist fertig. Frohe Weihnachten!';
  if (visitedToday) return `Flicken ${today} ist angenäht. Morgen geht’s weiter!`;
  if (!todayReady) return `Türchen ${today} wird gerade noch genäht – schaut später nochmal rein.`;
  return `Heute wartet Türchen ${today} auf euch.`;
}

export function renderQuilt(container, { index, now, opened, family = [], onTap, onTable }) {
  const today = currentDay(now);
  const visited = new Set(opened.filter((d) => index.days[d]));
  const grid = el('div', { class: 'quilt-grid' });

  for (let day = 1; day <= 24; day++) {
    const unlocked = isUnlocked(day, now);
    const isVisited = visited.has(day);
    const classes = [
      'patch',
      unlocked ? 'unlocked' : 'locked',
      day === today ? 'today' : '',
      isVisited ? `visited muster-${index.days[day]}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const state = isVisited ? 'schon angenäht' : unlocked ? (day === today ? 'heute' : 'kann geöffnet werden') : 'noch zu';
    grid.append(
      el(
        'button',
        {
          class: classes,
          type: 'button',
          'aria-label': `Türchen ${day}, ${state}`,
          onclick: () => onTap(day),
        },
        el('span', { class: 'patch-num' }, String(day)),
        day === today && !isVisited ? el('span', { class: 'patch-today' }, 'heute') : null,
      ),
    );
  }

  const sub = today >= 1 && today <= 24 ? dayLabel(today) : 'Advent 2026';
  container.replaceChildren(
    el(
      'header',
      { class: 'quilt-head' },
      el('h1', {}, 'Eure Adventsdecke'),
      el('p', { class: 'quilt-sub' }, sub),
    ),
    el('p', { class: 'quilt-note' }, note(today, visited.has(today), Boolean(index.days[today]))),
    el(
      'div',
      { class: 'quilt' },
      grid,
      visited.has(24) && family.length
        ? el(
            'div',
            { class: 'quilt-names', 'aria-label': 'Die ganze Familie' },
            el('p', { class: 'quilt-names-title' }, 'Fertig genäht für'),
            el('p', { class: 'quilt-names-list' }, family.join(' · ')),
          )
        : null,
    ),
    el(
      'div',
      { class: 'quilt-actions row' },
      el('button', { class: 'btn', type: 'button', onclick: onTable }, '🏆 Tabelle'),
    ),
  );
}
