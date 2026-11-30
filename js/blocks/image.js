import { el } from '../dom.js';

export function render(block) {
  return el(
    'figure',
    {},
    el('img', { src: block.src, alt: block.caption || '', loading: 'lazy' }),
    block.caption ? el('figcaption', {}, block.caption) : null,
  );
}
