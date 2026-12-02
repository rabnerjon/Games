// games/heritage.js — "Founders' Quiz" (American Heritage, in the Kimball Tower).
// Eight questions, one per course reading. Every fact comes from the reading it cites
// (files in Personal Projects/Claude Tutors/AHTG/).
window.CQ = window.CQ || {};

(function (CQ) {
  const heritage = (CQ.heritage = {});

  heritage.QUESTIONS = [
    // A HTG-100-Carver-The-Mayflower-Compact.pdf, p. 1
    {
      q: 'In 1620, before landing, the Pilgrims signed the Mayflower Compact. What did it do?',
      choices: [
        'Formed a "civil Body Politick" to make just and equal laws for themselves',
        'Declared independence from England',
        'Bought the land from the local tribes',
        'Named a king to rule the colony'
      ],
      answer: 0,
      fact: 'With no charter for a government, they covenanted together to frame "just and equal Laws" for "the general Good of the Colony" — an early American act of self-government.',
      source: 'The Mayflower Compact (1620)'
    },
    // Federalist No. 10 (Madison), pp. 1–4
    {
      q: 'In Federalist 10, Madison says you can\'t remove the causes of "faction." So what\'s his cure?',
      choices: [
        'Ban political parties',
        'Control its effects with a large republic of elected representatives',
        'Make every citizen own the same amount of property',
        'Let the majority always decide directly'
      ],
      answer: 1,
      fact: '"Liberty is to faction what air is to fire." Removing liberty is worse than the disease, so Madison says: extend the sphere — a big republic makes it harder for any one faction to oppress the rest.',
      source: 'Federalist No. 10 — James Madison'
    },
    // Federalist No. 78 (Hamilton), pp. 81–85
    {
      q: 'Hamilton calls the judiciary the "least dangerous" branch. Why?',
      choices: [
        'It holds the sword',
        'It commands the purse',
        'It has neither force nor will — only judgment',
        'Judges are elected every two years'
      ],
      answer: 2,
      fact: 'The executive holds the sword and Congress the purse; courts have "merely judgment." Judges serve during good behavior so they can independently declare unconstitutional laws void.',
      source: 'Federalist No. 78 — Alexander Hamilton'
    },
    // Washington's Farewell Address, pp. 16, 21–22
    {
      q: 'In his Farewell Address (1796), what did George Washington warn the nation about?',
      choices: [
        'Building too many schools',
        'Trading with other countries',
        'Keeping religion in public life',
        'The spirit of party and permanent foreign alliances'
      ],
      answer: 3,
      fact: 'Washington warned of the "baneful effects of the spirit of party," urged the U.S. to "steer clear of permanent alliances," and called religion and morality "indispensable supports."',
      source: 'Washington\'s Farewell Address (1796)'
    },
    // Burke, Speech to the Electors of Bristol (1774), p. 1
    {
      q: 'Edmund Burke told his voters in Bristol that once elected, a representative should…',
      choices: [
        'Use his own judgment for the good of the whole nation',
        'Vote exactly how his district instructs him',
        'Represent only the wealthiest voters',
        'Resign if he disagrees with his voters'
      ],
      answer: 0,
      fact: 'Parliament is "a deliberative Assembly of one Nation, with one Interest, that of the whole." You choose a member, but then "he is not Member of Bristol, but he is a Member of Parliament." This is the trustee model.',
      source: 'Burke, Speech to the Electors of Bristol (1774)'
    },
    // Stanton, Declaration of Sentiments (Seneca Falls, 1848), p. 1
    {
      q: 'The 1848 Seneca Falls Declaration of Sentiments was modeled on which document?',
      choices: [
        'The Mayflower Compact',
        'The Declaration of Independence',
        'The Bill of Rights',
        'The Articles of Confederation'
      ],
      answer: 1,
      fact: 'It declared "all men and women are created equal" and demanded the right to vote. It was signed by 68 women and 32 men.',
      source: 'Seneca Falls Declaration of Sentiments (1848)'
    },
    // Douglass, "What to the Slave Is the Fourth of July?" (1852)
    {
      q: 'In "What to the Slave Is the Fourth of July?", how did Frederick Douglass describe the Constitution?',
      choices: [
        'A pro-slavery document that must be thrown out',
        'Irrelevant to the fight against slavery',
        'A "glorious liberty document" when read as written',
        'A document only for the original thirteen states'
      ],
      answer: 2,
      fact: 'Douglass told his audience "This Fourth [of] July is yours, not mine," yet argued the Constitution, read plainly, holds no pro-slavery clause — and ended, "I do not despair of this country."',
      source: 'Frederick Douglass, "What to the Slave Is the Fourth of July?" (1852)'
    },
    // Rawls, A Theory of Justice (1971), pp. 12, 18–19
    {
      q: 'John Rawls asks us to choose society\'s rules behind a "veil of ignorance." What don\'t you know back there?',
      choices: [
        'The laws of physics',
        'What justice means',
        'The language you speak',
        'Your own place in society — your wealth, talents, or status'
      ],
      answer: 3,
      fact: 'If no one knows whether they\'ll be rich or poor, no one can rig the rules for themselves — so the principles chosen are fair. Rawls calls this "justice as fairness."',
      source: 'John Rawls, A Theory of Justice (1971)'
    }
  ];

  heritage.scoreFor = function (correct) { return correct ? 100 : 0; };

  CQ.registerGame({
    id: 'ah',
    title: 'Founders\' Quiz',
    className: 'American Heritage',
    start: function (root, finish) {
      const el = CQ.ui.el;
      const Q = heritage.QUESTIONS;
      let i = 0, score = 0, alive = true;

      function showQuestion() {
        if (!alive) return;
        const item = Q[i];
        root.innerHTML = '';

        const dots = el('div', { class: 'progress-dots' });
        Q.forEach((_, k) => dots.appendChild(el('span', { class: k < i ? 'done' : k === i ? 'now' : '' })));

        const card = el('div', { class: 'ah-card' },
          el('div', { class: 'ah-num', text: 'Question ' + (i + 1) + ' of ' + Q.length }),
          el('div', { class: 'ah-q', text: item.q }));

        const feedback = el('div', { class: 'feedback', style: 'display:none' });
        const choiceBox = el('div', { class: 'choices ah-choices' });
        const right = item.choices[item.answer];
        CQ.ui.shuffle(item.choices).forEach((text) => {
          const btn = el('button', { class: 'choice', text: text, onclick: () => pick(btn, text) });
          choiceBox.appendChild(btn);
        });

        function pick(btn, text) {
          const ok = text === right;
          score += heritage.scoreFor(ok);
          Array.from(choiceBox.children).forEach((b) => {
            b.disabled = true;
            if (b.textContent === right) b.classList.add('right');
          });
          if (!ok) { btn.classList.add('wrong'); CQ.ui.shake(card); }
          CQ.audio.play(ok ? 'correct' : 'wrong');

          feedback.className = 'feedback ah-fact ' + (ok ? 'good' : 'bad');
          feedback.style.display = '';
          feedback.innerHTML = '';
          feedback.appendChild(el('div', { class: 'fb-title', text: ok ? '✔ Correct!' : '✘ Not quite — it\'s: ' + right }));
          feedback.appendChild(el('div', { text: item.fact }));
          feedback.appendChild(el('div', { class: 'ah-source', text: '📜 ' + item.source }));

          const last = i === Q.length - 1;
          const next = el('button', { class: 'btn btn-navy', text: last ? 'Finish ▶' : 'Next ▶', onclick: () => {
            if (last) finish({ score: score, max: 800, learned: 'America\'s founders designed institutions for real human nature — factions, representation, and independent courts.' });
            else { i++; showQuestion(); }
          } });
          feedback.appendChild(el('div', { class: 'btn-row' }, next));
          next.focus();
        }

        root.appendChild(dots);
        root.appendChild(card);
        root.appendChild(choiceBox);
        root.appendChild(feedback);
      }

      showQuestion();
      return function cleanup() { alive = false; };
    }
  });
})(window.CQ);
