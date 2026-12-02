// games/gospel.js — "Doctrinal Mastery Race" (Jesus Christ & His Everlasting Gospel, in the JSB).
// Read a key phrase, then find its reference before the gold bar runs out. Faster = more points.
// Passages, references, and key phrases come from the official list:
// https://www.churchofjesuschrist.org/study/manual/doctrinal-mastery-core-document-2023/doctrinal-mastery-passages-and-key-phrases?lang=eng
// Every wrong choice is another real Doctrinal Mastery reference.
window.CQ = window.CQ || {};

(function (CQ) {
  const gospel = (CQ.gospel = {});

  gospel.ROUND_MS = 10000;

  gospel.ROUNDS = [
    {
      phrase: 'Choose you this day whom ye will serve.',
      ref: 'Joshua 24:15',
      volume: 'OT',
      choices: ['Joshua 24:15', 'Proverbs 3:5–6', 'Amos 3:7', 'Isaiah 1:18'],
      answer: 0,
      doctrine: 'God gave us agency — and every day we decide again to follow Him.'
    },
    {
      phrase: 'If any of you lack wisdom, let him ask of God.',
      ref: 'James 1:5–6',
      volume: 'NT',
      choices: ['John 7:17', 'James 1:5–6', 'Matthew 5:14–16', 'James 2:17–18'],
      answer: 1,
      doctrine: 'Heavenly Father answers sincere prayers. This verse led Joseph Smith to the Sacred Grove.'
    },
    {
      phrase: 'For God so loved the world, that he gave his only begotten Son.',
      ref: 'John 3:16',
      volume: 'NT',
      choices: ['Luke 2:10–12', 'John 17:3', 'John 3:16', 'John 3:5'],
      answer: 2,
      doctrine: 'The Father sent His Son because He loves every one of us.'
    },
    {
      phrase: 'If men come unto me … then will I make weak things become strong unto them.',
      ref: 'Ether 12:27',
      volume: 'BoM',
      choices: ['Ether 12:6', 'Moroni 7:45–48', 'Mosiah 3:19', 'Ether 12:27'],
      answer: 3,
      doctrine: 'Through Jesus Christ\'s grace, our weaknesses can become strengths.'
    },
    {
      phrase: 'Seek learning, even by study and also by faith.',
      ref: 'D&C 88:118',
      volume: 'D&C',
      choices: ['D&C 88:118', 'D&C 8:2–3', 'D&C 6:36', 'D&C 82:10'],
      answer: 0,
      doctrine: 'Learning is a spiritual work: we grow by studying hard and by seeking the Lord\'s help.'
    }
  ];

  gospel.scoreFor = function (correct, msLeft) {
    return correct ? 100 + Math.round(100 * msLeft / gospel.ROUND_MS) : 0;
  };

  CQ.registerGame({
    id: 'gospel',
    title: 'Doctrinal Mastery Race',
    className: 'Jesus Christ & His Everlasting Gospel',
    start: function (root, finish) {
      const el = CQ.ui.el;
      const R = gospel.ROUNDS;
      let i = 0, score = 0, alive = true, timer = null;

      function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

      function showRound() {
        if (!alive) return;
        const r = R[i];
        root.innerHTML = '';

        const dots = el('div', { class: 'progress-dots' });
        R.forEach((_, k) => dots.appendChild(el('span', { class: k < i ? 'done' : k === i ? 'now' : '' })));

        const barFill = el('div', { class: 'dm-bar-fill' });
        const card = el('div', { class: 'dm-card' },
          el('div', { class: 'dm-num', text: 'Passage ' + (i + 1) + ' of ' + R.length + ' · Where is it found?' }),
          el('div', { class: 'dm-phrase', text: '“' + r.phrase + '”' }),
          el('div', { class: 'dm-bar' }, barFill));

        const feedback = el('div', { class: 'feedback', style: 'display:none' });
        const choiceBox = el('div', { class: 'choices dm-choices' });
        CQ.ui.shuffle(r.choices).forEach((text) => {
          const btn = el('button', { class: 'choice', text: text, onclick: () => resolve(btn, text) });
          choiceBox.appendChild(btn);
        });

        const startedAt = Date.now();
        function msLeft() { return Math.max(0, gospel.ROUND_MS - (Date.now() - startedAt)); }
        timer = setInterval(() => {
          if (!alive) { stopTimer(); return; }
          const left = msLeft();
          barFill.style.width = (100 * left / gospel.ROUND_MS) + '%';
          if (left <= 0) resolve(null, null);
        }, 50);

        // btn/text are null when time ran out.
        function resolve(btn, text) {
          if (!alive || !timer) return;
          const left = msLeft();
          stopTimer();
          const ok = text === r.ref;
          score += gospel.scoreFor(ok, left);
          Array.from(choiceBox.children).forEach((b) => {
            b.disabled = true;
            if (b.textContent === r.ref) b.classList.add('right');
          });
          if (btn && !ok) btn.classList.add('missed');
          if (ok) CQ.audio.play('chime'); // gentle; no buzzer or shake on a miss

          feedback.className = 'feedback dm-reveal';
          feedback.style.display = '';
          feedback.innerHTML = '';
          feedback.appendChild(el('div', { class: 'fb-title', text: ok
            ? '✔ ' + r.ref + ' — +' + gospel.scoreFor(true, left)
            : (btn ? 'It\'s ' : '⏳ Time! It\'s ') + r.ref }));
          feedback.appendChild(el('div', { class: 'dm-quote', text: '“' + r.phrase + '”' }));
          feedback.appendChild(el('div', { text: r.doctrine }));

          const last = i === R.length - 1;
          const next = el('button', { class: 'btn btn-navy', text: last ? 'Finish ▶' : 'Next passage ▶', onclick: () => {
            if (last) finish({ score: score, max: 1000, learned: 'The scriptures testify of Jesus Christ — knowing where to find His words helps me find Him.' });
            else { i++; showRound(); }
          } });
          feedback.appendChild(el('div', { class: 'btn-row' }, next));
          next.focus();
        }

        root.appendChild(dots);
        root.appendChild(card);
        root.appendChild(choiceBox);
        root.appendChild(feedback);
      }

      showRound();
      return function cleanup() { alive = false; stopTimer(); };
    }
  });
})(window.CQ);
