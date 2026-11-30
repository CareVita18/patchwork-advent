// Duell: Frage → laut raten → Auflösen → tippen, wer richtig lag.
import { el } from '../dom.js';
import { getResults, saveResult, replaceResults } from '../state.js';
import { quizKey, bonusKey, isQuizKey, migrateLegacyKeys } from '../quizkeys.js';
import { tally } from '../score.js';

export function render(block, ctx) {
  const { s, u } = ctx.players;
  const points = block.points ?? 1;
  const ordinal = ctx.typeIndex ?? 0;
  const qid = (n) => quizKey(ordinal, n);
  const count = block.questions.length;
  const GUARD_MS = 450; // ein Doppeltipp soll nicht gleich die nächste Antwort aufdecken

  // Ergebnisse aus der ersten Version (Schlüssel nach Blockposition) übernehmen
  const before = getResults(ctx.store);
  const migrated = migrateLegacyKeys(before, ctx.day, ctx.blockIndex, ordinal);
  if (migrated !== before) replaceResults(ctx.store, migrated);

  if (block.bonus) {
    saveResult(ctx.store, ctx.day, bonusKey(ordinal), block.bonus.to, block.bonus.points);
  }

  const answeredToday = () => getResults(ctx.store)[ctx.day] || {};
  const firstOpen = () => block.questions.findIndex((_, n) => !answeredToday()[qid(n)]);

  const body = el('div', { class: 'quiz-body' });
  const root = el(
    'div',
    { class: 'quiz' },
    block.title ? el('h2', {}, block.title) : null,
    points > 1 ? el('p', { class: 'quiz-bonus' }, `Heute zählt jede Frage ${points} Punkte!`) : null,
    block.bonus
      ? el(
          'p',
          { class: 'quiz-bonus' },
          `${ctx.players[block.bonus.to]} startet mit ${block.bonus.points} Punkten Vorsprung` +
            (block.bonus.label ? ` (${block.bonus.label})` : '') +
            '.',
        )
      : null,
    body,
  );

  let current = firstOpen();

  function show() {
    if (current < 0 || current >= count) summary();
    else question(current);
  }

  function question(n) {
    const q = block.questions[n];
    const shownAt = Date.now();
    let revealedAt = Infinity;
    const reveal = el('button', { class: 'btn btn-primary btn-wide', type: 'button' }, 'Auflösen');
    const card = el(
      'div',
      { class: 'quiz-card' },
      el('p', { class: 'quiz-progress' }, `Frage ${n + 1} von ${count}`),
      q.image ? el('img', { src: q.image, alt: '' }) : null,
      el('p', { class: 'quiz-q' }, q.q),
      q.options ? el('ul', { class: 'quiz-options' }, q.options.map((o) => el('li', {}, o))) : null,
      reveal,
    );

    const choice = (w, label) =>
      el(
        'button',
        {
          class: `btn choice-${w}`,
          type: 'button',
          onclick: () => {
            if (Date.now() - revealedAt < GUARD_MS) return;
            saveResult(ctx.store, ctx.day, qid(n), w, points);
            current = n + 1;
            show();
            root.scrollIntoView({ behavior: 'smooth', block: 'start' });
          },
        },
        label,
      );

    reveal.addEventListener('click', () => {
      if (Date.now() - shownAt < GUARD_MS) return;
      revealedAt = Date.now();
      reveal.remove();
      const answer = el(
        'div',
        { class: 'quiz-answer' },
        el('p', { class: 'quiz-a' }, q.a),
        q.info ? el('p', { class: 'quiz-info' }, q.info) : null,
      );
      card.append(
        answer,
        el('p', { class: 'quiz-who' }, 'Wer lag richtig?'),
        el('div', { class: 'quiz-buttons' }, choice('s', s), choice('u', u), choice('b', 'Beide'), choice('k', 'Keiner')),
      );
      answer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    body.replaceChildren(card);
  }

  function summary() {
    const mine = Object.fromEntries(Object.entries(answeredToday()).filter(([k]) => isQuizKey(k, ordinal)));
    const today = tally({ [ctx.day]: mine });
    const total = tally(getResults(ctx.store));
    body.replaceChildren(
      el(
        'div',
        { class: 'quiz-summary' },
        el('p', { class: 'quiz-progress' }, 'Abpfiff!'),
        el(
          'p',
          { class: 'score-line' },
          s,
          el('span', { class: 'score' }, `${today.s} : ${today.u}`),
          u,
        ),
        el('p', { class: 'quiz-total' }, `Gesamtstand: ${s} ${total.s} · ${u} ${total.u}`),
        el(
          'div',
          { class: 'row' },
          el('a', { class: 'btn', href: '#/tabelle' }, '🏆 Zur Tabelle'),
          el(
            'button',
            {
              class: 'btn btn-ghost',
              type: 'button',
              onclick: () => {
                current = 0;
                show();
              },
            },
            'Nochmal spielen',
          ),
        ),
      ),
    );
  }

  show();
  return root;
}
