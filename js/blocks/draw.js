// Ziehen: ein Glücksrad im Kleinen. Einmal gezogen bleibt gezogen, „Nochmal drehen“ überschreibt.
import { el, compact } from '../dom.js';
import { getDraws, saveDraw } from '../state.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const pick = (options) => options[Math.floor(Math.random() * options.length)];

function slot(block, ctx, key, label) {
  const box = el('div', { class: 'draw-slot' });
  const labelEl = () => (label ? el('p', { class: 'draw-label' }, label) : undefined);

  function show() {
    const value = (getDraws(ctx.store)[ctx.day] || {})[key];
    box.replaceChildren(
      ...compact([
        labelEl(),
        value
          ? el('p', { class: 'draw-result' }, value)
          : el('p', { class: 'draw-result is-empty' }, '?'),
        el(
          'button',
          { class: `btn ${value ? 'btn-ghost' : 'btn-primary'} btn-wide`, type: 'button', onclick: spin },
          value ? 'Nochmal drehen' : label ? `Drehen für ${label}` : 'Drehen',
        ),
      ]),
    );
  }

  function spin() {
    const result = pick(block.options);
    if (reducedMotion()) {
      saveDraw(ctx.store, ctx.day, key, result);
      show();
      return;
    }
    const display = el('p', { class: 'draw-result is-spinning' }, pick(block.options));
    box.replaceChildren(...compact([labelEl(), display]));
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      display.textContent = pick(block.options);
      if (ticks >= 18 || !display.isConnected) {
        clearInterval(timer);
        saveDraw(ctx.store, ctx.day, key, result);
        if (box.isConnected) show();
      }
    }, 100);
  }

  show();
  return box;
}

export function render(block, ctx) {
  const slots = block.perPlayer
    ? [slot(block, ctx, `${block.id}:s`, ctx.players.s), slot(block, ctx, `${block.id}:u`, ctx.players.u)]
    : [slot(block, ctx, block.id, '')];
  return el(
    'div',
    { class: 'draw' },
    block.title ? el('h2', {}, block.title) : null,
    block.intro ? el('p', {}, block.intro) : null,
    el('div', { class: 'draw-slots' }, slots),
  );
}
