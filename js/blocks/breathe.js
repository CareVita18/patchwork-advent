// Durchatmen: Kreis wächst (4 s einatmen) und schrumpft (6 s ausatmen), ganz ohne Ton.
import { el } from '../dom.js';

const IN = 4000;
const OUT = 6000;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function mmss(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function render(block) {
  const total = block.seconds * 1000;
  const circle = el('div', { class: 'breathe-circle' });
  const word = el('p', { class: 'breathe-word' }, 'Bereit?');
  const clock = el('p', { class: 'breathe-clock' }, mmss(total));
  const button = el('button', { class: 'btn btn-primary btn-wide', type: 'button' }, 'Los geht’s');
  let timers = [];
  let running = false;

  function stop(finished) {
    timers.forEach(clearTimeout);
    timers.forEach(clearInterval);
    timers = [];
    running = false;
    circle.classList.remove('is-in', 'is-out');
    word.textContent = finished ? 'Schön. Bleibt noch einen Moment so sitzen.' : 'Bereit?';
    clock.textContent = mmss(total);
    button.textContent = finished ? 'Nochmal' : 'Los geht’s';
  }

  function phase(inhale) {
    if (!running || !circle.isConnected) return;
    word.textContent = inhale ? 'Einatmen …' : 'Ausatmen …';
    if (!reducedMotion()) {
      circle.style.transitionDuration = `${(inhale ? IN : OUT) / 1000}s`;
      circle.classList.toggle('is-in', inhale);
      circle.classList.toggle('is-out', !inhale);
    }
    timers.push(setTimeout(() => phase(!inhale), inhale ? IN : OUT));
  }

  function start() {
    if (running) {
      stop(false);
      return;
    }
    running = true;
    button.textContent = 'Anhalten';
    const end = Date.now() + total;
    timers.push(
      setInterval(() => {
        if (!circle.isConnected) return stop(false);
        const left = end - Date.now();
        clock.textContent = mmss(left);
        if (left <= 0) stop(true);
      }, 250),
    );
    phase(true);
  }

  button.addEventListener('click', start);

  return el(
    'div',
    { class: 'breathe' },
    block.title ? el('h2', {}, block.title) : null,
    block.intro ? el('p', {}, block.intro) : null,
    el('div', { class: 'breathe-stage' }, circle),
    word,
    clock,
    button,
  );
}
