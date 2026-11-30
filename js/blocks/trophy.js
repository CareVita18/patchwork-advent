// Siegerehrung mit Meisterschale.
import { el } from '../dom.js';
import { getResults } from '../state.js';
import { tally, leader } from '../score.js';
import { formatText } from '../format.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function plate() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'trophy-plate');
  svg.setAttribute('aria-hidden', 'true');
  const rings = [
    [92, '#cfd5db'],
    [84, '#eef1f4'],
    [70, '#d9dee3'],
    [58, '#f4f6f8'],
    [30, '#e2b84a'],
  ];
  for (const [r, fill] of rings) {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', '100');
    c.setAttribute('cy', '100');
    c.setAttribute('r', String(r));
    c.setAttribute('fill', fill);
    c.setAttribute('stroke', '#a9b1b9');
    c.setAttribute('stroke-width', '1.5');
    svg.append(c);
  }
  const star = document.createElementNS(SVG_NS, 'path');
  star.setAttribute('d', 'M100 78 L106 94 L123 94 L109 104 L114 121 L100 111 L86 121 L91 104 L77 94 L94 94 Z');
  star.setAttribute('fill', '#fffdf8');
  svg.append(star);
  return svg;
}

export function render(block, ctx) {
  const t = tally(getResults(ctx.store));
  const win = leader(t);
  const { s, u } = ctx.players;
  const headline = win
    ? `Die Meisterschale 2026 geht an: ${ctx.players[win]}!`
    : 'Doppelmeister! Die Schale wird geteilt.';

  return el(
    'div',
    { class: 'trophy' },
    el('h2', {}, block.title || 'Die Siegerehrung'),
    plate(),
    el('p', { class: 'trophy-headline' }, headline),
    el('p', { class: 'score-line' }, s, el('span', { class: 'score' }, `${t.s} : ${t.u}`), u),
    block.body ? el('div', { class: 'text-body', html: formatText(block.body) }) : null,
  );
}
