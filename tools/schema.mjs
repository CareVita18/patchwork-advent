// Prüft das Inhaltsformat der Türchen (private/tueren/NN.json) und der meta.json.

export const PATTERNS = ['stern', 'hertha', 'garten', 'sauna', 'reise', 'karo', 'herz', 'geburtstag'];
export const BLOCK_TYPES = ['text', 'image', 'quiz', 'stories', 'tasks', 'draw', 'breathe', 'trophy', 'memorybook', 'recap'];

const str = (v) => typeof v === 'string' && v.trim() !== '';
const positive = (v) => typeof v === 'number' && v > 0;

function checkList(list, name, at, fields) {
  if (!Array.isArray(list) || list.length === 0) return [`${at}: ${name} fehlt oder ist leer`];
  const errors = [];
  list.forEach((item, n) => {
    for (const f of fields) if (!str(item?.[f])) errors.push(`${at}: ${name}[${n}].${f} fehlt`);
  });
  return errors;
}

function validateBlock(b, at) {
  const e = [];
  switch (b?.type) {
    case 'text':
      if (!str(b.body)) e.push(`${at}: text.body fehlt`);
      break;
    case 'image':
      if (!str(b.src)) e.push(`${at}: image.src fehlt`);
      break;
    case 'quiz':
      e.push(...checkList(b.questions, 'questions', at, ['q', 'a']));
      (Array.isArray(b.questions) ? b.questions : []).forEach((q, n) => {
        if (q?.options !== undefined && !(Array.isArray(q.options) && q.options.every(str))) {
          e.push(`${at}: questions[${n}].options muss eine Liste von Texten sein`);
        }
      });
      if (b.points !== undefined && !positive(b.points)) e.push(`${at}: quiz.points muss > 0 sein`);
      if (b.bonus !== undefined && !(['s', 'u'].includes(b.bonus?.to) && positive(b.bonus?.points))) {
        e.push(`${at}: bonus braucht to "s" oder "u" und points > 0`);
      }
      break;
    case 'stories':
      e.push(...checkList(b.prompts, 'prompts', at, ['id', 'text']));
      break;
    case 'tasks':
      e.push(...checkList(b.items, 'items', at, ['id', 'text']));
      break;
    case 'draw':
      if (!str(b.id)) e.push(`${at}: draw.id fehlt`);
      if (!Array.isArray(b.options) || b.options.length < 2 || !b.options.every(str)) {
        e.push(`${at}: draw.options braucht mindestens zwei Texte`);
      }
      break;
    case 'breathe':
      if (!positive(b.seconds)) e.push(`${at}: breathe.seconds muss > 0 sein`);
      break;
    case 'trophy':
    case 'memorybook':
    case 'recap':
      break;
    default:
      e.push(`${at}: Blocktyp "${b?.type}" unbekannt`);
  }
  return e;
}

export function validateDoor(door) {
  const at = `Türchen ${door?.day ?? '?'}`;
  const errors = [];
  if (!Number.isInteger(door?.day) || door.day < 1 || door.day > 24) errors.push(`${at}: day muss 1–24 sein`);
  if (!str(door?.title)) errors.push(`${at}: title fehlt`);
  if (!PATTERNS.includes(door?.pattern)) errors.push(`${at}: pattern "${door?.pattern}" unbekannt`);
  if (!Array.isArray(door?.blocks) || door.blocks.length === 0) {
    errors.push(`${at}: blocks fehlt oder ist leer`);
  } else {
    door.blocks.forEach((b, i) => errors.push(...validateBlock(b, `${at}, Block ${i}`)));
  }
  if (door?.stundenzettel !== undefined && typeof door.stundenzettel !== 'string') {
    errors.push(`${at}: stundenzettel muss Text sein`);
  }
  return errors;
}

export function validateMeta(meta) {
  const errors = [];
  if (!str(meta?.players?.s)) errors.push('meta: players.s fehlt');
  if (!str(meta?.players?.u)) errors.push('meta: players.u fehlt');
  if (!Array.isArray(meta?.family) || meta.family.length === 0 || !meta.family.every(str)) {
    errors.push('meta: family muss eine Liste von Namen sein');
  }
  return errors;
}
