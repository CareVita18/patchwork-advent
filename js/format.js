// Sichere Textdarstellung: alles wird maskiert, nur **fett**, Umbrüche und Absätze sind erlaubt.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

export function formatText(s) {
  const text = String(s ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  return text
    .split(/\n\s*\n/)
    .map(
      (para) =>
        '<p>' +
        escapeHtml(para.trim())
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n/g, '<br>') +
        '</p>',
    )
    .join('');
}
