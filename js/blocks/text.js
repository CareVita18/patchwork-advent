import { el } from '../dom.js';
import { formatText } from '../format.js';

export function render(block) {
  return el(
    'div',
    {},
    block.title ? el('h2', {}, block.title) : null,
    el('div', { class: 'text-body', html: formatText(block.body) }),
  );
}
